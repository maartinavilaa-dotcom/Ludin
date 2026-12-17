import { defaultSettings, type Capture, type Dataset, type Settings, type Task } from './types';

/**
 * Migraciones de registros entre versiones de esquema.
 *
 * v1 (esquema inicial de prueba): Task { id, title, done, dayPriority?, nextAction?, createdAt, updatedAt? },
 *   Capture { id, text, processed, createdAt }, Settings { key, theme?, resetMode? }.
 * v2 (actual): estados explícitos, campos opcionales con null, priorityDate/priorityOrder,
 *   updatedAt en todos los registros y lastExportAt en ajustes.
 *
 * Las funciones son idempotentes: un registro v2 queda igual.
 */
type Raw = Record<string, unknown>;

const str = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export function migrateTask(raw: Raw, now: string): Task {
  const createdAt = str(raw.createdAt) ?? now;
  const status: Task['status'] =
    raw.status === 'done' || raw.status === 'pending' ? raw.status : raw.done === true ? 'done' : 'pending';
  const priorityDate = str(raw.priorityDate) ?? str(raw.dayPriority);
  return {
    id: String(raw.id),
    title: String(raw.title ?? '').trim() || 'Sin título',
    status,
    projectId: str(raw.projectId),
    dueDate: str(raw.dueDate),
    estimatedMinutes: num(raw.estimatedMinutes),
    priorityDate,
    priorityOrder: priorityDate ? (num(raw.priorityOrder) ?? 0) : null,
    nextAction: str(raw.nextAction),
    createdAt,
    updatedAt: str(raw.updatedAt) ?? createdAt,
    completedAt: str(raw.completedAt) ?? (status === 'done' ? (str(raw.updatedAt) ?? createdAt) : null),
  };
}

export function migrateCapture(raw: Raw, now: string): Capture {
  const createdAt = str(raw.createdAt) ?? now;
  const status: Capture['status'] =
    raw.status === 'processed' || raw.status === 'pending'
      ? raw.status
      : raw.processed === true
        ? 'processed'
        : 'pending';
  return {
    id: String(raw.id),
    text: String(raw.text ?? ''),
    status,
    taskId: str(raw.taskId),
    createdAt,
    updatedAt: str(raw.updatedAt) ?? createdAt,
    processedAt: str(raw.processedAt) ?? (status === 'processed' ? (str(raw.updatedAt) ?? createdAt) : null),
  };
}

export function migrateSettings(raw: Raw, now: string): Settings {
  const base = defaultSettings(now);
  const theme = raw.theme === 'light' || raw.theme === 'dark' || raw.theme === 'system' ? raw.theme : base.theme;
  return {
    key: 'app',
    theme,
    resetMode: raw.resetMode === true,
    lastExportAt: str(raw.lastExportAt),
    updatedAt: str(raw.updatedAt) ?? now,
  };
}

/** Lleva un conjunto de datos de cualquier versión conocida (≤ actual) a la versión actual. */
export function migrateDataset(data: { tasks?: unknown[]; captures?: unknown[]; settings?: unknown[] }, now: string): Dataset {
  return {
    tasks: (data.tasks ?? []).map((t) => migrateTask(t as Raw, now)),
    captures: (data.captures ?? []).map((c) => migrateCapture(c as Raw, now)),
    settings: (data.settings ?? []).slice(0, 1).map((s) => migrateSettings(s as Raw, now)),
  };
}
