# Plan técnico de F1 · Infraestructura · rev. 10

Estado:
- **Arquitectura aprobada conceptualmente** (revisión de ChatGPT, 2026-12-15), condicionada a las precisiones de esta rev. 2.
- **D-1, D-2 y D-3 confirmadas por el usuario (2026-12-15). Autorizada exclusivamente D1 (1.2.0-a).**
- **D1: auditoría independiente favorable condicionada** (ChatGPT, rev3). Condiciones atendidas en D2: discrepancia de 40 frente a 19 pulsaciones y fallos de interacción silenciados en `d1-golden` (§4.1).
- **D2 (1.2.0-b) autorizada exclusivamente en el entorno privado.** Auditoría D2: 7 hallazgos; corregidos en D2 rev2 (§5.2). Auditoría D2 rev2: 5 puntos finales, resueltos en D2 rev3 (§5.3). **D2 rev3 aprobada con condiciones.**
- **D3 (1.2.0-c) rev3 aprobada con condiciones y cerrada (2026-12-16)** para desarrollo privado, sin otra ronda completa (§16).
- **Decisiones S-1…S-7 adoptadas con condiciones** (`PROPUESTA_SIMPLIFICACION.md`): pruebas en tres niveles, auditoría proporcional al riesgo, presupuesto de tamaño nuevo (§5.7), hoja de ruta reordenada, tipografía del sistema en F2.
- **D4 + D5 autorizadas conjuntamente en el entorno privado** (§6, §7, §17). **Implementadas juntas como 1.2.0-d (§17); detenidas para auditoría (alto riesgo: paquete con código fuente inspeccionable).** **Auditoría D4+D5: aprobada con dos correcciones, resueltas en rev2 (§17.6).** **D8 + D9 + D11 y revisión lingüística implementadas como 1.2.0-e (§18), en auditoría.** F2 Crystal no empieza hasta completar el bloque pedagógico. El artifact principal no se modifica.
- F0 cerrada. **1.1.2 congelada**: código `5de0ba8`, `index.html` sha256 `6ae3d3f2…96db`, artifact `1797270253-3e65`.
- Versión objetivo: **1.2.0** (estado v2).
- F1 no adelanta F2 ni crea contenidos nuevos: solo infraestructura, esquemas y datos ya existentes.

## 0. Principios
1. **Sin cambios visibles obligatorios.** Crystal se prepara pero no se aplica en F1.
2. **Entregas pequeñas y auditables** (1.2.0-a…f). Cada una deja la app funcionando, con pruebas en verde y su paquete de auditoría.
3. **Ningún dato del usuario se pierde ni se sobrescribe en su sitio.** `monfrancais-v1` no se modifica desde 1.2.0.
4. **Ids permanentes e inmutables.** Para reorganizar se usan alias, sin ciclos ni colisiones.
5. **Una sola fuente de datos.** No se deduplica solo por texto.

## 1. Decisiones (confirmadas por el usuario el 2026-12-15)
| Id | Decisión | Detalle |
|---|---|---|
| D-1 | **esbuild** con versión fija y `package-lock.json` | Dependencia solo de desarrollo; el HTML publicado no la necesita |
| D-2 | Etiqueta git **`v1.1.2`** en el commit `5de0ba8` | Creada localmente (anotada) en `5de0ba8`. **La subida a GitHub fue rechazada por el proxy de la sesión (HTTP 403)**: la debe crear el usuario (§4.1) |
| D-3 | **Artifact privado de prueba obligatorio** | Antes de usarlo se verifica que su almacenamiento está realmente aislado del artifact principal (prueba AI-01, §8) |

## 2. Situación de partida (auditada en 1.1.2)
- Un único `index.html` de 205 KB y 1 588 líneas: CSS, datos (`V`, `TOPICS` 27, `FUT` f0–f15, `TAGS`), motor, interfaz y persistencia.
- **Ids existentes que se conservan:**
  - temas `t01…t27`;
  - temas futuros `f0…f15`;
  - verbos por infinitivo;
  - etiquetas de error (`modal-de`, `elision`…);
  - estados `pen|apr|est|dom` y `pend|conf|ref|est`.
- **Ids frágiles:** las cartas `v-tNN-i` y `r-tNN-i` dependen de la posición de la fila.
- **`faut`** pasa a `falloir`, con `faut` como alias (C-3).
- **Hallazgos abiertos:** A-02, A-03 y A-05/R-02.

## 3. Entregables
| Id | Entrega | Depende de |
|---|---|---|
| **D1** | 1.2.0-a · Arquitectura modular con esbuild, sin cambio de comportamiento | D-1, D-2, D-3 |
| **D2** | 1.2.0-b · Capa de persistencia (A-02) | D1 |
| **D3** | 1.2.0-c · Carga estricta con cuarentena no destructiva (A-03) | D1, D2 |
| **D4** | 1.2.0-d · Catálogo central e ids en cuatro niveles | D1 |
| **D5** | 1.2.0-e · Estado v2, migraciones y respaldo v2 | D2, D3, D4 |
| **D6** | 1.2.0-f · Sincronización con fusión | D5 |
| **D7** | Preferencias Crystal: solo plomería, sin cambio visual | D5 |
| **D8** | Esquema fonético (solo estructura y los datos ya aprobados) | D4 |
| **D9** | Esquema de bloques de lección y estados pedagógicos | D4 |
| **D11** | Taxonomía de errores con ids permanentes | D4 |
| **D10** | Pruebas por entrega y paquete de auditoría | todas |

Orden: D1 → D2 → D3 → D4 → (D8, D9, D11) → D5 → D7 → D6.

## 4. D1 · Arquitectura modular
```
src/core/     storage · backup (formato, checksum, parseBackup) · txn (applyAtomic) · migrate/ · validate · sync/
src/data/     catalog/*.json · legend.json · aliases.json · ids.lock.json · errors.json
src/engine/   conjugación actual sin cambios (el motor por modelos es F3) · corrector · generadores
src/ui/       vistas y componentes
src/styles/   base · tokens · components · print
build/build.mjs → dist/index.html  (un solo HTML; sin red; determinista)  → index.html publicado
```

**Aceptación D1:**
- Todas las suites actuales en verde contra `dist/index.html`.
- **Instantáneas de referencia:** el DOM normalizado de cada vista es igual al de la 1.1.2.
- Exportar da el mismo `data` y el mismo checksum.
- Dos compilaciones son idénticas byte a byte.
- Tamaño ≤ 1,15 × el actual.
- Aislamiento del artifact de prueba verificado (AI-01).

### 4.1 D1 · Implementación (1.2.0-a)
**Método: modularización por archivos con ámbito compartido.** El script de la 1.1.2 es un único bloque `{ … }`. Se divide por sus propias cabeceras de sección en 20 archivos y `build.mjs` los vuelve a unir en el mismo orden, dentro del mismo bloque. El ámbito, el orden de evaluación y la semántica son exactamente los de la 1.1.2. La separación en módulos con `import`/`export` reales (estructura objetivo de arriba) se hará en cada entrega que toque esa parte (D2 `core/storage`, D4 `data/`…), nunca en D1.

```
src/html/        head.html · body.html · end.html
src/styles/      app.css
src/js/core/     utils · backup · state · record · remote
src/js/data/     verbs · topics
src/js/engine/   sentence · check · generators
src/js/ui/       audio · components · lab · lessons · exercise · practice · progress · future · search · nav
src/manifest.json  orden de concatenación
build/split-from-1.1.2.mjs  herramienta de una sola vez (ya ejecutada)
build/build.mjs  → dist/index.html → index.html   (npm run build · npm run check)
```

- **esbuild 0.28.2** fijado con `--save-exact` y `package-lock.json`; solo `transform` con `minifyWhitespace`, sin renombrar identificadores ni reordenar código.
- **`APP_VERSION` sigue siendo `'1.1.2'`.** El formato de respaldo 1 exige versión `x.y.z` y la compara al restaurar. Cambiarla alteraría exportación, restauración y compatibilidad, y D1 no debe cambiar comportamiento. La etiqueta de compilación `1.2.0-a` aparece solo en un comentario HTML. La versión de la app cambia en D5 (estado v2).
- **Resultado:** `index.html` 201 448 B (98,3 % de la 1.1.2), sha256 `f38834a8…0b30`.
- **Artifact privado de prueba:** slug `29e117fc-ee1a-4f64-99cd-7c102fbaf4bb`, versión `1797354178-84d4`, sin capacidades declaradas (§4.2).
- **Etiqueta `v1.1.2`:** creada localmente; subida rechazada por el proxy. El usuario debe crearla: GitHub → Releases → *Draft a new release* → etiqueta `v1.1.2` sobre el commit `5de0ba85c78254e378d41a02f71ed2ce9c7d0d54`, o bien `git tag -a v1.1.2 5de0ba8 -m "1.1.2 congelada" && git push origin v1.1.2` desde su equipo.

| Prueba | Qué demuestra |
|---|---|
| BD-01 | La unión sin compilar de `src/` es idéntica byte a byte a la 1.1.2 (división sin pérdidas) |
| BD-02 | Dos compilaciones idénticas byte a byte |
| BD-03 | Tamaño ≤ 115 % |
| BD-04 | `index.html` = `dist/index.html` |
| BD-05 | Ningún recurso externo nuevo |
| G0 | Control: la 1.1.2 contra sí misma es determinista (semilla de `Math.random` y reloj fijos) |
| GV | DOM normalizado idéntico en 32 vistas (labo, temario, t01–t27, futuro, práctica, progreso) |
| GP | Capturas idénticas píxel a píxel en 6 vistas |
| GI | Interacción idéntica: laboratorio y 8 modos de práctica con respuestas |
| GS | Estado y respaldo (mismo `data` y checksum) idénticos tras la interacción |
| GE | Sin errores de consola |

Las variantes GV, GP, GI, GS y GE se ejecutan con datos de ejemplo y vacíos, en 390 px y 1280 px. Además, todas las suites de F0 se ejecutan contra el HTML compilado.

**Corrección tras la auditoría de D1 (aplicada en D2):**
- El paquete D1 rev3 describía «hasta 40 botones del laboratorio». En realidad el bucle se cortaba en la pulsación 19, porque el número de botones visibles baja a 12, y cada pulsación fallida se silenciaba con `.catch`.
- Además, en la práctica no se escribía ninguna respuesta: el selector `input[type=text]` no encontraba `#exin`.
- **Ahora:**
  - exactamente 40 pulsaciones, con índice cíclico;
  - escritura real en `#exin`;
  - cada acción se cuenta (pulsaciones, modos, escritas, opciones, comprobar, siguiente) y todo fallo de interacción hace fallar GI;
  - espera determinista tras cada acción (`hashchange` y redibujado), en lugar de 10–15 ms fijos, que producía una carrera intermitente;
  - el control G0 se ejecuta con datos de ejemplo y vacíos;
  - en un FAIL se informa la primera diferencia.
- Resultado contra la 1.1.2: 22/22. Cada caso da 40/40 pulsaciones, 8 modos y 24 pasos, con 12–13 respuestas escritas y 0 fallos.

### 4.2 AI-01 · Aislamiento del artifact de prueba
| Vía de datos | Artifact principal | Artifact de prueba | Aislamiento |
|---|---|---|---|
| Copia de la cuenta (`db`, `data/users/<id>/progress`) | declarada (`db`, `user`, `dictation`, `downloads`) | **sin ninguna capacidad**: `remote.js` sale al no tener `db`/`user` | **Verificado por construcción**: no puede leer ni escribir la copia de la cuenta. Además, la base de datos de un artifact es propia de su slug |
| `localStorage` (`monfrancais-v1` y copias) | origen del marco del principal | origen del marco del de prueba | **Pendiente de verificación manual** del usuario (no se puede comprobar desde esta sesión, porque depende del origen real del visor) |

**Protocolo manual AI-01** (en el navegador habitual):
1. En el artifact principal, exportar un respaldo (Progreso → Exportar).
2. Abrir el artifact de prueba. **PASS** si muestra el estado inicial vacío. **FAIL** si muestra el progreso real: en ese caso, cerrarlo sin tocar nada.
3. En el de prueba, responder un ejercicio. Recargar el principal: sus contadores no cambian.
4. Recargar el de prueba: conserva su respuesta.

Hasta que AI-01 dé PASS, el artifact de prueba no se usa con datos reales. Aun en el peor caso, el código de D1 es funcionalmente idéntico a la 1.1.2 (GS/GI), así que no escribiría nada distinto de lo que ya escribe la app principal.

Sin `downloads`, la exportación en el artifact de prueba usa la vía alternativa de la 1.1.2 (copiar). Declarar las mismas capacidades que el principal queda para después de la auditoría y solo si el usuario lo autoriza.

### 4.3 Incidencia I-01 · AI-01 no superada: el artifact de prueba no conserva el progreso
**Resultado manual del usuario (iPhone, 2026-12-15):**
| Paso | Resultado |
|---|---|
| Principal antes de la prueba | 29 ejercicios, 66 %, 2 días |
| D1 al abrirlo | 0 ejercicios |
| D1 tras practicar | 6 ejercicios, 17 %, 1 día |
| Principal después | 29 ejercicios, 66 % (sin cambios) |
| D1 al reabrirlo desde su enlace | **0 ejercicios** |

- **Aislamiento: correcto.** D1 empezó vacío y el principal no cambió.
- **Persistencia: falla.**

**Diagnóstico** (`tests/ai01-persistence.test.js`, 8/8 en dos ejecuciones; solo datos ficticios). La 1.1.2 congelada y D1 se ejecutan en tres escenarios de visor:
| Escenario | 1.1.2 | D1 |
|---|---|---|
| A · `localStorage` persistente, sin capacidades | 6 → 6 | 6 → 6 |
| B · `localStorage` no persistente, sin capacidades (= D1 en el iPhone) | **6 → 0** | **6 → 0** |
| C · `localStorage` no persistente, con `db` + `user` (= principal) | 6 → 6 | 6 → 6 |

