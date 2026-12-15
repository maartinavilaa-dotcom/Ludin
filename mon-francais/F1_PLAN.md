# Plan técnico de F1 · Infraestructura (propuesta, sin implementar)

Estado: **pendiente de autorización explícita del usuario.** Nada de este plan se ejecuta antes.
Base: **1.1.2 congelada** (código del commit `5de0ba8`, `index.html` sha256 `6ae3d3f2…96db`, artifact versión `1797270253-3e65`). Versión objetivo: **1.2.0** (estado v2).

## 0. Principios
1. **Sin cambios visibles obligatorios.** F1 es infraestructura. El rediseño Crystal y las lecciones nuevas son F2.
2. **Entregas pequeñas y auditables** (1.2.0-a…f). Cada una deja la app funcionando, con pruebas en verde y su paquete de auditoría.
3. **Ningún dato del usuario se pierde ni se reescribe en su sitio.** La clave `monfrancais-v1` no se modifica nunca desde 1.2.0.
4. **Ids permanentes:** un id publicado no se renombra, no se reutiliza y no desaparece. Para reorganizar se usan alias.
5. **Una sola fuente de datos:** lecciones, fichas, biblioteca, cartas y centro leen el mismo catálogo.

## 1. Situación de partida (auditada en 1.1.2)
- Un único `index.html` de 205 KB y 1 588 líneas: CSS (l. 11–167), datos (`V`, `TOPICS` 27 temas, `FUT` f0–f15, `TAGS`…), motor, interfaz y persistencia en un solo `<script>`.
- **Ids que ya existen y se conservan:**
  - temas `t01…t27`;
  - temas futuros `f0…f15`;
  - verbos por infinitivo;
  - etiquetas de error (`modal-de`, `elision`…);
  - estados `pen|apr|est|dom` y `pend|conf|ref|est`.
- **Ids frágiles:** las cartas `v-tNN-i` y `r-tNN-i` dependen de la **posición** de la fila en la tabla. Si se inserta una fila, el progreso de la carta pasa a otra palabra. F1 los congela con una tabla de alias (§4).
- **`faut`** es id de modal; pasa a `falloir`, con `faut` como alias permanente (C-3).
- **Hallazgos abiertos:**
  - A-02: `save()` silencia los errores;
  - A-03: la carga no valida los valores internos;
  - A-05/R-02: la sincronización reemplaza el estado completo.

## 2. Entregables

| Id | Entrega | Contenido | Depende de |
|---|---|---|---|
| **D1** | 1.2.0-a · Arquitectura modular sin cambio de comportamiento | `src/` en módulos y script de compilación que genera **un único HTML autónomo**; la app compilada es funcionalmente idéntica a la 1.1.2 | — |
| **D2** | 1.2.0-b · Capa de persistencia (A-02) | Escritura con resultado, aviso visible y reintento; detección de cuota; `navigator.storage.persist()` | D1 |
| **D3** | 1.2.0-c · Carga estricta con cuarentena (A-03) | Validación completa al cargar; un estado inválido va a cuarentena y se recupera la última copia válida, con aviso | D1, D2 |
| **D4** | 1.2.0-d · Catálogo central e ids permanentes | Catálogo declarativo con tipos, `tags`, `priority`, `freq`, `qc`, alias; registro de ids; alias de cartas; `falloir` | D1 |
| **D5** | 1.2.0-e · Estado v2, migración v1→v2 y formato de respaldo v2 | Migraciones versionadas, transaccionales y reversibles; esquema v2; verificador v2; exportación para 1.1.2 | D2, D3, D4 |
| **D6** | 1.2.0-f · Sincronización con fusión por elemento (A-05/R-02) | Contadores por dispositivo, unión de historial, última escritura por elemento | D5 |
| **D7** | Preferencias Crystal (plomería, sin rediseño) | `prefs.ui` (modo, reducir transparencia); `tokens.css` y capas CSS; `@supports`; `print.css` base | D5 |
| **D8** | Estructura fonética (F-17, solo datos y esquema) | Tipo `phon`, marca de h en vocabulario, leyenda única, tabla de liaison, variantes con fuente, audio | D4 |
| **D9** | Esquema de bloques de lección (F-15) | `memo` / `comprendre` / `pratiquer` por referencias a ids; borrador para ChatGPT | D4 |
| **D10** | Suite de regresión y paquete de auditoría por entrega | Ver §8 | todas |

Orden: D1 → D2 → D3 → D4 → (D8, D9 en paralelo) → D5 → D7 → D6.

