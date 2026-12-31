// Caixas [oeste, sul, este, norte]. São aproximadas: incluem mar e zonas vizinhas,
// de propósito, porque um sismo ao largo também interessa.
export const REGIONS = {
  world: { label: 'Mundo', boxes: null },
  europe: { label: 'Europa', boxes: [[-32, 34, 45, 72]] },
  portugal: {
    label: 'Portugal',
    boxes: [
      [-13, 35.5, -6.1, 42.2],   // continente
      [-32, 36, -24, 40.5],      // Açores
      [-18, 31.5, -15.5, 33.8],  // Madeira
    ],
  },
};

function firstPosition(geometry) {
  let c = geometry?.coordinates;
  while (Array.isArray(c?.[0])) c = c[0];
  return c;
}

export function isInRegion(feature, regionId) {
  const boxes = REGIONS[regionId]?.boxes;
  if (!boxes) return true;
  const pos = firstPosition(feature.geometry);
  if (!pos) return false;
  const [lng, lat] = pos;
  return boxes.some(([w, s, e, n]) => lng >= w && lng <= e && lat >= s && lat <= n);
}

// Limites no formato do Leaflet: [[sul, oeste], [norte, este]]
export function regionBounds(regionId) {
  const boxes = REGIONS[regionId]?.boxes;
  if (!boxes) return null;
  return [
    [Math.min(...boxes.map(b => b[1])), Math.min(...boxes.map(b => b[0]))],
    [Math.max(...boxes.map(b => b[3])), Math.max(...boxes.map(b => b[2]))],
  ];
}

function distanceKm([lng1, lat1], [lng2, lat2]) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

// Tolerâncias para considerar que duas fontes falam do mesmo evento
const SAME_QUAKE = { km: 100, ms: 90_000 };
const SAME_EVENT = { km: 50, ms: 7 * 86_400_000 };

function isSameEvent(a, b) {
  const cat = a.properties.categories?.[0]?.id;
  if (a.properties.source === b.properties.source) return false;
  if (!cat || cat !== b.properties.categories?.[0]?.id) return false;
  const tol = cat === 'earthquakes' ? SAME_QUAKE : SAME_EVENT;
  const dt = Math.abs(new Date(a.properties.date) - new Date(b.properties.date));
  if (!(dt <= tol.ms)) return false;
  const pa = firstPosition(a.geometry);
  const pb = firstPosition(b.geometry);
  return !!pa && !!pb && distanceKm(pa, pb) <= tol.km;
}

// `lists` vem por ordem de prioridade: em caso de repetição fica o evento da primeira lista.
export function mergeSources(lists) {
  const merged = [];
  for (const list of lists) {
    const fresh = list.filter(f => !merged.some(m => isSameEvent(m, f)));
    merged.push(...fresh);
  }
  return merged;
}
