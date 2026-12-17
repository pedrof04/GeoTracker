const BASE = 'https://eonet.gsfc.nasa.gov/api/v3';

export async function fetchEvents({ category = '', status = 'open', days = 30, limit = 300 } = {}, { signal } = {}) {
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