**Causa:**
1. **No es el código compilado.** D1 y la 1.1.2 dan resultados idénticos en los tres escenarios (AP-EQ). El síntoma del iPhone se reproduce exactamente con la 1.1.2.
2. **Almacenamiento del visor.** En el iPhone, el `localStorage` del marco del artifact no sobrevive a cerrar y reabrir. La guía de la plataforma lo advierte: puede faltar o fallar, y no sirve para un estado que deba durar. Desde esta sesión no se puede saber si se debe a la partición de almacenamiento de WebKit en marcos de terceros o a un origen efímero; para el diagnóstico no cambia nada.
3. **Capacidades del artifact (causa directa).** El principal conserva el progreso porque tiene `db` + `user`: al abrirse, `remote.js` recupera `data/users/<id>/progress` de la base de datos del artifact. El de prueba se publicó **sin capacidades** (decisión de AI-01 para aislar la copia de la cuenta), así que su única persistencia es ese `localStorage` no duradero.

**Solución propuesta (pendiente de autorización; no toca el principal ni el código de D1):**
1. Declarar en el **artifact de prueba** las mismas capacidades que el principal: `db`, `user`, `dictation`, `downloads`.
   - La base de datos de un artifact es propia de su slug. Las herramientas `db_*` del servidor se dirigen por slug, así que D1 tendrá su propio `data/users/<id>/progress`, vacío, sin acceso al del principal.
   - Es un republish del artifact de prueba con el mismo `index.html` (sha256 `f38834a8…0b30`).
2. Repetir AI-01 como **AI-01b**, con datos ficticios, en el iPhone y en el escritorio:
   1. D1 empieza vacío.
   2. Practicar; debe aparecer «Progreso sincronizado con tu cuenta.».
   3. Cerrar D1 por completo y reabrirlo desde su enlace: conserva los ejercicios.
   4. El principal no cambia.
   5. Practicar en el principal no altera D1.
3. Si AI-01b falla, se suspende el uso del artifact de prueba y se analiza la base de datos de D1 con las herramientas `db_*` (solo lectura).

**Ejecución autorizada (2026-12-15), solo en el artifact privado de prueba:**
- **Verificación previa (antes de cualquier escritura; solo metadatos, sin leer el progreso real):**
  | Comprobación | Principal `00f0af9c-…` | Prueba `29e117fc-…` |
  |---|---|---|
  | Capacidades | `db`, `user`, `dictation`, `downloads` (sin cambios; versión `1797270253-3e65`) | antes ninguna; ahora las mismas cuatro |
  | Id de usuario en el db | `u_rxGX…XPOw` | **el mismo** `u_rxGX…XPOw` |
  | Documentos en el db | **1** (2 922 B) | **0** |
  | `data/users/<id>/progress` | existe (no leído) | **no existe** |
- **Conclusión:** la ruta es la misma pero los almacenes son distintos, separados por artifact. El aislamiento entre las dos bases de datos queda verificado antes de escribir.
- **Republicación:**
  - Versión de prueba `1797360609-e110`, contrato de ejecución `0.2.110` (el principal sigue en `0.2.103`).
  - `index.html` sin cambios: misma cabecera de compilación y 195 partes; fuente local sha256 `f38834a8…0b30`.
- **Protocolo AI-01b (usuario, solo datos ficticios):** ver «Instrucciones AI-01b» en `EVIDENCIA.md` y la tabla de resultados que sigue (se completa con lo que informe el usuario).

**AI-01b automatizada (2026-12-15).** El usuario decidió no hacer más pruebas manuales. Todo se ejecutó con datos ficticios, sin leer ni escribir el progreso real.

Niveles de evidencia:
- **[S] servidor real** de artifacts: herramientas `db_*`, como el usuario propietario.
- **[V] visor de artifacts** ejecutable en la sesión: el visor oficial con sus servicios sustituidos, en Chromium; contrato `0.2.110` y las mismas capacidades.
- **[A] app** compilada y 1.1.2 en Chromium, con `db` simulado que sirve el documento devuelto por el servidor real.

| Paso | Comprobación | Evidencia | Resultado |
|---|---|---|---|
| B1 · D1 empieza vacío | db de prueba con 0 documentos y sin `progress` antes de escribir; en el visor, 0 ejercicios al abrir | [S] `servidor.json` S1 · [V] `visor.json` `a_n` | **PASS** ([S], [V]) |
| B2 · sincroniza al practicar | aparece «Progreso sincronizado con tu cuenta.» y `db` se resuelve en el marco del visor con las capacidades declaradas | [V] `a_sync`, `a_n_tras_practicar` 3 · [A] RB-02 | **PASS** ([V], [A]) |
| B3 · persiste al cerrar y reabrir | el servidor guarda y devuelve el documento idéntico (versión 1); la app lo recupera con `localStorage` vacío (5/5) y conserva lo nuevo tras otra reapertura (6 → 6); en el visor, 3 → 3 tras `localStorage.clear()` y reapertura | [S] S2, S3 · [A] RB-01/03/04 ×2 versiones ×2 ejecuciones · [V] `b_n_reabierto_sin_localStorage` | **PASS** ([S], [A], [V]) |
| B4 · escribir en la prueba no cambia el principal | `db_usage` del principal antes y después de escribir: 1 documento, 2 922 B | [S] S4 | **PASS** ([S]) |
| B5 · escribir en el principal no cambia la prueba | requiere que el principal escriba: no se hace con datos reales | — | **NO REALIZADA** (pendiente pasiva, ver abajo) |
| B6 · escritorio | visor en Chromium (motor de escritorio) | [V] | **PASS en el visor emulado**; navegador real de escritorio no probado |
| B7 · documentos separados en el servidor | principal 1 documento (sin cambios); prueba 1 documento (el ficticio) | [S] | **PASS** ([S]) |
| B3-iOS · persistencia en el visor real del iPhone (WebKit, sesión del usuario) | no se puede ejecutar desde esta sesión | — | **NO REALIZADA** (pendiente) |

**Qué sigue pendiente y por qué:**
1. **B3-iOS / B6-real:** solo se puede comprobar en el visor real con la sesión del usuario.
   - Riesgo bajo: el principal, con la misma declaración, ya conserva el progreso en ese iPhone (29 ejercicios tras I-01).
   - Diferencia conocida: el contrato de ejecución de la prueba es `0.2.110` y el del principal `0.2.103`.
2. **B5, pendiente pasiva, sin pruebas manuales:**
   - Se registró la versión del documento ficticio (versión 1, `updatedAt` 2026-12-15T19:32:00Z).
   - Cuando el usuario use el principal con normalidad, Claude comprobará con `db_get`/`db_usage` que el documento de la prueba sigue en la versión 1 y que el principal tiene su propio documento.
   - No exige acción del usuario.

**Alternativa segura para seguir el desarrollo sin comprometer el progreso original:**
- **El principal no se toca en todo F1.** Sigue en la 1.1.2, versión `1797270253-3e65`.
- **Todo el desarrollo y la verificación de F1 usan:**
  - las suites automáticas, incluidas `ai01-persistence` y `ai01b-reopen`;
  - el visor emulado;
  - el artifact privado de prueba, solo con datos ficticios escritos por Claude con `db_write`.
- **La validación en dispositivo real (B3-iOS) se agrupa en un único paso, al final de F1 y antes de cualquier publicación en el principal.** Ese paso:
  - lo hace el usuario con su uso normal en el artifact de prueba, sin protocolo;
  - va precedido de exportar un respaldo del principal;
  - tiene vuelta atrás: republicar la 1.1.2 (`v1.1.2`).
- **Las migraciones de D5 nunca sobrescriben `monfrancais-v1` ni el documento remoto de v1** (§14).
- **En D2, el aviso de persistencia no duradera (§5) cubre el riesgo de I-01** en cualquier entorno.
- **El documento ficticio permanece en el db de prueba** (5 ejercicios) como referencia de B5. Si el usuario abre el artifact de prueba, verá ese progreso ficticio, no el suyo.

**Consecuencia para D2 (A-02), registrada sin implementarla:**
- En el visor, `localStorage` no es una copia duradera.
- La capa de persistencia debe:
  - tratar `db` como la copia duradera cuando exista;
  - detectar un entorno sin `db` y sin almacenamiento local que sobreviva;
  - mostrar un **aviso visible**: el progreso no se conservará al cerrar; exporta un respaldo.
- Hoy, la 1.1.2 en esas condiciones pierde el progreso sin avisar. Es una debilidad heredada de F0, no introducida por D1.

## 5. D2, D3 · Persistencia y carga estricta
**D2 (A-02):**
- `save()` devuelve el resultado.
- Si falla:
  - aviso persistente;
  - **reintentos limitados** (3, con espera creciente; después se detiene y lo dice);
  - botón «Copiar copia de seguridad»;
  - uso estimado (`navigator.storage.estimate()`);
  - `navigator.storage.persist()`.
- Ningún error se silencia. Un fallo nunca deja medio escrito el estado: se escribe y se verifica, como en 1.1.2.
- **Durabilidad del entorno (I-01, obligatorio):**
  - Al iniciar, D2 clasifica la persistencia:
    - **duradera**: `db` + `user` disponibles y lectura correcta;
    - **solo local**: `localStorage` funciona, sin `db`;
    - **ninguna**: `localStorage` falla o lanza.
  - En el visor de artifacts, `localStorage` **no se considera duradero** (I-01: se pierde en el iPhone al cerrar).
  - Si la persistencia no es duradera, aviso visible y permanente: «Tu progreso podría no conservarse al cerrar. Exporta una copia de seguridad.», con botón de exportar.
  - Nunca se afirma «guardado» si solo se ha escrito en un almacenamiento no duradero.
  - Si `db` falla durante la sesión (lectura o escritura), se pasa a «no duradera» y se avisa; nunca en silencio.
  - **Pruebas D2:** escenarios AP-A/B/C de `ai01-persistence` más `db` que falla al leer, `db` que falla al escribir y `localStorage` que lanza. En cada caso, la clasificación y el aviso deben ser correctos.

### 5.1 D2 · Implementación (1.2.0-b)
**Archivos:**
- nuevo `src/js/core/persist.js`;
- cambian `state.js` (`save()` delega en la capa y devuelve el resultado), `remote.js`, `app.css` y `manifest.json`.
- BD-06 comprueba que ningún otro archivo cambia respecto a D1.
- `APP_VERSION` sigue en `1.1.2`; el estado v1 y el formato de respaldo 1 no cambian (P-17).

**Estados:**
| Eje | Valores | Texto del pie |
|---|---|---|
| Local | `ok` (escrito **y releído**) · `fail` · `none` (el navegador no permite guardar) | «No se pudo guardar tu progreso en este navegador.» / «… no se puede guardar en este navegador.» |
| Remoto | `off` (sin copia de cuenta) · `checking` · `ready` (conectado, nada guardado aún) · `pending` · `confirmed` · `failed` · `diverged` (rev2: la cuenta tiene otra versión con la misma hora) | `off`: «Progreso guardado en este navegador.» (igual que la 1.1.2) o, en el visor, «… solo en este navegador: puede perderse al cerrar.»; `checking`/`pending`: «… comprobando / enviando a tu cuenta…»; `ready`: «Conectado con tu cuenta: tu progreso se guardará allí.»; `confirmed`: «Progreso sincronizado con tu cuenta.»; `failed`: «No se pudo guardar en tu cuenta: tu progreso está solo en este navegador.» |

**Reglas:**
- **«Sincronizado» solo con confirmación:** escribir (`set`), releer (`get`) y comparar el **contenido completo** en representación canónica (rev2; antes solo `savedAt`).
  - Al reabrir, también cuenta como confirmación leer de la cuenta exactamente la versión local.
  - Al conectar sin nada guardado no se afirma «sincronizado» (`ready`).
- **Reintentos limitados:**
  - remoto: 1 intento y 3 reintentos, a 2, 4 y 8 s; después, estado `failed` y aviso;
  - local: 3 reintentos;
  - «Reintentar» manual reinicia el contador;
  - sin conexión no se gasta ningún intento: queda `pending` hasta el evento `online`;
  - no se repite una escritura ya confirmada.
- **Cambios pendientes:**
  - `monfrancais-v1-sync = {pending, confirmed}` guarda lo que falta por confirmar (rev2: huellas de contenido, no `savedAt`; escrita y releída). No forma parte del estado ni del respaldo.
  - Al ocultar la app (`visibilitychange`) o cerrarla (`pagehide`), lo pendiente se envía en el acto.
  - Al reabrir, lo pendiente se envía.
  - Si la cuenta trae una versión más nueva y hay cambios locales sin confirmar, se guarda primero una **copia automática recuperable** (ranuras de R-RESET) y después se aplica la de la cuenta. Si esa copia falla, no se aplica nada.
- **Aviso visible** (solo cuando hace falta actuar), con el motivo y el uso estimado (`navigator.storage.estimate()`), «Exportar copia de emergencia» y «Reintentar».
  - **Exportación de emergencia**, en este orden: capacidad `downloads` del visor; si no, descarga del navegador; si no, texto seleccionable con «Copiar».
- **I-01:**
  - en el visor sin `db`, aviso permanente de almacenamiento no duradero;
  - fuera del visor sin `db`, sin aviso, como en la 1.1.2;
  - `navigator.storage.persist()` se pide al arrancar.
- **Concurrencia entre dispositivos:** sin cambios respecto a la 1.1.2 (gana el último que escribe). Es D6; D2 solo impide que el progreso se descarte o se dé por guardado en silencio.

