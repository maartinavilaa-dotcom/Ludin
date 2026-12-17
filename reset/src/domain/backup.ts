import { z } from 'zod';
import { migrateDataset } from './migrations';
import { MAX_DAILY_PRIORITIES, SCHEMA_VERSION, type Capture, type Dataset, type Settings, type Task } from './types';

export const EXPORT_APP = 'RESET';
export const EXPORT_FORMAT = 1;

export interface ExportFile {
  app: typeof EXPORT_APP;
  format: typeof EXPORT_FORMAT;
  schemaVersion: number;
  exportedAt: string;
  data: Dataset;
}

export function buildExport(data: Dataset, now: string): ExportFile {
  // Solo datos de la app: no hay credenciales ni secretos que excluir en F1.
  return { app: EXPORT_APP, format: EXPORT_FORMAT, schemaVersion: SCHEMA_VERSION, exportedAt: now, data };
}

export function exportFileName(now: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `reset-respaldo-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}.json`;
}

const isoDateTime = z.string().refine((s) => !Number.isNaN(Date.parse(s)), 'fecha inválida');
const dayKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'día inválido (AAAA-MM-DD)');
const id = z.string().min(1).max(100);

const taskSchema = z.object({
  id,
  title: z.string().min(1).max(500),
  status: z.enum(['pending', 'done']),
  projectId: z.string().max(100).nullable(),
  dueDate: dayKey.nullable(),
  estimatedMinutes: z.number().int().min(0).max(100000).nullable(),
  priorityDate: dayKey.nullable(),
  priorityOrder: z.number().int().min(0).max(MAX_DAILY_PRIORITIES - 1).nullable(),
  nextAction: z.string().max(500).nullable(),
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
  completedAt: isoDateTime.nullable(),
});

const captureSchema = z.object({
  id,
  text: z.string().max(2000),
  status: z.enum(['pending', 'processed']),
  taskId: z.string().max(100).nullable(),
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
  processedAt: isoDateTime.nullable(),
});

const settingsSchema = z.object({
  key: z.literal('app'),
  theme: z.enum(['system', 'light', 'dark']),
  resetMode: z.boolean(),
  lastExportAt: isoDateTime.nullable(),
  updatedAt: isoDateTime,
});

const datasetSchema = z.object({
  tasks: z.array(taskSchema).max(50000),
  captures: z.array(captureSchema).max(50000),
  settings: z.array(settingsSchema).max(1),
});

const envelopeSchema = z.object({
  app: z.literal(EXPORT_APP),
  format: z.literal(EXPORT_FORMAT),
  schemaVersion: z.number().int().min(1),
  exportedAt: isoDateTime,
  data: z.object({
    tasks: z.array(z.record(z.string(), z.unknown())).default([]),
    captures: z.array(z.record(z.string(), z.unknown())).default([]),
    settings: z.array(z.record(z.string(), z.unknown())).default([]),
  }),
});

export const MAX_IMPORT_BYTES = 20 * 1024 * 1024;

export type ValidationResult =
  | { ok: true; file: ExportFile; warnings: string[]; migratedFrom: number | null }
  | { ok: false; errors: string[] };

function dupes(ids: string[]): string[] {
  const seen = new Set<string>();
  const out = new Set<string>();
  for (const i of ids) (seen.has(i) ? out : seen).add(i);
  return [...out];
}

/**
 * Valida un archivo de respaldo: formato, versión, estructura, duplicados e integridad.
 * Los archivos de versiones anteriores se migran a la versión actual antes de validar.
 */
export function validateImport(text: string, now: string): ValidationResult {
  if (text.length > MAX_IMPORT_BYTES) return { ok: false, errors: ['El archivo supera 20 MB.'] };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, errors: ['El archivo no es JSON válido.'] };
  }
  if (!raw || typeof raw !== 'object' || (raw as { app?: unknown }).app !== EXPORT_APP) {
    return { ok: false, errors: ['No es un respaldo de RESET.'] };
  }
  const env = envelopeSchema.safeParse(raw);
  if (!env.success) {
    return { ok: false, errors: env.error.issues.slice(0, 5).map((i) => `${i.path.join('.') || 'archivo'}: ${i.message}`) };
  }
  const { schemaVersion } = env.data;
  if (schemaVersion > SCHEMA_VERSION) {
    return {
      ok: false,
      errors: [`El respaldo usa la versión de esquema ${schemaVersion}, más nueva que la de esta app (${SCHEMA_VERSION}). Actualiza la app antes de importar.`],
    };
  }
  const migratedFrom = schemaVersion < SCHEMA_VERSION ? schemaVersion : null;
  const candidate = migratedFrom ? migrateDataset(env.data.data, now) : env.data.data;
  const parsed = datasetSchema.safeParse(candidate);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.slice(0, 5).map((i) => `${i.path.join('.')}: ${i.message}`),
    };
  }
  const data = parsed.data as Dataset;
  const errors: string[] = [];
  const dt = dupes(data.tasks.map((t) => t.id));
  const dc = dupes(data.captures.map((c) => c.id));
  if (dt.length) errors.push(`IDs de tarea duplicados en el archivo: ${dt.length}.`);
  if (dc.length) errors.push(`IDs de captura duplicados en el archivo: ${dc.length}.`);
  if (errors.length) return { ok: false, errors };

  const warnings: string[] = [];
  const taskIds = new Set(data.tasks.map((t) => t.id));
  const orphan = data.captures.filter((c) => c.taskId && !taskIds.has(c.taskId)).length;
  if (orphan) warnings.push(`${orphan} captura(s) apuntan a tareas que no están en el archivo; se conservarán sin enlace.`);
  const perDay = new Map<string, number>();
  for (const t of data.tasks) if (t.priorityDate) perDay.set(t.priorityDate, (perDay.get(t.priorityDate) ?? 0) + 1);
  const over = [...perDay.values()].filter((n) => n > MAX_DAILY_PRIORITIES).length;
  if (over) warnings.push(`${over} día(s) tienen más de ${MAX_DAILY_PRIORITIES} prioridades; se mantendrán las primeras.`);
  if (migratedFrom) warnings.push(`Respaldo de la versión de esquema ${migratedFrom}; se convertirá a la versión ${SCHEMA_VERSION}.`);

  return {
    ok: true,
    migratedFrom,
    warnings,
    file: { app: EXPORT_APP, format: EXPORT_FORMAT, schemaVersion: SCHEMA_VERSION, exportedAt: env.data.exportedAt, data },
  };
}

