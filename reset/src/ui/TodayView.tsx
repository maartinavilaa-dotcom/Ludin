import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { needsBackupReminder, nextActionFor, prioritiesFor } from '../domain/today';
import { MAX_DAILY_PRIORITIES, type Task } from '../domain/types';
import { Card, Dialog, Empty, Icon } from './components';
import { useRepo } from './context';
import { priorityMessage, useAnnounce, useToday, type AppData } from './hooks';

export function TodayView(props: { data: AppData; resetMode: boolean; onToggleReset: () => void }) {
  const { data, resetMode } = props;
  const day = useToday();
  const priorities = useMemo(() => prioritiesFor(data.tasks, day), [data.tasks, day]);
  const next = useMemo(() => nextActionFor(data.tasks, day), [data.tasks, day]);
  const hasData = data.tasks.length > 0 || data.captures.length > 0;
  const showReminder = !resetMode && needsBackupReminder(data.settings, hasData, new Date());
  const rawDate = new Date(`${day}T12:00:00`).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
  const dateLabel = rawDate.charAt(0).toUpperCase() + rawDate.slice(1);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">{dateLabel}</p>
          <h1>{resetMode ? 'Solo lo esencial' : 'Hoy'}</h1>
        </div>
        <button
          type="button"
          className={`btn ${resetMode ? 'primary' : 'soft'} reset-toggle`}
          aria-pressed={resetMode}
          onClick={props.onToggleReset}
        >
          <Icon name="focus" />
          {resetMode ? 'Salir de RESET MODE' : 'RESET MODE'}
        </button>
      </header>

      <div className="bento">
        <NextActionCard next={next} />
        <PrioritiesCard priorities={priorities} tasks={data.tasks} day={day} />
        {!resetMode && <CaptureCard data={data} day={day} />}
        <Card title="Próxima obligación" className="mini" tag="Próximamente">
          <Empty>Sin compromisos registrados.</Empty>
        </Card>
        <Card title="Dinero disponible" className="mini" tag="Próximamente">
          <Empty>Sin datos todavía. Aparecerá cuando registres cuentas.</Empty>
        </Card>
        <Card title="Descanso" className="mini" tag="Próximamente">
          <Empty>Sin registros de sueño todavía.</Empty>
        </Card>
      </div>

      {showReminder && (
        <p className="reminder">
          Tus datos solo están en este navegador. <a href="#/ajustes">Descarga una copia</a> de vez en cuando.
        </p>
      )}
    </div>
  );
}

function NextActionCard(props: { next: ReturnType<typeof nextActionFor> }) {
  const repo = useRepo();
  const announce = useAnnounce();
  const { next } = props;
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!next) return;
    await repo.updateTask(next.task.id, { nextAction: value });
    setEditing(false);
    announce('Siguiente acción guardada.');
  };

  return (
    <Card title="Siguiente acción" className="hero">
      {next ? (
        editing ? (
          <form className="row" onSubmit={save}>
            <label className="sr-only" htmlFor="next-action-input">
              Siguiente acción para {next.task.title}
            </label>
            <input
              id="next-action-input"
              autoFocus
              value={value}
              maxLength={500}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Paso concreto, p. ej. «Abrir el correo»"
            />
            <button className="btn primary" type="submit">
              Guardar
            </button>
            <button className="btn ghost" type="button" onClick={() => setEditing(false)}>
              Cancelar
            </button>
          </form>
        ) : (
          <>
            <p className="next-text" data-testid="next-action">
              {next.text}
            </p>
            {next.text !== next.task.title && <p className="muted">Tarea: {next.task.title}</p>}
            <div className="row">
              <button
                className="btn primary"
                type="button"
                onClick={async () => {
                  await repo.setDone(next.task.id, true);
                  announce(`«${next.task.title}» hecha.`);
                }}
              >
                <Icon name="check" /> Hecha
              </button>
              <button
                className="btn soft"
                type="button"
                onClick={() => {
                  setValue(next.task.nextAction ?? '');
                  setEditing(true);
                }}
              >
                {next.task.nextAction ? 'Cambiar paso' : 'Definir paso'}
              </button>
            </div>
          </>
        )
      ) : (
        <Empty>Elige una prioridad para hoy y aparecerá aquí su siguiente paso.</Empty>
      )}
    </Card>
  );
}

