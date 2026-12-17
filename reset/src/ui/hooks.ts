import { useLiveQuery } from 'dexie-react-hooks';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { dayKey } from '../domain/today';
import { defaultSettings, type Capture, type Settings, type Task } from '../domain/types';
import { useRepo } from './context';

/** Día local actual; se actualiza al pasar la medianoche y al volver a la app. */
export function useToday(): string {
  const [day, setDay] = useState(() => dayKey(new Date()));
  useEffect(() => {
    const tick = () => setDay(dayKey(new Date()));
    const id = window.setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return day;
}

export interface AppData {
  loaded: boolean;
  tasks: Task[];
  captures: Capture[];
  settings: Settings;
}

const FALLBACK_SETTINGS = defaultSettings(new Date(0).toISOString());

export function useAppData(): AppData {
  const { db } = useRepo();
  const tasks = useLiveQuery(() => db.tasks.orderBy('createdAt').toArray(), [db]);
  const captures = useLiveQuery(() => db.captures.orderBy('createdAt').toArray(), [db]);
  const settings = useLiveQuery(() => db.settings.get('app'), [db]);
  return {
    loaded: tasks !== undefined && captures !== undefined,
    tasks: tasks ?? [],
    captures: captures ?? [],
    settings: settings ?? FALLBACK_SETTINGS,
  };
}

/** Aplica el tema elegido (sistema/claro/oscuro) al documento. */
export function useThemeEffect(pref: Settings['theme']): void {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = pref === 'dark' || (pref === 'system' && mq.matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0b1f26' : '#0e4f5c');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [pref]);
}

/** Mensajes breves anunciados a lectores de pantalla y visibles durante unos segundos. */
export const AnnounceContext = createContext<(msg: string) => void>(() => {});
export const useAnnounce = () => useContext(AnnounceContext);

export function useAnnouncer(): [string, (msg: string) => void] {
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (!msg) return;
    const id = window.setTimeout(() => setMsg(''), 4000);
    return () => window.clearTimeout(id);
  }, [msg]);
  const announce = useCallback((m: string) => {
    setMsg('');
    window.setTimeout(() => setMsg(m), 10);
  }, []);
  return [msg, announce];
}

export function priorityMessage(reason: string): string {
  switch (reason) {
    case 'limit':
      return 'Ya tienes tres prioridades hoy. Quita una para elegir otra.';
    case 'done':
      return 'Esa tarea ya está hecha.';
    case 'already':
      return 'Ya es prioridad hoy.';
    default:
      return 'No se encontró la tarea.';
  }
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return 'nunca';
  return new Date(iso).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' });
}
