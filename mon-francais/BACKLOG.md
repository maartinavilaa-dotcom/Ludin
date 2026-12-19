# Backlog

Prioridad: P0 bloqueante · P1 siguiente fase · P2 posterior.
Tipo: BUG confirmado · RIESGO · FEAT · PED (pedagógico) · LING (lingüístico).

## F0 · cerrada (2026-12-15)
**Auditoría independiente de F0 satisfactoria** dentro del alcance acordado: ZIP de evidencia y 55/55 archivos del manifiesto, hash de `index.html`, copia previa idéntica al progreso, conservación de estados y preferencias, reinicio, persistencia, Deshacer y almacenamiento lleno por comparación directa de JSON, 135/135 comprobaciones en dos ejecuciones, resultado global OK.
**1.1.2 congelada como referencia estable:** código del commit `5de0ba8`, `index.html` sha256 `6ae3d3f21c7f3288c3a13e9b9769d28d0fd100a74692fa974bda3f574d3196db`, artifact versión `1797270253-3e65`. Evidencia: `audit/mon-francais-1.1.2-evidencia-F0.zip`.

### Pendiente de validación real (no bloquea F1)
- [ ] Pruebas reales en **Safari de iPhone, iPad y Mac** (restaurar, reiniciar, deshacer, descargar el respaldo dentro de Claude).
- [ ] **Cuota real de almacenamiento** en Safari/iOS (hasta ahora simulada con `QuotaExceededError`).

## Validación (histórico de F0)
- **Decisión del usuario (2026-12-14):** el respaldo real **deja de ser requisito bloqueante**. Se mantienen todas las protecciones de persistencia (copia previa validada, atomicidad, reversión, rotación) y las pruebas con **respaldos sintéticos**. F1 sigue necesitando autorización expresa.
- [ ] P2 (recomendado, no bloqueante) El usuario descarga un respaldo real y lo guarda fuera del navegador.
- [ ] P2 (recomendado, no bloqueante) Comprobar en su dispositivo que la descarga funciona dentro de Claude; si no, «Copiar copia de seguridad».
- [x] **P0** ChatGPT audita BACKUP_SCHEMA.json, BACKUP_SPEC.md, TEST_CASES.json, el respaldo de ejemplo y los resultados (cubierto por la auditoría de F0).
- [x] **P0** Decisión B-11: crítico y bloqueante de F0. Corregido en la 1.1.1.
- [x] **P0** Auditoría independiente de la 1.1.1 (ChatGPT): SHA-256 20/20, HTML idéntico, ejemplos válidos. Pendiente en su lado: pruebas en navegador, compatibilidad histórica, respaldo real.
- [x] **P0** R-RESET (1.1.2): reinicio de estadísticas con copia previa validada, atómico, con «Deshacer». **1.1.2 autorizada exclusivamente para esta protección; alcance cerrado** (sin funciones nuevas).
- [x] **P0** Auditoría de la 1.1.2 (ChatGPT): satisfactoria (2026-12-15).

## Errores confirmados en la v1 (fase 2, salvo que se indique otra)
| Id | Tipo | Descripción | Origen en el código |
|---|---|---|---|
| B-01 | BUG/LING | El imperativo de *avoir* (aie, ayons, ayez) no se genera en el laboratorio ni en los ejercicios; la lección sí lo menciona. | `V.avoir.noimp:1` |
| B-02 | BUG/LING | *Être* se traduce siempre como «estar» (tablas y cartas: *je suis* = «estoy»). | `V.etre.es/esP` |
| B-03 | BUG/PED | Las conversaciones se validan por palabra clave (regex). El paso de deletrear acepta cualquier letra. | `CONV[].s[i][2]` |
| B-04 | LING | La negación con artículo se traduce mal: *Il n'a pas de livre* → «no tiene un libro». Debe ser «no tiene libro» o «ningún libro». | `esOf` |
| B-05 | BUG (resuelto en 1.2.0-d, en auditoría) | ~~El estado no tiene número de versión y `load()` hace una fusión superficial.~~ 1.2.0-d: estado v2 con `meta.schemaVersion`, validación estricta, migración reversible con diario y copia permanente (F1_PLAN §17). Pendiente de auditoría; no publicado en el principal. | `load` (fase 1) |
| B-06 | PED | El quiz del tema 1 pide conjugar *parlent* sin haberlo enseñado. Falta un grafo de prerrequisitos. | `TOPICS.t01.q` |
| B-07 | PED | `fixO` corrige en silencio las combinaciones inválidas del laboratorio. | `fixO` |
| B-08 | LING | La notación aproximada de pronunciación (ë, ö, ü, õ, ã, ẽ, zh) no tiene leyenda. No hay IPA. | global |
| B-09 | LING | Traducciones con «vosotros». Debe ser «ustedes» (decisión: español mexicano). | `esP`, `esC`, `esN`, `esOf` |
| B-10 | ✅ 1.1.1 | ~~Restaurar no valida versiones, la presencia del checksum ni los tipos dentro de `data` (VR-07, VR-08, VR-09).~~ Ahora se rechazan. | `parseBackup` |
| B-11 | ✅ 1.1.1 | ~~**Pierde datos:** Restaurar con `{"stats":{}}` guarda antes de redibujar; el redibujado falla, el aviso dice «no es válida», pero el progreso ya se sobrescribió y tras recargar la app falla en todas las páginas. Heredado de la 1.0. No ocurre con archivos exportados por la app. Corrección propuesta (pendiente de aprobación): validar la estructura mínima antes de asignar y deshacer si el redibujado falla.~~ Corregido: validación completa, copia previa, restauración atómica y carga tolerante. | `tests/b11-restore.test.js` |
| B-12 | P1 BUG/PED · corregido en 1.3.0-d; aprobado condicionalmente; rev2 en 1.3.0-e; rev3 en 1.3.0-f (hallazgos D-04…D-12 y secuencias futuras corregidos; pendiente de cierre por auditoría; solo artifact privado) | **Una respuesta incorrecta reiniciaba la secuencia de ejercicios.** Causa raíz (reproducida en el navegador): la posición de cada secuencia vivía solo en memoria (`quizState={id,i:0}` en los temas, `fpQ=0` en la lección de clase, ejercicio nuevo y contador `P.sess` en Práctica) y **cualquier redibujado la ponía a cero**: adoptar la versión de la cuenta en el visor (`adoptState` → `route()`), ir a «Repasar» y volver, recargar, la cuarentena y el redibujado de comprobación. Además, tras el último ejercicio se volvía al 1 (`i % n`) y un error solo ofrecía «Siguiente». Corrección: posición guardada por secuencia en `prefs.runs` (`src/js/ui/runner.js`); ante un error se queda en el ejercicio con explicación y «Réessayer» / «Passer»; avanza solo al resolverlo; resumen final con «Repasar solo los errores»; reinicio solo con acción voluntaria confirmada; las estadísticas cuentan solo el primer intento. Alcance: quiz de los 27 temas, lección de clase (fppc) y Práctica (7 modos de ejercicios). Fuera de alcance a propósito: simulación de examen (sin reintentos), conversación (respuestas abiertas, ya continuaba) y flashcards (repetición espaciada propia). **Rev2 1.3.0-e (condiciones de la auditoría de 1.3.0-d):** (1) un solo «Passer» visible: el de la fila principal se retira al mostrar la explicación; (2) el ejercicio mostrado se conserva sin responder al navegar, recargar, cerrar y reabrir (borrador local `monfrancais-v2-draft`, ligado a la secuencia; mostrar no escribe progreso ni cuenta intentos); (3) «Reiniciar estadísticas» borra también `prefs.runs` y el borrador, con confirmación, copia previa y deshacer; la cuenta no resucita secuencias anteriores al reinicio (`runCarry` solo con `t` posterior a `savedAt`); (4) validación estricta de `prefs.runs` (`core/runs.js`: tamaño, claves, índices, campos, versión) en `vState`, copias y restauraciones; versión futura (`v>1`) se conserva sin sobrescribir; cuarentena descarta solo la secuencia inválida; formato 1.3.0-d convertido al leer; (5) métricas separadas: primer intento (precisión), resueltos tras un error, pendientes de revisión e intentos fallidos; (6) d1-golden compara paso a paso y solo admite las diferencias declaradas de B-12 (reglas P0–P8, S1) con control negativo. | `tests/b12-continuity.test.js` (66), `tests/d1-golden.test.js` |

#### B-12 · Auditoría preliminar de 1.3.0-e (2026-12-17; solo verificación, sin cambios en la app)
`tests/b12-draft-audit.js` → `tests/results/b12-draft-auditoria.json` (automática, sin progreso real). **No se puede confirmar todavía** que el borrador no recupere ejercicios anteriores: 4 hallazgos abiertos.

