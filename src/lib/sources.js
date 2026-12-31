import { fetchEvents, latestFeaturePerEvent } from './eonet.js';

// Cada fonte devolve features com as mesmas propriedades do GeoJSON do EONET
// (id, title, categories, closed, date), mais:
//   source   id da fonte
//   instant  true para eventos pontuais (sismos), que não têm estado ativo/encerrado
//   detail   o evento no formato de /events/:id do EONET, para o painel de detalhe.
//            O EONET não o traz: o painel vai buscá-lo à API.

const TIMEOUT_MS = 30_000;

async function getJson(url, signal) {
  const res = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  // a EMSC e o GDACS respondem 204, sem corpo, quando não há resultados
  return res.status === 204 ? null : res.json();
}

const isoDay = (date) => date.toISOString().slice(0, 10);
const daysAgo = (days) => new Date(Date.now() - days * 86_400_000);

function buildFeature({
  source, id, title, category, coordinates, start, date, closed = null, instant = false,
  description, magnitudeValue, magnitudeUnit, link,
}) {
  const categories = [{ id: category }];
  const magnitude = { magnitudeValue, magnitudeUnit };
  return {
    type: 'Feature',
    geometry: { type: 'Point', coordinates },
    properties: {
      id, title, categories, closed, date, source, instant, magnitudeValue,
      detail: {
        id, title, description, categories, closed, source, instant,
        sources: [link],
        geometry: start && start !== date
          ? [{ date: start }, { date, ...magnitude }]
          : [{ date, ...magnitude }],
      },
    },
  };
}

function buildQuake({ magnitude, region, depth, ...rest }) {
  return buildFeature({
    ...rest,
    category: 'earthquakes',
    instant: true,
    title: `Sismo M ${magnitude.toFixed(1)} — ${region}`,
    description: Number.isFinite(depth) ? `Profundidade: ${Math.round(depth)} km` : undefined,
    magnitudeValue: magnitude,
  });
}

async function fetchEonet(filters, signal) {
  const data = await fetchEvents(filters, { signal });
  return latestFeaturePerEvent(data.features).map(f => ({
    ...f,
    properties: { ...f.properties, source: 'EONET' },
  }));
}

// Só a partir de M2: abaixo disso o IPMA regista centenas de microssismos por mês
const IPMA_MIN_MAGNITUDE = 2;
const IPMA_AREAS = [7, 3]; // continente e Madeira; Açores

async function fetchIpma({ days }, signal) {
  const areas = await Promise.all(
    IPMA_AREAS.map(a => getJson(`https://api.ipma.pt/open-data/observation/seismic/${a}.json`, signal))
  );
  const since = daysAgo(days);
  return areas.flatMap(a => a?.data ?? []).flatMap(s => {
    const magnitude = Number(s.magnitud); // -99 quando não foi calculada
    const date = `${s.time}Z`;
    if (!(magnitude >= IPMA_MIN_MAGNITUDE) || new Date(date) < since) return [];
    return [buildQuake({
      source: 'IPMA',
      id: `IPMA_${s.time}_${s.lat}_${s.lon}`, // o sismoId vem quase sempre vazio
      region: s.obsRegion,
      magnitude,
      magnitudeUnit: s.magType === 'L' ? 'ML' : s.magType,
      depth: s.depth,
      coordinates: [Number(s.lon), Number(s.lat)],
      date,
      link: { id: 'IPMA', url: 'https://www.ipma.pt/pt/geofisica/sismicidade/' },
    })];
  });
}

