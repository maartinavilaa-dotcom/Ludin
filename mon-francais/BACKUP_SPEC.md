# Especificación del respaldo · formato 1 (apps 1.1.0 y 1.1.1)

Documento para la auditoría independiente. Describe lo que la app **hace realmente**, incluidas sus debilidades. Cada afirmación remite a un caso de `TEST_CASES.json` que la comprueba.

Archivos:
- `BACKUP_SCHEMA.json`: esquema JSON (draft 2020-12), revisión 3.
- `samples/backup-sample-anon-v1.2.0.json`: ejemplo de formato 2 (mismo progreso que el de la 1.1.2, migrado).
- `samples/backup-sample-anon-v1.1.1.json` y `…-v1.1.0.json`: respaldos de ejemplo. Su `data` es idéntico; solo cambia `appVersion`.
- `tests/verify_backup.py`: verificador independiente.
- `tests/run-all.sh`: ejecuta todas las pruebas.
- `tests/results/phase0-results.txt`: resultados de la última ejecución.

## 1. Estructura

```
{
  "format": "mon-francais-backup",   // identifica el archivo
  "schemaVersion": 1,                // versión del FORMATO del archivo
  "app": "Mon Français",
  "appVersion": "1.1.0",             // versión de la app que exportó
  "storageKey": "monfrancais-v1",    // clave de localStorage de origen
  "dataVersion": 1,                  // versión del ESTADO contenido en data
  "exportedAt": "2026-11-28T19:45:00.000Z",   // UTC
  "exportedAtLocal": "28/11/2026, 14:45:00",  // informativo
  "summary": { topicStatuses, futureStatuses, exercises, correct, history, cards, savedAt },
  "checksum": "fnv1a32:e746deb4",
  "data": { …estado v1 exacto… }
}
```

- `data` es `JSON.parse(JSON.stringify(st))`: el estado en memoria, que es el mismo que guarda `localStorage['monfrancais-v1']`. No se transforma, ni se ordena, ni se filtra (BK-03, BC-06).
- El archivo se escribe con `JSON.stringify(envelope, null, 1)` (sangría de 1 espacio). Esa sangría no afecta al checksum (§3).
- `summary` se deriva de `data` al exportar. La app no lo usa al restaurar; el verificador comprueba que coincide.

## 2. Contenido de `data` (estado v1)

| Campo | Tipo | Significado |
|---|---|---|
| `status` | `{tXX: 'pen'│'apr'│'est'│'dom'}` | Estado declarado por tema. |
| `future` | `{fN: 'pend'│'conf'│'ref'│'est'}` | Estado de los temas futuros. N es el índice en FUT. |
| `stats.topics`, `stats.verbs` | `{id: {ok, n}}` | Aciertos y total por tema y por verbo. |
| `stats.tags` | `{etiqueta: entero}` | **Número de errores** por etiqueta. |
| `stats.conf` | `{"escrito → esperado": entero}` | Confusiones de forma. |
| `stats.ok`, `stats.n` | entero | Totales. |
| `hist[]` | `{d, m, q, ok}` | Historial, el más reciente primero, máximo 150 entradas. `q` = enunciado o respuesta esperada (≤90 caracteres). |
| `cards` | `{idCarta: {b, d}}` | Leitner: caja 0–6 y próximo repaso (ms epoch). |
| `prefs` | `{slow, lab}` | Audio lento y última configuración del laboratorio. |
| `savedAt` | entero | ms epoch del último guardado. |

**Privacidad.** El estado v1 **no contiene texto escrito por el usuario**:
- `hist.q` sale del ejercicio, no de la respuesta.
- Las respuestas de las conversaciones solo existen en memoria.

Lo único personal que contiene son el ritmo de estudio (las fechas) y el propio progreso.

## 3. Checksum

```
entrada  : s = JSON.stringify(data)          // sin espacios, orden de claves tal cual
algoritmo: h = 0x811c9dc5
           para cada unidad de código UTF-16 u de s (s.charCodeAt(i), 0…0xFFFF):
               h = h XOR u
               h = (h × 0x01000193) mod 2^32
salida   : "fnv1a32:" + h en hexadecimal, 8 dígitos, minúsculas
```