**Pruebas (`tests/d2-persistence.test.js`, 45/45 en rev2; P-19…P-29 en §5.2):** reloj acelerado y servicios simulados, solo con datos ficticios.
| Id | Escenario |
|---|---|
| P-01 | Navegador normal: mismo texto que la 1.1.2, sin aviso |
| P-02 | I-01: visor sin db → aviso; nunca «sincronizado» |
| P-03a/b/c | Conectar sin datos → `ready`; practicar → `pending`; confirmado solo tras escribir y releer |
| P-04 | La escritura responde pero la relectura no coincide → 4 intentos, `failed`, nunca «sincronizado» |
| P-05a/b/c | Servidor caído: intentos a ≈2, 4, 8 y 16 s; ninguno más en 1 min; «Reintentar» recupera |
| P-06 | Fallo transitorio → confirmado al 3.er intento |
| P-07a/b/c | Cuota local llena: aviso con el motivo, 3 reintentos locales, recuperación con «Reintentar» |
| P-08 | Escritura local no verificable = fallo visible |
| P-09 | Fallo simultáneo local y remoto |
| P-10 | Local lleno, cuenta confirmada |
| P-11 | `localStorage` inaccesible |
| P-12a/b/c | Exportación de emergencia: descarga del navegador, capacidad del visor, texto + Copiar (copia válida con `parseBackup`) |
| P-13a/b | Ocultar o cerrar con cambios pendientes → envío inmediato |
| P-14a/b/c | Sin conexión → pendiente sin gastar intentos; al volver la red, envío; cerrada sin conexión → marca guardada → envío al reabrir |
| P-15 | Reabrir con cambios locales sin confirmar y una versión más nueva en la cuenta → copia automática válida de los locales |
| P-16 | Cuenta al día → confirmado sin escribir |
| P-17 | Estado v1 y respaldo con los mismos campos; la marca no entra en el respaldo |
| P-18 | `save()` devuelve el resultado |

**Visor de artifacts emulado** (contrato 0.2.110):
- **con `db`:** «Conectado…» → «enviando…» → «sincronizado» tras la confirmación; al reabrir sin `localStorage`, se recupera;
- **sin `db`:** aviso I-01 desde el inicio; al reabrir sin `localStorage`, el progreso se pierde, pero el usuario estaba avisado.

**Regresión:** `d1-golden` (1.1.2 frente a D2, fuera del visor) 22/22; el comportamiento, los contenidos, los ids y el progreso no cambian.

**No probado:** visor real del iPhone y del escritorio (AI-01b real, requisito previo a la publicación); cuota real de Safari/iOS.

### 5.2 D2 rev2 · Correcciones de la auditoría D2
La auditoría D2 (ZIP íntegro, 75/75 hashes, ejecuciones idénticas) dejó la aprobación pendiente de 7 hallazgos. Cambian solo `persist.js`, `remote.js` y `state.js` (ya declarados en BD-06).

**Identificador de revisión = contenido.**
- `canon()` serializa con claves ordenadas.
- `stHash()` = longitud + dos FNV-1a de 32 bits (64 bits) sobre esa forma canónica.
- La confirmación compara la **cadena canónica completa** enviada con la releída, no la huella. `savedAt` ya no identifica versiones.

| # | Hallazgo | Corrección | Pruebas |
|---|---|---|---|
| 1 | `pushRemote` solo confirmaba `savedAt` | Compara el contenido completo enviado con el releído (canónico) | P-19, P-20 |
| 2 | `savedAt` como identificador único | Huella de contenido en la marca y en la reapertura; con igual hora y distinto contenido, nunca «confirmado»; si el estado cambia durante el envío, se confirma solo lo enviado y lo nuevo sigue pendiente | P-19, P-21a/b, P-25 |
| 3 | `setMark` silenciaba fallos | Escribe, relee y devuelve `true/false` (`PS.markOK`); aviso «No se pudo anotar qué cambios faltan por enviar a tu cuenta» con exportación mientras no haya confirmación | P-22a/b |
| 4 | `applyRemote` ignoraba `writeLocal` | Devuelve el resultado; «confirmado en la cuenta» y «guardado aquí» se informan por separado (pie: «Progreso sincronizado con tu cuenta · no se pudo guardar en este navegador.» y aviso); reintentos locales | P-27, P-10 |
| 5 | Textos y avisos | `persistText`/`persistAlert` revisados para las 21 combinaciones local × cuenta: solo se afirma copia local si `local==='ok'`; «sincronizado» solo si `confirmed`; aviso grave siempre que no haya copia local ni confirmación | P-29 |
| 6 | Escenarios sin probar | Edición durante la conexión inicial (la decisión se toma tras leer la cuenta, con el estado de ese momento); fallo de la marca; cierre durante un envío (escritura llegada o no); estados divergentes con igual hora | P-21–P-25, P-28a/b |
| 7 | Copias recuperables sin verificar | `safeCopy()`: valida con `parseBackup`, guarda (rotación R-RESET), relee, revalida y compara el contenido. Si falla, **no se sustituye nada** | P-23, P-24, P-25, P-26 |

**Reapertura (decisión tras leer la cuenta, sin fusionar):**
- Contenido idéntico → `confirmed` sin escribir.
- Nada local → se aplica la cuenta.
- Cuenta más nueva → copia verificada de lo local si no estaba confirmado, y después se aplica. Sin copia verificada, no se aplica nada (`failed`).
- Local más nuevo → copia verificada de la versión de la cuenta si este dispositivo nunca la confirmó, y después se envía la local. Sin copia, `diverged`.
- **Igual hora y distinto contenido → `diverged`:**
  - se conserva la local;
  - la de la cuenta queda en una copia automática verificada;
  - no se envía nada (tampoco al seguir practicando) hasta que el usuario pulse «Usar la versión de este dispositivo» o restaure la copia.
  - No es una fusión: la fusión sigue siendo D6.
- Marca ausente, dañada o del formato rev1 → se trata como «nada confirmado» (más copias, nunca menos).

**Contraprueba:** las pruebas nuevas ejecutadas contra la compilación rev1 (`MF_FILE=…`) dan 32/45. Fallan, entre otras, P-19, P-23, P-24, P-25a/b, P-26, P-27 y P-29; P-10, P-14b, P-20, P-21b y P-22a fallan por la nueva semántica de textos o marca. Registro en la evidencia (`logs/contraprueba-rev1.txt`).

**Observación (resuelta en rev3, §5.3):** la vista Progreso decía «Tu progreso se guarda en este navegador y en tu cuenta» como texto fijo de la 1.1.2.

### 5.3 D2 rev3 · Puntos finales de la auditoría D2 rev2
La auditoría D2 rev2 confirmó 79/79 hashes, el SHA-256 del ZIP y los registros A y B idénticos, y consideró las correcciones sustancialmente satisfactorias. Pidió resolver 5 puntos.
Cambian `persist.js`, `remote.js` y, nuevo en BD-06, `progress.js`.

| # | Punto | Solución | Pruebas |
|---|---|---|---|
| 1 | `stashDamaged` no confirma y silencia fallos | `quarantineRemote()` llama a `stashDamaged` de la carga **sin modificarla** (la cuarentena completa es D3) y verifica releyendo `BAD_KEY`: debe contener exactamente el original. Si falla: `PS.hold='damaged'`, no se escribe nada en la cuenta (ni al practicar, ni al volver la red, ni al cerrar) y aparece un aviso grave. Tampoco se anuncia «se conservó una copia intacta» (`loadIssue` se restaura). «Reintentar» vuelve a intentar la cuarentena y solo con ella verificada continúa (si no hay nada local, aplica la versión reparada) | P-30a/b/c/d, P-31 |
| 2 | `keepLocal` con `divCopy=false` | `keepLocal()` reintenta la copia verificada y, si no la logra, no envía nada (devuelve `false` y avisa). El botón «Usar la versión de este dispositivo» solo aparece con copia verificada; sin ella se ofrece «Reintentar». `noteChange(force)` tampoco sustituye sin copia (cubre restaurar copias). Vale también para la divergencia por cuenta más antigua no confirmada | P-32a/b/c/d, P-33 |
| 3 | Visor: escrito ≠ duradero | En el visor, el pie dice «Escrito en este navegador (puede no conservarse al cerrar)». Mientras haya cambios pendientes (o al reabrir con cambios no confirmados durante la comprobación), aviso visible aunque `PS.local='ok'`. `__mf.persist()` expone `written` (escritura verificada) y `durable` (confirmado en la cuenta, o navegador normal con escritura verificada) | P-29v, P-34a/b/c/d, P-35a/b |
| 4 | Afirmación fija en Progreso | `persistNote()` dinámica y veraz en `<p id="bknote">`, actualizada en vivo por `showPersist()`. En el navegador normal sin incidencias, el texto es idéntico a la 1.1.2. `d1-golden` documenta la diferencia: retira `id="bknote"` antes de comparar y la cuenta en **GD** | P-36a/b/c/d; `d1-golden` GD + GV |
| 5 | Regresiones | 21 pruebas nuevas, entre ellas cuarentena fallida, copia divergente fallida y cierre durante el envío en el visor sin `localStorage` | `d2-persistence` 66/66 |

**Contraprueba:** las pruebas de rev3 contra la compilación rev2 dan 46/66; fallan 20 de las 21 nuevas. P-32c ya se cumplía en rev2.

**Riesgo residual (P-35b, documentado y no evitable en D2):** si el visor no conserva `localStorage` y la app se cierra antes de que la escritura llegue a la cuenta, lo pendiente se pierde. Ahora el usuario ve un aviso explícito mientras ese riesgo existe.

**Coordinación con D3:**
- rev3 no cambia `stashDamaged` ni la carga.
- D3 sustituirá la cuarentena de un solo hueco (`BAD_KEY`) por la cuarentena no destructiva completa (A-03). Debe conservar el contrato «verificada o no se sobrescribe».

### 5.4 D3 · Implementación (1.2.0-c)
Autorizada tras la auditoría D2 rev3 (aprobada con condiciones), exclusivamente en el entorno privado. Nuevo módulo `js/core/quarantine.js` (antes de `state.js`); cambian `state.js`, `persist.js`, `remote.js`, `progress.js` y `nav.js`. Estado v1 y formato de copia 1 sin cambios; `APP_VERSION` sigue en 1.1.2.

| # | Requisito de la autorización | Solución | Pruebas |
|---|---|---|---|
| 1 | Cuarentena duradera antes de sobrescribir; la copia temporal del visor no basta | Cada original dañado se guarda **intacto** en una entrada propia, direccionada por su huella de contenido: `monfrancais-v1-quarantine-<huella>` (formato `mon-francais-cuarentena-1`: origen, motivo, fecha, huella, original). Se verifica releyendo. Nunca sobrescribe otra entrada (colisión = no hecha). En el visor la cuarentena local **no cuenta** como duradera: hace falta la de la cuenta (`data/users/<id>/quarantine-<huella>`, verificada). Fuera del visor basta la local verificada. Sin cuarentena duradera no se escribe **nada** en ningún sitio | Q-02a, Q-04a–c, Q-05, Q-06a–c, Q-07a/b, Q-11, Q-12 |
| 2 | Documento remoto existente con estado ausente, nulo o inválido = dañado | `reconcile()` trata como dañado todo documento existente que no sea un objeto, sin `state`, con `state` nulo, texto, lista o inválido. Primero cuarentena (local y en la cuenta) y solo después se escribe. «No encontrado» leído de la caché = desconocido: no se escribe; se relee automáticamente | Q-09 (6 variantes + bloqueo + vacío local), Q-10, RM-03/03b, P-30a–d, P-31a/b |
| 3 | Reparación mínima, explícita, exportable y no destructiva | `repairMin()` conserva cada valor válido y solo rellena, sustituye, recorta o descarta lo inválido. Registra cada cambio (campo, valor original, valor reparado, acción), visible en «Ver la reparación propuesta». La reparación se usa **en memoria**; solo se guarda con «Aplicar la reparación» (que re-verifica la cuarentena). «Exportar la reparación» genera una copia de seguridad válida; «Descargar el original» entrega el original exacto. Si hay una copia válida en la cuenta o una copia automática, se ofrecen como alternativa y nunca se eligen solas | Q-02b–h, Q-03, Q-08a/b, Q-13a/b, Q-14 (300 daños aleatorios), LD-01…06 |
| 4 | Bloqueo de sobrescritura ante fallos de recuperación, incluidos reintentos | Mientras hay datos dañados sin cuarentena duradera (`QS.lock`): `noteChange`, `persistNow`, `pushRemote`, `keepLocal`, Restaurar, Reiniciar y Deshacer (`applyAtomic`) no escriben. «Reintentar» solo reintenta la cuarentena y nunca escribe progreso. Aviso grave permanente con «Descargar el original» y «Reintentar» | Q-04b, Q-07a, Q-09-bloqueo, P-30b/c |

**Cambios de semántica documentados:**
- LD-01…04: el original va a una entrada de cuarentena y la clave original no se sobrescribe hasta confirmar la reparación. Antes: copia única en `monfrancais-v1-damaged` y sobrescritura inmediata. La ranura `…-damaged` de la 1.1.x se conserva, de solo lectura, y aparece en la lista.
- RM-03: la reparación de una copia remota dañada ya no se aplica sola: se propone (RM-03b la aplica).
- RV-04/RV-05: Reiniciar y Restaurar **ya no se bloquean** con un valor interno inválido. El original queda en cuarentena y la copia previa se hace de la versión reparada válida. Resuelve el bloqueo de A-03 sin perder el original.
- P-30/P-31: la cuarentena exigida para la copia remota dañada es ahora la de la cuenta (duradera), no la ranura local.
- Progreso → «Datos en cuarentena»: lista las entradas con «Descargar».

**Contraprueba:** `d3-quarantine` contra la compilación D2 rev3 da 2/38 (solo Q-01, sin falsos positivos).

**Reservado:** escrituras concurrentes entre pestañas o dispositivos → D6. Diseño visual de los avisos → F2.

**Limitación conocida:** en el visor sin `db`, la cuarentena del visor no se considera duradera. Por eso no se puede aplicar la reparación ni reiniciar; solo descargar o exportar (Q-05). Es intencionado.

### 5.5 D3 rev2 · Correcciones de la auditoría D3
La auditoría D3 confirmó el SHA-256 del ZIP, los 81/81 hashes, la compilación y los registros A y B idénticos. La arquitectura es favorable; la aprobación queda pendiente de 7 correcciones. Cambian `quarantine.js`, `state.js`, `persist.js`, `remote.js`, `progress.js` y `nav.js` (todos ya declarados en BD-06).

