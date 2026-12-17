import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { validateImport } from '../domain/backup';
import { SCHEMA_VERSION } from '../domain/types';
import { LATEST_DB_VERSION, ResetDb, defineV1 } from './db';
import { Repo } from './repo';

const DAY = '2026-12-17';
let counter = 0;
const opened: Dexie[] = [];
function freshName() {
  return `test-${Date.now()}-${counter++}`;
}
function open(name: string) {
  const db = new ResetDb(name);
  opened.push(db);
  return { db, repo: new Repo(db) };
}
afterEach(async () => {
  for (const d of opened.splice(0)) d.close();
});

describe('esquema', () => {
  it('la versión de IndexedDB coincide con SCHEMA_VERSION', async () => {
    const { db } = open(freshName());
    await db.open();
    expect(db.verno).toBe(LATEST_DB_VERSION);
    expect(LATEST_DB_VERSION).toBe(SCHEMA_VERSION);
  });
});

describe('persistencia', () => {
  it('captura → tarea prioritaria sobrevive al cierre y reapertura de la base', async () => {
    const name = freshName();
    const a = open(name);
    const cap = await a.repo.addCapture('  Pagar alquiler  ');
    expect(cap?.text).toBe('Pagar alquiler');
    const { task, priority } = await a.repo.captureToTask(cap!.id, { priorityDay: DAY });
    expect(priority).toEqual({ ok: true, order: 0 });
    await a.repo.updateTask(task.id, { nextAction: 'Abrir la app del banco' });
    await a.repo.updateSettings({ resetMode: true, theme: 'dark' });
    a.db.close();

    const b = open(name);
    const tasks = await b.db.tasks.toArray();
    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({ title: 'Pagar alquiler', priorityDate: DAY, nextAction: 'Abrir la app del banco' });
    expect(await b.db.captures.get(cap!.id)).toMatchObject({ status: 'processed', taskId: task.id });
    expect(await b.repo.getSettings()).toMatchObject({ resetMode: true, theme: 'dark' });
  });

  it('ignora capturas vacías', async () => {
    const { repo, db } = open(freshName());
    expect(await repo.addCapture('   ')).toBeNull();
    expect(await db.captures.count()).toBe(0);
  });

  it('el límite de tres prioridades se aplica en la base de datos', async () => {
    const { repo } = open(freshName());
    const ts = [];
    for (let i = 0; i < 4; i++) ts.push((await repo.addTask({ title: `T${i}` }))!);
    for (let i = 0; i < 3; i++) expect((await repo.addPriority(ts[i].id, DAY)).ok).toBe(true);
    expect(await repo.addPriority(ts[3].id, DAY)).toEqual({ ok: false, reason: 'limit' });
    const cap = await repo.addCapture('Cuarta');
    const r = await repo.captureToTask(cap!.id, { priorityDay: DAY });
    expect(r.priority).toEqual({ ok: false, reason: 'limit' });
    expect(r.task.priorityDate).toBeNull();
    await repo.removePriority(ts[1].id);
    expect(await repo.addPriority(ts[3].id, DAY)).toEqual({ ok: true, order: 1 });
  });

  it('borrar una tarea desvincula sus capturas', async () => {
    const { repo, db } = open(freshName());
    const cap = await repo.addCapture('x');
    const { task } = await repo.captureToTask(cap!.id);
    await repo.deleteTask(task.id);
    expect(await db.tasks.count()).toBe(0);
    expect((await db.captures.get(cap!.id))?.taskId).toBeNull();
  });
});

