# Plan técnico de F1 · Infraestructura · rev. 2 (propuesta, sin implementar)

Estado:
- **Arquitectura aprobada conceptualmente** (revisión de ChatGPT, 2026-12-15), condicionada a las precisiones de esta rev. 2.
- **Pendiente de autorización explícita del usuario antes de comenzar D1.**
- F0 cerrada. **1.1.2 congelada**: código `5de0ba8`, `index.html` sha256 `6ae3d3f2…96db`, artifact `1797270253-3e65`.
- Versión objetivo: **1.2.0** (estado v2).
- F1 no adelanta F2 ni crea contenidos nuevos: solo infraestructura, esquemas y datos ya existentes.

## 0. Principios
1. **Sin cambios visibles obligatorios.** Crystal se prepara pero no se aplica en F1.
2. **Entregas pequeñas y auditables** (1.2.0-a…f). Cada una deja la app funcionando, con pruebas en verde y su paquete de auditoría.
3. **Ningún dato del usuario se pierde ni se sobrescribe en su sitio.** `monfrancais-v1` no se modifica desde 1.2.0.
4. **Ids permanentes e inmutables.** Para reorganizar se usan alias, sin ciclos ni colisiones.
5. **Una sola fuente de datos.** No se deduplica solo por texto.

## 1. Decisiones (recomendadas por la revisión; pendientes de confirmación del usuario)
| Id | Decisión | Detalle |
|---|---|---|
| D-1 | **esbuild** con versión fija y `package-lock.json` | Dependencia solo de desarrollo; el HTML publicado no la necesita |
| D-2 | Etiqueta git **`v1.1.2`** en el commit `5de0ba8` | Se crea y se sube solo tras la confirmación del usuario |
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

## 12. D11 · Taxonomía de errores
- **Categorías:** conjugación, concordancia, artículos, pronombres, negación, sintaxis, ortografía, fonética, vocabulario, comprensión, producción.
- **Error:** `{ id: "err:conj/modal-de", category, sub, refs[] (elementos y lecciones), legacy: ["modal-de"] }`.
- **Ids permanentes con subcategorías.** Las etiquetas de la 1.1.2 (`TAGS`) se conservan como alias `legacy`, y su contador se migra campo por campo.
- **La fonética no se diagnostica con TTS.** La categoría fonética solo admite errores escritos (por ejemplo, elisión `j'`/`je`) o evaluados con audio humano validado.
- Contenido de subcategorías: borrador de Claude, validación de ChatGPT.
- **Aceptación:** todas las etiquetas de la 1.1.2 se resuelven; ninguna categoría fonética se dispara desde audio TTS.

## 13. D10 · Pruebas por entrega
| Entrega | Pruebas obligatorias (más todas las anteriores) |
|---|---|
| D1 | suites existentes contra `dist`; instantáneas DOM; compilación determinista; **AI-01: aislamiento del artifact de prueba** (escribir en el de prueba no cambia el principal, y al revés) |
| D2 | cuota, escritura fallida, verificación fallida, reintentos limitados, aviso visible |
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
7. Aislamiento del artifact de prueba verificado; reversión a 1.1.2 probada.
8. Paquete de auditoría por entrega; aprobación de ChatGPT y autorización del usuario antes del slug principal.

## 16. Antes de empezar D1
- Confirmación del usuario de D-1, D-2 y D-3.
- **Autorización explícita del usuario para comenzar D1.**
- En paralelo, sin bloquear D1: ChatGPT valida las subcategorías de errores (D11) y revisa los esquemas D8 y D9.