- **Aviso:** es una variante sobre **unidades UTF-16**, no FNV-1a estándar sobre bytes.
  - Para texto ASCII, ambos dan el mismo resultado.
  - Con acentos, flechas o emojis, no. Por ejemplo, «é» se procesa como la unidad 0x00E9, no como los bytes UTF-8 C3 A9.
  - Un auditor que use una librería FNV estándar sobre UTF-8 obtendrá otro valor en este estado, que contiene «→» y acentos.
- **Vectores** (la app y el verificador Python coinciden en todos; CK-01, CK-02):

| Entrada | Checksum |
|---|---|
| `""` | `fnv1a32:811c9dc5` (estándar) |
| `"a"` | `fnv1a32:e40c292c` (estándar) |
| `"foobar"` | `fnv1a32:bf9cf968` (estándar) |
| `"é"` | `fnv1a32:6c0b6c44` |
| `"Elles parlent anglais."` | `fnv1a32:f2055fc1` |
| `"peux → pourrais"` | `fnv1a32:e01142dc` |
| `"😀"` (par sustituto) | `fnv1a32:cb31c4b8` |
| `{"stats":{"ok":0,"n":0}}` | `fnv1a32:015ebb3a` |

- **Para recalcularlo fuera de JavaScript**, hay que reproducir `JSON.stringify`:
  - sin espacios;
  - el mismo orden de claves;
  - sin escapar los caracteres no ASCII.

  En Python: `json.dumps(data, ensure_ascii=False, separators=(',',':'))`. Es exacto para el estado v1 porque solo contiene enteros, booleanos y cadenas; los decimales podrían serializarse distinto, y el verificador avisa si los hay.
- **Alcance:**
  - Detecta corrupción accidental: archivo truncado, edición manual, copia incompleta.
  - **No** protege contra una modificación intencionada, porque cualquiera puede recalcularlo.
  - 32 bits: la probabilidad de una colisión accidental es de aproximadamente 1 entre 4 300 millones.

## 4. Validación al restaurar (app 1.1.1; transacción ampliada en la 1.1.2)

**Restaurar** primero lee y valida **todo** el texto pegado (`parseBackup`), sin modificar nada. Solo si todo es válido pasa a la restauración atómica (§4.2). Cualquier rechazo deja el almacenamiento, la copia previa y el estado en memoria idénticos byte a byte (RJ-ALL, 64 casos).

### 4.1 Reglas

**Archivo con cabecera** (`format` presente). Se acepta solo si se cumplen todas estas reglas:

| Regla | Mensaje si falla |
|---|---|
| JSON válido y objeto | «no es JSON válido: puede estar incompleto o cortado» |
| `format === "mon-francais-backup"` | «Formato desconocido» |
| `schemaVersion === 1` (si es mayor: «versión más nueva, actualiza la app») | schemaVersion no compatible |
| `dataVersion === 1`, `storageKey === "monfrancais-v1"`, `app === "Mon Français"` | … |
| `appVersion` con formato `x.y.z`; `exportedAt` en formato ISO UTC con milisegundos | … |
| `checksum` **obligatorio**, con formato correcto, e igual al recalculado sobre `data` (§3) | «el archivo está dañado o fue editado» |
| `data` cumple todas las reglas de estado (abajo) | una línea por campo |
| `summary` presente e igual al calculado sobre `data` | «El resumen no coincide» |

**Texto antiguo** (sin `format`, de «Copiar copia de seguridad»): se acepta si `data` cumple las reglas de estado. No tiene checksum, así que solo se valida la estructura.

**Reglas de estado** (`validateState`). Son las mismas que `$defs/stateV1` de `BACKUP_SCHEMA.json` rev. 3:
- Obligatorios: `status`, `future`, `stats`, `cards` y `prefs` como objetos; `hist` como lista; `savedAt` como entero ≥ 0.
- `status`: claves `tNN`, valores pen/apr/est/dom.
- `future`: claves `fN`, valores pend/conf/ref/est.
- `stats`:
  - `topics`, `verbs` y `tags` son obligatorios; `conf` es opcional;
  - `ok` y `n` son enteros ≥ 0;
  - cada entrada de `topics` y `verbs` es exactamente `{ok, n}` con enteros;
  - `tags` y `conf` son enteros ≥ 0.