| # | Corrección pedida | Solución | Pruebas |
|---|---|---|---|
| 1 | `applyAtomic` y `QS.useRemote` deben re-verificar la cuarentena como `qApply`; garantía centralizada | Punto único `qGuarded(fn)`: con datos dañados, vuelve a comprobar (y si hace falta rehace) la cuarentena duradera y solo entonces ejecuta la sustitución, de forma síncrona y con un pase de un solo uso (`QS.gate`). `applyAtomic` rechaza cualquier llamada sin ese pase. Pasan por él aplicar, empezar de cero, usar la copia de la cuenta, reiniciar, restaurar, deshacer, restaurar copias automáticas y recuperar. Antes de sobrescribir una copia dañada de la cuenta, `pushRemote` vuelve a comprobar su cuarentena (`PS.qPre`) | Q-15a/b, Q-16b |
| 2 | `retryQuarantine` debe re-comprobar las copias ya confirmadas y recuperarlas | `retryQuarantine` comprueba siempre la copia local y la de la cuenta, también si ya estaban confirmadas. Si una falta se rehace. Si está dañada (ilegible, o con un contenido que no corresponde a su huella) se aparta intacta a `…-danada-<hora>` y se rehace. Un original íntegro distinto con la misma huella (colisión real) nunca se toca y la cuarentena cuenta como no hecha | Q-12-ilegible/ajena, Q-16a/b/c |
| 3 | Sin durabilidad por caché o escrituras pendientes; bloquear si no se puede verificar | `serverGet`: solo vale una lectura con `metadata.fromCache===false` y `hasPendingWrites===false`, con hasta 3 lecturas. Sin metadatos no se puede verificar y no cuenta. Se aplica a la cuarentena en la cuenta, a las copias de versiones sustituidas y a la confirmación del progreso («sincronizado») | Q-17-caché/pendiente/sin-metadatos/progreso |
| 4 | Sin vaciado global automático; conservar el original y ofrecer alternativas | `repairMin` ya no devuelve un progreso vacío: si no es posible una reparación parcial válida, devuelve `state:null` («sin reparación automática»). No se ofrece «Aplicar». Se ofrecen, explícitamente, «Descargar el original», «Empezar de cero» (el original se conserva), la copia válida de la cuenta y las copias automáticas. En memoria, la app arranca vacía sin guardar nada | Q-03-no JSON/número/nulo, Q-03-elegir, Q-18a/b, Q-14 |
| 5 | Localizar, descargar y recuperar las cuarentenas de la cuenta tras cerrar el visor, sin copia local | `qAcctList()` lista los documentos `quarantine-*` de `data/users/<id>`. Progreso → «Datos en cuarentena» muestra las entradas locales y de la cuenta con «Descargar» (original exacto) y «Recuperar». Recuperar restaura el progreso si es válido, o su reparación parcial; usa `restoreData`, así que guarda copia previa y se puede deshacer | Q-19a/b/c; visor emulado |
| 6 | `safeCopy`: la copia temporal del visor no basta para sustituir versiones divergentes válidas | `durableCopy()`: fuera del visor basta la copia automática verificada (como en D2); en el visor hace falta una copia en la cuenta (`quarantine-*`, origen `sustituida`) verificada con lecturas del servidor. Se usa para la cuenta más nueva con cambios locales, para la cuenta no confirmada más antigua y para la divergencia con la misma hora. `keepLocal` re-comprueba la copia justo antes de enviar y la rehace si falta | P-37a/b/c; P-26, P-32, P-33 |
| 7 | Regresiones | 22 casos nuevos o reescritos en `d3-quarantine` (54 en total) y 3 en `d2-persistence` (70) | ver arriba |

**Cambios de semántica documentados:**
- **Q-03:** ya no se propone «progreso vacío»; vaciar solo ocurre con «Empezar de cero».
- **Q-12:** una entrada dañada en la clave de la cuarentena se aparta intacta y se rehace. Antes se bloqueaba sin recuperarla.
- **P-26, P-32, P-33:** en el visor, el bloqueo exige que fallen la copia local y la de la cuenta. Con solo la local fallida, la de la cuenta basta.
- **Simuladores de `db` en las pruebas:** ahora entregan los metadatos del servidor (`fromCache:false, hasPendingWrites:false`), igual que el `db` real del visor. Sin ellos nada se confirmaría: Q-17 prueba precisamente ese caso.

**Contraprueba:** con la compilación D3 rev1, `d3-quarantine` da 34/49 y `d2-persistence` 67/70; fallan todos los casos nuevos de rev2. El total de `d3` es menor porque un error de ejecución detiene su bloque.

**Visor emulado:** con el `db` del visor, la cuarentena del original local queda en la cuenta (duradera) y la clave original no se toca. Al reabrir sin nada local, Progreso la lista; se descarga exacta y «Recuperar» restaura la versión reparada con copia previa. El progreso se confirma con lecturas del servidor. Sin errores.

**Limitación:** la colisión real de huella (64 bits) no se puede fabricar en una prueba. Su rama está en el código, pero no se ejerce.

### 5.6 D3 rev3 · Correcciones de la auditoría D3 rev2
La auditoría D3 rev2 confirmó el SHA-256 del ZIP y los 87/87 hashes, revisó los registros A/B e inspeccionó el código. Pidió 6 puntos y sus regresiones. Cambian `quarantine.js`, `state.js`, `persist.js`, `remote.js` y `progress.js` (ya declarados en BD-06). El alcance no se amplía.

| # | Corrección | Solución | Pruebas |
|---|---|---|---|
| 1 | `reconcile` decide solo con `serverGet`, también con documentos inexistentes | `reconcile` lee con `serverGet`. Sin una lectura confirmada (caché, escrituras pendientes o sin metadatos), el estado remoto queda **desconocido**: `PS.hold='unread'`, no se aplica, no se confirma, no se envía nada y se relee automáticamente (3 veces, con espera creciente) o con «Reintentar». Sustituye a la comprobación anterior, que solo cubría «no encontrado» desde la caché | Q-10, Q-20a/b |
| 2 | Copia previa duradera en el visor antes de restaurar, reiniciar, deshacer o recuperar; atomicidad y vuelta atrás | `qGuarded(fn,verb,pre)`: en el visor, antes de esas operaciones se guarda una copia previa **duradera** del estado actual: en la cuenta (origen `previa`, verificada por el servidor) o, sin cuenta, descargada (`downloads.save` terminado). `applyAtomic` rechaza la operación si no llega con ese pase (`qPreOK`). Si el progreso cambia mientras se guarda la copia, no se hace nada. La transacción local, con copia previa en `PRE_SLOTS`, escritura verificada y vuelta atrás, no cambia. Fuera del visor, igual que antes | Q-21a…e; r-reset, b11 (AT) |
| 3 | `pushRemote` conserva `PS.qPre` hasta confirmar y revalida en cada reintento | `PS.qPre` solo se borra cuando la escritura queda confirmada por el servidor. Cada intento, reintentos incluidos, vuelve a comprobar la cuarentena antes de escribir; si falta, queda en `hold='damaged'` sin escribir | Q-22a/b |
| 4 | `qGetEntry` con lectura confirmada del servidor | Las entradas de la cuenta se leen con `serverGet`. Sin lectura confirmada no se descarga ni se recupera | Q-23 |
| 5 | Colisiones de huella por inyección controlada | `qHash` usa `window.__mfQHash` solo si existe, como inyección para pruebas; si no, `canonHash`. Pruebas con una huella fija: entrada local, documento de cuenta, copia dañada de la cuenta y copia de versión sustituida. En ningún caso se sobrescribe ni se aparta el otro original, y no se escribe nada | Q-24a…d |
| 6 | Presupuesto de tamaño | §5.7 | BD-03 |

**Ajustes de pruebas (fidelidad de los simuladores, no relajan criterios):**
- `r-reset` (RY): el simulador de `db` devolvía siempre «no existe» y no guardaba nada. Ahora guarda por ruta, como el `db` real; `__pushed` sigue registrando solo el progreso. Sin ello, ninguna copia previa en la cuenta podría verificarse.
- **Q-10:** la caché debe fallar en las 3 lecturas de `serverGet` para que el estado quede desconocido.
- **Inestabilidad del arnés en `d3-quarantine`, detectada en la primera ejecución A de rev3:**
  - Q-11 falló 1 vez; aislada, falló 3 de 30.
  - Causa: con el reloj simulado de Playwright, `p.reload()` a veces arrancaba la página nueva antes de que Chromium hiciera visibles las escrituras de `localStorage` de la anterior. La clave aparecía vacía y la siembra volvía a escribir el original.
  - No es un fallo de la app: la página recargada simplemente no veía los datos, así que no podía sobrescribir nada.
  - Solución en el arnés: la marca de siembra vive en la pestaña (`window.name`), y Q-02h y Q-11 reabren con una página nueva que recibe exactamente el `localStorage` anterior (`reopen`).
  - Q-02 y Q-11 repetidas 25 veces: 225/225.
  - Los registros de esa ejecución fallida se conservan en la evidencia.

**Contraprueba:** `d3-quarantine` contra la compilación D3 rev2 da 53/68; fallan Q-10 y todas las nuevas (Q-20…Q-24).

### 5.7 Presupuesto de tamaño (BD-03)
Referencia: la 1.1.2 congelada, 205 017 B. Límite vigente desde D1: **115 % = 235 769 B**.

| Entrega | `index.html` | % de la 1.1.2 | Incremento |
|---|---|---|---|
| D1 (1.2.0-a) | 201 448 B | 98,3 % | −3 569 B (compilación) |
| D2 (1.2.0-b) | 210 855 B | 102,8 % | +9 407 B |
| D2 rev2 | 214 998 B | 104,9 % | +4 143 B |
| D2 rev3 | 218 159 B | 106,4 % | +3 161 B |
| D3 (1.2.0-c) | 229 917 B | 112,1 % | +11 758 B |
| D3 rev2 | 234 401 B | 114,3 % | +4 484 B |
| **D3 rev3** | **235 558 B** | **114,9 %** | +1 157 B · **margen restante 211 B** |

**Reglas:**
1. **Nunca se eliminan contenidos, protecciones ni pruebas para cumplir el límite.** Si una entrega lo supera, BD-03 falla, la entrega se detiene y se pide una decisión.
2. El límite solo cambia con autorización explícita del usuario, registrada en §16, con el nuevo valor y su motivo. Nunca lo cambia Claude por su cuenta.
3. Cada entrega declara en su evidencia el tamaño, el incremento y el margen.
4. Se permite reducir tamaño sin perder nada (minificar o deduplicar código), siempre que `d1-golden` y todas las suites sigan iguales.

**Decisión del usuario (2026-12-16): el límite del 115 % queda sustituido** desde D4 + D5 por:
1. **Código** (JS, CSS y HTML sin `js/data/*`): **+8 % orientativo** por entrega respecto a la anterior. Si se supera, se declara y se justifica en la evidencia; no bloquea por sí solo.
2. **Datos pedagógicos** (`js/data/*`): **sin límite porcentual**; solo esquema válido y sin duplicados.
3. **Rendimiento** (bloqueante): `index.html` comprimido con gzip -9 **≤ 250 KB**, y análisis + primer pintado **≤ 1 s** con CPU ralentizada ×4 en Chromium, mediana de 5 cargas (reproducible). La carga real en iPhone se mide en AI-01b y no se declara sin ejecutarse.
4. Siguen vigentes las reglas 1, 3 y 4 de arriba: nunca se eliminan contenidos, protecciones ni pruebas para cumplir el presupuesto.

**Previsión registrada antes de la decisión (histórico):**
- **D4 (catálogo central e ids):**
  - añade datos (catálogo, alias) y código de resolución;
  - con 211 B de margen, **no cabe en el límite actual**;
  - antes de iniciarla hace falta una decisión sobre el presupuesto.
- **Propuesta, pendiente de decisión del usuario:**
  - medir por separado el código (JS/CSS) y los datos (catálogo y contenidos);
  - fijar un límite por entrega: por ejemplo, código ≤ +8 % sobre la entrega anterior y datos según el catálogo aprobado;
  - límite global orientativo para F1: ≤ 140 % de la 1.1.2 (≈ 287 KB);
  - vigilar el tiempo de carga en el iPhone dentro de AI-01b real.
- D5…D10: cada una declara su presupuesto en su autorización.
- **Revisión del límite (2026-12-16):** propuesta detallada en `PROPUESTA_SIMPLIFICACION.md` §6: código +8 % por entrega, datos pedagógicos sin límite porcentual y presupuesto de rendimiento (≤ 250 KB gzip, ≤ 1 s con CPU ×4). Pendiente de decisión (S-4); hasta entonces BD-03 sigue en 115 %.

**D3 (A-03): cuarentena no destructiva**
1. Validación estricta al cargar.
2. Si el estado es inválido, se intenta copiar el original **intacto** en cuarentena (`…-damaged`, con rotación propia).
3. **Si la cuarentena falla, el original no se sobrescribe**:
   - la clave original no se toca;
   - la app trabaja en memoria, en modo de solo lectura para esa clave;
   - avisa de forma explícita;
   - ofrece descargar el original y la reparación.
4. **Reparación mínima no destructiva:**
   - solo rellena o descarta lo inválido;
   - lista cada cambio (campo, valor original, valor reparado);
   - es exportable;
   - **solo se guarda si el usuario lo confirma**, con copia previa como en R-RESET.
5. Si existe una copia automática válida más reciente, se ofrece como alternativa: nunca se elige en silencio.

Resuelve el bloqueo de RV-04/RV-05 sin perder el original.

**Aceptación D2/D3:**
- Cuota, escritura y verificación fallidas → estado intacto, aviso, reintentos limitados.
- Cuarentena fallida → original intacto tras recargar.
- La reparación lista cada cambio y no se guarda sin confirmación.

## 6. D4 · Catálogo e ids en cuatro niveles
| Nivel | Qué identifica | Ejemplo |
|---|---|---|
| **Lexema** | la unidad léxica (forma de diccionario, categoría, género, h) | `lex:pain/n.m` |
| **Significado** | una acepción del lexema con su traducción | `sen:pain/n.m#1` (pan) |
| **Elemento pedagógico** | lo que se enseña y evalúa (vocabulario, regla, uso de artículo, fonema, excepción) | `voc:pain`, `rule:partitif-negation`, `phon:g-dur` |
| **Tarjeta** | una pregunta concreta sobre un elemento, con dirección | `card:voc:pain:fr-es` |

- **Ids existentes:** se conservan tal cual como ids de su nivel (`t04` tema; `parler` lexema verbal; `modal-de` error).
- **Cartas de la 1.1.2:** la tabla de alias se genera **una vez** desde la 1.1.2 congelada:
  - `v-tNN-i`, `r-tNN-i` y `c-…` → id de tarjeta permanente;
  - `faut` → `falloir`.