describe('migración v1 → v2', () => {
  it('conserva y normaliza los datos y guarda un respaldo previo', async () => {
    const name = freshName();
    const v1 = new Dexie(name);
    defineV1(v1);
    await v1.table('tasks').bulkAdd([
      { id: 'a', title: 'Hecha', done: true, createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-02T00:00:00.000Z' },
      { id: 'b', title: 'Prioridad', done: false, dayPriority: DAY, nextAction: 'Empezar', createdAt: '2026-12-03T00:00:00.000Z' },
    ]);
    await v1.table('captures').add({ id: 'c', text: 'Idea', processed: false, createdAt: '2026-12-04T00:00:00.000Z' });
    await v1.table('settings').put({ key: 'app', theme: 'light', resetMode: true });
    v1.close();

    const { db, repo } = open(name);
    await db.open();
    expect(db.verno).toBe(2);
    const a = await db.tasks.get('a');
    const b = await db.tasks.get('b');
    expect(a).toMatchObject({ status: 'done', completedAt: '2026-12-02T00:00:00.000Z', priorityDate: null });
    expect(b).toMatchObject({ status: 'pending', priorityDate: DAY, priorityOrder: 0, nextAction: 'Empezar', updatedAt: '2026-12-03T00:00:00.000Z' });
    expect(await db.captures.get('c')).toMatchObject({ status: 'pending', taskId: null });
    expect(await repo.getSettings()).toMatchObject({ theme: 'light', resetMode: true, lastExportAt: null });
    // Índice nuevo utilizable.
    expect(await db.tasks.where('priorityDate').equals(DAY).count()).toBe(1);

    const backups = await repo.listBackups();
    expect(backups).toHaveLength(1);
    expect(backups[0].schemaVersion).toBe(1);
    // El respaldo previo es restaurable (se migra al validar).
    await db.tasks.clear();
    await repo.restoreBackup(backups[0].id);
    expect(await db.tasks.count()).toBe(2);
    expect(await db.tasks.get('b')).toMatchObject({ priorityDate: DAY });
  });

  it('una base vacía migra sin crear respaldo', async () => {
    const name = freshName();
    const v1 = new Dexie(name);
    defineV1(v1);
    await v1.open();
    v1.close();
    const { db, repo } = open(name);
    await db.open();
    expect(await repo.listBackups()).toHaveLength(0);
  });
});

describe('exportar, importar y restaurar', () => {
  it('ida y vuelta: exportar, borrar todo, importar recupera los mismos datos', async () => {
    const { repo, db } = open(freshName());
    const t = await repo.addTask({ title: 'Renovar seguro', nextAction: 'Buscar póliza', estimatedMinutes: 15, dueDate: '2026-12-20' });
    await repo.addPriority(t!.id, DAY);
    await repo.addCapture('Comprar pilas');
    const file = await repo.exportData();
    expect(file.schemaVersion).toBe(SCHEMA_VERSION);
    expect(file.data.settings[0].lastExportAt).toBe(file.exportedAt);
    const text = JSON.stringify(file);
    const before = await repo.snapshot();

    await repo.deleteAll();
    expect(await db.tasks.count()).toBe(0);
    expect(await repo.listBackups()).toHaveLength(0);

    const v = validateImport(text, new Date().toISOString());
    expect(v.ok).toBe(true);
    if (!v.ok) return;
    const preview = await repo.previewImport(v.file, 'merge');
    expect(preview.tasks.added).toBe(1);
    expect(preview.captures.added).toBe(1);
    expect(await db.tasks.count()).toBe(0); // la vista previa no escribe
    await repo.applyImport(v.file, 'merge');
    const after = await repo.snapshot();
    expect(after.tasks).toEqual(before.tasks);
    expect(after.captures).toEqual(before.captures);
  });

  it('importar crea un respaldo previo que permite deshacer', async () => {
    const { repo, db } = open(freshName());
    await repo.addTask({ title: 'Local' });
    const v = validateImport(JSON.stringify({ app: 'RESET', format: 1, schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), data: { tasks: [], captures: [], settings: [] } }), new Date().toISOString());
    if (!v.ok) throw new Error('inválido');
    const { backup, preview } = await repo.applyImport(v.file, 'replace');
    expect(preview.tasks.removed).toBe(1);
    expect(await db.tasks.count()).toBe(0);
    await repo.restoreBackup(backup.id);
    expect((await db.tasks.toArray()).map((t) => t.title)).toEqual(['Local']);
    // Restaurar también deja respaldo de lo que había.
    expect((await repo.listBackups()).length).toBe(2);
  });

  it('una importación que falla a mitad no deja datos a medias', async () => {
    const { repo, db } = open(freshName());
    await repo.addTask({ title: 'Original' });
    const bad = { app: 'RESET', format: 1, schemaVersion: SCHEMA_VERSION, exportedAt: '', data: { tasks: [{ id: undefined }], captures: [], settings: [] } } as never;
    await expect(repo.applyImport(bad, 'replace')).rejects.toBeTruthy();
    expect((await db.tasks.toArray()).map((t) => t.title)).toEqual(['Original']);
    expect(await repo.listBackups()).toHaveLength(0);
  });

  it('conserva como máximo 10 respaldos locales', async () => {
    const { repo } = open(freshName());
    for (let i = 0; i < 12; i++) await repo.createBackup(`r${i}`);
    const list = await repo.listBackups();
    expect(list).toHaveLength(10);
    expect(list[0].reason).toBe('r11');
  });
});