| Caso | Situación | Resultado en 1.3.0-e |
|---|---|---|
| D-01 | Reiniciar estadísticas | ✅ el borrador se borra; no vuelve el ejercicio anterior |
| D-02 / D-03 | Restaurar una copia / «Deshacer» | ✅ el borrador se borra; no vuelve |
| **D-04** | Visor: se adopta otra versión de la cuenta | ❌ **vuelve el ejercicio mostrado sobre la versión anterior** |
| **D-05** | Visor: otra cuenta en el mismo navegador | ❌ **aparece el ejercicio mostrado a la cuenta anterior** |
| **D-06** | Progreso en cuarentena al abrir | ❌ **se recupera el ejercicio mostrado antes** |
| D-07 | Sin espacio para el borrador | ✅ sin errores; no se conserva y no se promete |
| **D-08** | Falla el guardado local tras un error | ❌ **la explicación dice «Tu avance se conserva»** aunque la app avisa del fallo: promesa no confirmada (existe desde 1.3.0-d) |
| D-09 | Visor con almacenamiento volátil (cerrar y reabrir) | ✅ el ejercicio mostrado no se conserva (el borrador no se sincroniza) y no se promete |

- **Causa de D-04…D-06:** el borrador se liga solo a la huella de la sesión de Práctica (`prefs.runs.prac`). Cuando no hay sesión, la huella es la misma («sin sesión») en cualquier estado, cuenta o cuarentena; además, adoptar la cuenta (`adoptState`) y entrar en cuarentena no borran el borrador (solo lo hace `applyAtomic`).
- **Corrección propuesta (no implementada; requiere autorización):** ligar el borrador a la identidad del estado sobre el que se mostró (cuenta + `savedAt` + sin cuarentena) y borrarlo en `adoptState`, en la cuarentena y al cambiar de cuenta; «Tu avance se conserva» solo con escritura local verificada (si no, decir que no se pudo guardar).
- **Persistencia que sí está confirmada:** posición de cada secuencia dentro del progreso (`prefs.runs`, con su copia y verificación). **No confirmada:** el ejercicio mostrado sin responder (borrador local, sin sincronizar, sin copias, se pierde con almacenamiento volátil o lleno). La interfaz no debe prometer lo segundo.

**Secuencias de una versión futura (`v > 1`) · comportamiento actual, verificado (V-01…V-04):**
- Se conserva el original byte a byte en el almacenamiento (V-01, B12-21b): se recorren en memoria y las escrituras de esa secuencia van solo a memoria (`RUNMEM`); nunca se escribe una modificación incompatible.
- La cuarentena conserva intacta la secuencia futura y descarta solo la dañada (V-02). Una versión no entera (`v=2.5`) se rechaza (V-04).
- **Límite:** si el total de `prefs.runs` supera 64 KB por una secuencia futura grande, la reparación propuesta descarta esa secuencia (conserva las demás, V-03). Es una propuesta: el original sigue en cuarentena hasta que el usuario la acepte, pero aceptarla la pierde. **Propuesta (no implementada):** apartar las secuencias futuras del límite de tamaño o conservarlas aparte en lugar de descartarlas.
- «Reiniciar estadísticas» también las borra (acción voluntaria, confirmada, con copia previa y «Deshacer»).

#### B-12 rev3 · 1.3.0-f (2026-12-19; autorizada por el usuario) · hallazgos de 1.3.0-e corregidos
Suite `tests/b12-draft.test.js` (antes `b12-draft-audit.js`; ahora en N1 y N2) → `tests/results/b12-draft-auditoria.json`: **17/17** en 1.3.0-f. La misma suite contra el `index.html` de 1.3.0-e (`MF_APP=…`) → `tests/results/b12-draft-auditoria-contraste.json`: **9/17**. Detecta D-04, D-05, D-06, D-08, D-10, D-11, D-12 y V-05.

| Caso | 1.3.0-e | 1.3.0-f | Corrección |
|---|---|---|---|
| D-04 adoptar otra versión de la cuenta | ❌ | ✅ | `adoptState` → `runReset`: nueva generación, sin borrador ni ejercicio en memoria de la versión anterior |
| D-05 otra cuenta en el mismo navegador | ❌ | ✅ | borrador ligado a la cuenta (huella del id; en el visor no se lee ni se escribe hasta conocerla) |
| D-06 cuarentena | ❌ | ✅ | con la cuarentena abierta no se usa; al resolverla (`qApply`, usar la copia de la cuenta) cambia la generación |
| D-08 guardado fallido | ❌ | ✅ | `savedLine()`: «Tu avance está guardado.» solo con escritura verificada (duradera); en el visor sin confirmar, «…falta confirmarlo en tu cuenta.»; si falla, «No se pudo guardar tu avance…» |
| D-10 posiciones de la cuenta anterior | ❌ | ✅ | `runCarry` solo con la misma cuenta (la marca de sincronización guarda la huella de la cuenta, `a`) |
| D-11 lectura lenta de la cuenta | ❌ | ✅ | lo mostrado antes de leerla vive en memoria; al adoptar otra versión se descarta |
| D-12 cuenta nueva con copia dañada | ❌ | ✅ | el progreso de otra cuenta nunca se envía: copia verificada y se usa la versión (o reparación) de esta cuenta; sin copia, nada se envía (`PS.hold='foreign'`) |
| Operaciones pendientes | — | ✅ | mientras se decide con la cuenta (`reconcile`) no sale ningún envío (`PS.deciding`), programado antes o durante |
| V-03 / V-05 secuencias futuras | ❌ (V-05) | ✅ | límite de 64 KB solo para lo que esta versión interpreta; las de otra versión tienen su límite (1 MB) y una reparación **nunca** las descarta: si no caben, cuarentena **sin reparación automática** (escritura bloqueada; descargar el original y abrirlo con la versión más nueva). |

- **Borrador (formato 2):** `{v:2, a: cuenta, g: generación, b: sesión de práctica, cm: secuencia, it}`. La generación (`monfrancais-v2-gen`) cambia al reiniciar, restaurar, deshacer, adoptar otra versión de la cuenta y resolver una cuarentena; no usa `Math.random` (no altera la secuencia de ejercicios). Con el almacenamiento en comprobación (R-08) se puede leer pero no escribir. Los borradores del formato 1 se ignoran.
- **Comportamiento pedagógico sin cambios** (b12-continuity 66/66): fallar el 3.º conserva el 1.º y el 2.º; «Réessayer» solo el 3.º; «Passer» lo deja pendiente; los reintentos no inflan las estadísticas; navegar y recargar no reinician; reinicio solo voluntario y confirmado.
- **No se promete:** el ejercicio mostrado sin responder (borrador) es solo de este navegador; no se sincroniza ni va en copias.
- **Sigue abierto:** D6 (fusión entre dispositivos), R-06, R-07, R-08; N3 y AI-01b reales antes del principal.

