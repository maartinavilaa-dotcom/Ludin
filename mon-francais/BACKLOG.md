# Backlog

Prioridad: P0 bloqueante · P1 siguiente fase · P2 posterior.
Tipo: BUG confirmado · RIESGO · FEAT · PED (pedagógico) · LING (lingüístico).

## Validación pendiente (bloquea la fase 1)
- [ ] **P0** El usuario descarga un respaldo real desde el artifact y lo guarda fuera del navegador.
- [ ] **P0** Comprobar en el dispositivo del usuario que la descarga funciona dentro de Claude. Si no, usar «Copiar copia de seguridad» y guardar el texto.
- [ ] **P0** ChatGPT audita BACKUP_SCHEMA.json (rev. 2), BACKUP_SPEC.md, TEST_CASES.json, el respaldo de ejemplo y los resultados.
- [x] **P0** Decisión B-11: crítico y bloqueante de F0. Corregido en la 1.1.1.
- [ ] **P0** Auditoría independiente de la 1.1.1 (ChatGPT).

## Errores confirmados en la v1 (fase 2, salvo que se indique otra)
| Id | Tipo | Descripción | Origen en el código |
|---|---|---|---|
| B-01 | BUG/LING | El imperativo de *avoir* (aie, ayons, ayez) no se genera en el laboratorio ni en los ejercicios; la lección sí lo menciona. | `V.avoir.noimp:1` |
| B-02 | BUG/LING | *Être* se traduce siempre como «estar» (tablas y cartas: *je suis* = «estoy»). | `V.etre.es/esP` |
| B-03 | BUG/PED | Las conversaciones se validan por palabra clave (regex). El paso de deletrear acepta cualquier letra. | `CONV[].s[i][2]` |
| B-04 | LING | La negación con artículo se traduce mal: *Il n'a pas de livre* → «no tiene un libro». Debe ser «no tiene libro» o «ningún libro». | `esOf` |
| B-05 | BUG (parcial) | El estado no tiene número de versión y `load()` hace una fusión superficial. La validación de Restaurar ya está resuelta (1.1.1); la versión y la migración quedan para F1. | `load` (fase 1) |
| B-06 | PED | El quiz del tema 1 pide conjugar *parlent* sin haberlo enseñado. Falta un grafo de prerrequisitos. | `TOPICS.t01.q` |
| B-07 | PED | `fixO` corrige en silencio las combinaciones inválidas del laboratorio. | `fixO` |
| B-08 | LING | La notación aproximada de pronunciación (ë, ö, ü, õ, ã, ẽ, zh) no tiene leyenda. No hay IPA. | global |
| B-09 | LING | Traducciones con «vosotros». Debe ser «ustedes» (decisión: español mexicano). | `esP`, `esC`, `esN`, `esOf` |
| B-10 | ✅ 1.1.1 | ~~Restaurar no valida versiones, la presencia del checksum ni los tipos dentro de `data` (VR-07, VR-08, VR-09).~~ Ahora se rechazan. | `parseBackup` |
| B-11 | ✅ 1.1.1 | ~~**Pierde datos:** Restaurar con `{"stats":{}}` guarda antes de redibujar; el redibujado falla, el aviso dice «no es válida», pero el progreso ya se sobrescribió y tras recargar la app falla en todas las páginas. Heredado de la 1.0. No ocurre con archivos exportados por la app. Corrección propuesta (pendiente de aprobación): validar la estructura mínima antes de asignar y deshacer si el redibujado falla.~~ Corregido: validación completa, copia previa, restauración atómica y carga tolerante. | `tests/b11-restore.test.js` |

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

## Correcciones de documentos propios
- BACKUP_SCHEMA.json rev. 1 describía mal `stats.tags` (son enteros, no {ok,n}), `future` (claves f0…f15 con valores pend/conf/ref/est), `hist.ok` (booleano) y `prefs.lab`. La rev. 2 se contrastó con el código y se valida con jsonschema (SM-01).

## Corrección del informe técnico
- El informe decía «no hay exportación ni importación». No es exacto: la v1 ya tenía «Copiar copia de seguridad» (al portapapeles) y «Restaurar» (pegando texto). Faltaba la descarga de un archivo, que la fase 0 añade.

## Pendiente menor
- P2: «Reiniciar estadísticas» no crea copia previa. Proponer el mismo mecanismo que en Restaurar (no está incluido en la 1.1.1, para limitar el alcance).

## Riesgos
- R-01: la elisión trata toda *h* como muda. Antes de añadir vocabulario hace falta la marca de h aspirada.
- R-02: la sincronización con Claude reemplaza el estado entero (gana el último). Puede perder progreso entre dispositivos. Fase 1: fusión por elemento.
- R-03: cada origen (artifact, archivo local, otro dominio) tiene su propio almacenamiento. Hay que mantener el mismo slug del artifact.
- R-04: formas verbales escritas a mano; al crecer, posibles erratas. Fase 3: motor + referencias.
- R-05: la separación raíz/terminación de los irregulares debe guardarse como dato pedagógico.

## Fases siguientes (resumen; detalle en PROJECT_MASTER.md)
- P1 Fase 1: infraestructura, esquema v2, migración desde la v1 (usando un respaldo real como dato de prueba), importación de archivos validada, copia de seguridad previa a la migración.
- P1 Fase 2: B-01 a B-09 + navegación en 5 grupos + estados declarado/demostrado.
- P2 Fases 3–9.

## Esperando a ChatGPT (por fase)
- Fase 1: taxonomía de errores ampliada; esquema de bloques de lección (Claude propone el borrador).
- Fase 2: leyenda de pronunciación definitiva; ser/estar por complemento; revisión de todas las traducciones a «ustedes».
- Fase 3: inventario de verbos (primer lote), casos de referencia de conjugación.
- Fase 4: inventario de usos de los artículos y sus excepciones.