- `hist`:
  - como máximo 150 entradas;
  - cada una tiene exactamente `{d, m, q, ok}`: `d` entero, `m` uno de los 10 modos, `q` texto de ≤ 90 caracteres (puntos de código), `ok` booleano.
- `cards`: cada carta es exactamente `{b: 0–6, d: entero ≥ 0}`.
- `prefs`:
  - `slow` es booleano, si existe;
  - en `lab`: `pron`, `verb` (uno de los 14 verbos), `modal`, `tense` y `qt` en sus listas; `neg` y `q` booleanos; `ci` entero ≥ 0.
- Se **permiten** claves desconocidas en la raíz de `data`, en `stats` y en la cabecera, por compatibilidad hacia delante.

**Equivalencia con el verificador independiente.** La app (JavaScript) y `verify_backup.py` (Python + jsonschema) se comparan sobre 73 documentos: 9 válidos y 64 inválidos.
- Cada caso inválido rompe una sola regla.
- En las mutaciones de `data`, el checksum y el resumen se recalculan con una tercera implementación (Node), para que solo falle la regla que se está probando.
- Los dos aceptan y rechazan exactamente lo esperado en los 73 casos (DF-ALL).

### 4.2 Transacción atómica (restaurar, deshacer y reiniciar estadísticas)

Desde la 1.1.2 las tres operaciones que sustituyen progreso usan la misma función (`applyAtomic`). Pasos, en este orden:

0. **Validar la copia previa.** El estado actual se empaqueta como respaldo completo (con checksum y `note: "Antes de: …"`) y se valida con `parseBackup`, la misma validación que un archivo importado. Si no la supera, **no se cambia nada** y se muestran los motivos (RV-04, RV-05). Caso posible solo con un almacenamiento dañado o editado a mano que la carga tolerante conservó (A-03, F1): la operación queda bloqueada hasta exportar con «Copiar copia de seguridad».
1. **Copia previa con rotación.** Se conservan las **3 copias más recientes**: `monfrancais-v1-prerestore` (la última; misma clave que la 1.1.1), `…-prerestore-2` y `…-prerestore-3`.
   - Se desplazan desde la más antigua (2→3, 1→2), verificando cada escritura; solo después se escribe y verifica la nueva. Un fallo a mitad no pierde ninguna copia existente; solo se descarta la 3.ª más antigua (RO-01…RO-04, RF-05).
   - Si el contenido (sin `savedAt`) es idéntico al de la última copia, no se duplica (RO-03, RO-04a).
   - Si no se puede guardar, se aborta sin cambiar nada (AT-04, RF-01).
2. **Aplicar en memoria.** El estado nuevo se construye con `savedAt` actualizado.
3. **Prueba de dibujado.** Se dibujan con el estado nuevo el laboratorio, el temario, una lección, Más adelante, la práctica, la cola de cartas y Progreso.
4. **Escritura** en `localStorage['monfrancais-v1']`.
5. **Verificación**, leyendo lo escrito y comparándolo byte a byte.
6. **Confirmación.** Solo después se programa la sincronización con la cuenta, si está activa.

Si algo falla en los pasos 2–5, el estado en memoria y el texto original del almacenamiento se reponen exactamente, y el aviso dice «se deshizo. Tu progreso no cambió.». Se probaron los tres fallos inyectados (AT-01 dibujado, AT-02 escritura, AT-03 verificación), y en los tres el progreso sigue igual después de recargar.

**Deshacer.** «Deshacer la última operación» restaura la copia más reciente por el mismo camino: validación completa y transacción atómica. Por eso, a su vez, guarda el estado que se deshace (UN-01 a UN-05, RR-02, RR-03). La lista «Copias automáticas» permite restaurar o descargar cualquiera de las 3 (RO-06, RR-05).

**Reiniciar estadísticas (1.1.2).** Doble confirmación. Conserva `status`, `future` y `prefs`; vacía `stats`, `hist` y `cards`. Los mismos fallos inyectados (almacenamiento lleno, escritura, verificación, dibujado) dejan el progreso igual en memoria, en almacenamiento y tras recargar (RF-01…RF-04). La sincronización solo sube el estado reiniciado si la transacción se confirmó (RY-01, RY-02).

