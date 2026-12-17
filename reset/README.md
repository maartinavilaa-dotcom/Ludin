# RESET — Personal Life OS (F1)

Aplicación web instalable (PWA) en React + TypeScript. Los datos se guardan solo en el navegador (IndexedDB mediante Dexie); no hay servidor ni analítica.

Incluye en F1: pantalla **Hoy** (siguiente acción, hasta tres prioridades, captura rápida y estados vacíos para obligaciones, dinero y descanso), **Tareas**, **Ajustes** (tema claro/oscuro/sistema, RESET MODE, exportar/importar JSON con vista previa, respaldos locales, almacenamiento persistente y borrado confirmado) y **RESET MODE**.

Documentación del proyecto en [`docs/`](docs/): Project Master, Backlog (con los resultados de F1), Auditoría de Notion. Notion no se modifica.

## Requisitos

Node.js 20 o superior.

## Iniciar

```bash
cd reset
npm install
npm run dev        # desarrollo: http://localhost:5173
```

Para probar desde el iPhone en la misma red: `npm run dev -- --host` y abrir la IP que muestra Vite. La instalación como app y el service worker necesitan HTTPS (o localhost), así que para instalarla hay que publicar `dist/` en un origen HTTPS.

## Compilar y servir la versión de producción

```bash
npm run build      # genera dist/ (rutas relativas: sirve desde cualquier subcarpeta)
npm run preview    # http://localhost:4173
```

## Publicación en GitHub Pages

La app publicada vive en `reset/app/` de la rama `main` y se sirve en
**https://maartinavilaa-dotcom.github.io/Ludin/reset/app/**.

Para actualizarla: `npm run build:pages`, confirmar la carpeta `app/` y subirla a `main`.
(La página `/Ludin/reset/` muestra el código fuente sin compilar y no funciona; usa `/reset/app/`.)

## Pruebas

```bash
npm test           # unitarias: dominio, migraciones, repositorios, importación (Vitest + fake-indexeddb)
npm run test:e2e   # extremo a extremo con Playwright/Chromium en perfil iPhone 13 y escritorio
```

`test:e2e` necesita el paquete `playwright` con Chromium instalado (`npm i -g playwright && npx playwright install chromium` si no lo tienes). Guarda capturas de pantalla en `e2e/out/`.

## Estructura

```
src/domain/   lógica pura: tipos, prioridades, siguiente acción, migraciones, validación/fusión de respaldos
src/data/     IndexedDB (esquema versionado) y repositorio: única puerta de escritura
src/ui/       interfaz React y estilos Crystal Lagune
public/       manifiesto PWA, iconos y service worker
e2e/          prueba de extremo a extremo
docs/         documentos del proyecto
```

## Datos, respaldos y migraciones

- **Exportar** descarga `reset-respaldo-AAAA-MM-DD-HHMM.json` con `app`, `format`, `schemaVersion`, `exportedAt` y los datos. No contiene credenciales.
- **Importar** valida formato, versión, estructura, IDs duplicados e integridad, muestra una vista previa (nuevas, actualizadas, iguales, conservadas, eliminadas) y permite *Fusionar* (gana la versión más reciente de cada registro) o *Reemplazar*. Antes de escribir guarda un respaldo local; la escritura es atómica.
- Se guardan los últimos 10 **respaldos locales** (antes de importar, restaurar o migrar) y se pueden descargar o restaurar desde Ajustes. Están en el mismo navegador: la copia descargada es la protección real.
- **Nueva versión de esquema**: añadir `db.version(n)` con su `upgrade` en `src/data/db.ts` (no editar versiones anteriores), la migración de registros en `src/domain/migrations.ts`, subir `SCHEMA_VERSION` y `LATEST_DB_VERSION` y añadir una prueba como la de v1 → v2 en `src/data/repo.test.ts`. La migración guarda un respaldo antes de transformar y los archivos exportados antiguos se migran al importarlos.

## Atajos de teclado

- `/` enfoca la captura rápida (en Hoy).
- `Tab` recorre todos los controles; los diálogos se cierran con `Escape`.
