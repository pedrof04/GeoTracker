import { Sun, Moon, RefreshCw, Menu } from 'lucide-react';
import styles from './Header.module.css';

const STATUS_LABEL = { open: 'ativos', closed: 'encerrados', all: 'eventos' };

export function Header({
  theme,
  onToggleTheme,
  onRefresh,
  loading,
  lastUpdated,
  eventCount,
  quakeCount,
  truncated,
  status,
  onToggleSidebar,
  sidebarOpen,
}) {
  const timeStr = lastUpdated
    ? lastUpdated.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
    : '—';

  // os sismos contam à parte: já aconteceram, não estão ativos nem encerrados
  const count = `${eventCount}${truncated ? '+' : ''}`;
  const countTitle = truncated ? 'Há mais eventos do que os mostrados: só se carregam os mais recentes' : undefined;

  return (
    <header className={styles.header}>
      <div className={styles.brand}>
        <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-label="GeoTracker logo">
          <circle cx="16" cy="16" r="14" fill="var(--color-primary)" opacity="0.15"/>
          <circle cx="16" cy="16" r="14" stroke="var(--color-primary)" strokeWidth="1.5" fill="none"/>
          <ellipse cx="16" cy="16" rx="6" ry="14" stroke="var(--color-primary)" strokeWidth="1" fill="none"/>
          <line x1="2" y1="16" x2="30" y2="16" stroke="var(--color-primary)" strokeWidth="1"/>
          <circle cx="16" cy="16" r="2.5" fill="var(--color-primary)"/>
        </svg>
        <div>
          <span className={styles.title}>GeoTracker</span>
          <span className={styles.subtitle}>Eventos naturais</span>
        </div>
      </div>

      <button
        type="button"
        onClick={onToggleSidebar}
        className={styles.hamburger}
        aria-label="Abrir menu"
        aria-controls="filters-sidebar"
        aria-expanded={!!sidebarOpen}
        title="Menu"
      >
        <Menu size={16} />
      </button>

      <div className={styles.right}>
        <div className={styles.mobileStats} >
          <span className={styles.statValueMobile} title={countTitle}>{count} {STATUS_LABEL[status]}</span>
          <span className={styles.statLabelMobile}>{quakeCount} sismos</span>
        </div>

        <div className={styles.stats}>
          <span className={styles.stat} title={countTitle}>
            <span className={styles.statValue}>{count}</span>
            <span className={styles.statLabel}>{STATUS_LABEL[status]}</span>
          </span>
          <span className={styles.separator} />
          <span className={styles.stat}>
            <span className={styles.statValue}>{quakeCount}</span>
            <span className={styles.statLabel}>sismos</span>
          </span>
          <span className={styles.separator} />
          <span className={styles.stat}>
            <span className={styles.statLabel}>atualizado</span>
            <span className={styles.statValue}>{timeStr}</span>
          </span>
        </div>

        <div className={styles.actions}>
          <button
            onClick={onRefresh}
            disabled={loading}
            className={styles.iconBtn}
            aria-label="Atualizar dados"
            title="Atualizar"
          >
            <RefreshCw size={16} className={loading ? styles.spin : ''} />
          </button>
          <button
            onClick={onToggleTheme}
            className={styles.iconBtn}
            aria-label={`Mudar para tema ${theme === 'dark' ? 'claro' : 'escuro'}`}
            title="Mudar tema"
            data-theme-toggle
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>
    </header>
  );
}