## 3. D1 · Arquitectura modular
```
mon-francais/
  src/
    core/      storage.js · backup.js (formato, checksum, parseBackup) · txn.js (applyAtomic) · migrate/ · validate.js
    data/      catalog/*.json (temas, verbos, vocabulario, reglas, etiquetas, fonética) · legend.json · aliases.json · ids.lock.json
    engine/    conjugación actual sin cambios (el motor por modelos es F3) · corrector · generadores de ejercicios
    ui/        vistas (laboratorio, temario, tema, práctica, cartas, progreso, copias) · componentes
    styles/    base.css · tokens.css · components.css · print.css
  build/build.mjs   → dist/index.html (CSS, JS y JSON en línea; sin red; determinista)
  index.html        = copia de dist/index.html (lo que se publica)
```
- **Compilación:** esbuild con versión fija y `package-lock.json`, o, si se prefiere no tener dependencias, concatenación ordenada con un único IIFE (decisión D-1).
- Dos compilaciones seguidas producen el **mismo archivo, byte a byte**.
- El HTML generado funciona fuera de Claude (archivo local) y dentro (artifact, mismo slug).

**Aceptación D1:**
- Todas las suites actuales en verde contra `dist/index.html`.
- **Instantáneas de referencia:** cada vista, con el respaldo sintético, produce el mismo DOM normalizado que la 1.1.2.
- Exportar un respaldo da el mismo `data` y el mismo checksum.
- Compilación determinista.
- Tamaño ≤ 1,15 × 205 KB.

## 4. D4 · Catálogo central e ids permanentes
**Elemento del catálogo (esquema propuesto):**
```json
{ "id": "voc:pain", "type": "vocab", "level": "A1", "topics": ["t04"], "tags": ["FIA-1"],
  "priority": "essential", "freq": { "value": null, "source": null }, "qc": null,
  "fr": "le pain", "es": "el pan", "gender": "m", "h": null,
  "ipa": "/pɛ̃/", "variants": [], "approx": "pen*", "aliases": ["v-t04-3"] }
```
- **Tipos:** `topic`, `future`, `verb`, `vocab`, `expr`, `rule`, `exception`, `article-use`, `phon`, `error-tag`, `cognate`, `false-friend`.
- **Formato de id:** `prefijo:slug` en ASCII minúsculas. Los existentes se conservan tal cual (`t04`, `f15`, `parler`, `modal-de`).
- **`ids.lock.json`:** registro de todos los ids publicados, con fecha y versión. Una prueba falla si un id desaparece sin alias o si se reutiliza.
- **Alias de cartas:**
  - se genera **una vez**, a partir de la 1.1.2 congelada, la tabla `v-tNN-i` / `r-tNN-i` → id permanente;
  - la tabla se guarda en `aliases.json` y no se regenera nunca;
  - las cartas `c-…` se mantienen;
  - `faut` → `falloir`.
- **Estados declarados** (Non étudié / En cours / Étudié) y **dominio calculado**, separados (PROJECT_MASTER §4). Los estados guardados de `t01–t27` y `f0–f15` no se tocan.
- **Preparado para F2:** `priority` (essential|important|complementary), `tags` (FIA-1), `qc`, `freq` con fuente obligatoria (C-6).

**Aceptación D4:**
- El catálogo valida contra su JSON Schema.
- Las 27 lecciones se generan desde el catálogo con el mismo DOM que la 1.1.2.
- `ids.lock` completo; toda carta de la 1.1.2 resuelve a un id permanente.
- No hay contenido duplicado: la prueba compara cada `fr`/`es` entre lecciones, biblioteca y cartas.

## 5. D2, D3, D5 · Persistencia, carga estricta y migración
**D2 (A-02):**
- `save()` devuelve el resultado.
- Si falla: aviso persistente «No se pudo guardar», reintento con espera, botón «Copiar copia de seguridad» y uso estimado (`navigator.storage.estimate()`).
- Ningún error de escritura se silencia.

**D3 (A-03):**
- Al abrir la app, validación estricta (la misma que `parseBackup`).
- Si el estado es inválido:
  1. el original se guarda intacto en cuarentena (`…-damaged`);
  2. se carga la copia automática válida más reciente o, si no hay, la reparación mínima;
  3. se muestra un aviso explicando qué se hizo y cómo descargar el original.
- Resuelve el bloqueo documentado en RV-04/RV-05: después de la cuarentena, Restaurar y Reiniciar vuelven a funcionar.

**D5 · Estado v2 y migraciones**

