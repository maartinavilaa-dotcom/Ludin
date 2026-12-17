import { buildExport, previewImport, validateImport, type ExportFile, type ImportMode, type ImportPreview } from '../domain/backup';
import { newId, nowIso } from '../domain/ids';
import { checkAddPriority, type PriorityCheck } from '../domain/today';
import { SCHEMA_VERSION, defaultSettings, type Capture, type Dataset, type Settings, type Task } from '../domain/types';
import { MAX_LOCAL_BACKUPS, type BackupRecord, type ResetDb } from './db';

/** Repositorio: única puerta de escritura a IndexedDB. La interfaz no toca Dexie directamente. */
export class Repo {
  constructor(readonly db: ResetDb) {}

  // ---------- Capturas ----------

  async addCapture(text: string): Promise<Capture | null> {
    const clean = text.trim();
    if (!clean) return null;
    const now = nowIso();
    const capture: Capture = { id: newId(), text: clean.slice(0, 2000), status: 'pending', taskId: null, createdAt: now, updatedAt: now, processedAt: null };
    await this.db.captures.add(capture);
    return capture;
  }

  /** Convierte una captura en tarea (opcionalmente prioridad del día) en una sola transacción. */
  async captureToTask(captureId: string, opts: { priorityDay?: string } = {}): Promise<{ task: Task; priority: PriorityCheck | null }> {
    return this.db.transaction('rw', this.db.captures, this.db.tasks, async () => {
      const cap = await this.db.captures.get(captureId);
      if (!cap) throw new Error('Captura no encontrada');
      const now = nowIso();
      let task = newTask(cap.text.slice(0, 500), now);
      let priority: PriorityCheck | null = null;
      if (opts.priorityDay) {
        const dayTasks = await this.db.tasks.where('priorityDate').equals(opts.priorityDay).toArray();
        priority = checkAddPriority([...dayTasks, task], task.id, opts.priorityDay);
        if (priority.ok) task = { ...task, priorityDate: opts.priorityDay, priorityOrder: priority.order };
      }
      await this.db.tasks.add(task);
      await this.db.captures.update(captureId, { status: 'processed', taskId: task.id, processedAt: now, updatedAt: now });
      return { task, priority };
    });
  }

  async dismissCapture(captureId: string): Promise<void> {
    const now = nowIso();
    await this.db.captures.update(captureId, { status: 'processed', processedAt: now, updatedAt: now });
  }

  // ---------- Tareas ----------

  async addTask(input: { title: string; nextAction?: string | null; estimatedMinutes?: number | null; dueDate?: string | null }): Promise<Task | null> {
    const title = input.title.trim();
    if (!title) return null;
    const task: Task = {
      ...newTask(title.slice(0, 500), nowIso()),
      nextAction: input.nextAction?.trim() || null,
      estimatedMinutes: input.estimatedMinutes ?? null,
      dueDate: input.dueDate || null,
    };
    await this.db.tasks.add(task);
    return task;
  }

  async updateTask(id: string, patch: Partial<Pick<Task, 'title' | 'nextAction' | 'estimatedMinutes' | 'dueDate'>>): Promise<void> {
    const clean: Partial<Task> = { ...patch, updatedAt: nowIso() };
    if (patch.title !== undefined) {
      const t = patch.title.trim();
      if (!t) throw new Error('El título no puede estar vacío');
      clean.title = t.slice(0, 500);
    }
    if (patch.nextAction !== undefined) clean.nextAction = patch.nextAction?.trim() || null;
    await this.db.tasks.update(id, clean);
  }

  async setDone(id: string, done: boolean): Promise<void> {
    const now = nowIso();
    await this.db.tasks.update(id, { status: done ? 'done' : 'pending', completedAt: done ? now : null, updatedAt: now });
  }

  /** Marca una prioridad del día; el límite de tres se comprueba dentro de la transacción. */
  async addPriority(id: string, day: string): Promise<PriorityCheck> {
    return this.db.transaction('rw', this.db.tasks, async () => {
      const task = await this.db.tasks.get(id);
      const dayTasks = await this.db.tasks.where('priorityDate').equals(day).toArray();
      const check = checkAddPriority(task ? [...dayTasks.filter((t) => t.id !== id), task] : dayTasks, id, day);
      if (check.ok) await this.db.tasks.update(id, { priorityDate: day, priorityOrder: check.order, updatedAt: nowIso() });
      return check;
    });
  }

  async removePriority(id: string): Promise<void> {
    await this.db.tasks.update(id, { priorityDate: null, priorityOrder: null, updatedAt: nowIso() });
  }

  async deleteTask(id: string): Promise<void> {
    await this.db.transaction('rw', this.db.tasks, this.db.captures, async () => {
      await this.db.tasks.delete(id);
      await this.db.captures.filter((c) => c.taskId === id).modify({ taskId: null });
    });
  }

