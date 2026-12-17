import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchEvents, fetchCategories, latestFeaturePerEvent } from '../lib/eonet.js';

export function useEvents(filters) {
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const abortRef = useRef(null);

  const load = useCallback(async () => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const data = await fetchEvents(filters, { signal: controller.signal });
      setEvents(latestFeaturePerEvent(data.features));
      setLastUpdated(new Date());
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message);
    } finally {
      // só o pedido mais recente controla o estado de loading
      if (abortRef.current === controller) setLoading(false);
    }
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

  return { events, categories, loading, error, refetch: load, lastUpdated };
}