Cambios del estado v2 respecto al v1:
- Nueva clave `monfrancais-v2`. **`monfrancais-v1` queda de solo lectura**, como copia de reversión.
- Ids canónicos en `stats`, `cards` y `status` (alias aplicados).
- `prefs.ui = { theme: "auto"|"light"|"dark", reduceTransparency: false }`.
- `meta = { schemaVersion: 2, deviceId, migrations: [{ from:1, to:2, at, app }] }`.
- Contadores por dispositivo para la fusión (D6).

Migraciones:
- Funciones **puras y ordenadas** (`m1to2`), con prueba de idempotencia.
- **Invariante de no pérdida:** el resumen (estados, ejercicios, aciertos, historial, cartas) es igual antes y después; todo campo desconocido se conserva en `meta.extra`.

Transacción de migración:
1. Validar v1 con `parseBackup`.
2. Guardar una copia v1 completa en `monfrancais-v1-premigration`. Esta copia es permanente: no rota y no se borra.
3. Migrar en memoria.
4. Validar v2.
5. Dibujar todas las vistas.
6. Escribir `monfrancais-v2` y verificarlo.
7. Si algo falla: no se escribe v2, la app sigue con v1 y se muestra un aviso.

**Formato de respaldo:**
- `schemaVersion` 2, `dataVersion` 2.
- La importación acepta v1 (migra en memoria y aplica con `applyAtomic`) y v2; rechaza versiones futuras.
- **«Exportar para 1.1.2»** (formato 1): permite volver a la versión anterior; los campos nuevos se omiten y la app lo avisa.

**Aceptación D2/D3/D5:**
- Fallos inyectados (cuota, escritura, verificación, dibujado) a mitad de la migración → v1 intacto y app operativa.
- Corpus sintético migrado sin pérdida: respaldo de ejemplo, estado vacío, estado máximo (150 entradas de historial), estado con `faut`, `localStorage` 1.0.0, estado dañado B-11 y los 3 tipos de carta.
- `verify_backup.py` v2.
- Ida y vuelta v1 → v2 → «Exportar para 1.1.2» → 1.1.2 restaura sin error.

## 6. D6 · Sincronización con fusión (A-05/R-02)
- **Contadores:** `stats` por elemento y por dispositivo (`{deviceId:{ok,n}}`); la fusión toma, para cada dispositivo, el máximo (contador de solo crecimiento).
- **Historial:** unión por id de evento (`uuid`), ordenado por fecha y con el mismo límite de 150 entradas.
- **Estados declarados y preferencias:** gana la última escritura por elemento, con marca de tiempo.
- **Cartas:** gana la última escritura por carta (el registro de repasos FSRS llega en F4).
- La copia remota se valida antes de fusionar. Una copia inválida nunca reemplaza a la local (ya es así desde 1.1.1).

**Aceptación D6:** pruebas con dos «dispositivos» simulados que trabajan en paralelo → después de sincronizar, no se pierde ningún ejercicio ni estado y no hay nada duplicado. Además, reinicio en un dispositivo seguido de sincronización.

## 7. D7, D8, D9 · Crystal, fonética y bloques de lección
**D7 (F-16, solo arquitectura):**
- `tokens.css` con las variables: colores pedagógicos por modo, cristal, radios, sombras, desenfoque, espaciado, duración y curva de movimiento.
- Atributo `data-theme` en `<html>` y opción Auto con `prefers-color-scheme`.
- `prefers-reduced-motion`, `prefers-reduced-transparency`, `prefers-contrast` e interruptor propio.
- Alternativa `@supports not (backdrop-filter)`.
- `print.css` editorial, sin efectos.
- Las preferencias se guardan en `prefs.ui` y sobreviven a recargar, exportar y restaurar.
- **La apariencia actual no cambia en F1**: los tokens se asignan al estilo actual.

**D8 (F-17, solo datos):**
- Tipo `phon`: regla; `ipa.phon` entre / /; `ipa.variants[]` entre [ ], **cada una con `source` obligatoria**; `approx` con las claves de `legend.json`, la leyenda única; `qc[]` con fuente; `audio.human[]` (`src`, `license`, `validatedBy`) y `audio.tts: practice-only`; `words[]` con ids de vocabulario.
- `vocab.h = "muette"|"aspiree"|null`: las 10 palabras con H aprobadas. Corrige R-01 en los datos; la corrección en la interfaz es F2.
- `liaison[] = { context, class: "obligatoire"|"facultative"|"interdite", examples[] }`.
- Alias `f15` → raíz fonética.
- Los 8 temas de clase quedan con id; su estado declarado «En cours» se crea en F2.

**D9 (F-15):** bloques de lección `{ kind: "memo"|"comprendre"|"pratiquer", items: [id…], note? }`. Solo referencias, nunca copias. Borrador para ChatGPT.

