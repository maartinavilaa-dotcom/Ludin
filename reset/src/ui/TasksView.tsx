import { useState, type FormEvent } from 'react';
import type { Task } from '../domain/types';
import { Card, Confirm, Empty, Icon } from './components';
import { useRepo } from './context';
import { priorityMessage, useAnnounce, useToday, type AppData } from './hooks';

export function TasksView(props: { data: AppData }) {
  const [filter, setFilter] = useState<'pending' | 'done'>('pending');
  const tasks = props.data.tasks.filter((t) => t.status === filter);
  const ordered = filter === 'done' ? [...tasks].sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')) : tasks;

  return (
    <div className="page">
      <header className="page-head">
        <h1>Tareas</h1>
      </header>
      <div className="stack">
        <NewTaskForm />
        <Card
          title={filter === 'pending' ? 'Pendientes' : 'Hechas'}
          action={
            <div className="segmented" role="group" aria-label="Filtrar tareas">
              <button type="button" aria-pressed={filter === 'pending'} onClick={() => setFilter('pending')}>
                Pendientes
              </button>
              <button type="button" aria-pressed={filter === 'done'} onClick={() => setFilter('done')}>
                Hechas
              </button>
            </div>
          }
        >
          {ordered.length === 0 ? (
            <Empty>{filter === 'pending' ? 'Nada pendiente.' : 'Aún no hay tareas hechas.'}</Empty>
          ) : (
            <ul className="tlist">
              {ordered.map((t) => (
                <TaskRow key={t.id} task={t} />
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function NewTaskForm() {
  const repo = useRepo();
  const announce = useAnnounce();
  const [title, setTitle] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [minutes, setMinutes] = useState('');
  const [due, setDue] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const m = minutes.trim() ? Math.max(0, Math.round(Number(minutes))) : null;
    const t = await repo.addTask({ title, nextAction, estimatedMinutes: Number.isFinite(m) ? m : null, dueDate: due || null });
    if (t) {
      setTitle('');
      setNextAction('');
      setMinutes('');
      setDue('');
      announce('Tarea creada.');
    }
  };

  return (
    <Card title="Nueva tarea">
      <form className="form" onSubmit={submit}>
        <label>
          Título
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={500} required placeholder="p. ej. Renovar seguro" />
        </label>
        <details>
          <summary>Más detalles (opcional)</summary>
          <div className="form-grid">
            <label>
              Siguiente acción
              <input value={nextAction} onChange={(e) => setNextAction(e.target.value)} maxLength={500} placeholder="Primer paso concreto" />
            </label>
            <label>
              Minutos estimados
              <input type="number" inputMode="numeric" min={0} max={100000} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
            </label>
            <label>
              Fecha límite
              <input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
            </label>
          </div>
        </details>
        <button className="btn primary" type="submit" disabled={!title.trim()}>
          Añadir tarea
        </button>
      </form>
    </Card>
  );
}

function TaskRow(props: { task: Task }) {
  const { task } = props;
  const repo = useRepo();
  const announce = useAnnounce();
  const day = useToday();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isPriority = task.priorityDate === day;
  const done = task.status === 'done';

  const togglePriority = async () => {
    if (isPriority) {
      await repo.removePriority(task.id);
      announce('Quitada de prioridades.');
    } else {
      const r = await repo.addPriority(task.id, day);
      announce(r.ok ? 'Prioridad de hoy.' : priorityMessage(r.reason));
    }
  };

  return (
    <li className={`trow ${done ? 'done' : ''}`}>
      <div className="trow-main">
        <label className="check">
          <input type="checkbox" checked={done} onChange={(e) => repo.setDone(task.id, e.target.checked)} />
          <span>
            <span className="ptitle">{task.title}</span>
            {done && <span className="state"> · hecha</span>}
            <span className="meta">
              {task.nextAction && <span>→ {task.nextAction}</span>}
              {task.estimatedMinutes != null && <span>{task.estimatedMinutes} min</span>}
              {task.dueDate && <span>límite {new Date(`${task.dueDate}T12:00:00`).toLocaleDateString('es', { day: 'numeric', month: 'short' })}</span>}
            </span>
          </span>
        </label>
        <div className="trow-actions">
          {!done && (
            <button
              type="button"
              className={`icon-btn ${isPriority ? 'on' : ''}`}
              aria-pressed={isPriority}
              aria-label={isPriority ? `Quitar «${task.title}» de prioridades de hoy` : `Hacer «${task.title}» prioridad de hoy`}
              title={isPriority ? 'Prioridad de hoy' : 'Hacer prioridad de hoy'}
              onClick={togglePriority}
            >
              <Icon name="star" filled={isPriority} />
            </button>
          )}
          <button type="button" className="btn ghost small" aria-expanded={editing} onClick={() => setEditing((v) => !v)}>
            Editar
          </button>
        </div>
      </div>
      {editing && <EditTask task={task} onDone={() => setEditing(false)} onDelete={() => setConfirmDelete(true)} />}
      <Confirm
        open={confirmDelete}
        title="¿Borrar tarea?"
        confirmLabel="Borrar"
        danger
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          setConfirmDelete(false);
          await repo.deleteTask(task.id);
          announce('Tarea borrada.');
        }}
      >
        <p>«{task.title}» se borrará de este dispositivo. Si tienes un respaldo exportado, podrás recuperarla desde allí.</p>
      </Confirm>
    </li>
  );
}

function EditTask(props: { task: Task; onDone: () => void; onDelete: () => void }) {
  const repo = useRepo();
  const announce = useAnnounce();
  const t = props.task;
  const [title, setTitle] = useState(t.title);
  const [nextAction, setNextAction] = useState(t.nextAction ?? '');
  const [minutes, setMinutes] = useState(t.estimatedMinutes?.toString() ?? '');
  const [due, setDue] = useState(t.dueDate ?? '');

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const m = minutes.trim() ? Math.max(0, Math.round(Number(minutes))) : null;
    await repo.updateTask(t.id, { title, nextAction, estimatedMinutes: Number.isFinite(m) ? m : null, dueDate: due || null });
    announce('Cambios guardados.');
    props.onDone();
  };

  return (
    <form className="form edit" onSubmit={save}>
      <div className="form-grid">
        <label>
          Título
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={500} required />
        </label>
        <label>
          Siguiente acción
          <input value={nextAction} onChange={(e) => setNextAction(e.target.value)} maxLength={500} />
        </label>
        <label>
          Minutos estimados
          <input type="number" inputMode="numeric" min={0} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
        </label>
        <label>
          Fecha límite
          <input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </label>
      </div>
      <div className="row">
        <button className="btn primary" type="submit">
          Guardar
        </button>
        <button className="btn ghost" type="button" onClick={props.onDone}>
          Cancelar
        </button>
        <button className="btn danger-ghost push" type="button" onClick={props.onDelete}>
          <Icon name="x" /> Borrar
        </button>
      </div>
    </form>
  );
}
