import { describe, expect, it } from 'vitest';
import { buildExport, previewImport, validateImport } from './backup';
import { SCHEMA_VERSION, defaultSettings, type Dataset, type Task } from './types';

const NOW = '2026-12-17T12:00:00.000Z';
function task(id: string, p: Partial<Task> = {}): Task {
  return {
    id, title: `T ${id}`, status: 'pending', projectId: null, dueDate: null, estimatedMinutes: null,
    priorityDate: null, priorityOrder: null, nextAction: null,
    createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', completedAt: null, ...p,
  };
}
const empty: Dataset = { tasks: [], captures: [], settings: [] };
const json = (d: Dataset, v = SCHEMA_VERSION) => JSON.stringify({ ...buildExport(d, NOW), schemaVersion: v });

describe('validateImport', () => {
  it('rechaza JSON inválido, otra app, versión futura y estructura rota', () => {
    expect(validateImport('{no', NOW)).toMatchObject({ ok: false });
    expect(validateImport(JSON.stringify({ app: 'OTRA' }), NOW)).toMatchObject({ ok: false, errors: ['No es un respaldo de RESET.'] });
    const future = validateImport(json(empty, SCHEMA_VERSION + 1), NOW);
    expect(future.ok).toBe(false);
    if (!future.ok) expect(future.errors[0]).toMatch(/más nueva/);
    const broken = JSON.parse(json({ ...empty, tasks: [task('a')] }));
    broken.data.tasks[0].status = 'quizás';
    expect(validateImport(JSON.stringify(broken), NOW).ok).toBe(false);
  });

  it('rechaza IDs duplicados', () => {
    const r = validateImport(json({ ...empty, tasks: [task('a'), task('a')] }), NOW);
    expect(r).toMatchObject({ ok: false });
  });

  it('acepta un respaldo vacío', () => {
    const r = validateImport(json(empty), NOW);
    expect(r).toMatchObject({ ok: true, warnings: [], migratedFrom: null });
  });

  it('avisa de capturas huérfanas y exceso de prioridades', () => {
    const d: Dataset = {
      tasks: [0, 1, 2, 3].map((i) => task(`p${i}`, { priorityDate: '2026-12-17', priorityOrder: Math.min(i, 2) })),
      captures: [{ id: 'c', text: 'x', status: 'processed', taskId: 'falta', createdAt: NOW, updatedAt: NOW, processedAt: NOW }],
      settings: [],
    };
    const r = validateImport(json(d), NOW);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.warnings).toHaveLength(2);
  });

  it('migra respaldos de la versión 1', () => {
    const v1 = {
      app: 'RESET', format: 1, schemaVersion: 1, exportedAt: NOW,
      data: {
        tasks: [{ id: 'a', title: 'Vieja', done: true, dayPriority: '2026-12-17', createdAt: '2026-12-01T00:00:00.000Z' }],
        captures: [{ id: 'c', text: 'Idea', processed: false, createdAt: '2026-12-01T00:00:00.000Z' }],
        settings: [{ key: 'app', theme: 'dark' }],
      },
    };
    const r = validateImport(JSON.stringify(v1), NOW);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.migratedFrom).toBe(1);
    expect(r.file.schemaVersion).toBe(SCHEMA_VERSION);
    expect(r.file.data.tasks[0]).toMatchObject({ status: 'done', priorityDate: '2026-12-17', priorityOrder: 0, nextAction: null });
    expect(r.file.data.captures[0]).toMatchObject({ status: 'pending', taskId: null });
    expect(r.file.data.settings[0]).toMatchObject({ theme: 'dark', resetMode: false, lastExportAt: null });
  });
});

describe('previewImport', () => {
  const local: Dataset = {
    tasks: [task('a'), task('b', { title: 'B local', updatedAt: '2026-12-10T00:00:00.000Z' }), task('c')],
    captures: [],
    settings: [defaultSettings(NOW)],
  };
  const incoming = buildExport(
    {
      tasks: [task('a'), task('b', { title: 'B viejo' }), task('d')],
      captures: [],
      settings: [{ ...defaultSettings(NOW), theme: 'dark' }],
    },
    NOW,
  );

  it('fusión: añade nuevas, conserva la versión local más reciente y los ajustes del dispositivo', () => {
    const p = previewImport(local, incoming, 'merge');
    expect(p.tasks).toEqual({ added: 1, updated: 0, unchanged: 1, keptLocal: 1, removed: 0 });
    expect(p.result.tasks.map((t) => t.id).sort()).toEqual(['a', 'b', 'c', 'd']);
    expect(p.result.tasks.find((t) => t.id === 'b')?.title).toBe('B local');
    expect(p.settingsChanged).toBe(false);
  });

  it('fusión: la versión importada más reciente gana', () => {
    const newer = buildExport({ ...empty, tasks: [task('b', { title: 'B nuevo', updatedAt: '2026-12-15T00:00:00.000Z' })] }, NOW);
    const p = previewImport(local, newer, 'merge');
    expect(p.tasks.updated).toBe(1);
    expect(p.result.tasks.find((t) => t.id === 'b')?.title).toBe('B nuevo');
  });

  it('reemplazo: el resultado es exactamente el archivo e informa lo eliminado', () => {
    const p = previewImport(local, incoming, 'replace');
    expect(p.tasks).toEqual({ added: 1, updated: 1, unchanged: 1, keptLocal: 0, removed: 1 });
    expect(p.result.tasks.map((t) => t.id).sort()).toEqual(['a', 'b', 'd']);
    expect(p.result.settings[0].theme).toBe('dark');
  });

  it('respeta el máximo de tres prioridades por día al fusionar', () => {
    const day = '2026-12-17';
    const l: Dataset = { ...empty, tasks: [0, 1].map((i) => task(`l${i}`, { priorityDate: day, priorityOrder: i })) };
    const inc = buildExport({ ...empty, tasks: [0, 1].map((i) => task(`i${i}`, { priorityDate: day, priorityOrder: i, createdAt: '2026-12-02T00:00:00.000Z' })) }, NOW);
    const p = previewImport(l, inc, 'merge');
    const pr = p.result.tasks.filter((t) => t.priorityDate === day);
    expect(pr).toHaveLength(3);
    expect(new Set(pr.map((t) => t.priorityOrder))).toEqual(new Set([0, 1, 2]));
  });

  it('desvincula capturas cuya tarea no existe', () => {
    const inc = buildExport({ ...empty, captures: [{ id: 'c', text: 'x', status: 'processed', taskId: 'zz', createdAt: NOW, updatedAt: NOW, processedAt: NOW }] }, NOW);
    expect(previewImport(empty, inc, 'merge').result.captures[0].taskId).toBeNull();
  });
});
