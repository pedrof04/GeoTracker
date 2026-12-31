import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { EONET_LIMIT, fetchCategories } from '../lib/eonet.js';
import { mergeSources } from '../lib/geo.js';
import { SOURCES, sourcesFor } from '../lib/sources.js';

export function useEvents(filters) {
  const [bySource, setBySource] = useState({});
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  const abortRef = useRef(null);

  const load = useCallback(async () => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;
    const sources = sourcesFor(filters.category);

    setLoading(true);
    setFailed([]);
    // fontes que não cobrem a categoria escolhida deixam de contar já
    setBySource(prev => Object.fromEntries(
      sources.filter(s => prev[s.id]).map(s => [s.id, prev[s.id]])
    ));

    // cada fonte entra no mapa quando responde: uma lenta ou em baixo não bloqueia as outras
    await Promise.all(sources.map(async (s) => {
      let features = [];
      try {
        features = await s.fetch(filters, signal);
        if (!signal.aborted) setLastUpdated(new Date());
      } catch (e) {
        if (signal.aborted) return;
        console.error(`${s.id}:`, e);
        setFailed(prev => [...prev, s.name]);
      }
      if (!signal.aborted) setBySource(prev => ({ ...prev, [s.id]: features }));
    }));

    if (!signal.aborted) setLoading(false);
  }, [filters.category, filters.status, filters.days]);

  useEffect(() => {
    fetchCategories()
      .then(d => setCategories(d.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
    return () => abortRef.current?.abort();
  }, [load]);

  const events = useMemo(
    () => mergeSources(SOURCES.map(s => bySource[s.id] ?? [])),
    [bySource]
  );
  const truncated = (bySource.EONET?.length ?? 0) >= EONET_LIMIT;
  const error = failed.length ? `Sem resposta de: ${failed.join(', ')}` : null;

  return { events, truncated, categories, loading, error, refetch: load, lastUpdated };
}
