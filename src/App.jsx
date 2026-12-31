import { useMemo, useState } from 'react';
import { useTheme } from './hooks/useTheme.js';
import { useEvents } from './hooks/useEvents.js';
import { Header } from './components/Header.jsx';
import { Sidebar } from './components/Sidebar.jsx';
import { MapView } from './components/MapView.jsx';
import { EventDetail } from './components/EventDetail.jsx';
import { isPrescribedFire } from './lib/eonet.js';
import { isInRegion } from './lib/geo.js';
import styles from './App.module.css';

const DEFAULT_FILTERS = { status: 'open', days: 30, category: '', region: 'world', hidePrescribed: false };

export default function App() {
  const { theme, toggle } = useTheme();
  // em mobile a sidebar cobre o mapa, por isso começa fechada
  const [sidebarOpen, setSidebarOpen] = useState(
    () => !window.matchMedia('(max-width: 768px)').matches
  );
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [selectedId, setSelectedId] = useState(null);
  const { events: allEvents, truncated, categories, loading, error, refetch, lastUpdated } = useEvents(filters);
  const events = useMemo(
    () => allEvents.filter(e =>
      isInRegion(e, filters.region) && !(filters.hidePrescribed && isPrescribedFire(e))
    ),
    [allEvents, filters.region, filters.hidePrescribed]
  );
  const quakeCount = events.filter(e => e.properties.instant).length;
  const selected = selectedId ? events.find(e => e.properties.id === selectedId) : null;

  // não alternar: o clique no marcador e o "Ver detalhes" do popup chamam isto em sequência
  const handleSelect = (id) => setSelectedId(id);

  return (
    <div className={styles.root}>
      <Header
        theme={theme}
        onToggleTheme={toggle}
        onRefresh={refetch}
        loading={loading}
        lastUpdated={lastUpdated}
        eventCount={events.length - quakeCount}
        quakeCount={quakeCount}
        truncated={truncated}
        status={filters.status}
        onToggleSidebar={() => setSidebarOpen(s => !s)}
        sidebarOpen={sidebarOpen}
      />
      <div className={styles.body}>
        <Sidebar
          categories={categories}
          filters={filters}
          onFiltersChange={f => { setFilters(f); setSelectedId(null); }}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          events={events}
        />
        {sidebarOpen && <div className={styles.overlay} onClick={() => setSidebarOpen(false)} />}
        <main className={styles.main}>
          {error && (
            <div className={styles.errorBanner}>⚠️ {error}</div>
          )}
          {loading && (
            <div className={styles.loadingPill}>A carregar…</div>
          )}
          <MapView
            events={events}
            selectedId={selectedId}
            onSelectEvent={handleSelect}
            theme={theme}
            region={filters.region}
          />
        </main>
        {selected && (
          <EventDetail
            eventId={selectedId}
            detail={selected.properties.detail}
            onClose={() => setSelectedId(null)}
          />
        )}
      </div>
    </div>
  );
}