function PrioritiesCard(props: { priorities: Task[]; tasks: Task[]; day: string }) {
  const repo = useRepo();
  const announce = useAnnounce();
  const [picking, setPicking] = useState(false);
  const { priorities, day } = props;
  const candidates = props.tasks.filter((t) => t.status === 'pending' && t.priorityDate !== day);
  const full = priorities.length >= MAX_DAILY_PRIORITIES;

  const pick = async (id: string) => {
    const r = await repo.addPriority(id, day);
    announce(r.ok ? 'Prioridad añadida.' : priorityMessage(r.reason));
    setPicking(false);
  };

  return (
    <Card
      title="Prioridades de hoy"
      className="priorities"
      action={
        <span className="count" aria-label={`${priorities.length} de ${MAX_DAILY_PRIORITIES} prioridades`}>
          {priorities.length}/{MAX_DAILY_PRIORITIES}
        </span>
      }
    >
      {priorities.length === 0 ? (
        <Empty>Hasta tres cosas que importan hoy. Menos también vale.</Empty>
      ) : (
        <ol className="plist">
          {priorities.map((t) => (
            <li key={t.id} className={t.status === 'done' ? 'done' : ''}>
              <label className="check">
                <input
                  type="checkbox"
                  checked={t.status === 'done'}
                  onChange={(e) => repo.setDone(t.id, e.target.checked)}
                />
                <span>
                  <span className="ptitle">{t.title}</span>
                  {t.status === 'done' && <span className="state"> · hecha</span>}
                  {t.nextAction && t.status !== 'done' && <span className="sub">→ {t.nextAction}</span>}
                </span>
              </label>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Quitar «${t.title}» de prioridades`}
                onClick={() => repo.removePriority(t.id)}
              >
                <Icon name="x" />
              </button>
            </li>
          ))}
        </ol>
      )}
      {!full && (
        <button type="button" className="btn soft" onClick={() => setPicking(true)}>
          Elegir prioridad
        </button>
      )}
      <Dialog
        open={picking}
        title="Elegir prioridad"
        onClose={() => setPicking(false)}
        actions={
          <button type="button" className="btn ghost" onClick={() => setPicking(false)}>
            Cerrar
          </button>
        }
      >
        {candidates.length === 0 ? (
          <Empty>No hay tareas pendientes. Usa la captura rápida o la pestaña Tareas.</Empty>
        ) : (
          <ul className="picklist">
            {candidates.map((t) => (
              <li key={t.id}>
                <button type="button" className="pick" onClick={() => pick(t.id)}>
                  {t.title}
                  {t.nextAction && <span className="sub">→ {t.nextAction}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Dialog>
    </Card>
  );
}

function CaptureCard(props: { data: AppData; day: string }) {
  const repo = useRepo();
  const announce = useAnnounce();
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const pending = props.data.captures.filter((c) => c.status === 'pending');

  // Atajo «/» para enfocar la captura.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !el.closest('input, textarea, select, [contenteditable]')) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const c = await repo.addCapture(text);
    if (c) {
      setText('');
      announce('Capturado.');
    }
  };

  return (
    <Card title="Captura rápida" className="capture">
      <form className="row" onSubmit={submit}>
        <label className="sr-only" htmlFor="capture-input">
          Capturar idea o tarea
        </label>
        <input
          id="capture-input"
          ref={inputRef}
          value={text}
          maxLength={2000}
          autoComplete="off"
          enterKeyHint="done"
          onChange={(e) => setText(e.target.value)}
          placeholder="¿Qué tienes en mente?  ( / )"
        />
        <button className="btn primary" type="submit" disabled={!text.trim()}>
          Guardar
        </button>
      </form>
      {pending.length > 0 && (
        <>
          <p className="muted small">Bandeja · {pending.length} sin procesar</p>
          <ul className="inbox">
            {pending.map((c) => (
              <li key={c.id}>
                <span className="itext">{c.text}</span>
                <span className="iactions">
                  <button
                    type="button"
                    className="chip"
                    aria-label={`«${c.text}»: hacer prioridad de hoy`}
                    onClick={async () => {
                      const r = await repo.captureToTask(c.id, { priorityDay: props.day });
                      const p = r.priority;
                      announce(!p || p.ok ? 'Ahora es prioridad de hoy.' : `Guardada como tarea. ${priorityMessage(p.reason)}`);
                    }}
                  >
                    <Icon name="star" /> Prioridad
                  </button>
                  <button
                    type="button"
                    className="chip"
                    aria-label={`«${c.text}»: guardar como tarea`}
                    onClick={async () => {
                      await repo.captureToTask(c.id);
                      announce('Guardada como tarea.');
                    }}
                  >
                    Tarea
                  </button>
                  <button
                    type="button"
                    className="chip ghost"
                    aria-label={`«${c.text}»: archivar`}
                    onClick={async () => {
                      await repo.dismissCapture(c.id);
                      announce('Archivada.');
                    }}
                  >
                    Archivar
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
