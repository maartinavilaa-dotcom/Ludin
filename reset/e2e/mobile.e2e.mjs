// Pruebas de extremo a extremo (Chromium con perfil de iPhone 13 y de escritorio).
// Uso: npm run test:e2e  (compila y sirve dist/ con vite preview).
// Cubre: captura, prioridades, siguiente acción, persistencia tras recarga y tras cerrar el navegador,
// RESET MODE en móvil, navegación inferior, temas, exportar → borrar → importar, archivo inválido,
// teclado y apertura sin conexión.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.env.E2E_OUT || join(root, 'e2e', 'out');
mkdirSync(outDir, { recursive: true });
const PORT = 4173;
const URL_ = `http://localhost:${PORT}/`;

const { defaultBrowserType: _ignored, ...iphone } = devices['iPhone 13'];
const results = [];
async function step(name, fn) {
  try {
    await fn();
    results.push(['✔', name]);
    console.log(`✔ ${name}`);
  } catch (e) {
    results.push(['✘', name]);
    console.error(`✘ ${name}\n  ${e.stack?.split("\n").slice(0, 30).join('\n  ')}`);
    throw e;
  }
}

// Se lanza Vite directamente (sin npx) para poder detenerlo de forma fiable al terminar.
const server = spawn(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort'], { cwd: root, stdio: 'pipe' });
async function waitServer() {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(URL_)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('vite preview no arrancó');
}

const profile = mkdtempSync(join(tmpdir(), 'reset-e2e-'));
const launch = () => chromium.launchPersistentContext(profile, { ...iphone, acceptDownloads: true });
let ctx;
let exitCode = 0;

try {
  await waitServer();
  ctx = await launch();
  let page = ctx.pages()[0] ?? (await ctx.newPage());
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(URL_);

  const nav = () => page.getByRole('navigation', { name: 'Principal' });
  const assertFits = async (label) => {
    const r = await page.evaluate(() => ({ iw: window.innerWidth, sw: document.documentElement.scrollWidth }));
    assert.ok(r.iw <= 390 && r.sw <= r.iw, `${label}: la página no cabe en el móvil (${JSON.stringify(r)})`);
  };
  const next = () => page.getByTestId('next-action');
  const prioCount = () => page.locator('.priorities .count');

  await step('móvil: navegación inferior, una columna y sin desbordamiento horizontal', async () => {
    await page.getByRole('heading', { name: 'Hoy', level: 1 }).waitFor();
    const box = await nav().boundingBox();
    assert.ok(box && box.y + box.height >= iphone.viewport.height - 2, 'la navegación está abajo');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 0, `desbordamiento horizontal ${overflow}px`);
    for (const t of ['Próxima obligación', 'Dinero disponible', 'Descanso']) await page.getByRole('heading', { name: t }).waitFor();
    await page.getByText('Sin datos todavía', { exact: false }).waitFor();
    await page.screenshot({ path: join(outDir, '01-movil-vacio.png') });
  });

  await step('captura rápida → prioridad → siguiente acción', async () => {
    const input = page.getByLabel('Capturar idea o tarea');
    await input.tap();
    await input.fill('Pagar alquiler');
    await input.press('Enter');
    await page.getByText('Bandeja · 1 sin procesar').waitFor();
    assert.equal(await input.inputValue(), '');
    await page.getByRole('button', { name: '«Pagar alquiler»: hacer prioridad de hoy' }).tap();
    await page.locator('.plist').getByText('Pagar alquiler').waitFor();
    assert.equal(await next().textContent(), 'Pagar alquiler');
    assert.equal(await prioCount().textContent(), '1/3');
    await page.getByRole('button', { name: 'Definir paso' }).tap();
    await page.getByLabel(/Siguiente acción para/).fill('Abrir la app del banco');
    await page.getByRole('button', { name: 'Guardar', exact: true }).first().tap();
    await page.waitForFunction(() => document.querySelector('[data-testid="next-action"]')?.textContent === 'Abrir la app del banco');
  });

  await step('navegación inferior a Tareas: crear tarea y marcarla prioridad', async () => {
    await nav().getByRole('link', { name: 'Tareas' }).tap();
    await page.getByRole('heading', { name: 'Tareas', level: 1 }).waitFor();
    assert.match(page.url(), /#\/tareas$/);
    await assertFits('Tareas');
    await page.getByLabel('Título').fill('Renovar seguro');
    await page.getByText('Más detalles (opcional)').tap();
    await page.getByLabel('Siguiente acción').fill('Buscar la póliza');
    await page.getByLabel('Minutos estimados').fill('15');
    await page.getByRole('button', { name: 'Añadir tarea' }).tap();
    await page.locator('.tlist').getByText('Renovar seguro').waitFor();
    await page.getByRole('button', { name: 'Hacer «Renovar seguro» prioridad de hoy' }).tap();
    await page.getByRole('button', { name: 'Quitar «Renovar seguro» de prioridades de hoy' }).waitFor();
  });

  await step('límite de tres prioridades', async () => {
    for (const t of ['T3', 'T4']) {
      await page.getByLabel('Título').fill(t);
      await page.getByRole('button', { name: 'Añadir tarea' }).tap();
      await page.locator('.tlist').getByText(t, { exact: true }).waitFor();
    }
    await page.getByRole('button', { name: 'Hacer «T3» prioridad de hoy' }).tap();
    await page.getByRole('button', { name: 'Quitar «T3» de prioridades de hoy' }).waitFor();
    await page.getByRole('button', { name: 'Hacer «T4» prioridad de hoy' }).tap();
    await page.getByRole('status').getByText('Ya tienes tres prioridades hoy', { exact: false }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Hacer «T4» prioridad de hoy' }).getAttribute('aria-pressed'), 'false');
    await page.getByRole('button', { name: 'Quitar «T3» de prioridades de hoy' }).tap();
    await page.getByRole('button', { name: 'Hacer «T3» prioridad de hoy' }).waitFor();
  });

  await step('Ajustes: tema oscuro', async () => {
    await nav().getByRole('link', { name: 'Ajustes' }).tap();
    await page.getByRole('heading', { name: 'Ajustes', level: 1 }).waitFor();
    await assertFits('Ajustes');
    await page.getByLabel('Oscuro').tap();
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
    await nav().getByRole('link', { name: 'Hoy' }).tap();
    await prioCount().waitFor();
    await page.screenshot({ path: join(outDir, '02-movil-hoy-oscuro.png'), fullPage: true });
  });

  await step('persistencia tras recargar', async () => {
    await page.reload();
    await next().waitFor();
    assert.equal(await next().textContent(), 'Abrir la app del banco');
    assert.equal(await prioCount().textContent(), '2/3');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
  });

  await step('persistencia tras cerrar y volver a abrir el navegador', async () => {
    await ctx.close();
    ctx = await launch();
    page = ctx.pages()[0] ?? (await ctx.newPage());
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(URL_);
    await next().waitFor();
    assert.equal(await next().textContent(), 'Abrir la app del banco');
    assert.equal(await prioCount().textContent(), '2/3');
  });

  await step('RESET MODE en móvil: solo esenciales, persiste y es reversible', async () => {
    await page.getByRole('button', { name: 'RESET MODE' }).tap();
    await page.getByRole('heading', { name: 'Solo lo esencial' }).waitFor();
    assert.equal(await nav().count(), 0, 'sin navegación');
    assert.equal(await page.getByLabel('Capturar idea o tarea').count(), 0, 'sin captura');
    for (const t of ['Siguiente acción', 'Prioridades de hoy', 'Próxima obligación', 'Dinero disponible', 'Descanso'])
      await page.getByRole('heading', { name: t }).waitFor();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 0);
    await page.screenshot({ path: join(outDir, '03-movil-reset-mode.png'), fullPage: true });
    await page.reload();
    await page.getByRole('heading', { name: 'Solo lo esencial' }).waitFor();
    // Completar la siguiente acción desde RESET MODE pasa a la siguiente prioridad.
    await page.getByRole('button', { name: 'Hecha' }).tap();
    await page.waitForFunction(() => document.querySelector('[data-testid="next-action"]')?.textContent === 'Buscar la póliza');
    await page.getByRole('button', { name: 'Salir de RESET MODE' }).tap();
    await nav().waitFor();
    await page.getByLabel('Capturar idea o tarea').waitFor();
  });

  let exported;
  await step('exportar JSON versionado', async () => {
    await nav().getByRole('link', { name: 'Ajustes' }).tap();
    const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exportar JSON' }).tap()]);
    assert.match(dl.suggestedFilename(), /^reset-respaldo-\d{4}-\d{2}-\d{2}-\d{4}\.json$/);
    exported = join(outDir, 'respaldo.json');
    await dl.saveAs(exported);
    const j = JSON.parse(readFileSync(exported, 'utf8'));
    assert.equal(j.app, 'RESET');
    assert.equal(j.schemaVersion, 2);
    assert.equal(j.data.tasks.length, 4);
    assert.equal(j.data.captures.length, 1);
    await page.getByText(/Última copia descargada: (?!nunca)/).waitFor();
  });

  await step('borrar todo con confirmación', async () => {
    await page.getByRole('button', { name: 'Borrar todos los datos…' }).tap();
    const confirm = page.getByRole('button', { name: 'Borrar todo', exact: true });
    assert.ok(await confirm.isDisabled());
    await page.getByLabel('Escribe BORRAR para confirmar').fill('BORRAR');
    await confirm.tap();
    await nav().getByRole('link', { name: 'Hoy' }).tap();
    await page.getByText('Elige una prioridad para hoy', { exact: false }).waitFor();
    assert.equal(await prioCount().textContent(), '0/3');
  });

  await step('importar archivo inválido no cambia nada', async () => {
    await nav().getByRole('link', { name: 'Ajustes' }).tap();
    const bad = join(outDir, 'invalido.json');
    writeFileSync(bad, JSON.stringify({ app: 'RESET', format: 1, schemaVersion: 99, exportedAt: new Date().toISOString(), data: {} }));
    await page.getByTestId('import-file').setInputFiles(bad);
    await page.getByRole('alert').getByText('más nueva', { exact: false }).waitFor();
  });

  await step('importar con vista previa restaura los datos', async () => {
    await page.getByTestId('import-file').setInputFiles(exported);
    const preview = page.getByTestId('import-preview');
    await preview.waitFor();
    const row = preview.getByRole('row', { name: /Tareas/ });
    assert.equal((await row.locator('td').first().textContent()).trim(), '4');
    await page.screenshot({ path: join(outDir, '04-movil-vista-previa.png') });
    await page.getByRole('button', { name: 'Importar', exact: true }).tap();
    await page.getByRole('status').getByText('Importación completada', { exact: false }).waitFor();
    await page.getByText('Antes de importar', { exact: true }).waitFor(); // respaldo local creado
    await page.reload();
    await nav().getByRole('link', { name: 'Hoy' }).tap();
    await next().waitFor();
    assert.equal(await next().textContent(), 'Buscar la póliza');
    assert.equal(await prioCount().textContent(), '2/3');
  });

  await step('sin conexión: la app abre desde el service worker', async () => {
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload(); // asegura que el SW controle la página y cachee recursos
    await next().waitFor();
    await ctx.setOffline(true);
    await page.reload();
    await next().waitFor();
    assert.equal(await next().textContent(), 'Buscar la póliza');
    await ctx.setOffline(false);
  });

  await step('escritorio: barra lateral, teclado y atajo «/»', async () => {
    const p = await ctx.newPage();
    await p.setViewportSize({ width: 1280, height: 860 });
    await p.goto(URL_);
    await p.getByTestId('next-action').waitFor();
    const box = await p.getByRole('navigation', { name: 'Principal' }).boundingBox();
    assert.ok(box && box.x === 0 && box.height > 600, 'barra lateral a la izquierda');
    await p.keyboard.press('/');
    assert.equal(await p.evaluate(() => document.activeElement?.id), 'capture-input');
    await p.keyboard.type('Idea con teclado');
    await p.keyboard.press('Enter');
    await p.getByText('Idea con teclado').waitFor();
    // Navegación por teclado hasta Tareas.
    await p.locator('body').click({ position: { x: 600, y: 5 } });
    await p.getByRole('link', { name: 'Tareas' }).focus();
    await p.keyboard.press('Enter');
    await p.getByRole('heading', { name: 'Tareas', level: 1 }).waitFor();
    await p.goto(URL_ + '#/hoy');
    await p.getByTestId('next-action').waitFor();
    await p.screenshot({ path: join(outDir, '05-escritorio-oscuro.png') });
    await p.getByRole('link', { name: 'Ajustes' }).click();
    await p.getByLabel('Claro').click();
    await p.waitForFunction(() => document.documentElement.dataset.theme === 'light');
    await p.getByRole('link', { name: 'Hoy' }).click();
    await p.getByTestId('next-action').waitFor();
    await p.screenshot({ path: join(outDir, '06-escritorio-claro.png') });
    await p.close();
  });

  await step('sin errores de JavaScript', async () => {
    assert.deepEqual(errors, []);
  });
} catch {
  exitCode = 1;
} finally {
  await ctx?.close().catch(() => {});
  server.kill();
  rmSync(profile, { recursive: true, force: true });
  const ok = results.filter((r) => r[0] === '✔').length;
  console.log(`\n${ok}/${results.length} pasos correctos. Capturas en ${outDir}`);
  process.exit(exitCode);
}
