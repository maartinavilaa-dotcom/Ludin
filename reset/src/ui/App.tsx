import { useEffect, useState } from 'react';
import { AnnounceContext, useAnnouncer, useAppData, useThemeEffect } from './hooks';
import { Icon } from './components';
import { useRepo } from './context';
import { SettingsView } from './SettingsView';
import { TasksView } from './TasksView';
import { TodayView } from './TodayView';

type Route = 'hoy' | 'tareas' | 'ajustes';
const ROUTES: { id: Route; label: string; icon: 'today' | 'tasks' | 'settings' }[] = [
  { id: 'hoy', label: 'Hoy', icon: 'today' },
  { id: 'tareas', label: 'Tareas', icon: 'tasks' },
  { id: 'ajustes', label: 'Ajustes', icon: 'settings' },
];

function readRoute(): Route {
  const h = window.location.hash.replace(/^#\/?/, '');
  return ROUTES.some((r) => r.id === h) ? (h as Route) : 'hoy';
}

export function App() {
  const repo = useRepo();
  const data = useAppData();
  const [route, setRoute] = useState<Route>(readRoute);
  const [message, announce] = useAnnouncer();
  useThemeEffect(data.settings.theme);
  const resetMode = data.settings.resetMode;

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('reset-mode', resetMode);
  }, [resetMode]);

  const toggleReset = async () => {
    const next = !resetMode;
    await repo.updateSettings({ resetMode: next });
    if (next) window.location.hash = '#/hoy';
    announce(next ? 'RESET MODE activado.' : 'RESET MODE desactivado.');
  };

  const view = resetMode ? 'hoy' : route;

  return (
    <AnnounceContext.Provider value={announce}>
      <a className="skip" href="#main">
        Saltar al contenido
      </a>
      <div className={`shell ${resetMode ? 'is-reset' : ''}`}>
        {!resetMode && (
          <nav className="nav" aria-label="Principal">
            <div className="brand" aria-hidden="true">
              <img src="./icon.svg" alt="" width={28} height={28} /> RESET
            </div>
            <ul>
              {ROUTES.map((r) => (
                <li key={r.id}>
                  <a href={`#/${r.id}`} aria-current={route === r.id ? 'page' : undefined}>
                    <Icon name={r.icon} />
                    <span>{r.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <main id="main" tabIndex={-1}>
          {!data.loaded ? (
            <p className="loading">Cargando…</p>
          ) : view === 'hoy' ? (
            <TodayView data={data} resetMode={resetMode} onToggleReset={toggleReset} />
          ) : view === 'tareas' ? (
            <TasksView data={data} />
          ) : (
            <SettingsView data={data} onToggleReset={toggleReset} />
          )}
        </main>
      </div>
      <div className="toast" role="status" aria-live="polite">
        {message && <span>{message}</span>}
      </div>
    </AnnounceContext.Provider>
  );
}