const titleCase = (s) => s.toLowerCase().replace(/(^|[\s(-])\p{L}/gu, c => c.toUpperCase());

async function fetchEmsc({ days }, signal) {
  const params = new URLSearchParams({
    format: 'json', limit: '1000', start: daysAgo(days).toISOString().slice(0, 19),
    minmag: '4', minlat: '34', maxlat: '72', minlon: '-32', maxlon: '45',
  });
  const data = await getJson(`https://www.seismicportal.eu/fdsnws/event/1/query?${params}`, signal);
  return (data?.features ?? []).map(({ properties: p }) => buildQuake({
    source: 'EMSC',
    id: `EMSC_${p.unid}`,
    region: titleCase(p.flynn_region),
    magnitude: p.mag,
    magnitudeUnit: p.magtype?.replace(/^m/, 'M').replace('Ml', 'ML'),
    depth: p.depth,
    coordinates: [p.lon, p.lat],
    date: p.time,
    link: {
      id: 'EMSC',
      url: `https://www.seismicportal.eu/eventdetails.html?unid=${encodeURIComponent(p.unid)}`,
    },
  }));
}

// Ciclones e vulcões ficam de fora porque já vêm do EONET
const GDACS_TYPES = {
  FL: { category: 'floods', label: 'Cheia' },
  DR: { category: 'drought', label: 'Seca' },
  WF: { category: 'wildfires', label: 'Fogos florestais' },
};
const GDACS_ALERTS = { Green: 'verde', Orange: 'laranja', Red: 'vermelho' };
const ALL_ALERTS = 'Green;Orange;Red';

function gdacsQueries(category) {
  // A API devolve no máximo 100 eventos por pedido. Os fogos de alerta verde são tantos no
  // mundo inteiro que tapavam o resto, por isso só se pedem para Portugal.
  // Sem `alertlevel` vêm só os alertas laranja e vermelhos.
  const all = [
    { categories: ['floods', 'drought'], query: { eventlist: 'FL;DR', alertlevel: ALL_ALERTS } },
    { categories: ['wildfires'], query: { eventlist: 'WF' } },
    { categories: ['wildfires'], query: { eventlist: 'WF', alertlevel: ALL_ALERTS, country: 'Portugal' } },
  ];
  return all.filter(q => !category || q.categories.includes(category)).map(q => q.query);
}

async function fetchGdacs({ days, status, category }, signal) {
  const range = { fromdate: isoDay(daysAgo(days)), todate: isoDay(new Date()) };
  const results = await Promise.all(gdacsQueries(category).map(q =>
    getJson(
      `https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH?${new URLSearchParams({ ...q, ...range })}`,
      signal
    )
  ));
  const byId = new Map();
  for (const { geometry, properties: p } of results.flatMap(r => r?.features ?? [])) {
    const type = GDACS_TYPES[p.eventtype];
    if (!type || geometry?.type !== 'Point') continue;
    const closed = p.iscurrent === 'true' ? null : `${p.todate}Z`;
    if ((status === 'open' && closed) || (status === 'closed' && !closed)) continue;
    if (category && type.category !== category) continue;
    const { severity, severityunit } = p.severitydata ?? {};
    const alert = GDACS_ALERTS[p.alertlevel];
    const id = `GDACS_${p.eventtype}_${p.eventid}`;
    byId.set(id, buildFeature({
      source: 'GDACS',
      id,
      title: `${type.label} — ${p.country || p.name}`,
      category: type.category,
      coordinates: geometry.coordinates,
      start: `${p.fromdate}Z`,
      date: `${p.todate}Z`,
      closed,
      description: alert && `Nível de alerta GDACS: ${alert}`,
      magnitudeValue: severity > 0 && severityunit ? Math.round(severity) : undefined,
      magnitudeUnit: severityunit,
      link: {
        id: 'GDACS',
        url: `https://www.gdacs.org/report.aspx?eventid=${encodeURIComponent(p.eventid)}&eventtype=${p.eventtype}`,
      },
    }));
  }
  return [...byId.values()];
}

// A ordem é a prioridade quando o mesmo evento vem de várias fontes.
// `categories: null` = todas; a fonte só é consultada se cobrir a categoria escolhida.
export const SOURCES = [
  { id: 'IPMA', name: 'IPMA', url: 'https://www.ipma.pt', categories: ['earthquakes'], fetch: fetchIpma },
  { id: 'EMSC', name: 'EMSC-CSEM', url: 'https://www.seismicportal.eu', categories: ['earthquakes'], fetch: fetchEmsc },
  { id: 'EONET', name: 'NASA EONET', url: 'https://eonet.gsfc.nasa.gov', categories: null, fetch: fetchEonet },
  {
    id: 'GDACS', name: 'GDACS', title: 'Global Disaster Awareness and Coordination System, GDACS',
    url: 'https://www.gdacs.org', categories: ['floods', 'drought', 'wildfires'], fetch: fetchGdacs,
  },
];

export function sourcesFor(category) {
  return SOURCES.filter(s => !category || !s.categories || s.categories.includes(category));
}