- **Alias:**
  - inmutables;
  - un alias apunta siempre a un id canónico, nunca a otro alias (sin cadenas ni ciclos);
  - un alias nunca coincide con un id canónico ni con otro alias (sin colisiones);
  - cada alias se registra con la versión en que se creó.
- **`ids.lock.json`:** cada id publicado, con su nivel y su versión. Las pruebas fallan si un id desaparece, cambia de nivel o se reutiliza.
- **No deduplicar solo por texto:**
  - dos elementos con el mismo texto pero distinto lexema, significado o función se mantienen separados (por ejemplo, *des* indefinido y *des* contracción; *est* verbo y *est* punto cardinal);
  - la detección de duplicados usa lexema + significado + tipo + función, y los candidatos se revisan a mano.
- **Campos preparados para F2:** `priority`, `tags` (FIA-1), `qc`, `freq` con fuente (C-6). Estados declarados y dominio calculado, separados.

**Aceptación D4:**
- Esquemas validados.
- Las 27 lecciones se generan desde el catálogo con el DOM igual al de la 1.1.2.
- Todas las cartas de la 1.1.2 se resuelven.
- La prueba de alias detecta ciclos, cadenas y colisiones.
- La prueba de duplicados no fusiona homógrafos.

## 7. D5 · Estado v2 y migraciones
**Cambios del estado v2:**
- Clave nueva `monfrancais-v2`; `monfrancais-v1` es de solo lectura.
- Ids canónicos en `stats`, `cards` y `status`.
- `prefs.ui`.
- `meta = { schemaVersion: 2, deviceId, resetGen, migrations: [...] }`.
- Campos de fusión (D6).

**Migraciones:**
- Funciones puras y ordenadas.
- **Idempotentes:** aplicar dos veces = aplicar una.
- **Recuperación ante interrupciones:**
  - un diario `…-migrating` registra la fase;
  - al reabrir con una migración a medias, se descarta lo parcial y se repite desde v1, que sigue intacto;
  - v2 solo se marca válido tras escribirlo y verificarlo.
- **Conservación campo por campo**, no solo totales:
  - cada valor de v1 tiene su destino en v2, con una tabla de correspondencia probada;
  - la prueba recorre v1 y comprueba cada `status`, cada contador `{ok,n}` de temas, verbos, etiquetas y confusiones, cada entrada de historial (fecha, modo, pregunta, acierto), cada carta `{b,d}` y cada preferencia;
  - los campos desconocidos se conservan en `meta.extra`.
- **Transacción:**
  1. validar v1;
  2. guardar una copia permanente en `…-v1-premigration`;
  3. migrar en memoria;
  4. validar v2;
  5. dibujar todas las vistas;
  6. escribir y verificar;
  7. si algo falla, la app sigue con v1.

**Respaldo v2:**
- Se importa v1 (con migración) y v2; se rechazan versiones futuras.
- **«Exportar para 1.1.2»:** formato 1 con los **ids originales recuperados desde los alias** (`faut`, `v-tNN-i`…), para que la 1.1.2 asigne el progreso a los mismos elementos. Los campos sin equivalente se omiten y la app lo avisa.

**Rollback probado con progreso nuevo:**
1. migrar;
2. practicar en 1.2.0 (respuestas, cartas, estados);
3. «Exportar para 1.1.2»;
4. restaurar en 1.1.2;
5. comprobar que el progreso nuevo aparece en los mismos ids de la 1.1.2 y que nada anterior se perdió.

**Aceptación D5:**
- Corpus sintético migrado sin pérdida, campo por campo: ejemplo, vacío, máximo, `faut`, 1.0.0, B-11 y los 3 tipos de carta.
- Idempotencia.
- Interrupción en cada fase.
- Fallos inyectados.
- Rollback con progreso nuevo.
- Verificador Python v2.

## 8. D6 · Sincronización con fusión (A-05/R-02)
| Mecanismo | Regla |
|---|---|
| **Contadores** | Por elemento y por dispositivo `{deviceId:{ok,n}}`; fusión = máximo por dispositivo |
| **Historial** | Unión por id de evento (uuid), orden determinista (fecha, deviceId, id), límite 150 |
| **Estados y preferencias** | Registro por elemento con `(lamport, deviceId)`; gana el mayor reloj de Lamport y, si empatan, el `deviceId` mayor (orden total y determinista) |
| **Generaciones de reinicio** | `resetGen` y `resetAt` (Lamport). Un reinicio sube la generación; al fusionar, los datos de generaciones anteriores al reinicio se descartan (no resucitan) |
| **Tombstones** | Todo borrado (carta, entrada, estado) deja una marca `{id, lamport, deviceId}`; un dato con reloj menor o igual al tombstone no reaparece. Las marcas se compactan solo cuando todos los dispositivos conocidos las han visto |
| **Desfase de reloj** | El orden usa relojes de Lamport, no la hora del dispositivo; la hora es solo informativa. Una hora remota imposible (futuro o anterior a la app) se ignora para ordenar |
| **deviceId duplicado** | Id aleatorio de 128 bits. **Al restaurar o importar un respaldo se genera siempre un deviceId nuevo**; los contadores del id anterior quedan congelados como histórico (solo lectura). Además, cada instalación publica un nonce: si llega una copia remota con el mismo deviceId y un nonce distinto, el dispositivo local cambia de id antes de seguir contando. Así dos dispositivos nunca incrementan el mismo contador |
| **Validación** | Una copia remota inválida nunca reemplaza ni contamina a la local |

**Pruebas:**
- **Convergencia:** dos y tres dispositivos, en cualquier orden de sincronización, llegan al mismo estado.
- **Idempotencia:** fusionar dos veces = una.
- **Concurrencia:** cambios simultáneos en el mismo elemento.
- **Sin resurrección:** un dato borrado o reiniciado no vuelve con la copia de otro dispositivo.
- **Reinicio en A y práctica en B, después sincronizar:** solo sobrevive lo posterior al reinicio.
- Relojes desfasados ±1 año.
- deviceId duplicado.

**Precisiones pendientes (registradas el 2026-12-15; se resuelven antes de D5/D6, sin bloquear D1):**
- **Colisión de deviceId antes de detectarla:** definir qué ocurre con los incrementos hechos por dos dispositivos con el mismo id entre la colisión y su detección por nonce (atribución, posible doble conteo, reparación).
- **Reinicios concurrentes:** reinicio en A y en B sin sincronizar entre ellos; regla de fusión de generaciones, con resultado determinista.
- **Práctica offline sin conocimiento del reinicio:** un dispositivo practica durante días sin haber recibido el reinicio; definir si esa práctica sobrevive, se descarta o se conserva aparte, y cómo se informa al usuario.
- **Lamport no demuestra cronología real** entre eventos concurrentes: solo da un orden total determinista. La política debe decir explícitamente qué decisiones se toman con ese orden y cuáles requieren preguntar al usuario o conservar ambas versiones.
- **Política escrita y casos de prueba de todo lo anterior antes de implementar D5/D6.**

## 9. D7 · Preferencias Crystal (sin cambio visual)
- `tokens.css`, atributo `data-theme`, modo Auto, preferencias del sistema (`prefers-reduced-motion`, `prefers-reduced-transparency`, `prefers-contrast`), `@supports` y `print.css`, **asignados al estilo actual**.
- `prefs.ui` persiste tras recargar, exportar, restaurar y sincronizar.
- **Aceptación:** instantáneas visuales idénticas a la 1.1.2 en los tres valores de `prefs.ui`, porque en F1 no hay rediseño.

## 10. D8 · Esquema fonético (F-17)
Entidades separadas:
| Entidad | Campos |
|---|---|
| **Fonema** | `phon:/ʒ/` · IPA fonológico entre / / |
| **Grafema** | `gra:ge`, `gra:gu+e/i`, `gra:gn` · grafía → fonema(s) |
| **Contexto** | condición (antes de e/i, final de palabra, entre vocales…) |
| **Realización** | variante fonética entre [ ] · `region` (Québec, Francia…) · `register` (formal/informal) · `source` obligatoria |
| **Aproximación** | claves de `legend.json`, una única leyenda |
| **Audio** | `human[]` con `src`, `license`, `validatedBy` · `tts: "practice-only"` |

- **H muette / aspirée por entrada léxica:** el campo `h` va en el lexema (`lex:haricot` = aspirée), no en la regla. Se aplica a las 10 palabras aprobadas.
- **Liaison contextual:** `liaison[] = { context (sintáctico y léxico), class: obligatoire|facultative|interdite, examples[], source }`; se evalúa por par de palabras en contexto, no por palabra aislada.
- **El TTS no evalúa la pronunciación:** ningún esquema permite marcar un ejercicio de audio TTS como evaluación.
- **Aceptación:** se rechaza una variante sin fuente; se rechaza un elemento fonético que mezcle niveles; carga la h de las 10 palabras.

**Precisiones (2026-12-15):**
- **Ids independientes del IPA:** `phon:zh` / `gra:ge`… son claves estables; el símbolo IPA es un campo y puede corregirse sin cambiar el id.
- **Varias pronunciaciones válidas** por palabra o contexto, sin una única «correcta».
- Tres niveles separados: **referencia fonológica** (/ /), **realizaciones regionales** ([ ], con región, registro y fuente) y **aproximaciones** para hispanohablantes (leyenda).

## 11. D9 · Bloques de lección y estados pedagógicos
**Lección:**
```
{ topic, objectives[], prerequisites[ids], blocks[] , exercises[ids], printable: { onlyMemo: bool } }
```
**Bloques:**
- `memo`, `comprendre`, `pratiquer` y **`astuces`**.
- Cada bloque tiene `items[]` (referencias al catálogo), `examples[]`, `exceptions[]` y `priority`.
- Solo referencias, nunca copias.

**Estados pedagógicos completos, en tres ejes separados:**
| Eje | Valores | Origen |
|---|---|---|
| **Declarado** | Non étudié · En cours · Étudié | El usuario lo marca (los estados guardados de la 1.1.2 se trasladan tal cual) |
| **Dominio calculado** | sin evidencia · en progreso · maîtrisé · à réviser | Las respuestas (umbrales de PROJECT_MASTER §4) |
| **Memorización calculada** | por memorizar · practicando · memorizado | Dominio + FSRS (F4/F5) |

La interfaz los mostrará por separado (F2). Ningún eje cambia otro de forma automática.

**Aceptación:**
- Esquema validado.
- Una lección de prueba con referencias inexistentes es rechazada.
- La prueba confirma que marcar un estado declarado no altera el dominio calculado, y al revés.

**Precisiones (2026-12-15):**
- **Orden pedagógico** explícito de los bloques y de las lecciones.
- **Referencias** (no copias) a técnicas de traducción, pronunciación y memorización.
- **Detección de prerrequisitos circulares**: un ciclo invalida el catálogo.
- **Selección de bloques imprimibles** por lección (no solo `onlyMemo`).

## 12. D11 · Taxonomía de errores
- **Categorías:** conjugación, concordancia, artículos, pronombres, negación, sintaxis, ortografía, fonética, vocabulario, comprensión, producción.
- **Error:** `{ id: "err:conj/modal-de", category, sub, refs[] (elementos y lecciones), legacy: ["modal-de"] }`.
- **Ids permanentes con subcategorías.** Las etiquetas de la 1.1.2 (`TAGS`) se conservan como alias `legacy`, y su contador se migra campo por campo.
- **La fonética no se diagnostica con TTS.** La categoría fonética solo admite errores escritos (por ejemplo, elisión `j'`/`je`) o evaluados con audio humano validado.
- Contenido de subcategorías: borrador de Claude, validación de ChatGPT.
- **Aceptación:** todas las etiquetas de la 1.1.2 se resuelven; ninguna categoría fonética se dispara desde audio TTS.

**Subcategorías (registradas el 2026-12-15):**
| Categoría | Subcategorías |
|---|---|
| Conjugación | raíz, terminación, persona, tiempo, modo, auxiliar, irregularidad |
| Concordancia | género, número, sujeto-verbo, participio |
| Artículos | definido, indefinido, partitivo, contracción, omisión |
| Pronombres | sujeto, reflexivo, COD, COI, y, en, posición |
| Negación | partículas, posición, alcance, artículo |
| Sintaxis | orden, interrogación, preposición, conector, estructura |
| Ortografía | acento, apóstrofo, elisión escrita, cedilla, letras, puntuación |
| Fonética | vocales, consonantes, nasales, liaison, enchaînement, H, ritmo, entonación |
| Vocabulario | significado, falso amigo, selección léxica, expresión, registro |
| Comprensión | información explícita, inferencia, contexto, intención |
| Producción | omisión, coherencia, adecuación, fluidez, consigna |

- Se admite **error no identificado** (`err:unknown`).
- Se admiten **diagnósticos múltiples justificados** para una misma respuesta, **sin duplicar las estadísticas del ejercicio**: el ejercicio cuenta una vez y cada diagnóstico se registra aparte.

## 13. D10 · Pruebas por entrega
| Entrega | Pruebas obligatorias (más todas las anteriores) |
|---|---|
| D1 | suites existentes contra `dist`; instantáneas DOM; compilación determinista; **AI-01: aislamiento del artifact de prueba** (escribir en el de prueba no cambia el principal, y al revés) |
| D2 | cuota, escritura fallida, verificación fallida, reintentos limitados, aviso visible; **entorno sin `db` y con `localStorage` no duradero → aviso visible (I-01)** |
| D3 | estado inválido → cuarentena; **cuarentena fallida → original intacto**; reparación explícita, exportable y confirmada |
| D4 | esquema del catálogo; alias sin ciclos ni colisiones; resolución de cartas de la 1.1.2; homógrafos no fusionados; `ids.lock` |
| D5 | conservación campo por campo; idempotencia; **migración interrumpida en cada fase**; fallos inyectados; rollback con progreso nuevo; verificador v2 |
| D6 | convergencia, idempotencia, concurrencia, sin resurrección; **sincronización después de reinicios**; desfase de reloj; deviceId duplicado |
| D7 | persistencia de `prefs.ui`; instantáneas visuales idénticas |
| D8, D9, D11 | esquemas; reglas de rechazo; separación de ejes; compatibilidad con las etiquetas existentes |