  // ---------- Ajustes ----------

  async getSettings(): Promise<Settings> {
    return (await this.db.settings.get('app')) ?? defaultSettings(nowIso());
  }

  async updateSettings(patch: Partial<Omit<Settings, 'key'>>): Promise<Settings> {
    return this.db.transaction('rw', this.db.settings, async () => {
      const next: Settings = { ...(await this.getSettings()), ...patch, key: 'app', updatedAt: nowIso() };
      await this.db.settings.put(next);
      return next;
    });
  }

  // ---------- Exportación, importación y respaldos ----------

  async snapshot(): Promise<Dataset> {
    const [tasks, captures, settings] = await Promise.all([
      this.db.tasks.toArray(),
      this.db.captures.toArray(),
      this.db.settings.toArray(),
    ]);
    return { tasks, captures, settings };
  }

  /** Genera el archivo de exportación y registra la fecha de la última copia. */
  async exportData(): Promise<ExportFile> {
    const now = nowIso();
    const settings = await this.updateSettings({ lastExportAt: now });
    const data = await this.snapshot();
    return buildExport({ ...data, settings: [settings] }, now);
  }

  async previewImport(file: ExportFile, mode: ImportMode): Promise<ImportPreview> {
    return previewImport(await this.snapshot(), file, mode);
  }

  /**
   * Aplica una importación validada de forma atómica.
   * Antes de escribir guarda un respaldo local de los datos actuales.
   */
  async applyImport(file: ExportFile, mode: ImportMode, reason = 'Antes de importar'): Promise<{ preview: ImportPreview; backup: BackupRecord }> {
    const { db } = this;
    return db.transaction('rw', db.tasks, db.captures, db.settings, db.backups, async () => {
      const current = await this.snapshot();
      const backup = await this.saveBackup(current, reason);
      const preview = previewImport(current, file, mode);
      await Promise.all([db.tasks.clear(), db.captures.clear(), db.settings.clear()]);
      await db.tasks.bulkPut(preview.result.tasks);
      await db.captures.bulkPut(preview.result.captures);
      await db.settings.bulkPut(preview.result.settings);
      return { preview, backup };
    });
  }

  async listBackups(): Promise<BackupRecord[]> {
    return this.db.backups.orderBy('createdAt').reverse().toArray();
  }

  async createBackup(reason: string): Promise<BackupRecord> {
    return this.db.transaction('rw', this.db.tasks, this.db.captures, this.db.settings, this.db.backups, async () =>
      this.saveBackup(await this.snapshot(), reason),
    );
  }

  /** Restaura un respaldo local reemplazando los datos actuales (con respaldo previo). */
  async restoreBackup(id: string): Promise<ImportPreview> {
    const rec = await this.db.backups.get(id);
    if (!rec) throw new Error('Respaldo no encontrado');
    const v = validateImport(rec.payload, nowIso());
    if (!v.ok) throw new Error(`Respaldo dañado: ${v.errors.join(' ')}`);
    const { preview } = await this.applyImport(v.file, 'replace', 'Antes de restaurar un respaldo');
    return preview;
  }

  /** Borra todos los datos locales, respaldos incluidos. La interfaz pide confirmación antes. */
  async deleteAll(): Promise<void> {
    const { db } = this;
    await db.transaction('rw', db.tasks, db.captures, db.settings, db.backups, async () => {
      await Promise.all([db.tasks.clear(), db.captures.clear(), db.settings.clear(), db.backups.clear()]);
    });
  }

  private async saveBackup(data: Dataset, reason: string): Promise<BackupRecord> {
    // createdAt estrictamente creciente para que el orden de respaldos sea estable.
    const last = await this.db.backups.orderBy('createdAt').last();
    let t = Date.now();
    if (last && Date.parse(last.createdAt) >= t) t = Date.parse(last.createdAt) + 1;
    const now = new Date(t).toISOString();
    const rec: BackupRecord = {
      id: newId(),
      createdAt: now,
      reason,
      schemaVersion: SCHEMA_VERSION,
      payload: JSON.stringify(buildExport(data, now)),
    };
    await this.db.backups.add(rec);
    const all = await this.db.backups.orderBy('createdAt').toArray();
    const excess = all.length - MAX_LOCAL_BACKUPS;
    if (excess > 0) await this.db.backups.bulkDelete(all.slice(0, excess).map((b) => b.id));
    return rec;
  }
}

function newTask(title: string, now: string): Task {
  return {
    id: newId(),
    title,
    status: 'pending',
    projectId: null,
    dueDate: null,
    estimatedMinutes: null,
    priorityDate: null,
    priorityOrder: null,
    nextAction: null,
    createdAt: now,
    updatedAt: now,
    completedAt: null,
  };
}
