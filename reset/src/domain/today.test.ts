import { describe, expect, it } from 'vitest';
import { checkAddPriority, dayKey, needsBackupReminder, nextActionFor, prioritiesFor } from './today';
import { defaultSettings, type Task } from './types';

const DAY = '2026-12-17';
let n = 0;
function task(p: Partial<Task> = {}): Task {
  n++;
  return {
    id: `t${n}`, title: `Tarea ${n}`, status: 'pending', projectId: null, dueDate: null, estimatedMinutes: null,
    priorityDate: null, priorityOrder: null, nextAction: null,
    createdAt: `2026-12-01T00:00:${String(n).padStart(2, '0')}.000Z`, updatedAt: '2026-12-01T00:00:00.000Z', completedAt: null, ...p,
  };
}

describe('dayKey', () => {
  it('usa la fecha local, no UTC', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(dayKey(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31');
  });
});

describe('prioridades del día', () => {
  it('lista vacía sin tareas', () => {
    expect(prioritiesFor([], DAY)).toEqual([]);
    expect(checkAddPriority([], 'x', DAY)).toEqual({ ok: false, reason: 'missing' });
  });

  it('permite hasta tres y rechaza la cuarta', () => {
    const ts = [task(), task(), task(), task()];
    const out: Task[] = [...ts];
    for (let i = 0; i < 3; i++) {
      const c = checkAddPriority(out, out[i].id, DAY);
      expect(c).toEqual({ ok: true, order: i });
      out[i] = { ...out[i], priorityDate: DAY, priorityOrder: i };
    }
    expect(checkAddPriority(out, out[3].id, DAY)).toEqual({ ok: false, reason: 'limit' });
  });

  it('las prioridades completadas siguen ocupando lugar; quitar una libera su hueco', () => {
    const a = task({ priorityDate: DAY, priorityOrder: 0, status: 'done' });
    const b = task({ priorityDate: DAY, priorityOrder: 1 });
    const c = task({ priorityDate: DAY, priorityOrder: 2 });
    const d = task();
    expect(checkAddPriority([a, b, c, d], d.id, DAY)).toEqual({ ok: false, reason: 'limit' });
    const b2 = { ...b, priorityDate: null, priorityOrder: null };
    expect(checkAddPriority([a, b2, c, d], d.id, DAY)).toEqual({ ok: true, order: 1 });
  });

  it('las prioridades de otro día no cuentan', () => {
    const old = [task({ priorityDate: '2026-12-16', priorityOrder: 0 }), task({ priorityDate: '2026-12-16', priorityOrder: 1 }), task({ priorityDate: '2026-12-16', priorityOrder: 2 })];
    const d = task();
    expect(checkAddPriority([...old, d], d.id, DAY)).toEqual({ ok: true, order: 0 });
  });

  it('no permite marcar tareas hechas ni repetir', () => {
    const done = task({ status: 'done' });
    const p = task({ priorityDate: DAY, priorityOrder: 0 });
    expect(checkAddPriority([done], done.id, DAY)).toEqual({ ok: false, reason: 'done' });
    expect(checkAddPriority([p], p.id, DAY)).toEqual({ ok: false, reason: 'already' });
  });

  it('ordena por priorityOrder', () => {
    const a = task({ priorityDate: DAY, priorityOrder: 2 });
    const b = task({ priorityDate: DAY, priorityOrder: 0 });
    expect(prioritiesFor([a, b], DAY).map((t) => t.id)).toEqual([b.id, a.id]);
  });
});

describe('siguiente acción', () => {
  it('null sin tareas', () => {
    expect(nextActionFor([], DAY)).toBeNull();
  });
  it('primera prioridad pendiente; usa título si no hay siguiente acción', () => {
    const a = task({ priorityDate: DAY, priorityOrder: 0, status: 'done', nextAction: 'x' });
    const b = task({ priorityDate: DAY, priorityOrder: 1, title: 'Llamar al banco' });
    expect(nextActionFor([a, b], DAY)).toMatchObject({ task: { id: b.id }, text: 'Llamar al banco', source: 'priority' });
    const b2 = { ...b, nextAction: '  Buscar número  ' };
    expect(nextActionFor([a, b2], DAY)?.text).toBe('Buscar número');
  });
  it('sin prioridades pendientes, usa la tarea más antigua con siguiente acción', () => {
    const a = task({ title: 'Sin acción' });
    const b = task({ nextAction: 'Abrir el correo' });
    const c = task({ nextAction: 'Otra' });
    expect(nextActionFor([c, a, b], DAY)).toMatchObject({ task: { id: b.id }, source: 'task' });
    expect(nextActionFor([a], DAY)).toBeNull();
    expect(nextActionFor([task({ nextAction: '   ' })], DAY)).toBeNull();
  });
});

describe('recordatorio de copia', () => {
  const now = new Date('2026-12-17T12:00:00Z');
  it('no aparece sin datos', () => {
    expect(needsBackupReminder(undefined, false, now)).toBe(false);
  });
  it('aparece si nunca se exportó o hace más de 7 días', () => {
    const s = defaultSettings('2026-12-01T00:00:00Z');
    expect(needsBackupReminder(s, true, now)).toBe(true);
    expect(needsBackupReminder({ ...s, lastExportAt: '2026-12-09T11:00:00Z' }, true, now)).toBe(true);
    expect(needsBackupReminder({ ...s, lastExportAt: '2026-12-11T12:00:00Z' }, true, now)).toBe(false);
  });
});