Cada entrega incluye:
- CHANGELOG;
- `TEST_CASES.json`;
- resultados de dos ejecuciones;
- evidencia del almacenamiento;
- ZIP con `MANIFEST.sha256`.

**Pendiente de validación real (no bloquea F1):** Safari en iPhone, iPad y Mac, y la cuota real. Se entrega una lista de comprobación manual.

**Niveles de prueba (S-1, desde D4 + D5):**
- **N1 · Núcleo**, en toda entrega: persistencia, cuarentena y reparación, respaldo e importación (compatibilidad 1.1.2), reinicio y deshacer, migración, motor de corrección. Dos ejecuciones cuando cambia el núcleo.
- **N2 · Regresión completa**: antes de publicar en el principal y al cerrar fase.
- **N3 · Real**: AI-01b en Safari (iPhone, iPad, Mac) y carga en iPhone; no se declara superada sin ejecutarse.
- **Retirada de referencias visuales antiguas (S-2):** `d1-golden` y BD-01 se retiran al empezar F2, **conservando sus regresiones funcionales** (interacciones, respuestas, navegación, ids) en una suite sin comparación visual con la 1.1.2.

## 14. Estrategia de reversión
| Nivel | Mecanismo |
|---|---|
| Código | La 1.1.2 queda congelada (etiqueta `v1.1.2` tras confirmar D-2); volver a publicar su `index.html` en el slug principal la restaura. |
| Publicación | Primero el artifact privado (aislamiento verificado); el slug principal solo tras la auditoría y la autorización. |
| Datos | `monfrancais-v1` nunca se modifica, y `…-v1-premigration` es permanente. «Exportar para 1.1.2» lleva el progreso nuevo con sus ids originales. |
| Migración | Transaccional, con diario y recuperación ante interrupciones. |
| Sincronización | Documento remoto propio de v2; el de v1 no se sobrescribe. |
| Entregas | Cada sub-versión es reversible a la anterior; v2 aparece solo en D5. |

## 15. Criterios de aceptación globales de F1
1. Todas las suites en verde contra el HTML compilado; dos ejecuciones idénticas.
2. Conservación campo por campo en el corpus de migración y en la ida y vuelta v1 → v2 → 1.1.2, incluido el progreso nuevo.
3. A-02, A-03 y A-05 cerrados con sus pruebas, incluidas la cuarentena fallida y la sincronización tras reinicios.
4. Ids en cuatro niveles; alias inmutables, sin ciclos ni colisiones; `ids.lock` en verde.
5. Esquemas v2 (estado, respaldo, catálogo, fonética, bloques, errores) y verificador Python v2.
6. Crystal: plomería y preferencias persistentes, sin cambio visual.
7. Aislamiento del artifact de prueba verificado; reversión a 1.1.2 probada. **Requisito obligatorio antes de publicar en el principal:**
   - validaciones manuales diferidas de AI-01b: B3-iOS, B6 en escritorio real y B5 (pasiva);
   - respaldo previo del principal.
   - Ninguna se declara superada sin ejecutarse.
8. Paquete de auditoría por entrega; aprobación de ChatGPT y autorización del usuario antes del slug principal.

## 16. Estado de autorizaciones
**Auditoría D3 rev3 (2026-12-16): aprobada con condiciones para desarrollo privado** (SHA-256 coincidente, 87/87 hashes, registros 324/324 revisados, código inspeccionado). **D3 cerrada** sin otra ronda completa.

**Decisiones del usuario (2026-12-16):**
- **S-1…S-7 adoptados** y **Crystal web** como referencia de F2 (`F2_CRYSTAL_REFERENCIA.md`), con estas condiciones:
  - conservar las regresiones funcionales al retirar las referencias visuales antiguas;
  - auditorías proporcionales al riesgo; los paquetes de alto riesgo incluyen el **código fuente inspeccionable**;
  - registrar los riesgos residuales de sincronización y de confirmación tras fallos de escritura local (BACKLOG R-06, R-07) y **resolverlos antes de publicar**;
  - presupuesto de tamaño nuevo (§5.7): código +8 % orientativo, datos sin límite porcentual, ≤ 250 KB gzip y ≤ 1 s reproducible;
  - tipografía del sistema, sin Google Fonts ni el plugin Liquid Glass instalado;
  - mantener accesibilidad, colores pedagógicos, preferencias y contenido opaco.
- **D4 + D5 autorizadas conjuntamente en el entorno privado:** catálogo central, ids permanentes, alias, migración v2 reversible, preservación íntegra del progreso y recuperación ante interrupciones (§17). **Implementadas como 1.2.0-d; en auditoría** con el paquete `audit/mon-francais-1.2.0-d-evidencia-D4D5.zip`.
- **Después:** D8 + D9 + D11 y F2 Crystal. No se adelantan otras fases.
- Siguen pendientes antes de publicar en el principal, cuando correspondan: AI-01b real, etiqueta remota `v1.1.2` y garantías de D6.

**Auditoría D2 rev3: aprobada con condiciones** (SHA-256 coincidente, 79/79 hashes, 251/251 pruebas por ejecución).
- **D3 (1.2.0-c) autorizada exclusivamente en el entorno privado**, con 4 requisitos: cuarentena duradera; documento remoto con estado ausente, nulo o inválido = dañado; reparación mínima, explícita, exportable y no destructiva; bloqueo de sobrescritura ante fallos, incluidos reintentos.
- **Implementada (§5.4)**, con paquete `audit/mon-francais-1.2.0-c-evidencia-D3.zip`.
- **Auditoría D3:** SHA-256 coincidente, 81/81 hashes, compilación verificada, registros A/B idénticos; arquitectura favorable con 7 correcciones. **Resueltas en D3 rev2 (§5.5)**, con paquete `audit/mon-francais-1.2.0-c-evidencia-D3-rev2.zip`.
- **Auditoría D3 rev2:** SHA-256 coincidente, 87/87 hashes, registros A/B revisados, código inspeccionado; 6 puntos. **Resueltos en D3 rev3 (§5.6, §5.7)**, con paquete `audit/mon-francais-1.2.0-c-evidencia-D3-rev3.zip`. **Aprobada con condiciones y cerrada (2026-12-16).** Presupuesto de tamaño decidido (§5.7).
- Reservado: concurrencia → D6; refinamiento visual de los avisos → F2.
- Pendientes antes de publicar en el principal (no superados): AI-01b real y etiqueta remota `v1.1.2`.

**Auditoría D1 rev3 (ChatGPT, 2026-12-15): favorable condicionada.**
- Verificó:
  - 67/67 hashes del manifiesto;
  - la reconstrucción exacta de la 1.1.2 (205 017 B) y el HTML compilado (201 448 B);
  - 3 respaldos con el verificador Python;
  - 179/179 pruebas cuantificadas.
- **Condición:** corregir la discrepancia de 40 frente a 19 pulsaciones y no silenciar fallos de interacción en `d1-golden`. Atendida (§4.1).

**D2 (1.2.0-b) autorizada exclusivamente en el entorno privado:**
- Requisitos: resolver A-02 e I-01; estados local, remoto confirmado, pendiente y fallido; nada de «sincronizado» sin confirmación; cambios pendientes protegidos; reintentos limitados y exportación de emergencia; fallos locales, remotos y simultáneos probados; conservar comportamiento, contenidos, ids y progreso.
- **Implementada (§5.1); detenida para auditoría. D3 no se inicia.**
- **Auditoría D2 (ChatGPT, 2026-12-15):** ZIP íntegro, 75/75 hashes, registros de ambas ejecuciones idénticos; aprobación pendiente de 7 hallazgos. **Corregidos en D2 rev2 (§5.2)**, con 16 regresiones nuevas (P-19…P-29), dos suites completas y paquete `audit/mon-francais-1.2.0-b-evidencia-D2-rev2.zip`. Detenida para auditoría.
- **Auditoría D2 rev2:** 79/79 hashes, ZIP coincidente, registros A y B idénticos; correcciones sustancialmente satisfactorias. 5 puntos finales **resueltos en D2 rev3 (§5.3)**, con paquete `audit/mon-francais-1.2.0-b-evidencia-D2-rev3.zip`. Detenida para auditoría; D3 no se inicia hasta su aprobación.
- Publicada solo en el artifact privado de prueba (`29e117fc-…`). El principal sigue en `1797270253-3e65`.
- Requisitos previos a publicar en el principal (pendientes, no superados): AI-01b real (B3-iOS, B6 en escritorio real, B5 pasiva) y etiqueta remota `v1.1.2`.

**Decisiones del usuario (2026-12-15, tras AI-01b automatizada):**
- **Pruebas manuales de AI-01b diferidas** al final de F1, como requisito obligatorio antes de publicar en el principal (§15.7).
- Durante F1, automatizar todas las pruebas posibles.
- El artifact principal permanece intacto. Claude no accede a ni modifica el progreso real del usuario.
- Las validaciones pendientes se registran sin declararlas superadas.
- **Etiqueta remota `v1.1.2`: sigue pendiente.**
  - Commit congelado `5de0ba85c78254e378d41a02f71ed2ce9c7d0d54`.
  - `index.html` sha256 `6ae3d3f21c7f3288c3a13e9b9769d28d0fd100a74692fa974bda3f574d3196db`.
  - La etiqueta local `v1.1.2` apunta a ese commit.
- **D1 en auditoría** con el paquete `audit/mon-francais-1.2.0-a-evidencia-D1-rev3.zip` (sha256 `85be5bf1…e4bf`). Claude se detiene hasta recibir el resultado. **D2 no se inicia.**

- D-1, D-2 y D-3 confirmadas; D1 autorizada e implementada (2026-12-15). **Detenido para auditoría.**
- **D2 requiere nueva autorización explícita.** No se publica en el artifact principal.
- **AI-01 no superada** (incidencia I-01, §4.3): aislamiento correcto; persistencia fallida por un artifact de prueba sin `db` en un visor sin `localStorage` duradero. El código de D1 no es la causa. D1 sigue abierta.
- Solución de I-01 autorizada y aplicada solo en el artifact de prueba (capacidades declaradas, aislamiento de los db verificado).
- **AI-01b automatizada** (§4.3):
  - B1, B2, B3, B4 y B7 superadas en servidor, visor emulado y app;
  - **B5 y B3-iOS no realizadas** (pendiente pasiva y validación final en dispositivo antes de publicar en el principal).
- Pendiente del usuario: crear la etiqueta `v1.1.2`.
- I-01 incorporada al requisito de persistencia de D2 (§5).
- En paralelo, sin bloquear: ChatGPT revisa las precisiones de D6, D8, D9 y D11.

## 17. D4 + D5 · Implementación conjunta (1.2.0-d)
Autorizadas juntas (2026-12-16) y entregadas como **una sola sub-versión, 1.2.0-d** (el plan de §3 preveía 1.2.0-d para D4 y 1.2.0-e para D5). `APP_VERSION` pasa a **1.2.0** y el respaldo al **formato 2**. Riesgo alto (datos del usuario): el paquete de auditoría incluye el código fuente completo.

### 17.1 D4 · Catálogo e ids
- **Generación única desde la 1.1.2 congelada** (`build/gen-catalog-d4.mjs`, ya ejecutado; no forma parte de la compilación): abre `5de0ba8:index.html`, lee su baraja y escribe `ids.lock.json` y `src/js/data/catalog-ids.js`.
- **Niveles implementados:** `tema` (27, `tNN`), `lexema` (15: los verbos de `V` + `falloir`), `elemento` (255) y `tarjeta` (327). Total 624 ids; 328 alias (327 cartas + `faut`).
  - Elemento: `voc:tNN:slug`, `rule:tNN:slug`, `conj:verbo:tiempo`. Tarjeta: `card:voc:tNN:slug:fr-es`, `card:rule:tNN:slug`, `card:conj:modal:tiempo:persona`.
  - El slug sale del texto francés (vocabulario) o de la forma incorrecta (reglas): sin acentos, minúsculas, `œ→oe`, máx. 48 caracteres, único dentro del tema.
  - **Los ids de elemento llevan el tema**: el mismo texto en dos temas da dos elementos (`voc:t16:il-faut` y `voc:t17:il-faut`). Así no se deduplica por texto; los candidatos a fusión se listan para revisión manual (INFO de `d45`), no se fusionan.
- **Desviación declarada:** el nivel *significado* (§6) no se puebla: el campo `sense` existe y vale `null` hasta la revisión lingüística (ChatGPT). Tampoco se pueblan `priority`, `tags`, `qc`, `freq` (preparados, `null`/vacío). El catálogo no guarda estados: declarado ≠ dominio.
- **Desviación declarada:** las lecciones no se generan desde el catálogo; el catálogo se deriva de los mismos datos (`TOPICS`, `V`) más la tabla de ids. El DOM sigue idéntico al de la 1.1.2 (`d1-golden` GV/GP). La generación desde el catálogo se hará cuando D9 cambie la estructura de las lecciones.
- **Alias:** inmutables, con versión de creación; nunca encadenados, sin ciclos ni colisiones con ids canónicos (C-10; el verificador se prueba con tablas defectuosas, C-11). Cada alias apunta a la carta con el mismo texto que tenía en la 1.1.2 (C-09, huellas en `ids.lock.json`).
- **`ids.lock.json`:** las pruebas fallan si un id desaparece, aparece sin registrar, cambia de nivel o cambia de texto (C-03…C-05).
- **Presupuesto:** código +5,1 % sobre `d788c7d` (orientativo +8 %); datos 98,6 KB sin límite; gzip 87,6 KB ≤ 250 KB; carga ≤ 1 s (`perf-budget`, mediana ~0,2–0,3 s con CPU ×4).

