import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { exportFileName, validateImport, type ExportFile, type ImportMode, type ImportPreview, type TableDiff } from '../domain/backup';
import { SCHEMA_VERSION, type ThemePreference } from '../domain/types';
import type { BackupRecord } from '../data/db';
import { Card, Confirm, Empty } from './components';
import { useRepo } from './context';
import { formatDateTime, useAnnounce, type AppData } from './hooks';

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SettingsView(props: { data: AppData; onToggleReset: () => void }) {
  const repo = useRepo();
  const { settings } = props.data;
  return (
    <div className="page">
      <header className="page-head">
        <h1>Ajustes</h1>
      </header>
      <div className="stack">
        <Card title="Apariencia">
          <fieldset className="radios">
            <legend className="sr-only">Tema</legend>
            {(
              [
                ['system', 'Sistema'],
                ['light', 'Claro'],
                ['dark', 'Oscuro'],
              ] as [ThemePreference, string][]
            ).map(([v, label]) => (
              <label key={v} className="radio">
                <input type="radio" name="theme" value={v} checked={settings.theme === v} onChange={() => repo.updateSettings({ theme: v })} />
                {label}
              </label>
            ))}
          </fieldset>
          <label className="switch">
            <input type="checkbox" role="switch" checked={settings.resetMode} onChange={props.onToggleReset} />
            <span>
              RESET MODE <span className="muted small">— reduce Hoy a lo esencial. Se desactiva con el mismo botón.</span>
            </span>
          </label>
        </Card>
        <DataCard lastExportAt={settings.lastExportAt} />
        <BackupsCard />
        <StorageCard />
        <DangerCard />
        <p className="muted small about">
          RESET · F1 · esquema v{SCHEMA_VERSION}. Los datos se guardan solo en este navegador; no se envían a ningún servidor.
        </p>
      </div>
    </div>
  );
}

