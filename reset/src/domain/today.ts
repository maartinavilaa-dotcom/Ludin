import { MAX_DAILY_PRIORITIES, type DayKey, type Settings, type Task } from './types';

/** Día local (no UTC) en formato YYYY-MM-DD. */
export function dayKey(date: Date): DayKey {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Prioridades del día (pendientes y hechas), en el orden elegido. */
export function prioritiesFor(tasks: readonly Task[], day: DayKey): Task[] {
  return tasks
    .filter((t) => t.priorityDate === day)
    .sort((a, b) => (a.priorityOrder ?? 99) - (b.priorityOrder ?? 99) || a.createdAt.localeCompare(b.createdAt));
}

export type PriorityCheck =
  | { ok: true; order: number }
  | { ok: false; reason: 'limit' | 'done' | 'missing' | 'already' };

/**
 * Comprueba si una tarea puede marcarse como prioridad del día.
 * Las prioridades completadas siguen ocupando su lugar: el límite es de tres por día.
 */
export function checkAddPriority(tasks: readonly Task[], taskId: string, day: DayKey): PriorityCheck {
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return { ok: false, reason: 'missing' };
  if (task.status === 'done') return { ok: false, reason: 'done' };
  if (task.priorityDate === day) return { ok: false, reason: 'already' };
  const current = prioritiesFor(tasks, day);
  if (current.length >= MAX_DAILY_PRIORITIES) return { ok: false, reason: 'limit' };
  const used = new Set(current.map((t) => t.priorityOrder));
  let order = 0;
  while (used.has(order)) order++;
  return { ok: true, order };
}

export interface NextAction {
  task: Task;
  /** Texto que se muestra: la siguiente acción o, si falta, el título. */
  text: string;
  source: 'priority' | 'task';
}

/**
 * Siguiente acción: la primera prioridad pendiente del día; si no hay,
 * la tarea pendiente más antigua que tenga siguiente acción definida.
 */
export function nextActionFor(tasks: readonly Task[], day: DayKey): NextAction | null {
  const p = prioritiesFor(tasks, day).find((t) => t.status === 'pending');
  if (p) return { task: p, text: p.nextAction?.trim() || p.title, source: 'priority' };
  const withAction = tasks
    .filter((t) => t.status === 'pending' && t.nextAction && t.nextAction.trim())
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
  if (withAction) return { task: withAction, text: withAction.nextAction!.trim(), source: 'task' };
  return null;
}

export const BACKUP_REMINDER_DAYS = 7;

/** Recordatorio discreto de copia: solo si hay datos y no se exportó en los últimos 7 días. */
export function needsBackupReminder(settings: Settings | undefined, hasData: boolean, now: Date): boolean {
  if (!hasData) return false;
  if (!settings?.lastExportAt) return true;
  const last = Date.parse(settings.lastExportAt);
  if (Number.isNaN(last)) return true;
  return now.getTime() - last > BACKUP_REMINDER_DAYS * 24 * 60 * 60 * 1000;
}
