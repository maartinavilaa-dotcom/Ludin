import Dexie, { type Table } from 'dexie';
import { migrateCapture, migrateSettings, migrateTask } from '../domain/migrations';
import { type Capture, type Settings, type Task } from '../domain/types';

export interface BackupRecord {
  id: string;
  createdAt: string;
  reason: string;
  /** Versión de esquema de los datos guardados en payload. */
  schemaVersion: number;
  /** JSON de un ExportFile (puede ser de una versión anterior). */
  payload: string;
}

/** Debe coincidir con la última db.version() declarada (comprobado en las pruebas). */
export const LATEST_DB_VERSION = 2;
export const DB_NAME = 'reset-life-os';
export const MAX_LOCAL_BACKUPS = 10;

/**
 * Esquema IndexedDB versionado.
 * Cada versión nueva se añade abajo con su función de migración; nunca se edita una versión publicada.
 */
export class ResetDb extends Dexie {
  tasks!: Table<Task, string>;
  captures!: Table<Capture, string>;
  settings!: Table<Settings, string>;
  backups!: Table<BackupRecord, string>;

  constructor(name: string = DB_NAME) {
    super(name);
    defineSchema(this);
  }
}

/** v1: esquema inicial (se conserva para poder migrar datos existentes). */
export function defineV1(db: Dexie): void {
  db.version(1).stores({
    tasks: 'id, createdAt',
    captures: 'id, createdAt',
    settings: 'key',
  });
}

function defineSchema(db: Dexie): void {
  defineV1(db);
  db.version(2)
    .stores({
      tasks: 'id, status, priorityDate, createdAt',
      captures: 'id, status, createdAt',
      settings: 'key',
      backups: 'id, createdAt',
    })
    .upgrade(async (tx) => {
      const now = new Date().toISOString();
      const [tasks, captures, settings] = await Promise.all([
        tx.table('tasks').toArray(),
        tx.table('captures').toArray(),
        tx.table('settings').toArray(),
      ]);
      // Respaldo previo a la migración, dentro de la misma transacción.
      if (tasks.length || captures.length || settings.length) {
        await tx.table('backups').add({
          id: `migration-v1-${now}`,
          createdAt: now,
          reason: 'Antes de migrar el esquema v1 → v2',
          schemaVersion: 1,
          payload: JSON.stringify({ app: 'RESET', format: 1, schemaVersion: 1, exportedAt: now, data: { tasks, captures, settings } }),
        } satisfies BackupRecord);
      }
      await tx.table('tasks').toCollection().modify((t, ref) => {
        ref.value = migrateTask(t, now);
      });
      await tx.table('captures').toCollection().modify((c, ref) => {
        ref.value = migrateCapture(c, now);
      });
      await tx.table('settings').toCollection().modify((s, ref) => {
        ref.value = migrateSettings(s, now);
      });
    });
}