## Aprobado para F3 (no implementar antes)
- [ ] **P1 FEAT F-01 · Tablas de conjugación en 6 filas**: Je · Tu · Il/Elle/On · Nous · Vous · Ils/Elles, para todos los verbos y tiempos compatibles.
  - Solo cambian las tablas (presentación). El motor y los ejercicios conservan los 9 pronombres por separado (`PRS`).
  - Imperativo: 3 filas (tu, nous, vous), sin sujeto.
  - Verbos impersonales (il faut, il pleut…): 1 fila, «il».
  - Concordancias en la fila combinada (tiempos compuestos con être, fase 3): mostrar las variantes, p. ej. «il est allé / elle est allée» e «ils sont allés / elles sont allées».
  - **on según su referente:** si on = «uno / la gente» (indefinido), el participio queda en masculino singular: «on est allé». Si on = «nosotros», concuerda con el referente: «on est allés» (grupo masculino o mixto), «on est allées» (solo mujeres). En los tres casos el verbo va en 3ª persona del singular. La tabla muestra «on est allé(e)(s)» con una nota que remite a la regla; los ejercicios indican el referente cuando la respuesta depende de él.
  - **Liaison según el contexto fonético, no según el pronombre:** solo ante vocal o h muda. on‿a, ils‿ont, elles‿aiment, nous‿avons, vous‿êtes, pero «ils parlent» (sin liaison) y «ils haïssent» (h aspirada, sin liaison). Con la inversión, -t- eufónica: «a-t-on», «parle-t-il». En la fila combinada, la pronunciación se da para cada pronombre por separado cuando cambia.
  - Elisión por fila: j'/je según el verbo.
  - Pronunciación por fila: indicar la liaison de on/ils/elles cuando se dé.
  - Traducción por fila: él / ella / se (uno), ellos / ellas.
  - Origen hoy: `conjTable` dibuja 9 filas.
  - Pruebas: número de filas por tipo de verbo y tiempo, las 9 formas siguen presentes en los ejercicios, regresión del laboratorio.
  - **Refuerzo 2026-12-16 (mismo requisito; no es una entrada nueva):**
    - Alcance transversal: biblioteca (Verbes), lecciones (temas y lecciones de clase), fichas de verbo (F-03, cuando existan), laboratorio y toda tabla comparativa que muestre conjugaciones.
    - Internamente se conservan los 9 pronombres (`PRS`); en la tabla cada pronombre de una fila agrupada conserva su pronunciación, su audio y su traducción individuales.
    - Se respetan las excepciones de concordancia (fila combinada con variantes, «on» según su referente) y los modos con menos personas (imperativo: 3 filas; impersonales: «il»).
    - Español latinoamericano: «ustedes», nunca «vosotros». Hoy lo incumple `ESPR.vous='vosotros'`; es el error **B-09**, que se corrige allí (no se duplica aquí).
    - Cada tiempo verbal en su **propia sección desplegable** independiente.
    - Se mantienen colores pedagógicos, ids, progreso y Crystal Lagune.
    - **Confirmado en la auditoría de 1.3.0-d (sigue aprobado para F3, sin adelantar):** seis filas agrupadas; nueve pronombres internos; cada tiempo en un desplegable independiente; traducciones contextuales de «on» (se / uno, la gente, nosotros según el referente) y de «vous» (usted o ustedes según el contexto, nunca «vosotros»); español latinoamericano; audio individual por pronombre dentro de cada fila agrupada.
  - **Auditoría 2026-12-16 sobre 1.3.0-d** (`tests/f01-audit.js` → `tests/results/f01-auditoria.json`; automática, sin progreso real). **F-01 no se cumple todavía; está aprobado para F3 y no se adelanta.**

    | Lugar | Tablas | Filas hoy | «vosotros» | Tiempo en desplegable propio |
    |---|---|---|---|---|
    | Biblioteca · Verbes (`crystal.js`, `conjTable`) | 38 | 28 × 9 (présent / conditionnel), 10 × 3 (impératif) | 28 | 0 (cada verbo es un desplegable; los tiempos son títulos `h3` dentro) |
    | Temas con `conjTable` (t08, t09, t10) | 3 | 2 × 9, 1 × 3 | 2 | 0 |
    | Temas con tabla propia (t01, t02, t07, t11) | 4 | t01: 8 (il / elle juntos, on aparte); t02, t07: 6 ✅; t11: 6 + 1 fila de condicional | 1 (t01) | 0 |
    | Lección de clase fppc (aller, être) | 2 | 2 × 9 | 2 | 0 (ambas en un mismo desplegable «Tablas») |
    | Laboratorio | 1 | 9 (o 3 en imperativo, 2 con il faut) | 1 | no aplica (una sola tabla, la del tiempo elegido) |
    | Fichas de verbo (F-03) | — | no existen aún | — | — |
    | Tablas comparativas | — | las de «Comparación» son de oraciones, no de conjugación | — | — |

    - Total: 48 tablas con columna «Pronombre»; 2 en 6 filas; 34 con «vosotros»; 0 con cada tiempo en su propio desplegable.
    - Ya existe la etiqueta de 6 grupos `PERS` (`verbs.js`), usada en los mensajes de corrección; `ESPR.on='nosotros'` traduce «on» siempre como «nosotros» (la fila combinada deberá dar él / ella / se (uno) / nosotros según el referente, como dice la regla de «on» arriba).
    - Criterios de aceptación añadidos a las pruebas de F3: 6 filas en toda tabla de 9 personas; 3 en imperativo; «il» en impersonales; 0 «vosotros»; un desplegable por tiempo; los 9 pronombres siguen en motor y ejercicios; ids, progreso y colores sin cambios.

### Verificación de registros (2026-12-16, auditoría de 1.3.0-d · punto 8; sin entradas nuevas)
- **Abecedario / alfabeto:** F-10 (auditoría de fundamentos A1: alfabeto, deletreo…) y F-17 (lecciones de fonética de F2: alfabeto, sonidos…). Una sola entrada de implementación (F-17, F2); F-10 es la auditoría.
- **Pronunciación audible:** F-17 (audio, IPA y aproximación por tema; audio humano como objetivo, TTS solo para práctica, C-9) y F-01 (audio individual por pronombre). Hoy existe el botón «Escuchar» (TTS, `ui/audio.js`). Sin duplicados.
- **Material FIA-1:** F-02 (etiqueta curricular), F-03 (fichas: présent + impératif), F-09 (contenidos FIA-1 recientes, «ampliar temas existentes; no crear duplicados»), F-14 (contenidos de clase recientes) y F-13 (integración). Sin duplicados.
- **Fases aprobadas, sin adelantar (verificado 2026-12-17; tal como constan en cada entrada):** F-01 → F3; F-10 → F2 (auditoría y lecciones A1); F-17 → F1 (arquitectura e ids) / F2 (lecciones, incluido el alfabeto) / F3–F5 (integraciones); FIA-1: F-02 (campo `tags` F1, datos F3), F-03 (F3, con F-01), F-09 y F-14 (lecciones F2), F-13 (según el elemento; centro F5); pronunciación audible → F-17 (F2) y audio por pronombre de F-01 (F3); fichas imprimibles: F-05 (tema F2, verbo F3), F-06 (F5); «À mémoriser» F-15 → F1 (esquema) / F2 (recuadros) / F3–F5; separación temática F-18 → F2. Ninguna se implementa en 1.3.0-e ni en esta auditoría.
- **Separación de temas:** registrada el 2026-12-17 como **F-18** (requisito explícito). Hasta entonces no había entrada con ese nombre. Lo más cercano ya registrado: F-09/F-14 (ampliar temas existentes sin duplicar), D4 (ids por elemento, sin deduplicar por texto), la separación identidad / significado / contexto pedagógico (revisión lingüística) y el estado declarado separado del dominio demostrado (clase del 2026-12-16). **Pendiente:** que la auditoría indique la solicitud original para registrarla o enlazarla; no se crea una entrada nueva por suposición.

## Requisitos 2026-12-14 (auditados; ninguno implementado salvo R-RESET)
Auditoría sobre la 1.1.1: 27 temas, 14 verbos (`V`), sin catálogo común, sin CSS de impresión, cartas Leitner solo con ids de temas y verbos.

