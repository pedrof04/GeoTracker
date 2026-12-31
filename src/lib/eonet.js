const BASE = 'https://eonet.gsfc.nasa.gov/api/v3';

// Conta eventos, não posições. Só é atingido com encerrados: 1000 já são ~3 MB e ~10 s,
// e pedir tudo (90 dias) aproxima-se dos 30 s.
export const EONET_LIMIT = 1000;

export async function fetchEvents({ category = '', status = 'open', days = 30, limit = EONET_LIMIT } = {}, { signal } = {}) {
  const params = new URLSearchParams({ status, limit: String(limit), days: String(days) });
  if (category) params.set('category', category);
  const res = await fetch(`${BASE}/events/geojson?${params}`, { signal });
  if (!res.ok) throw new Error(`EONET error: ${res.status}`);
  return res.json();
}

export async function fetchCategories() {
  const res = await fetch(`${BASE}/categories`);
  if (!res.ok) throw new Error(`EONET error: ${res.status}`);
  return res.json();
}

export async function fetchEventDetail(id, { signal } = {}) {
  const res = await fetch(`${BASE}/events/${id}`, { signal });
  if (!res.ok) throw new Error(`EONET error: ${res.status}`);
  return res.json();
}

// O endpoint GeoJSON devolve uma feature por cada posição registada do evento
// (ex.: um iceberg com 72 posições = 72 features). Fica só a mais recente de cada evento.
export function latestFeaturePerEvent(features = []) {
  const byId = new Map();
  for (const f of features) {
    const id = f.properties?.id;
    if (!id) continue;
    const prev = byId.get(id);
    if (!prev || (f.properties.date ?? '') >= (prev.properties.date ?? '')) byId.set(id, f);
  }
  return [...byId.values()];
}

// Eventos sem novos registos há mais do que isto são mostrados esbatidos no mapa:
// o EONET só os fecha quando a fonte os fecha, o que muitas vezes nunca acontece.
export const STALE_DAYS = 14;

export function daysSince(date) {
  if (!date) return null;
  return Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000);
}

export function formatDaysAgo(days) {
  if (days == null) return '—';
  if (days <= 0) return 'hoje';
  if (days === 1) return 'há 1 dia';
  return `há ${days} dias`;
}

export function isStale(date) {
  const d = daysSince(date);
  return d != null && d > STALE_DAYS;
}

// Queimadas controladas não têm categoria própria; só se distinguem pelo título
// ("Prescribed Fire ...", muitas vezes com "RX").
export function isPrescribedFire(feature) {
  return /^prescribed fire\b/i.test(feature.properties?.title ?? '');
}
