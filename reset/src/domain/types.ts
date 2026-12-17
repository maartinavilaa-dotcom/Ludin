/** Versión actual del esquema de datos (IndexedDB y archivos exportados). */
export const SCHEMA_VERSION = 2;

/** Fecha local en formato YYYY-MM-DD. */
export type DayKey = string;
/** Marca de tiempo ISO 8601 (UTC). */
export type IsoDateTime = string;

export type TaskStatus = 'pending' | 'done';

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  projectId: string | null;
  dueDate: DayKey | null;
  estimatedMinutes: number | null;
  /** Día en el que la tarea es una de las (máximo tres) prioridades. */
  priorityDate: DayKey | null;
  /** Orden dentro de las prioridades del día (0, 1, 2). */
  priorityOrder: number | null;
  /** Paso concreto y visible para avanzar. */
  nextAction: string | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
  completedAt: IsoDateTime | null;
}

export type CaptureStatus = 'pending' | 'processed';

export interface Capture {
  id: string;
  text: string;
  status: CaptureStatus;
  /** Tarea creada a partir de la captura, si la hubo. */
  taskId: string | null;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
  processedAt: IsoDateTime | null;
}

export type ThemePreference = 'system' | 'light' | 'dark';

export interface Settings {
  key: 'app';
  theme: ThemePreference;
  resetMode: boolean;
  lastExportAt: IsoDateTime | null;
  updatedAt: IsoDateTime;
}

export interface Dataset {
  tasks: Task[];
  captures: Capture[];
  settings: Settings[];
}

export const MAX_DAILY_PRIORITIES = 3;

export function defaultSettings(now: IsoDateTime): Settings {
  return { key: 'app', theme: 'system', resetMode: false, lastExportAt: null, updatedAt: now };
}