### 17.2 D5 · Estado v2
- **Claves:** `monfrancais-v2` (estado), `…-v2-sync`, `…-v2-prerestore` (3 copias), `…-v2-migrating` (diario), `…-v1-premigration` (copia permanente). **`monfrancais-v1` es de solo lectura**: nunca se escribe ni se borra. Las copias automáticas de la 1.1.2 (`…-v1-prerestore*`) se listan y se restauran migradas, nunca se escriben.
- **Cuenta:** documento nuevo `data/users/<id>/progress-v2`. El documento `progress` de la 1.1.2 se lee solo si no hay v2 (se migra en memoria) y **nunca se escribe**; si está dañado, va a cuarentena como en D3.
- **Estado v2 = v1 + `meta`** `{schemaVersion:2, migrations:[{from:1,to:2}], extra?}`:
  - `cards` con ids canónicos (`/^card:[a-z]+:[a-z0-9:-]+$/`); `prefs.lab.modal` guarda `falloir` (el motor sigue usando `faut` mediante `labIn`/`labOut`);
  - `status`, `future`, `stats` (temas, verbos, etiquetas, confusiones), `hist` y `savedAt` pasan **tal cual** (sus claves ya eran ids de su nivel);
  - campos desconocidos de v1 y cartas sin alias → `meta.extra` (y `meta.extra.cards`); `toV1` los devuelve;
  - la validación v2 es estricta: rechaza ids de carta de la 1.1.2, `faut`, campos desconocidos, falta de `meta` y `schemaVersion ≠ 2`.
- **Diferido (declarado):** `meta.deviceId` y `resetGen` → D6 (la migración no lleva hora ni id de dispositivo para ser determinista: M-04); `prefs.ui` → D7/F2; campos de fusión → D6.

### 17.3 D5 · Migración y recuperación
- **Pura, determinista e idempotente:** `migrateV1` (misma entrada → mismos bytes en cualquier dispositivo), `migrateAny` (v2 → sin cambios), `toV1(migrateV1(x)) = x` exacto, incluso el orden de campos (M-02).
- **Al abrir:** si hay diario y v2, el v2 se copia aparte (`monfrancais-v2-descartado`) y se repite desde v1 (I-02, I-12), **salvo** que ese v2 sea válido y ya no coincida con la migración del v1: entonces contiene progreso posterior (el diario no se pudo cerrar tras una escritura verificada) y manda ese v2 (I-11; añadido en la revisión previa a la entrega, porque repetir desde v1 lo habría dejado sin mostrar); si hay v2 sin diario, manda v2; si solo hay v1 válido, se migra en memoria; si el v1 está dañado, cuarentena del original + reparación propuesta ya migrada (D3).
- **Transacción (`migCommit`), en este orden:** (1) dibujar todas las vistas con v2; (2) copia permanente del v1, verificada (`keepCopy`: si la clave base u otra alternativa guarda otro contenido —incluida una colisión de huella— se usa el siguiente sufijo libre `-2`, `-3`…; nunca se sobrescribe; I-14). Las copias `-descartado` siguen la misma regla (I-15); (3) abrir el diario, verificado; (4) escribir v2 y verificarlo; (5) cerrar el diario. Solo entonces v2 cuenta como escrito.
- **Diferencia con §7 (declarada):** si algo falla, la app sigue con el estado **migrado en memoria** (no con v1), con el aviso «no se pudo completar la actualización del formato; tu progreso de la 1.1.2 sigue intacto» y sin escribir nada; v1 queda intacto en disco. Cada escritura posterior reintenta la transacción completa, con lo practicado mientras tanto (I-03…I-06). Motivo: volver a v1 obligaría a convertir de nuevo cada respuesta.
- **Sincronización (rev2, auditoría D4+D5):** la marca de la 1.1.2 **no se hereda**: confirmaba el documento `progress`, no `progress-v2`, y el estado podía tener cambios posteriores. La marca v2 empieza vacía y solo se confirma tras escribir y releer `progress-v2` del servidor (A-05…A-08). Con la cuenta solo en formato 1, lo que coincide o se adopta se envía a `progress-v2` en lugar de darse por confirmado (corregía también un «sincronizado» sin escritura v2, visible en A-06 contra la compilación anterior).
- **Respaldo:** se importan formato 1 (migrado) y 2, también como texto; se rechazan versiones futuras y formato 2 con ids de la 1.1.2. **«Exportar para 1.1.2»** genera formato 1 con los ids originales; avisa de las cartas sin equivalente (hoy 0). `BACKUP_SCHEMA_V2.json` y `verify_backup.py` validan el formato 2.
- **Rollback probado con progreso nuevo** (X-01/X-02): migrar → practicar, valorar cartas, cambiar un estado → «Exportar para 1.1.2» → restaurar en la 1.1.2 congelada → el progreso nuevo aparece en los mismos ids y no se pierde nada anterior.

### 17.4 Hallazgo durante las pruebas
- **Defecto latente de la 1.1.2:** un estado con `prefs.lab.verb` = `pouvoir`/`devoir` (válido para el esquema, imposible desde la interfaz) hace fallar el dibujo del laboratorio (también en la 1.1.2). En la 1.2.0 habría bloqueado la migración (fase «vistas»). **Corrección:** `labIn` sustituye ese verbo por el predeterminado **solo en ejecución**; el dato guardado no cambia hasta que la persona toca el laboratorio. Regresión: caso de corpus «laboratorio con verbo no elegible» (M-01…M-03).

### 17.5 Pruebas
- Nuevas: `d45-catalog-migration` 75/75 (C-01…C-12, M-01…M-05 sobre 9 casos de corpus, I-01…I-13, X-01/X-02, A-01…A-05, B-01…B-05) y `perf-budget` 3/3.
- Adaptadas a v2 sin rebajar lo que comprueban: `d1-golden` 26/26, `d2-persistence` 70/70, `d3-quarantine` 68/68, `b11-restore` 33/33, `r-reset` 43/43, `phase0-backup-export` 22/22, `phase0-compat` 39/39, `ai01b-reopen` 10/10, `ai01-persistence` 8/8.
- Ejemplos: el de la 1.1.2 se regenera con la 1.1.2 congelada (idéntico); nuevo `backup-sample-anon-v1.2.0.json` (formato 2), regenerado idéntico.
- **Inestabilidad del arnés en `d45` (no de la app), detectada antes de la entrega:** tras añadir B-05, dos ejecuciones dieron 70/72 y 68/72 (M-03 e I-02). La página reabierta con `p.reload()` leía el `localStorage` vacío, la misma causa que en `d3-quarantine` rev3 (§5.6). Se aplicó la misma solución: reabrir con un contexto nuevo que recibe exactamente el `localStorage` anterior. Después: 4 ejecuciones seguidas 72/72 (52 reaperturas) y las ejecuciones A y B completas. Los registros fallidos se conservan en la evidencia.
- **Contraprueba por mutación:** 10 mutantes de 1.2.0-d, cada uno sin una protección (copia permanente, campos desconocidos, diario, alias en «Exportar para 1.1.2», verbo no elegible, verificación de escritura, determinismo, v2 con progreso posterior, solo lectura de v1, `faut`→`falloir`); **los 10 detectados** (de 55/75 a 74/75; M7 deja 19/74 porque un bloque termina en error controlado). La primera tanda mostró dos huecos de la suite, corregidos antes de la entrega: M6 (escritura sin verificar) no se detectaba → nuevo I-13, almacenamiento que acepta sin guardar; M7 abortaba la suite → cada bloque convierte un error inesperado en FAIL con su motivo. Registro completo en la evidencia (`logs/contraprueba-mutaciones*.txt`).
- **No probado (no se declara superado):** visor real (AI-01b real), etiqueta remota `v1.1.2`, garantías de D6, R-06 y R-07.

### 17.6 Rev2 · Correcciones de la auditoría D4+D5 (2026-12-16)
Auditoría: SHA-256 coincidente, 100/100 hashes, registros A/B y código de migración inspeccionados; **aprobación condicionada a dos correcciones focalizadas**:
1. **No heredar la confirmación remota del v1.** Eliminado el traslado de `monfrancais-v1-sync` en `migCommit`; en `reconcile`, con la cuenta solo en formato 1, `confirmedNow` envía a `progress-v2` y la confirmación llega solo de la escritura releída. Regresiones A-05 (reescrita), A-06, A-07, A-08.
2. **Copias alternativas protegidas frente a colisiones** (`keepCopy`, huella inyectable solo en pruebas con `__mfPHash`). Regresiones I-14, I-14b, I-15.
- Contraprueba: la suite contra la compilación auditada (`10d31a5`) da 75/81; fallan exactamente A-05…A-08, I-14 e I-15.
- **N1** (núcleo, `tests/run-n1.sh`) en dos ejecuciones: A (árbol de trabajo) y B (clon limpio con `npm ci`). Sin auditoría completa.

## 18. D8 + D9 + D11 · Bloque pedagógico (1.2.0-e)
Autorizado tras la auditoría D4+D5 (2026-12-16), junto con la revisión lingüística y el registro de la clase del 2026-12-16. **Sin cambio visible** (`d1-golden` 26/26) y **sin cambio de estado** (la migración da el mismo v2, L-07): solo datos, esquemas y validadores que F2 usará. Riesgo bajo para el progreso: N1 completo, `d8911-pedagogy` nueva y contraprueba.

### 18.1 Revisión lingüística en el catálogo
- Niveles nuevos: **identidad** (`ling:<slug de la forma correcta>`, 228) y **significado** (`sense:<ling>:<n>`, 159: uno por traducción distinta). Cada elemento lleva `ling`, `sense` y `ctx` = `{topic, rol: vocabulario|correccion|conjugacion, incorrecta?, explicacion?}`.
- La identidad es siempre una forma correcta: el validador rechaza una identidad igual a una forma incorrecta y una regla fuera de su ejercicio de corrección.
- **Ids preservados:** los 624 ids de 1.2.0-d no cambian (aunque `rule:t02:je-suis-faim` se derive del texto incorrecto: un id es una clave, no una afirmación lingüística). Las 327 cartas y el progreso, intactos.
- Temas «Más adelante» (`f0`…`f15`) incorporados al catálogo con sus ids de la 1.1.2.

### 18.2 D8 · Fonética (`js/data/phon.js`)
- 7 aproximaciones (leyenda única de la 1.1.2), 4 fonemas (IPA **borrador**), 6 contextos, 9 grafemas, 22 lexemas de clase (h solo en las 10 palabras aprobadas), 2 entradas de liaison (obligatoire, interdite) con fuente, 8 temas fonéticos de la clase del 2026-12-15 anclados en `f15` y declarados «En cours».
- **0 realizaciones regionales:** sin fuente documentada no se crea ninguna. Audio humano vacío; `tts: practice-only`.
- Validador: niveles separados (no se mezclan campos), `/ /` para fonemas y `[ ]` para realizaciones, fuente obligatoria, referencias existentes, h por lexema, TTS nunca evalúa (`validateExerciseAudio`).
- Desviación: los ids de fonema siguen `phon:<clave>` (independientes del IPA), en lugar de `phon:/ʒ/` como en el ejemplo de §10, por la precisión «ids independientes del IPA».

### 18.3 D9 · Lecciones y estados (`js/data/pedagogy.js`)
- Esquema de lección y bloques (comprendre, pratiquer, memo, astuces) con orden explícito, solo referencias, bloques imprimibles seleccionables y detección de prerrequisitos circulares.
- **Tres ejes separados** (`pedAxes`): declarado (los valores guardados se leen con `DECL_OF`, sin cambiarlos), dominio calculado (sin evidencia / en progreso; **no** se declara maîtrisé porque el estado no guarda por tema los días ni las producciones), memorización (F4/F5).
- **Registro de clases** (`CLASS_LOG`): 2026-12-15 (fonética, 22 palabras) y **2026-12-16 (futur proche `f0` y présent continu `f2`, «En cours»)**, con la lección `lec:futur-proche-present-continu` y su plan por fase (BACKLOG). Se aplicará en F2 solo donde el usuario no haya marcado nada.

### 18.4 D11 · Errores (`js/data/errors.js`)
- 11 categorías con sus subcategorías (§12), 19 errores con id permanente `err:<categoría>/<sub>` y `err:unknown`. Las 19 etiquetas de la 1.1.2 son alias `legacy`; `lec-tNN` → `err:unknown` con referencia al tema.
- **Desviación declarada:** los contadores `stats.tags` no se migran (el estado v2 conserva las claves de la 1.1.2 y se resuelven al leer): migrarlos cambiaría el estado sin beneficio hasta que F2 los muestre.
- Diagnósticos múltiples sin duplicar estadísticas (`errTally`). La categoría fonética solo admite evidencia escrita o de audio humano.

### 18.5 Pruebas
- `d8911-pedagogy` 26/26 (L-01…L-08, P-01…P-06, E-01…E-05, D-01…D-06, U-01), con casos sintéticos que cada validador debe rechazar. Contra la compilación rev2 no puede completarse (1/5; sin esquemas).
- `ids.lock.json`: +495 ids (`since: 1.2.0-e`), ninguno anterior cambiado (`build/update-lock.mjs` se niega a escribir si uno desaparece o cambia de nivel).
- N1 en dos ejecuciones (A y B en clon limpio) más `d1-golden` y `d8911-pedagogy`.
- Presupuesto: código +3,8 % sobre `fb581fb`; datos sin límite; gzip ≈ 94 KB.


## 19. F2 Crystal · 1.3.0-a (2026-12-16)
Autorización: «D8+D9+D11 aprobadas. Cerrar este bloque e iniciar F2 Crystal en privado». Bloque pedagógico 1.2.0-e **cerrado**.