### 4.3 Al abrir la app (carga tolerante)

La carga **nunca descarta datos ni falla por ellos**:
- Si el progreso guardado no es JSON, o no es un objeto: se empieza vacío.
- Si faltan contenedores o tienen otro tipo (por ejemplo `stats:{}`, el caso de B-11): se rellenan solo esos contenedores con valores vacíos y se conserva el resto.

En los dos casos:
- El texto original queda guardado **intacto** en `localStorage['monfrancais-v1-damaged']`.
- Progreso muestra un aviso con «Descargar los datos originales dañados» (LD-01 a LD-04).

Un progreso válido no produce avisos ni cambios (LD-05, LD-06).

### 4.4 Sincronización con la cuenta (dentro de Claude)

| Situación | Comportamiento |
|---|---|
| Copia remota más reciente y válida | Se aplica (como antes) (RM-02). |
| Copia remota más reciente pero no válida, con progreso local | Se ignora y se sube la copia local (RM-01). |
| Copia remota más reciente pero no válida, sin progreso local | Se recupera lo válido y se guarda el original en `…-damaged` (RM-03). |

### 4.5 Límites conocidos

- La validación es **estructural**. No comprueba la coherencia entre campos (por ejemplo `ok > n`); el verificador lo señala como WARN.
- Las claves de `stats.topics`, `stats.verbs` y `cards` no se contrastan con el catálogo, porque la fase 1 introduce ids nuevos con alias.
- Si el navegador no permite almacenamiento, no se puede restaurar: no hay dónde guardar la copia previa.
- Si el estado actual no es estrictamente válido (A-03), restaurar y reiniciar se rechazan (seguro, pero bloqueante); la corrección es de F1.
- Las copias automáticas viven en el mismo almacenamiento que el progreso: si el navegador lo borra, se pierden también. No sustituyen al archivo descargado.
- `save()` no avisa si falla una escritura ordinaria (A-02, F1).

## 5. Compatibilidad

| Origen → destino | Resultado | Caso |
|---|---|---|
| Texto de «Copiar copia de seguridad» (1.0, 1.1.x) → Restaurar 1.1.1/1.1.2 | ✅ Si es válido | BC-01 |
| Archivo 1.1.2 ↔ 1.1.0/1.1.1 | ✅ Mismo formato 1 y mismo `data` (checksum del ejemplo idéntico) | run-all: verificador sobre los 3 ejemplos |
| Copia previa escrita por la 1.1.1 → abrir 1.1.2 | ✅ Se conserva, se desplaza a la ranura 2 y se puede restaurar | RG-01, RG-02 |
| Archivo 1.1.0 → Restaurar 1.1.1 | ✅ | BC-09, DF ok-env10 |
| Archivo 1.1.1 → Restaurar 1.1.0 | ✅ (mismo formato 1) | BC-08 |
| Archivo 1.1.x completo → Restaurar 1.0.0 | ❌ No conoce la cabecera. ✅ Acepta su campo `data` | BC-02, BC-10, BC-03 |
| localStorage 1.0.0 → abrir 1.1.x | ✅ Sin cambios; se exporta byte a byte | BC-05, BC-06, LD-06 |
| localStorage 1.1.x → abrir 1.0.0 | ✅ | BC-07 |
| localStorage dañado por B-11 en la 1.1.0 → abrir 1.1.1 | ✅ La app funciona; original conservado | LD-01 |
| Ida y vuelta exportar → restaurar → exportar | ✅ Mismo `data`, checksum y summary | RT-01, RT-02 |

Ni la 1.1.0 ni la 1.1.1 cambiaron la forma del estado ni el formato del archivo (`schemaVersion` 1). La 1.1.1 solo añade dos claves auxiliares de almacenamiento: `monfrancais-v1-prerestore` y `monfrancais-v1-damaged`. La 1.1.2 añade `monfrancais-v1-prerestore-2` y `-3`; la 1.1.1 las ignora. El respaldo puede llevar un campo `note` (ya permitido por el esquema).