export type ImportMode = 'merge' | 'replace';

export interface TableDiff {
  added: number;
  updated: number;
  unchanged: number;
  keptLocal: number;
  removed: number;
}

export interface ImportPreview {
  mode: ImportMode;
  tasks: TableDiff;
  captures: TableDiff;
  settingsChanged: boolean;
  result: Dataset;
}

type Rec = { id: string; updatedAt: string };

function mergeTable<T extends Rec>(local: readonly T[], incoming: readonly T[], mode: ImportMode): { diff: TableDiff; result: T[] } {
  const diff: TableDiff = { added: 0, updated: 0, unchanged: 0, keptLocal: 0, removed: 0 };
  const byId = new Map(local.map((r) => [r.id, r]));
  const incomingIds = new Set(incoming.map((r) => r.id));
  const out = new Map<string, T>(mode === 'merge' ? byId : []);
  for (const inc of incoming) {
    const cur = byId.get(inc.id);
    if (!cur) {
      diff.added++;
      out.set(inc.id, inc);
    } else if (JSON.stringify(cur) === JSON.stringify(inc)) {
      diff.unchanged++;
      out.set(inc.id, cur);
    } else if (mode === 'replace' || inc.updatedAt > cur.updatedAt) {
      diff.updated++;
      out.set(inc.id, inc);
    } else {
      // Fusión: la versión local es igual o más reciente, se conserva.
      diff.keptLocal++;
    }
  }
  if (mode === 'replace') diff.removed = local.filter((r) => !incomingIds.has(r.id)).length;
  return { diff, result: [...out.values()] };
}

/** Garantiza el máximo de tres prioridades por día tras combinar datos. */
function enforcePriorityLimit(tasks: Task[]): Task[] {
  const byDay = new Map<string, Task[]>();
  for (const t of tasks) if (t.priorityDate) byDay.set(t.priorityDate, [...(byDay.get(t.priorityDate) ?? []), t]);
  const demote = new Set<string>();
  const reorder = new Map<string, number>();
  for (const list of byDay.values()) {
    list.sort((a, b) => (a.priorityOrder ?? 99) - (b.priorityOrder ?? 99) || a.createdAt.localeCompare(b.createdAt));
    list.forEach((t, i) => (i < MAX_DAILY_PRIORITIES ? reorder.set(t.id, i) : demote.add(t.id)));
  }
  return tasks.map((t) =>
    demote.has(t.id)
      ? { ...t, priorityDate: null, priorityOrder: null }
      : reorder.has(t.id) && reorder.get(t.id) !== t.priorityOrder
        ? { ...t, priorityOrder: reorder.get(t.id)! }
        : t,
  );
}

function linkCaptures(captures: Capture[], tasks: Task[]): Capture[] {
  const ids = new Set(tasks.map((t) => t.id));
  return captures.map((c) => (c.taskId && !ids.has(c.taskId) ? { ...c, taskId: null } : c));
}

/** Calcula, sin escribir nada, el resultado de importar un archivo validado. */
export function previewImport(local: Dataset, file: ExportFile, mode: ImportMode): ImportPreview {
  const t = mergeTable(local.tasks, file.data.tasks, mode);
  const c = mergeTable(local.captures, file.data.captures, mode);
  const tasks = enforcePriorityLimit(t.result);
  const captures = linkCaptures(c.result, tasks);
  // Los ajustes del dispositivo (tema, RESET MODE, última exportación) se conservan al fusionar.
  const settings: Settings[] =
    mode === 'replace' && file.data.settings.length ? file.data.settings : local.settings;
  return {
    mode,
    tasks: t.diff,
    captures: c.diff,
    settingsChanged: JSON.stringify(settings) !== JSON.stringify(local.settings),
    result: { tasks, captures, settings },
  };
}