### 19.1 Implementado
- **Vidrio** solo en `.top` y `.nav` (≤ 2 superficies con `backdrop-filter`); tarjetas, tablas, avisos, búsqueda y pie opacos. `@supports` sin desenfoque → fondo opaco. Transparencia reducida (preferencia o `prefers-reduced-transparency` / `prefers-contrast`) → opaco.
- **Temas:** tokens con `[data-theme]` y `prefers-color-scheme` para Automática. Un script previo al pintado aplica `prefs.ui` sin parpadeo.
- **Texto sobre vidrio:** siempre `--ink`; la sección activa es una cápsula opaca (`--nav-sel`). Peor caso medido: 5,39:1 (claro) y 5,48:1 (oscuro).
- **Navegación:** 5 grupos con subsecciones (`#subnav`): ≤ 600 px barra inferior; 601–1024 px barra flotante superior; ≥ 1025 px barra lateral de 240 px. Ruta por defecto: Aujourd’hui (`#hoy`). Rutas e ids existentes conservados.
- **Bloques** en el orden À comprendre → À mémoriser → Astuces → À pratiquer (`BLOCK_TYPES`, validado por `validateLessons`). «En pocas palabras» visible; «Para qué sirve», comparaciones y astuces extra en `details` cerrados.
- **Estado «En cours»:** `futSt(i)` = valor guardado, si no `ref` (FST «En cours») cuando el tema figura en `CLASS_LOG`, si no el valor por defecto. Etiquetas STS / FST en el eje declarado. Nada se escribe al mostrar.
- **Clase de fonética:** fecha corregida a 2026-12-14 (`fecha`), id bloqueado `clase:2026-12-15` intacto (`declaradoEl` 2026-12-15).
- **Significados** (`senses.js`): campo, tipo, definición, registro, Québec, nota y temas; `validateSenses` exige definición y distinción en las identidades polisémicas. Ids `sense:<slug>:<n>` reutilizados; +17 nuevos.
- **`prefs.ui`** (`theme` auto/light/dark, `transparency` normal/reduce) en `vState`, `repairMin` y `BACKUP_SCHEMA_V2.json`. `APP_VERSION` sigue en 1.2.0 (sin cambio de formato).

### 19.2 Desviaciones declaradas
- **Presupuesto de código** +19,5 % sobre `041fc49` (orientativo +8 %): 4 vistas nuevas (Aujourd’hui, Clases, lección, Bibliothèque), navegación adaptable y CSS reescrito. El contenido de la lección se movió a datos (`lessons-f2.js`). gzip 108 738 B ≤ 256 000 B.
- **`d1-golden`:** GP (DOM completo frente a la 1.1.2) retirado; GV compara solo `#view` en labo, práctica y progreso. G0, GD, GI y GS siguen.
- Fórmulas: un «!» dentro de una pieza marca solo esa palabra en rojo (en la 1.1.2 aparecía literal).
- Contenido de `lec-fppc` y definiciones de significados: borrador de Claude, **pendiente de revisión de ChatGPT**.

### 19.3 Pruebas
- `f2-crystal` 37/37 (C-01…C-25, a 390 / 820 / 1280 px, claro y oscuro), con contraste en `tests/results/f2-contraste.json` y 49 capturas a escala 2.
- N1 en dos ejecuciones (A en el repositorio, B en clon limpio).
- No superado (pendiente): N3 en Safari / iPad / iPhone / VoiceOver, AI-01b real, etiqueta remota `v1.1.2`, garantías D6, R-06, R-07.

### 19.4 Crystal Lagune · 1.3.0-b (2026-12-16)
- Autorización: «Añade el vídeo Admin Dashboard V2 como segunda referencia visual de Crystal F2», con la fusión de Bento, glassmorphism con fondo ambiental y Liquid Glass. Detalle en `F2_CRYSTAL_REFERENCIA.md` §10.
- Archivos: `styles/app.css`, `html/body.html` (capa ambiental e indicador de navegación), `js/ui/crystal.js` (Aujourd’hui y Bibliothèque en Bento, indicador, luz, entrada), `js/ui/nav.js` (llama a `viewEnter`). Sin cambios en datos, estado, ids ni copias.
- **Cambio de criterio declarado:** el desenfoque pasa de 2 a 3 superficies (se suma el control de subsecciones). Los mosaicos del panel son translúcidos y sin desenfoque; el contenido pedagógico sigue opaco.
- Pruebas actualizadas: C-01 (mosaicos sobre la luz ambiental más intensa; texto activo en `--nav-on`), C-02 (máx. 3; desenfoque permitido solo en `#subnav>.segc` dentro de las subsecciones), C-09 (superficie oscura `#0d1f25`). Las capturas esperan 0,8 s a que termine la entrada.
- Presupuesto: código +6,7 % sobre `f393117` (orientativo +8 %).
- La animación de entrada se limitó a la opacidad en las vistas con ejercicios: el desplazamiento hacía fallar `d3` (Q-21, elemento «no estable» con reloj simulado).
- N1: B OK; A con RF-02c intermitente (R-08, BACKLOG). No se declara superado.

### 19.5 R-08 · Testigo y compuerta de almacenamiento · 1.3.0-c (2026-12-16)
- Autorización: «Auditoría preliminar de Crystal Lagune 1.3.0-b… Priorizar R-08». Dirección visual aceptada de forma provisional; F2 no aprobada.
- Archivos: `js/core/guard.js` (nuevo), y cambios en `persist.js`, `state.js`, `migrate.js` y `remote.js` (llamadas a la compuerta y al testigo, y regla de arranque vacío en el visor). `manifest.json`: entrega `1.3.0-c`, base `caae730`, todos los archivos del núcleo declarados.
- Diagnóstico: `tests/r08-diagnosis.js`. Matriz `file://`/HTTP × incógnito/perfil persistente × carga 0/6. Por documento registra origen, clave de almacenamiento, lo que ven la página y el navegador, eventos, escrituras y controles. Resultado en `tests/results/r08-diagnostico.json`.
- Comportamiento:

  | Situación | Qué hace la app |
  |---|---|
  | Sin testigo | Primer uso: normal. |
  | Progreso ausente y testigo con hora | Estado `empty`. |
  | Progreso más antiguo, o misma hora con otra huella | Estado `stale`. |
  | `empty` o `stale` | Nada se escribe; los reinicios y restauraciones se rechazan con un motivo. |
  | «Volver a comprobar» | Carga el progreso si vuelve a verse, sin reescribirlo. |
  | «Seguir con lo que muestra esta pestaña» | Pide confirmación en dos pasos. |
  | `checking` | Las escrituras se aplazan. |
  | Sin IndexedDB | `ok` no verificado. |
  | Datos dañados (D3) | Los gestiona la cuarentena. |

- Cambio de criterio declarado: `d2` P-24. Lo practicado sobre un arranque vacío ya no sustituye una versión más antigua de la cuenta.
- N1 en `e8ae103`: A OK y B (clon limpio) OK. `perf-budget` 3/3 y `diagnosis-ui` sin errores (sueltas). N2 completa no ejecutada.
- Pruebas: todas sobre HTTP local (`lib-http.js`). `f2-crystal` C-06 no cuenta el servidor local como externo. Nueva `r08-storage` (50/50), en N1 y N2. No se añadieron esperas fijas, reintentos ni exclusiones. R8-10 repite la preparación hasta que un documento vea la semilla: es la condición de partida en `file://`, con límite.

### 19.6 B-12 · Continuidad de ejercicios · 1.3.0-d (2026-12-16)
- Autorización: «Reforzar el requisito F01 existente… 10. Continuidad de ejercicios y gestión de errores… Identificar la causa raíz, asignar un ID al fallo y priorizar su resolución sin adelantar fases ni modificar el artifact principal».
- Id: **B-12** (BACKLOG, «Errores confirmados»). F-01 se refuerza y audita en su entrada existente (BACKLOG, «Aprobado para F3»); no se implementa.
- Causa raíz: la posición de cada secuencia estaba solo en memoria y se ponía a cero en cada redibujado (adoptar la cuenta en el visor, navegar y volver, recargar, cuarentena, `probeViews`). Tras el último ejercicio se volvía al 1 y un error solo ofrecía «Siguiente».
- Archivos: `js/ui/runner.js` (nuevo: posición por secuencia, resumen, repaso, reinicio voluntario, saneamiento de ejercicios guardados), `exercise.js` («Réessayer», «Passer», explicación sin revelar la respuesta en el primer error, registro solo del primer intento), `practice.js`, `lessons.js`, `crystal.js`, `nav.js`, `state.js` (`probeViews` sin escrituras de posición) y `remote.js` (las posiciones de la pestaña se conservan en memoria al adoptar la cuenta). `manifest.json`: entrega `1.3.0-d`, base `74c01e5`.
- Comportamiento:

  | Situación | Qué hace la app |
  |---|---|
  | Respuesta incorrecta | Se queda en el ejercicio; explica el error; «Réessayer» repite solo ese ejercicio y «Passer» sigue y lo deja pendiente. |
  | Respuesta correcta | Avanza al siguiente ejercicio. |
  | Redibujado, navegación, recarga, cierre y reapertura | Se vuelve al mismo ejercicio; los ya resueltos se conservan. |
  | Fin de la secuencia | Resumen (a la primera, tras reintentar, pendientes) y «Repasar solo los errores». El repaso no cambia las estadísticas. |
  | Reiniciar | Solo con «Empezar de nuevo» (temas, lección) o «Empezar otra sesión» (Práctica), con confirmación en los temas. |
  | Estadísticas | Cuentan el primer intento de cada ejercicio por secuencia; reintentos y repasos no las inflan. |
  | Solo mostrar una vista | No escribe nada (el ejercicio nuevo de Práctica vive en memoria hasta responder o pasar). |

- Alcance: quiz de los 27 temas, lección de clase fppc y Práctica (mixto, reconocimiento, conjugación, transformación, traducción, detección de errores, ordenar). Fuera de alcance a propósito: examen (sin reintentos por diseño), conversación (respuestas abiertas; ya continuaba) y flashcards (repetición espaciada propia).
- Limitaciones declaradas: reiniciar estadísticas conserva `prefs.runs`; si cambia el número de preguntas de un tema, su secuencia empieza de nuevo; tras adoptar la cuenta en el visor, las posiciones de la pestaña se envían con la siguiente respuesta como un cambio normal; recargar Práctica antes de responder muestra otro ejercicio (aún no respondido, no cuenta).
- Cambio de criterio declarado en `d1-golden`: el botón «Passer» se retira antes de comparar; la secuencia aleatoria y el estado tras practicar difieren a propósito de la 1.1.2 y se informan (INFO); se siguen exigiendo DOM idéntico (labo, práctica, progreso), la misma mecánica de interacción y el estado idéntico tras recorrer las vistas. Ayudantes de `d2`, `d3`, `d45`, `f2-crystal`, `ai01` y `diagnosis-ui`: tras un error pulsan «Passer» si no hay «Siguiente».
- Pruebas: nueva `b12-continuity` (43/43), en N1 y N2. Regresión completa local (N2, `run-all.sh`) OK antes del commit. Auditoría de F-01: `tests/f01-audit.js`.

### 19.7 B-12 rev2 · 1.3.0-e (2026-12-16)
Condiciones de la auditoría de 1.3.0-d (B-12 aprobado condicionalmente):

| Condición | Implementación | Pruebas |
|---|---|---|
| 1. Un solo «Passer» | `showFb` retira `.passm` (botón de la fila principal) | B12-17, d1-golden P0/P1/GN |
| 2. Ejercicio mostrado conservado sin contar | borrador `monfrancais-v2-draft` = {ejercicio, modo, enfoque, huella de la sesión}; se descarta si la sesión cambia; no se escribe en `probeViews` | B12-18a–d |
| 3. Reinicio con secuencias | `resetStats` quita `prefs.runs` dentro de `applyAtomic` (copia previa, verificación, «Deshacer»); `runReset` limpia memoria y borrador; `runCarry` solo conserva una secuencia local con `t` > `savedAt` de la cuenta | B12-19a–d, B12-23 |
| 4. Validación, futuro, restauración, cuarentena, sincronización | `runsErrors` (≤ 64 claves, ≤ 64 KB, clave válida, campos permitidos, índices y contadores coherentes, ≤ 500 preguntas, ≤ 20 errores) en `vState` y `parseBackup`; `v > 1` se acepta y no se sobrescribe (`RUNMEM`); `repairMin` descarta solo la secuencia dañada; conflictos entre dispositivos → D6 | B12-20a–d, B12-21a–c, B12-22a–d |
| 5. Métricas separadas | `runStats`: primer intento, resueltos tras error, pendientes, intentos fallidos; precisión = primer intento / vistos | B12-06a, B12-10b, B12-11a/b, B12-22c |
| 6. d1-golden | semilla por acción; comparación paso a paso con reglas declaradas P0–P8 y S1; contador de aplicaciones por regla; GN con 7 mutaciones | d1-golden 26/26 |

- Limitaciones declaradas: el borrador es solo local (no se sincroniza ni va en las copias); la conversación ya no suma a la sesión de Práctica; una secuencia de versión futura se usa sin guardar la posición; si cambia el número de preguntas de un tema, su secuencia empieza de nuevo.
- **Auditoría preliminar (2026-12-17):** `tests/b12-draft-audit.js` 9/13. Hallazgos abiertos D-04 (adoptar la cuenta), D-05 (otra cuenta), D-06 (cuarentena): el borrador sin sesión se liga a la huella «sin sesión», igual en cualquier estado; D-08: «Tu avance se conserva» sin escritura verificada. Corrección propuesta en BACKLOG (B-12), no implementada. Versiones futuras: V-01…V-04 PASS; límite de 64 KB registrado.
### 19.8 B-12 rev3 · 1.3.0-f (2026-12-19)
- Borrador formato 2 `{v:2,a,g,b,cm,it}`: cuenta (huella; `ACCT`), generación (`monfrancais-v2-gen`, `draftNewGen` en `runReset`), sesión (`draftBind`), secuencia (`cm`). `runReset` se llama en `applyAtomic`, `adoptState` y al resolver la cuarentena (`qApply`). `draftFlush` anota el ejercicio mostrado cuando el almacenamiento queda comprobado y tras leer la cuenta.
- Marca de sincronización con la huella de la cuenta (`a`, `markSameAcct`); `reconcile` → `reconcile0` con `PS.deciding` (sin envíos mientras se decide); progreso de otra cuenta: copia verificada y nunca se envía (`PS.hold='foreign'` si no hay copia).
- `runsErrors`: 64 KB solo para lo interpretado (`runForeign` aparte, 1 MB); `repairMin` nunca descarta secuencias de otra versión; si no caben, sin reparación automática.
- `savedLine()` en la explicación de los ejercicios (regla P9 en d1-golden).
- Pruebas: `b12-draft` 17/17 (contraste 1.3.0-e 8/17), `b12-continuity` 66/66, `d1-golden` 26/26 (GN 9 mutaciones).
- Pendiente (no superado): D6 (fusión por secuencia, generación de reinicio), N3 en dispositivos reales, AI-01b real, etiqueta remota v1.1.2, R-06, R-07, R-08 (abierto).