## 5.1 Formato 2 (desde 1.2.0-d, solo en el entorno privado)
Detalle de diseño en `F1_PLAN.md` §17. Resumen para la auditoría:
- **Cabecera:** igual que el formato 1 salvo `schemaVersion: 2`, `dataVersion: 2`, `storageKey: "monfrancais-v2"`, `appVersion: "1.2.0"`. El checksum y el `summary` se calculan igual (§3).
- **`data` = estado v2:** el estado v1 (§2) más `meta: {schemaVersion: 2, migrations: [{from: 1, to: 2}], extra?}`. Las cartas usan ids canónicos (`card:…`); `prefs.lab.modal` guarda `falloir`, no `faut`. No se admiten campos desconocidos en la raíz: los de v1 viajan en `meta.extra`.
- **Esquema:** `BACKUP_SCHEMA_V2.json`. `tests/verify_backup.py` detecta el formato y aplica el esquema y las comprobaciones v2 (meta, campos, ids de carta, `falloir`).
- **Restaurar en 1.2.0:** acepta formato 1 (se migra) y formato 2, como archivo o como texto; rechaza `schemaVersion` > 2 y un formato 2 con ids de la 1.1.2 (B-01, B-02).
- **Volver a la 1.1.2:** el botón **«Exportar para 1.1.2»** produce un formato 1 con los ids originales (alias de `ids.lock.json`), idéntico byte a byte en `data`, checksum y summary al que exportaría la 1.1.2 con el mismo progreso (RT-02, BC-06, X-01, X-02). Avisa si alguna carta no tiene equivalente (hoy ninguna).

| Origen → destino | Resultado | Caso |
|---|---|---|
| localStorage 1.1.x → abrir 1.2.0 | ✅ Migra a `monfrancais-v2`; `monfrancais-v1` intacto; copia permanente en `monfrancais-v1-premigration` | M-01, BC-05 |
| Archivo formato 1 → Restaurar 1.2.0 | ✅ Se migra | B-01 |
| Archivo formato 2 → Restaurar 1.1.2 | ❌ Lo rechaza (versión más nueva): usar «Exportar para 1.1.2» | (comportamiento de la 1.1.2) |
| «Exportar para 1.1.2» → Restaurar 1.1.2 | ✅ Mismo progreso en los mismos ids | X-01, X-02 |
| Copias automáticas de la 1.1.2 → 1.2.0 | ✅ Se listan y se restauran migradas; nunca se escriben | B-04 |

## 6. Respaldo de ejemplo anonimizado

- `samples/backup-sample-anon-v1.1.2.json` (y sus predecesores v1.1.1 y v1.1.0, con el mismo `data` y checksum) es **sintético**: no deriva de los datos de ninguna persona.
- Lo genera `tests/make-sample.js`:
  1. construye un estado con ids reales de la app (temas, verbos, etiquetas, cartas de los tres tipos `v-`, `r-` y `c-`) y valores plausibles;
  2. lo carga en la app;
  3. lo exporta con el **botón real**.
- Para que el archivo sea reproducible:
  - las fechas de `data` son fijas y ficticias (noviembre 2026; AN-02);
  - solo se fijan después `exportedAt` y `exportedAtLocal`, que no entran en el checksum (AN-03).
- Cubre:
  - los 4 estados de tema y los 4 de temas futuros;
  - `stats` con `topics`, `verbs`, `tags` y `conf`;
  - 9 entradas de historial con 9 modos distintos, incluido `lec`;
  - 6 cartas;
  - `prefs.lab` no trivial.
- **Para anonimizar un respaldo real** (si el usuario quiere aportarlo):
  - basta con desplazar todas las fechas (`savedAt`, `hist[].d`, `cards[].d`, `exportedAt*`) y recalcular el checksum;
  - no hace falta borrar texto (ver §2, privacidad).

## 7. Cómo reproducir

```bash
cd mon-francais
tests/run-all.sh                                   # todas las suites + verificador + regeneración → tests/results/phase0-results.txt
python3 -I tests/verify_backup.py ARCHIVO.json     # auditar cualquier respaldo (sin navegador)
python3 -I tests/verify_backup.py --vectors        # vectores de checksum
node tests/make-sample.js                          # regenerar el ejemplo (mismo checksum)
```

Requisitos: Node ≥18 con Playwright y Chromium, Python 3 (`jsonschema` es opcional; sin él, la validación de esquema aparece como SKIP) y git (para extraer la 1.0.0).