**Aceptación D7–D9:**
- Esquemas validados.
- Datos de prueba de las 22 palabras y los 8 temas cargan sin errores.
- Una variante sin fuente es rechazada por el validador.
- La preferencia de modo persiste tras recargar y tras ida y vuelta de un respaldo.

## 8. D10 · Pruebas de regresión
| Suite | Qué cubre |
|---|---|
| Existentes (b11-restore, r-reset, export, compat, diagnosis-ui, engine-exhaustive) | Se ejecutan contra `dist/index.html` en cada entrega; no se modifica ninguna aserción salvo con justificación en el CHANGELOG |
| `golden-views` | DOM normalizado de cada vista = 1.1.2 (D1, D4) |
| `build-determinism` | Dos compilaciones idénticas byte a byte |
| `ids-lock` | Ningún id desaparece ni se reutiliza; toda carta y clave guardada se resuelve |
| `migrate-v1-v2` | Corpus sintético, idempotencia, no pérdida, fallos inyectados, reversión |
| `persist` (A-02) | Cuota, escritura fallida y aviso visible |
| `load-strict` (A-03) | Cuarentena, recuperación, desbloqueo de RV-04 |
| `sync-merge` (A-05) | Dos dispositivos, concurrencia, sin pérdida ni duplicados |
| `prefs-ui` | Persistencia del modo y de reducir transparencia |
| `catalog-schema`, `phon-schema` | Validación y regla «variante sin fuente = error» |
| Verificador Python v2 | Independiente de la app (como hoy) |
| Diferencial app ↔ Python | Ampliado a v2 |

Cada entrega incluye: CHANGELOG, `TEST_CASES.json` actualizado, resultados, paquete ZIP con `MANIFEST.sha256` y evidencia del almacenamiento (como la de F0).

**Pendientes de validación real** (no bloquean F1; necesitan al usuario o un dispositivo): Safari en iPhone, iPad y Mac, y la cuota real de almacenamiento en Safari/iOS (unos 5 MB en algunos contextos). Se entrega una lista de comprobación manual.

## 9. Estrategia de reversión
| Nivel | Mecanismo |
|---|---|
| Código | La 1.1.2 queda congelada (commit `5de0ba8`, propuesta de etiqueta `v1.1.2`); volver a publicar su `index.html` en el mismo slug restaura la app. |
| Publicación | Cada entrega se prueba primero en un **artifact privado de prueba** (otro slug, almacenamiento separado: no toca los datos del usuario); solo tras la auditoría se publica en el slug principal. |
| Datos | `monfrancais-v1` nunca se modifica, y `…-v1-premigration` es permanente: la 1.1.2 republicada sigue leyendo su progreso. El progreso hecho en 1.2.0 se lleva con «Exportar para 1.1.2». |
| Migración | Transaccional: un fallo → sin v2 y la app sigue con v1. |
| Sincronización | Documento remoto propio para v2; el de v1 no se sobrescribe. |
| Entrega a entrega | Cada sub-versión es reversible a la anterior sin pérdida, porque v2 aparece solo en D5. |

## 10. Criterios de aceptación globales de F1
1. Las 6 suites existentes y las nuevas en verde contra el HTML compilado; dos ejecuciones idénticas.
2. Ninguna pérdida de progreso en el corpus de migración y en la ida y vuelta de respaldos v1/v2/1.1.2.
3. A-02, A-03 y A-05 cerrados con sus pruebas.
4. Catálogo con ids permanentes, alias de cartas congelados, `falloir`/`faut` resuelto y `ids.lock` en verde.
5. Esquemas v2 (estado, respaldo, catálogo, fonética, bloques) y verificador Python v2.
6. Preferencias Crystal persistentes, sin cambio visual obligatorio.
7. Reversión probada: 1.1.2 republicada lee su progreso tras usar la 1.2.0.
8. Paquete de auditoría por entrega; aprobación de ChatGPT y autorización del usuario antes de publicar en el slug principal.

## 11. Decisiones necesarias antes de empezar
- **D-1:** herramienta de compilación: esbuild con versión fija (recomendado) o concatenación sin dependencias.
- **D-2:** ¿aprobar la etiqueta git `v1.1.2` en el commit `5de0ba8` como referencia congelada? Si se aprueba, se crea y se publica la etiqueta.
- **D-3:** publicación de prueba en un artifact privado separado (recomendado).
- **ChatGPT (ya pendiente para F1):** taxonomía de errores ampliada; revisión del esquema de bloques (D9) y del esquema fonético (D8).