| Id | Requisito | Ya existe | Falta | Fase |
|---|---|---|---|---|
| F-02 | **FIA-1 como etiqueta curricular** (`tags:['FIA-1']` en el catálogo), filtro en la biblioteca y la práctica. 45 verbos. | 11 ya en `V`: avoir, être, aller, faire, manger, finir, venir, devoir, pouvoir, vouloir, prendre. *falloir* existe solo como modal `faut`. | **34 verbos pendientes, incluido *falloir*** (45 − 11 ya existentes): aimer, acheter, appeler, jeter, lancer, lever, payer, courir, dormir, mourir, ouvrir, partir, sortir, tenir, recevoir, savoir, voir, pleuvoir, falloir, attendre, boire, conduire, connaître, coudre, croire, dire, écrire, lire, mettre, perdre, répondre, rire, suivre, vivre. | Campo `tags` en F1; datos en F3 |
| F-03 | **Fichas de verbo:** infinitivo, significado, grupo, regularidad, prioridad; présent + impératif (FIA-1); IPA, audio, aproximación, variantes de Québec; ejemplos, expresiones, errores. | Présent, conditionnel e imperativo de los 14; aproximación; audio TTS; ejemplos por complemento. | IPA, prioridad, ficha individual, expresiones y errores por verbo, el resto de los 34 verbos. | F3 (con F-01) |
| F-04 | **Familias y modelos de conjugación:** aimer (-ER), finir (2º), attendre/perdre/répondre (-RE), acheter/lever (e→è), appeler/jeter (duplicación), manger (-geons), lancer (-çons), payer (y/i), partir/sortir/dormir, venir/tenir, prendre y derivados, mettre y derivados, ouvrir y derivados. Distinguir regla, tendencia y excepción. | Modelos implícitos: -er (parler), -ger, -cer (commencer), finir; tema t07. | El motor por modelos (ya previsto en F3) con estos modelos explícitos + irregulares sueltos (courir, mourir, recevoir, savoir, voir, boire, conduire, connaître, coudre, croire, dire, écrire, lire, rire, suivre, vivre) + impersonales (pleuvoir, falloir). | F3 |
| F-05 | **Fichas imprimibles A4** (tema y verbo): sin interfaz, PDF. | Nada (`@media print` = 0). | CSS de impresión, plantilla de ficha. | Ficha de tema F2; ficha de verbo F3 |
| F-06 | **Impresión múltiple y cuadernillo acumulativo:** por selección, nivel, categoría o pendientes de memorizar. | — | Requiere la bandeja de selección, el catálogo y el estado de memorización. | F5 |
| F-07 | **Centro «À mémoriser»:** verbos y modelos, vocabulario, reglas, expresiones, fonética, excepciones y errores, Québec, cognados y falsos amigos. Clasificar por nivel, tema, prioridad, frecuencia validada y dominio; integrado con cartas y progreso. | Vocabulario por tema (tablas), errores frecuentes (`TAGS`), notas de Québec dispersas. | Tipos de elemento `expr`, `phon`, `cognate`, `false-friend`; campos `priority`, `freq` (con fuente) y `qc`; vista del centro. | Esquema F1; datos F3–F6; centro F5 |
| F-08 | **Contenidos de clase** (añadir solo lo que falta) | -tu quebequense (t13, reconocimiento); comidas de Québec (t25); au/aux/à l' (t04); preguntas cerradas (t13); transporte básico (t19); hora básica (t20); prendre y aller en `V`. | Situar acciones en el tiempo; momentos del día; à/vers/environ/à peu près; avant/pendant/après; aller + au/à la/à l'/aux/**chez** como tema; ce/cet/cette/ces (está en FUT f4, sin lección); acciones habituales vs. puntuales; transportes ampliados; verbo *lire*. | A1, F2 (lecciones con el formato actual); *lire* en F3 |

| F-09 | **Contenidos FIA-1 recientes** (ampliar temas existentes; no crear duplicados) | Partitivos du/de la/de l'/des (t04) y su cambio en negativa (t12); déjeuner/dîner/souper (t25); où/quand/comment (t14); entonación, est-ce que, inversión (t13); -tu de Québec (t13, solo una nota); au/aux (t04); «lundi» vs «le lundi» (habitual/puntual, una tabla). | Bebidas como vocabulario; collation, apéro, grignoter; lugares, actividades, tareas domésticas; «avec qui», «à quelle heure» (t14); **ejercicio de audio afirmación vs. pregunta**; restricciones del -tu (lección); posición de las expresiones de tiempo; habitual vs. puntual con artículos **y demostrativos** (enlaza con F-08). | F2 (lecciones); ejercicio de audio F2, ver C-9 |
| F-10 | **Auditoría de fundamentos A1** | Saludos y presentación (t22, t23); consignas (t26, t27); hora, fechas, días, meses, estaciones (t20); números cardinales (t20); deletrear (solo en una conversación); ç solo como -çons (t07); liaison y nasales solo en FUT («Phonétique», sin lección). | Lo fonético (alfabeto, deletreo, vocales, consonantes, acentos, cedilla, nasales, liaison, elisión, letras mudas) **pasa a F-17**; puntuación francesa (espacio antes de ? ! : ;); ordinales; colores; calendario como tema (fichas independientes: **F-18**). Auditoría completa tema por tema antes de redactar. | F2 (auditoría y lecciones A1) |
| F-11 | **«Les mots transparents et les faux amis»:** patrones -ción/-tion, -dad/-té, -mente/-ment, -able; excepciones; falsos amigos. | Nada. | Lección + elementos `cognate` y `false-friend` (ya previstos en F-07). | Lección F2; elementos del catálogo F5 (vocabulario, C-12) |
| F-12 | **Bloques acumulativos de 100 palabras:** IPA, audio, traducción, técnica de memorización, flashcards, ejercicios. | Vocabulario disperso en las tablas de los temas, sin ids propios. | Biblioteca de vocabulario con ids estables; bloques como **colecciones ordenadas de ids** (no copias); lista y orden validados por ChatGPT. | Datos, biblioteca y bloques F5 (C-12); cartas sobre FSRS de F4 |
| F-13 | **Integración** de F-09 a F-12 con «À mémoriser» (F-07) y las fichas imprimibles (F-05, F-06). | — | Cada elemento nuevo lleva nivel, tema, `tags` (FIA-1) y prioridad, para aparecer en el centro, las fichas y el cuadernillo. | Según el elemento; centro y cuadernillo F5 |

| F-14 | **Contenidos de clase recientes** (auditados en la 1.1.2, sin duplicar) | *il faut* + infinitivo: ya existe (t16 «formes impersonnelles», t17 «obligations…»; 18 apariciones). Imperativo (t21). | **Receta:** instrucciones (imperativo/infinitivo) y comprensión auditiva; **vocabulario culinario** (ingredientes, utensilios, acciones); **cantidades** (une poignée de, une cuillère de, une pincée de… + *de* sin artículo, enlaza con t04); **antónimos** y el **prefijo inversivo dé-** (faire/défaire, couvrir/découvrir; con excepciones: no todo *dé-* es inversivo); **ejercicio verdadero/falso** (tipo nuevo). Solo se añade *il faut* como ejemplos de receta en t16/t17. | Lecciones F2; vocabulario culinario como elementos del catálogo F5 (C-12); verdadero/falso: propuesta F2 |

**Regla transversal:** que un contenido se haya presentado en clase no lo marca como estudiado ni dominado. La etiqueta FIA-1 es curricular, no un estado.

### F-15 ✅ aprobado · Requisito pedagógico transversal «À mémoriser» por lección (2026-12-14; no implementado)
Se aplica a **todos los temas existentes y futuros**.
- Recuadro destacado **«À mémoriser»** al inicio de cada lección, justo después del título.
- Solo lo imprescindible: reglas, fórmulas, terminaciones, conjugaciones, vocabulario esencial y excepciones.
- Tres secciones diferenciadas: **À mémoriser**, **À comprendre** y **À pratiquer**.
- Prioridad por elemento: **esencial**, **importante**, **complementaria** (campo `priority`, decisión editorial; distinto de `freq`, C-6).
- Colores fijos: francés azul, español verde, pronunciación morada, cambios gramaticales rojos.
- Incluido en las fichas imprimibles (F-05), con opción de **imprimir solo lo que hay que memorizar**.
- Acceso a flashcards y repasos cuando existan (F5).
- Centralización **automática** en el centro «À mémoriser» (F-07), agrupado por nivel, tema, categoría y prioridad; **cuadernillo acumulativo** (F-06).
- «Por memorizar» (obligatorio) ≠ «memorizado» (calculado, C-2 y umbrales de F5). El recuadro nunca indica que algo ya está memorizado.
- **Auditoría retrospectiva** de los 27 temas existentes antes de redactar sus recuadros (ChatGPT valida el contenido y las prioridades).
- **Única fuente de datos:** los recuadros, el centro, las fichas y el cuadernillo son vistas de los mismos elementos del catálogo (ids estables), nunca copias.

| Fase | Alcance de F-15 |
|---|---|
| F1 | Esquema, metadatos e ids: tipo de bloque de lección `memo`/`comprendre`/`pratiquer`, referencias a ids del catálogo, `priority` (esencial/importante/complementaria), categoría, nivel. |
| F2 | Recuadros «À mémoriser», auditoría de los 27 temas y fichas imprimibles (con «solo memorizar»). |
| F3 | Verbos esenciales y modelos de conjugación (desde el motor). |
| F4 | Infraestructura FSRS, flashcards y conexión con los elementos memorizables. |
| F5 | Vocabulario acumulativo, centro global y cuadernillos. |

**Fuente única de datos:** lecciones, fichas, biblioteca, flashcards y centro global leen los mismos elementos del catálogo por id; ninguna vista guarda copias.

Relación: amplía F-05, F-06, F-07 y F-13; no los sustituye.

### F-16 ✅ aprobado (conceptualmente) · Sistema visual «Crystal», única identidad de Mon Français (inspirado en el cristal líquido de iOS 26) (2026-12-15; sin implementar). Propuesta: https://claude.ai/artifact/2joEc8WAkvpJJbZLvUiJk7 · maqueta HTML: `audit/mon-francais-crystal-maqueta-F16.html`
Apariencia de app nativa premium. **No** sustituye F-15 ni la navegación ya prevista: la implementa visualmente.

**Identidad única (C-13 = A, decisión definitiva del usuario):** Crystal es la **única** identidad visual. Se elimina por completo la estética Seyès / libreta escolar: sin cuadrículas, renglones, márgenes rojos de cuaderno, texturas de papel ni tipografías manuscritas. Crystal se aplica a todos los módulos, lecciones, bibliotecas, ejercicios y apuntes digitales. (La 1.1.x sigue con su estilo actual hasta F2; no se toca código antes.)

**Sistema visual**
- Superficies de cristal translúcido (desenfoque, profundidad, reflejos sutiles, bordes redondeados) sobre fondos degradados sobrios.
- Tipografía del sistema (`-apple-system`, `system-ui`: SF en dispositivos Apple, la del sistema en los demás). Sin incrustar fuentes ni logotipos de Apple.
- **Barra de navegación inferior flotante** con los 5 grupos ya acordados: Aujourd'hui · Parcours · Bibliothèque · Pratique · Progression (en escritorio, barra lateral o superior).
- Tarjetas, botones, menús, flashcards e indicadores de progreso como componentes de la misma familia.
- Animaciones fluidas y microinteracciones (pulsación, cambio de pestaña, giro de carta).
- Tres modos: **Crystal Light**, **Crystal Dark**, **Crystal Auto** (sigue al sistema).
- Responsive: prioridad iPhone (390 px), compatible con iPad y escritorio.

**Requisitos obligatorios**
- Colores pedagógicos intactos: francés azul, español verde, pronunciación morado, correcciones rojo; ajustados por modo para cumplir contraste.
- Contraste **WCAG 2.2 AA** (texto 4,5:1, texto grande y elementos de interfaz 3:1) medido **sobre el cristal en el peor fondo**, no sobre el color de diseño. El texto pedagógico va sobre capas casi opacas.
- Accesibilidad: objetivos táctiles ≥44 px, foco visible, `aria-label` en iconos, navegación por teclado, zoom de texto sin romper la barra.
- Rendimiento: desenfoque solo en capas fijas (barra, cabecera, hojas modales), no en cada tarjeta de una lista; sin animar `backdrop-filter`; objetivo 60 fps en iPhone medio.
- `prefers-reduced-motion`: sin animaciones de desplazamiento ni giro (transiciones instantáneas o fundidos breves).
- `prefers-reduced-transparency` y `prefers-contrast: more`: superficies opacas. Como el soporte de estas preferencias es desigual entre navegadores, también un **interruptor en la app** («Reducir transparencia»).
- CSS reutilizable: variables (tokens de color, radio, sombra, desenfoque, espaciado, movimiento), componentes modulares; alternativa sin `backdrop-filter` (`@supports not`) con superficies opacas equivalentes.
- **Fichas imprimibles: diseño editorial minimalista** — fondo blanco, tipografía moderna sin serifa, jerarquía clara, bordes finos, colores pedagógicos; sin cristal, transparencias, desenfoques, sombras, degradados ni elementos de libreta (C-1, F-05, F-06).
- Se conservan funciones, contenido, ids, progreso, respaldos y arquitectura. El tema elegido y «Reducir transparencia» se guardan en `prefs` (cambio de esquema → F1, con migración y valores por defecto; un respaldo sin esos campos sigue siendo válido).

| Fase | Alcance de F-16 |
|---|---|
| F1 | Arquitectura del sistema visual: tokens, capas, componentes, modos, alternativas; campos de `prefs`. Sin cambio visible obligatorio. |
| F2 | Implementación del rediseño y de la navegación de 5 grupos (ya prevista en F2); **retirada completa del estilo Seyès actual** de la app (renglones, margen rojo, tinta, cuaderno); fichas editoriales; pruebas de contraste, movimiento reducido, transparencia reducida, impresión y sin desbordes a 390 px. |
| F3–F9 | Cada módulo nuevo usa los mismos componentes y tokens. |

**Criterios de aceptación de F-16** (todos obligatorios para cerrar F2):
1. Contraste **WCAG AA**: 4,5:1 texto normal, 3:1 texto grande (y componentes de interfaz), medido sobre el cristal en el peor fondo, en Light y Dark.
2. **Validación visual real en Safari** de iPhone, iPad y escritorio (no solo Chromium automatizado).
3. **Teclado, VoiceOver y áreas seguras de iOS** (`env(safe-area-inset-*)`, barra flotante sobre el indicador de inicio).
4. **Persistencia de las preferencias visuales** (modo y «Reducir transparencia») tras recargar, exportar y restaurar.
5. Verificación de **rendimiento, legibilidad y navegación** (5 grupos, sin desbordes a 390 px, `prefers-reduced-motion` y transparencia reducida respetados).
6. **Preservación íntegra** del progreso, respaldos, ids, contenido y funcionalidades: todas las suites existentes en verde.

### F-17 ✅ aprobado pedagógicamente · «Phonétique transversale» (2026-12-15; auditoría ZIP 0617d28 OK; sin implementar)
Resuelve la fonética dentro de C-11 (opción A). **Vinculado a F-10**: F-10 conserva la auditoría de fundamentos A1 y remite aquí todo lo fonético; no se duplica contenido.

**Auditoría de lo existente (1.1.2, se reutiliza):** leyenda de pronunciación (nasales õ/ã/ẽ, liaison *nous‿avons*, *ils‿ont* ≠ *ils sont*); 14 aproximaciones `pron`; elisión *je/ne → j'/n'* (t01, laboratorio, etiqueta de error `elision`); TTS del navegador; tema futuro **f15 «Phonétique»** (solo una línea). El id `f15` se conserva como ancla (alias hacia los nuevos ids de F-17) y su estado guardado no se toca. Riesgo R-01 (toda h tratada como muda) se resuelve aquí con la marca de h aspirada.

**Temas estudiados en clase → estado declarado «En cours»** (declaración del usuario del 2026-12-15; **no** es dominio demostrado; se crean así en F2 sin tocar el progreso existente):
1. G dura: GA, GO, GU.
2. G suave: GE, GI.
3. GN, y GU delante de E/I.
4. Sonido Z.
5. H muette y H aspirée.
6. Liaison y sus restricciones.
7. Elisión y apóstrofo.
8. Terminaciones verbales mudas, en especial *-ent*.

**Vocabulario trabajado en clase** (elementos del catálogo, ids estables): gare, gomme, gamine, légumes, gagner, gorille, guépard, garage, garçon, guitare, zoo, ongle, hôpital, histoire, heure, homme, horloge, hôtel, haricot, héros, hibou, handicap.
- ✅ **Clasificación de las 10 palabras con H (aprobada):** h muette = hôpital, histoire, heure, homme, horloge, hôtel; h aspirée = haricot, héros, hibou, handicap (sin liaison ni elisión: *les | haricots*, *le héros*). Las otras 12 no requieren clasificación.

**Catálogo fonético A1, a completar progresivamente (estado «Non étudié» hasta que haya evidencia o declaración del usuario):** alfabeto y deletreo, vocales, consonantes, acentos, vocales nasales, U/OU, É/È/Ê, E muda, R francesa, consonantes finales.

**Cada tema incluye:** regla sencilla; IPA (/fonológico/ y [fonético]) y aproximación para hispanohablantes con la leyenda única; pronunciación quebequense cuando corresponda (documentada, sin inventar); audio, ejemplos y ejercicios; técnica de memorización; recuadro «À mémoriser» (F-15); integración con flashcards y fichas imprimibles editoriales.

**Precisiones de la auditoría (2026-12-15), obligatorias:**
- IPA **fonológico** entre / / separado de las **variantes fonéticas** entre [ ]; estas últimas solo con evidencia documentada (fuente citada).
- Aproximaciones para hispanohablantes **unificadas** con una única leyenda fonética (la misma en lecciones, biblioteca, flashcards y fichas).
- Liaison clasificada como **obligatoria**, **facultativa** o **prohibida**, según contexto sintáctico y léxico (incluida la h aspirada), con ejemplos de cada caso.
- Variantes de Québec documentadas con fuente, **sin generalizaciones ni transcripciones inventadas**; sin fuente, no se muestran.
- Audio humano = objetivo de calidad; TTS exclusivamente para práctica.
- Se preservan los estados «En cours», los ids y el progreso.

**Audio:** el audio humano validado es un **objetivo de calidad**; su falta **no bloquea por sí sola** las lecciones de F2. TTS solo para práctica, nunca para evaluación fonética (C-9). Sin audio humano validado, ningún ejercicio se presenta como evaluación de pronunciación.

| Fase | Alcance de F-17 |
|---|---|
| F1 | Arquitectura, catálogo e ids: tipo de elemento `phon` (ya previsto en F-07), marca `h` muette/aspirée en el vocabulario, alias desde `f15`, campos IPA/aproximación/`qc`/audio. |
| F2 | Lecciones: alfabeto, sonidos, vocales nasales, liaison, elisión, letras mudas, IPA, audio y particularidades de Québec; primero los 8 temas de clase. Corrección de R-01. |
| F3 | Integración con verbos y conjugaciones (terminaciones mudas, liaison con pronombres, *-ent*). |
| F4 | Integración con flashcards y FSRS. |
| F5 | Integración con el centro global «À mémoriser», el vocabulario acumulativo y los cuadernillos. |

Presentación con Crystal (única identidad, C-13); fichas editoriales sin efectos.

### F-18 ✅ aprobado (2026-12-19, dentro de F2) · Separación temática: una ficha por contenido (registrado 2026-12-17; se implementa tras cerrar la auditoría de B-12)
**Requisito explícito del usuario:** números cardinales, ordinales, días, meses, estaciones, colores, hora, fecha y abecedario, cada uno en su **ficha independiente**. El principio se aplica a todo el catálogo: solo se agrupan contenidos pedagógicamente coherentes.

**Auditoría de lo existente** (`tests/catalog-separation-audit.js` → `tests/results/catalog-separacion.json`; detección por palabras clave, la clasificación final es editorial):
- **t20** «Les nombres, les dates, les jours, les mois, les saisons et l'heure» reúne cardinales, ordinales (le premier), días, meses, estaciones, fecha y hora en un solo tema (91 ids bloqueados lo citan).
- Colores y ordinales no tienen tema propio (aparecen como uso en t19 y t24; ordinales en t10, t19). Abecedario: sin contenido (deletrear solo en una conversación).
- t16, t19, t25 y t26 usan números, meses u hora como **contexto** de su propio tema; no son fichas de esos contenidos y no se separan por eso.
- Revisión de agrupaciones en el resto del catálogo (coherencia pedagógica), tema por tema dentro de la auditoría F-10: p. ej. t04 (4 tipos de artículo, comparación coherente), t26/t27 (comprensión y producción, oral y escrita).

**Reglas para preservar el progreso (D4/D5) · decisión del usuario 2026-12-19:**
- **t20 se conserva como referencia histórica**: su id, su estado declarado, sus estadísticas por tema, su secuencia `tema:t20` y sus cartas no se renombran, duplican ni eliminan.
- Los identificadores permanentes de elementos (`ling:`, `sense:`) y de tarjetas se mantienen; solo cambia su contexto pedagógico. Las fichas nuevas tienen ids propios en `ids.lock`.
- El estado declarado de t20 queda como **antecedente**, pero **no se hereda automáticamente** en las fichas nuevas. Ninguna ficha se marca sola como estudiada, memorizada o dominada.
- El **dominio calculado** puede aprovechar la evidencia existente (respuestas por elemento) solo cuando corresponda **inequívocamente** al nuevo tema.
- Sin duplicados: un contenido = una ficha; las demás enlazan a ella. Se agrupan solo contenidos que necesitan explicarse juntos, y pueden aparecer relacionados en ejercicios contextualizados.
- Temas aprobados: Les nombres cardinaux · Les nombres ordinaux · Les jours de la semaine · Les mois de l'année · Les saisons · La date · L'heure · Les couleurs · L'alphabet (este con F-17). Cada uno con ficha, explicaciones, ejemplos, ejercicios, pronunciación, progreso y «À mémoriser», según las fases aprobadas.

| Fase | Alcance de F-18 |
|---|---|
| F2 | Auditoría tema por tema (con F-10), fichas independientes (cardinales, ordinales, días, meses, estaciones, colores, hora, fecha; abecedario en F-17), ids nuevos con alias, pruebas de conservación del progreso. |
| F4 / F5 | Cartas y fichas imprimibles (F-05/F-06) por ficha nueva; «À mémoriser» (F-15) por ficha. |

### Decisiones tomadas (2026-12-14)
- **C-1 ✅ · Impresión.** CSS de impresión (`@media print`, `@page`) en formatos **A4 y Letter**, que se pueden elegir. Como alternativa, exportar la ficha en **HTML** (permiso de descargas dentro de Claude) para abrirla e imprimirla. **Sin librerías PDF pesadas**: el PDF lo genera el navegador al imprimir.
- **C-2 ✅ · Estado de memorización calculado**, nunca manual. Se deriva del dominio demostrado (reglas de Maîtrisé y À réviser) y del estado FSRS de las cartas del elemento: por memorizar = sin evidencia o cartas nuevas; practicando = en aprendizaje o con repaso vencido; memorizado = Maîtrisé y cartas en repaso maduro. Los umbrales concretos los define ChatGPT.
- **C-3 ✅ · *falloir*.** Id propio `falloir`, con `faut` como alias permanente. La migración (F1) traslada el progreso guardado bajo `faut` (`stats.verbs`, `prefs.lab.modal`, ids de cartas) sin perder ni duplicar nada, con pruebas de migración.
- **C-4 ✅ · Imperativos validados verbo por verbo** (ChatGPT, antes de F3), incluidas las formas válidas de *vouloir* (veuille, veuillons, veuillez) y sus restricciones de uso: «veuillez» + infinitivo como fórmula de cortesía formal y escrita. Solo se muestran y aceptan formas validadas.
- **C-5 ✅ · Variantes ortográficas válidas aceptadas** en la corrección (paie/paye y equivalentes). La tabla muestra una forma principal y su variante.
- **C-6 ✅ · Dos campos separados:** `freq` (frecuencia estadística, siempre con la fuente citada; vacío si no hay fuente) y `priority` (prioridad pedagógica, decisión editorial). Nunca se deriva uno del otro.
- **C-7/C-8 ✅ · Se conservan todos los verbos y sus etiquetas curriculares.** *coudre* va con FIA-1. parler, habiter y commencer se conservan, sin FIA-1. Ningún verbo se borra.

### Conflictos (C-9…C-13 resueltos; pendientes en «Pendiente»)
- **C-9 ✅ (2026-12-14) · Audio de entonación.** Solo **audio humano validado** sirve para *evaluar* afirmación vs. pregunta. La voz sintética (TTS) no validada solo se usa para *practicar*, y se indica. Pendiente: fuente del audio humano (licencia) — sin ella, el ejercicio no evalúa.
- **C-10 ✅ (2026-12-14) · -tu quebequense.** Obligatorio en **reconocimiento**; opcional en **producción oral informal**; excluido de la **escritura formal** (y de sus correcciones). Pendiente (ChatGPT): validar restricciones y usos, incluidos los casos con nous/vous, **sin prohibiciones absolutas** no comprobadas.
- **C-11 ✅ (2026-12-14) · Reparto por fases.** Fundamentos y fonética en **F2**; ~~biblioteca de vocabulario y bloques en F4; FSRS y cartas en F5~~ (sustituido por C-12); centro «À mémoriser» en **F5**.
- **C-12 ✅ (2026-12-15) · Orden F4/F5.** **F4:** FSRS, flashcards e infraestructura de repaso (con mazos y bandeja de selección). **F5:** vocabulario acumulativo (biblioteca y bloques de 100 palabras), centro global «À mémoriser» y cuadernillos. Las cartas de vocabulario se crean en F5 sobre FSRS ya existente (sin migrarlas dos veces).
- **C-11 · Fonética ✅ (2026-12-15) · Opción A:** fonética transversal F1–F5 → **F-17**.
- **C-13 ✅ (2026-12-15, decisión definitiva del usuario) · Opción A.** Crystal es la única identidad visual; Seyès y la estética de libreta se eliminan por completo (ver F-16).

### Memorización (provisional, F5)
- **Memorizado** = dominio demostrado (≥10 respuestas, ≥90 % de aciertos, ≥3 días, ≥3 producciones correctas) **y** FSRS: retención estimada ≥90 %, estabilidad ≥21 días, sin repaso vencido.
- Umbrales configurables. Memorizado ≠ dominio lingüístico: la app no lo presenta como tal.

### Pendiente
- C-9: fuente de audio humano validado (ChatGPT/usuario).
- C-10: validación de las restricciones del -tu, también con nous/vous.
- F-14: fase del tipo de ejercicio verdadero/falso (propuesta: F2).

### Dependencias
- F1 (catálogo, ids, `tags`, tipos de elemento, migración) → F-02, F-07, F-06, F-15 (esquema de recuadros) y F-16 (tokens y `prefs` de tema).
- F2 (navegación de 5 grupos) → implementación visual de F-16.
- F-17 → F1 (tipo `phon`, marca h), F2 (lecciones), F3/F4/F5 (integraciones); depende de C-9 solo para evaluación, no para lecciones.
- F3 (motor por modelos) → F-01, F-03, F-04 y *lire* (F-08).
- F4 (FSRS + bandeja de selección) → cartas y repasos de F-07, F-12 y F-15.
- F5 (vocabulario, centro, cuadernillos) → F-06, F-07, F-12.
- F-05 de tema puede ir en F2 (no depende del motor).

## Correcciones de documentos propios
- BACKUP_SCHEMA.json rev. 1 describía mal `stats.tags` (son enteros, no {ok,n}), `future` (claves f0…f15 con valores pend/conf/ref/est), `hist.ok` (booleano) y `prefs.lab`. La rev. 2 se contrastó con el código y se valida con jsonschema (SM-01).

## Corrección del informe técnico
- El informe decía «no hay exportación ni importación». No es exacto: la v1 ya tenía «Copiar copia de seguridad» (al portapapeles) y «Restaurar» (pegando texto). Faltaba la descarga de un archivo, que la fase 0 añade.

## Auditoría estática de la 1.1.1 (hallazgos A-01…A-05)
| Id | Hallazgo | Estado | Fase y dependencia |
|---|---|---|---|
| A-01 | «Reiniciar estadísticas» borraba sin respaldo. | ✅ Resuelto en la 1.1.2 (R-RESET). | — |
| A-02 | `save()` silencia los errores de persistencia (almacenamiento lleno = el progreso de la sesión no se guarda y no se avisa). | **Resuelto en 1.2.0-b (D2), pendiente de auditoría.** Solo en el artifact privado. | F1 · D2: `persist.js`, `tests/d2-persistence` 29/29. |
| A-03 | `repairState` no valida todos los valores internos (p. ej. `hist[].ok:1` sobrevive a la carga). | **Resuelto en 1.2.0-c (D3 rev3); auditoría aprobada con condiciones (2026-12-16).** Solo en el artifact privado. Validación estricta en la carga, cuarentena duradera y no destructiva del original, reparación mínima explícita que solo se guarda al confirmar, bloqueo de escrituras si la cuarentena falla. Restaurar y Reiniciar ya no se bloquean (RV-04/05). | F1 · D3 rev3 (correcciones de auditoría): `quarantine.js`, `tests/d3-quarantine` 68/68, `d2-persistence` 70/70. |
| A-04 | `restoreData` no validaba la copia previa con `parseBackup`. | ✅ Resuelto en la 1.1.2: Restaurar, Deshacer y Reiniciar comparten la misma transacción (`applyAtomic`), que valida la copia previa antes de cualquier cambio. Se declara aquí porque amplía el arreglo a Restaurar. | — |
| A-05 | La sincronización reemplaza el estado completo. | Abierto = **R-02**. | F1 (fusión por elemento). |

## F1 · plan técnico
Plan en `F1_PLAN.md` **rev. 2**: arquitectura **aprobada conceptualmente** por la revisión (2026-12-15), con sus precisiones incorporadas:
- D2/D3: cuarentena no destructiva (si falla, el original no se toca), reparación explícita y exportable, reintentos limitados.
- D4: ids en cuatro niveles (lexema, significado, elemento pedagógico, tarjeta); alias inmutables sin ciclos ni colisiones; no se deduplica solo por texto.
- D5: conservación campo por campo, idempotencia, recuperación ante interrupciones, exportación inversa con los ids originales, rollback con progreso nuevo.
- D6: generaciones de reinicio, tombstones, Lamport con desempate determinista, desfase de reloj, deviceId duplicado; pruebas de convergencia y sin resurrección.
  - **Añadido 2026-12-16 (B-12 rev2):** resolución de conflictos de las secuencias `prefs.runs`. Hoy cada secuencia lleva `v` y `t`; al adoptar la cuenta solo se conserva una secuencia local con `t` posterior al `savedAt` de la cuenta (`runCarry`), y el reinicio de estadísticas la borra. D6 debe sustituirlo por: generación de reinicio por secuencia (un reinicio en otro dispositivo gana a una secuencia anterior), fusión por secuencia sin resurrección, conservación de secuencias de versión futura, y el borrador de ejercicio (`monfrancais-v2-draft`) siempre local, nunca sincronizado ni en copias. Pruebas de convergencia de dos dispositivos con la misma secuencia.
  - **Añadido 2026-12-17 (auditoría de 1.3.0-e):** D6 incluye explícitamente (1) **continuidad de sesiones entre dispositivos**: una secuencia empezada en uno sigue en otro en la posición más avanzada sin perder errores pendientes; (2) **conflictos** por secuencia (misma secuencia avanzada en dos dispositivos: fusión de resueltos, intentos y pendientes, no «gana el último»); (3) **generaciones de reinicio** por secuencia y globales (reiniciar estadísticas sube la generación; un dispositivo con una generación anterior no reintroduce secuencias); (4) **sin resurrección** de secuencias eliminadas (tombstones con generación) ni del borrador (local, ligado a cuenta y estado; ver hallazgos D-04…D-06 de B-12); (5) secuencias de versiones futuras: se transportan sin modificar. **Ya en 1.3.0-f (base para D6, no lo sustituye):** generación local del borrador, huella de la cuenta en la marca de sincronización, ningún envío mientras se decide con la cuenta y nunca el progreso de otra cuenta.
- D7: sin cambio visual.
- D8: fonema, grafema, contexto, realización (región, registro, fuente), aproximación y audio separados; h por lexema; liaison contextual; TTS no evalúa.
- D9: bloques memo, comprendre, pratiquer y astuces; tres ejes de estado (declarado, dominio, memorización).
- **D11 (nuevo): taxonomía de errores** con 11 categorías, ids permanentes y alias de las etiquetas actuales; la fonética no se diagnostica con TTS.
- D10: pruebas por entrega (almacenamiento, aislamiento, migración interrumpida, sincronización tras reinicios).

Requisitos obligatorios: **A-02, A-03 y A-05/R-02**. Decisiones **confirmadas por el usuario (2026-12-15)**: D-1 esbuild con versión fija y lockfile; D-2 etiqueta `v1.1.2` en `5de0ba8`; D-3 artifact privado obligatorio, con aislamiento verificado.

**Estado:**
- **D1 (1.2.0-a) implementada y detenida para auditoría** (`F1_PLAN.md` §4.1).
- **Pendientes del usuario:**
  - crear en GitHub la etiqueta `v1.1.2` (el proxy de la sesión rechazó la subida);
  - ejecutar el protocolo manual AI-01 (§4.2).
- Precisiones D6, D8, D9 y D11 registradas en el plan, sin bloquear D1.
- **Incidencia I-01:** AI-01 no superada en el iPhone.
  - El aislamiento es correcto; la persistencia falla.
  - Causa: el artifact de prueba no tiene `db` y el visor no conserva `localStorage`. No es el código de D1.
  - Solución autorizada y aplicada solo en el artifact de prueba.
  - **AI-01b automatizada:** B1, B2, B3, B4 y B7 superadas.
  - **No realizadas:** B5 (pendiente pasiva) y B3-iOS (validación final en dispositivo antes de publicar en el principal).
  - D1 sigue abierta.
- **Debilidad heredada, incorporada a D2/A-02 (`F1_PLAN.md` §5):** sin `db` y sin `localStorage` duradero, la app pierde el progreso sin avisar. D2 debe clasificar la durabilidad y mostrar un aviso visible.
- **Pruebas manuales diferidas de AI-01b** (B3-iOS, B6 en escritorio real, B5 pasiva): requisito obligatorio antes de publicar en el principal. No superadas.
- **Etiqueta remota `v1.1.2`: pendiente.** Commit congelado `5de0ba8…d0d54`, `index.html` sha256 `6ae3d3f2…96db`.
- **D1:** auditoría favorable condicionada; la condición de `d1-golden` (40 frente a 19 pulsaciones, fallos silenciados) se atendió en D2.
- **D2 (1.2.0-b):** A-02 e I-01 resueltos en el código; solo en el artifact privado. Auditoría D2: 7 hallazgos, corregidos en **D2 rev2** (`F1_PLAN.md` §5.2); puntos finales de la auditoría rev2 resueltos en **D2 rev3** (§5.3). **En auditoría. D3 no empieza sin nueva autorización.**

**D4 + D5 (1.2.0-d, 2026-12-16):** implementadas juntas en el entorno privado (`F1_PLAN.md` §17); detenidas para auditoría.
- Catálogo central (624 ids en 4 niveles), 328 alias, `ids.lock.json`; migración v2 pura, determinista, idempotente y reversible; diario y copia permanente; «Exportar para 1.1.2».
- Desviaciones declaradas: nivel *significado* sin poblar (revisión lingüística); lecciones no generadas aún desde el catálogo (DOM idéntico); `deviceId`/`resetGen` → D6; `prefs.ui` → D7/F2; si la migración no puede escribirse, la app sigue con el estado migrado en memoria (v1 intacto) y reintenta.
- **Revisión lingüística pendiente (ChatGPT):** candidatos con el mismo texto en temas distintos, no fusionados: `il faut` (t16/t17), `je suis faim` (t02/t21), `je ne peux parler pas` (t11/t12).
- Hallazgo: defecto latente de la 1.1.2 con un verbo modal guardado como verbo del laboratorio; corregido solo en ejecución (§17.4).

**Bloque pedagógico F1 (1.2.0-e, 2026-12-16):** D8 + D9 + D11 y revisión lingüística (`F1_PLAN.md` §18). **Aprobado y cerrado (2026-12-16).**

**F2 Crystal (1.3.0-a, 2026-12-16):** implementado en el entorno privado (`F1_PLAN.md` §19). **1.3.0-b «Crystal Lagune»** (§19.4): segunda referencia visual (Admin Dashboard V2) con mosaico Bento, fondo ambiental y Liquid Glass; detenido para auditoría.
- Por confirmar con el usuario: el «planificador anterior» con mosaico Bento no está en el repositorio. Se aplicó el concepto general; si existe una referencia concreta, ajustar la composición.
- Pendiente de F2 (no implementado): lecciones de fonética con control del usuario (F-17), selector A4/Carta de impresión (C-1 / F-05), corrección de errores A1 (B-01…B-09), lecciones que faltan (F-08, F-09, F-14), auditoría de los 27 temas (F-10, F-15).
- Pendiente de validación real (N3, no superado): Safari iOS/iPadOS, VoiceOver, safe-area y vidrio en dispositivo.
- **Variedad del español (contenido de los temas, sin tocar en 1.3.0-a):** quedan formas peninsulares que deben pasar a México/Latinoamérica: «el móvil», «el coche», «vosotros», «bolígrafo», formas como «habláis», la referencia a «la ll rioplatense».
- **Validación ChatGPT pendiente:** contenido de la lección `lec-fppc` (aproximaciones, fichas, ejercicios), significados y definiciones de `senses.js`, IPA, `DECL_OF`, categorías de error.

### Revisión lingüística (ChatGPT, 2026-12-16) → aplicada en el catálogo (ids y progreso intactos)
- **il faut:** expresión válida reutilizable → una identidad `ling:il-faut` (lexema `falloir`) usada en dos contextos pedagógicos (t16, t17), que siguen siendo elementos distintos.
- **je suis faim → j'ai faim** (t02, t21) y **je ne peux parler pas → je ne peux pas parler** (t11, t12): la identidad es la forma correcta; la incorrecta solo existe como enunciado del ejercicio de corrección.
- Cada elemento separa **identidad lingüística** (`ling:`), **significado** (`sense:`) y **contexto pedagógico** (tema y papel). El contenido visible no cambia: ya usaba las formas incorrectas solo en «¿Qué está mal?».

### Clase del 2026-12-16 → estado declarado «En cours» (declaración del usuario; no es dominio demostrado)
- **Futur proche:** *aller* (présent) + infinitivo (tema de la 1.1.2 `f0`).
- **Présent continu:** *être* (présent) + *en train de / d'* + infinitivo (tema `f2`, «Présent progressif»).
- Trabajado: conjugación de *aller* y *être*; elisión (*en train d'écouter*; *ne → n'* delante de vocal); negación (*je ne vais pas parler*, *je ne suis pas en train de…*); comparación con el presente (*je parle / je vais parler / je suis en train de parler*).
- Registrado en `CLASS_LOG` y en la lección `lec:futur-proche-present-continu` (esquema D9). Se aplica en F2 como estado inicial **solo donde el usuario no haya marcado nada**; el progreso guardado no se toca.
- **Integración por fase:** lección y ejercicios de corrección → F2; práctica de conjugación (*aller*, *être*) → F3; pronunciación (elisión, *je vais* [ʒəvɛ] con fuente) → F2/F3, sin TTS como evaluación; «À mémoriser» → F2 (F-15); fichas imprimibles → F5.

### Pendiente de validación (ChatGPT)
- IPA de los 4 fonemas (borrador), correspondencia de estados guardados con el eje declarado (`DECL_OF`), asignación de categorías de las 19 etiquetas (D11; `modal-de` va a sintaxis/preposición, no a conjugación como el ejemplo de §12), orden propuesto de bloques (comprendre → pratiquer → memo → astuces), significados (uno por traducción distinta; la polisemia exige revisión).

## Pendiente menor
- ✅ **R-RESET** (1.1.2). Ver CHANGELOG.

## Riesgos
- R-01: la elisión trata toda *h* como muda. Antes de añadir vocabulario hace falta la marca de h aspirada. → Se resuelve en F-17 (marca en F1, corrección en F2).
- R-02 (= A-05): la sincronización con Claude reemplaza el estado entero (gana el último). Puede perder progreso entre dispositivos. Fase 1: fusión por elemento.
- R-03: cada origen (artifact, archivo local, otro dominio) tiene su propio almacenamiento. Hay que mantener el mismo slug del artifact.
- R-04: formas verbales escritas a mano; al crecer, posibles erratas. Fase 3: motor + referencias.
- R-05: la separación raíz/terminación de los irregulares debe guardarse como dato pedagógico.
- **R-06 (residual, registrado 2026-12-16; resolver antes de publicar en el principal):** la sincronización sigue siendo «gana el último» con las protecciones de D2/D3 (lectura confirmada por servidor, estado divergente, cuarentena). Dos dispositivos que practican sin sincronizar pueden obligar a elegir una copia y perder la práctica de la otra. Se resuelve con las garantías de D6 (fusión por elemento, sin resurrección, reinicios).
- **R-07 (residual, registrado 2026-12-16; resolver antes de publicar en el principal):** confirmación tras fallos de escritura local. Si la escritura local falla (cuota, almacenamiento no duradero) y la cuenta confirma el envío, la copia de la cuenta queda más nueva que la local. Hoy se avisa y la reapertura decide con lectura del servidor, pero falta demostrar en Safari real (AI-01b) que ningún aviso de «guardado» aparece sin escritura local verificada, y definir qué copia manda al reabrir sin intervención.

- **R-08 (ABIERTO · diagnosticado y mitigado en 1.3.0-c, 2026-12-16; no resuelto hasta demostrarlo):** dos ejecuciones correctas no descartan una intermitencia; sigue abierto hasta una demostración repetida (matriz completa en varias ejecuciones y N3 real). Reconfirmado abierto el 2026-12-17, junto con R-06 y R-07. `localStorage` leído vacío tras recargar.
  - **Causa (reproducible, `tests/r08-diagnosis.js`):** en este Chromium, un documento abierto desde `file://` puede quedar ligado a un área de `localStorage` vacía, aunque el progreso exista. Pasa también con una página en blanco: no lo causa la app. El navegador tampoco ve elementos para esa clave. Dentro del mismo documento no se recupera (0 casos transitorios); otro documento puede volver a verlo. A veces la escritura de un documento afectado tampoco es visible para los siguientes. No depende de esperar antes de recargar ni de la carga de la máquina. HTTP local: 0 casos en todas las combinaciones. IndexedDB: 0 pérdidas. sessionStorage: 1 pérdida aislada en `file://`.
  - **La medición anterior era errónea:** «No se reproduce con una página vacía (0/120)» se midió con pocas recargas. Con la matriz completa la página vacía sí lo reproduce en `file://`.
  - **Riesgo para el usuario:** fuera del visor, una pestaña que lee vacío empezaba de cero y lo practicado podía sustituir el progreso real al guardarse. En el visor, lo practicado sobre un arranque vacío antes de leer la cuenta podía enviarse a la cuenta como versión «más nueva».
  - **Resolución:** testigo en IndexedDB y compuerta de almacenamiento (`guard.js`). En el visor, regla de arranque vacío (`remote.js`: nunca se envía; copia verificada y se adopta la cuenta).
  - **Pruebas:** todas las suites pasan a HTTP local. `r08-storage` cubre los estados ambiguos de forma determinista (vacío, atrasado, misma hora con otra huella, volver a comprobar, confirmación, integridad de copias y cuarentena, primer uso, sin IndexedDB, guardado durante la comprobación, visor). R8-10 somete la app al fenómeno real en `file://` y verifica invariantes en cada ciclo.
  - **Límites que quedan:**
    - (a) Si IndexedDB no está disponible o no responde en 1,5 s, no hay verificación: la app funciona como antes y lo registra.
    - (b) El testigo no guarda datos: no permite recuperar el progreso, solo evita sustituirlo. Para recuperar hay que recargar o volver a abrir.
    - (c) Sin comprobar en Safari, iPad ni iPhone (N3) ni con `file://` en otros navegadores.
    - (d) Lo practicado mientras la pestaña está en estado ambiguo se pierde si no se elige continuar. El aviso lo dice.
    - (e) La compuerta solo actúa al arrancar. Dos pestañas abiertas a la vez siguen con «gana la última escritura» (R-06/D6).

## Fases siguientes (resumen; detalle en PROJECT_MASTER.md)
- P1 Fase 1: infraestructura, esquema v2, migración desde la v1 (probada con respaldos sintéticos que cubren todas las formas del estado v1), importación de archivos validada, copia de seguridad previa a la migración.
- P1 Fase 2: B-01 a B-09 + navegación en 5 grupos + estados declarado/demostrado.
- P2 Fases 3–9.

## Esperando a ChatGPT (por fase)
- Fase 1: subcategorías y asignación de etiquetas de la taxonomía de errores (D11, borrador de Claude, implementado en 1.2.0-e); revisión de los esquemas fonético (D8) y de bloques (D9), implementados en 1.2.0-e; correspondencia de estados declarados (`DECL_OF`).
- Fase 2: leyenda de pronunciación definitiva; ser/estar por complemento; revisión de todas las traducciones a «ustedes».
- Fase 3: inventario de los 45 verbos FIA-1 (significados, modelo, auxiliar, imperativo válido, IPA, variantes de Québec), casos de referencia de conjugación, ejemplos y errores por verbo.
- F-09 a F-12: auditoría tema por tema de los fundamentos A1; textos de las lecciones; lista ordenada de las 100 primeras palabras; patrones de cognados con excepciones; falsos amigos; restricciones del -tu.
- F-07: fuente de frecuencia; listas de cognados y falsos amigos; prioridades pedagógicas.
- F-17: IPA fonológico y variantes con fuente, leyenda unificada de aproximaciones, tabla de liaison (obligatoria/facultativa/prohibida), variantes de Québec documentadas (clasificación de la h: ✅ aprobada).
- F-15: auditoría retrospectiva de los 27 temas; contenido de cada recuadro y su prioridad (esencial/importante/complementaria).
- F-08: contenido de las lecciones nuevas (tiempo, horas aproximadas, avant/pendant/après, aller + preposiciones y chez, demostrativos, habitual vs. puntual).
- Fase 4: inventario de usos de los artículos y sus excepciones.