function DataCard(props: { lastExportAt: string | null }) {
  const repo = useRepo();
  const announce = useAnnounce();
  const fileRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, setPending] = useState<{ file: ExportFile; name: string; warnings: string[] } | null>(null);
  const [mode, setMode] = useState<ImportMode>('merge');
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!pending) return setPreview(null);
    let live = true;
    repo.previewImport(pending.file, mode).then((p) => live && setPreview(p));
    return () => {
      live = false;
    };
  }, [pending, mode, repo]);

  const doExport = async () => {
    const file = await repo.exportData();
    download(exportFileName(new Date()), JSON.stringify(file, null, 2));
    announce('Copia descargada.');
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    setErrors([]);
    setPending(null);
    if (!f) return;
    const r = validateImport(await f.text(), new Date().toISOString());
    if (!r.ok) {
      setErrors(r.errors);
      announce('El archivo no se puede importar.');
      return;
    }
    setMode('merge');
    setPending({ file: r.file, name: f.name, warnings: r.warnings });
  };

  const apply = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      await repo.applyImport(pending.file, mode);
      setPending(null);
      announce('Importación completada. Se guardó un respaldo de los datos anteriores.');
    } catch (err) {
      setErrors([`No se pudo importar: ${(err as Error).message}. Tus datos no cambiaron.`]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title="Copia de seguridad">
      <p className="muted">Última copia descargada: {formatDateTime(props.lastExportAt)}</p>
      <div className="row">
        <button type="button" className="btn primary" onClick={doExport}>
          Exportar JSON
        </button>
        <button type="button" className="btn soft" onClick={() => fileRef.current?.click()}>
          Importar JSON…
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-label="Archivo de respaldo" onChange={onFile} data-testid="import-file" />
      </div>
      {errors.length > 0 && (
        <div className="alert" role="alert">
          <strong>No se importó nada.</strong>
          <ul>
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}
      <Confirm
        open={!!pending}
        title="Vista previa de importación"
        confirmLabel={mode === 'replace' ? 'Reemplazar datos' : 'Importar'}
        danger={mode === 'replace'}
        disabled={busy || !preview}
        onCancel={() => setPending(null)}
        onConfirm={apply}
      >
        {pending && (
          <>
            <p className="muted small">
              {pending.name} · exportado {formatDateTime(pending.file.exportedAt)}
            </p>
            <fieldset className="radios">
              <legend>Cómo importar</legend>
              <label className="radio">
                <input type="radio" name="mode" checked={mode === 'merge'} onChange={() => setMode('merge')} />
                Fusionar <span className="muted small">— añade lo nuevo; en conflictos gana la versión más reciente</span>
              </label>
              <label className="radio">
                <input type="radio" name="mode" checked={mode === 'replace'} onChange={() => setMode('replace')} />
                Reemplazar <span className="muted small">— los datos quedan exactamente como en el archivo</span>
              </label>
            </fieldset>
            {preview && (
              <table className="diff" data-testid="import-preview">
                <thead>
                  <tr>
                    <th scope="col"></th>
                    <th scope="col">Nuevas</th>
                    <th scope="col">Actualizadas</th>
                    <th scope="col">Iguales</th>
                    <th scope="col">Se mantiene local</th>
                    <th scope="col">Se eliminan</th>
                  </tr>
                </thead>
                <tbody>
                  <DiffRow label="Tareas" d={preview.tasks} />
                  <DiffRow label="Capturas" d={preview.captures} />
                </tbody>
              </table>
            )}
            {pending.warnings.length > 0 && (
              <ul className="warnings">
                {pending.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}
            <p className="small">Antes de escribir se guarda un respaldo local de tus datos actuales para poder deshacer.</p>
          </>
        )}
      </Confirm>
    </Card>
  );
}

function DiffRow(props: { label: string; d: TableDiff }) {
  const { d } = props;
  return (
    <tr>
      <th scope="row">{props.label}</th>
      <td>{d.added}</td>
      <td>{d.updated}</td>
      <td>{d.unchanged}</td>
      <td>{d.keptLocal}</td>
      <td>{d.removed}</td>
    </tr>
  );
}

function BackupsCard() {
  const repo = useRepo();
  const announce = useAnnounce();
  const backups = useLiveQuery(() => repo.listBackups(), [repo]) ?? [];
  const [restoring, setRestoring] = useState<BackupRecord | null>(null);

  return (
    <Card title="Respaldos locales">
      <p className="muted small">Se crean automáticamente antes de importar, restaurar o migrar. Se guardan los últimos 10 en este navegador; para proteger tus datos, descarga también una copia.</p>
      {backups.length === 0 ? (
        <Empty>Aún no hay respaldos locales.</Empty>
      ) : (
        <ul className="blist">
          {backups.map((b) => (
            <li key={b.id}>
              <span>
                <strong>{formatDateTime(b.createdAt)}</strong>
                <span className="sub">{b.reason}</span>
              </span>
              <span className="row">
                <button type="button" className="btn ghost small" onClick={() => download(`reset-respaldo-local-${b.createdAt.slice(0, 10)}.json`, b.payload)}>
                  Descargar
                </button>
                <button type="button" className="btn soft small" onClick={() => setRestoring(b)}>
                  Restaurar
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <Confirm
        open={!!restoring}
        title="¿Restaurar respaldo?"
        confirmLabel="Restaurar"
        danger
        onCancel={() => setRestoring(null)}
        onConfirm={async () => {
          const b = restoring!;
          setRestoring(null);
          try {
            await repo.restoreBackup(b.id);
            announce('Respaldo restaurado. Lo anterior quedó guardado como respaldo.');
          } catch (err) {
            announce((err as Error).message);
          }
        }}
      >
        <p>Tus datos actuales se sustituirán por los del {restoring && formatDateTime(restoring.createdAt)}. Antes se guardará un respaldo de lo que hay ahora.</p>
      </Confirm>
    </Card>
  );
}

function StorageCard() {
  const announce = useAnnounce();
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [usage, setUsage] = useState<string>('');
  const supported = typeof navigator !== 'undefined' && !!navigator.storage?.persisted;

  useEffect(() => {
    if (!supported) return;
    navigator.storage.persisted().then(setPersisted);
    navigator.storage.estimate?.().then((e) => e.usage != null && setUsage(`${(e.usage / 1024).toFixed(0)} KB en uso`));
  }, [supported]);

  return (
    <Card title="Almacenamiento">
      {!supported ? (
        <p className="muted">Este navegador no informa sobre el almacenamiento persistente. Exporta copias con regularidad.</p>
      ) : (
        <>
          <p>
            {persisted ? 'Persistente: el navegador no debería borrar los datos por falta de espacio.' : 'No persistente: el navegador podría borrar los datos si necesita espacio.'}
            {usage && <span className="muted small"> · {usage}</span>}
          </p>
          {!persisted && (
            <button
              type="button"
              className="btn soft"
              onClick={async () => {
                const ok = await navigator.storage.persist();
                setPersisted(ok);
                announce(ok ? 'Almacenamiento persistente concedido.' : 'El navegador no lo concedió. Exporta copias con regularidad.');
              }}
            >
              Pedir almacenamiento persistente
            </button>
          )}
        </>
      )}
    </Card>
  );
}

function DangerCard() {
  const repo = useRepo();
  const announce = useAnnounce();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  return (
    <Card title="Borrar datos" className="danger-zone">
      <p className="muted">Elimina tareas, capturas, ajustes y respaldos locales de este navegador. Exporta antes una copia si quieres conservarlos.</p>
      <button type="button" className="btn danger-ghost" onClick={() => setOpen(true)}>
        Borrar todos los datos…
      </button>
      <Confirm
        open={open}
        title="¿Borrar todos los datos?"
        confirmLabel="Borrar todo"
        danger
        disabled={typed.trim().toUpperCase() !== 'BORRAR'}
        onCancel={() => {
          setOpen(false);
          setTyped('');
        }}
        onConfirm={async () => {
          setOpen(false);
          setTyped('');
          await repo.deleteAll();
          announce('Datos borrados.');
        }}
      >
        <p>Esta acción no se puede deshacer desde la app.</p>
        <label>
          Escribe BORRAR para confirmar
          <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
        </label>
      </Confirm>
    </Card>
  );
}
