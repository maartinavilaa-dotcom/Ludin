# Especificación del respaldo · formato 1 (app 1.1.0)

Documento para la auditoría independiente. Describe lo que la app **hace realmente**, incluidas sus debilidades. Cada afirmación remite a un caso de `TEST_CASES.json` que la comprueba.

Archivos:
- `BACKUP_SCHEMA.json`: esquema JSON (draft 2020-12), revisión 2.
- `samples/backup-sample-anon-v1.1.0.json`: respaldo de ejemplo.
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

## 4. Reglas de validación al restaurar (comportamiento real de la 1.1.0)

Botón **Restaurar** (pegar texto). Se aplican estas reglas en este orden:

| # | Regla | Si falla | Caso |
|---|---|---|---|
| 1 | El texto es JSON válido. | Rechazo, estado intacto. | VR-01 |
| 2 | Si `format === "mon-francais-backup"` y hay `checksum`, debe coincidir con `data`. | Rechazo, estado intacto. | VR-02, VR-03 |
| 3 | Si es una cabecera, se usa `j.data`; si no, el JSON entero se trata como estado (formato antiguo). | — | BC-01 |
| 4 | El resultado existe y tiene `stats` (cualquier valor que no sea falso). | Rechazo, estado intacto. | VR-04, VR-05, VR-06 |
| 5 | `st = Object.assign(estadoPorDefecto, j)` (fusión **superficial**), luego guardar y redibujar. | — | SM-02 |

**Lo que la 1.1.0 NO valida** (debilidades heredadas de la 1.0; se corrigen en la fase 1):
- Acepta un archivo **sin checksum** (VR-07).
- No comprueba `schemaVersion`, `dataVersion` ni `appVersion`; acepta, por ejemplo, `schemaVersion: 2` (VR-08).
- No valida tipos ni estructura dentro de `data`; acepta, por ejemplo, `stats.n: "mucho"` (VR-09).
- No valida contra `BACKUP_SCHEMA.json`. El esquema solo lo usa el verificador externo.
- **Error confirmado B-11** (KB-B11):
  - `{"stats":{}}` pasa la regla 4. Se guarda antes de redibujar; el redibujado falla; el aviso dice «no es una copia válida», **pero el progreso ya se sobrescribió**. Al recargar, la app lanza errores en todas las páginas.
  - Solo ocurre con un JSON incompleto escrito a mano, nunca con un archivo exportado por la app.
  - Mientras no se corrija: **restaurar solo archivos exportados por la app, sin editarlos.**

## 5. Compatibilidad

| Origen → destino | Resultado | Caso |
|---|---|---|
| Texto de «Copiar copia de seguridad» (1.0 y 1.1) → Restaurar 1.1.0 | ✅ Se restaura | BC-01 |
| Archivo 1.1.0 completo → Restaurar 1.1.0 | ✅ Se restaura, idéntico salvo `savedAt` | SM-02 |
| Archivo 1.1.0 completo → Restaurar **1.0.0** | ❌ Rechazado (no conoce la cabecera) | BC-02 |
| Solo el campo `data` del archivo 1.1.0 → Restaurar 1.0.0 | ✅ Se restaura | BC-03 |
| localStorage escrito por 1.0.0 → abrir 1.1.0 (la actualización real del artifact) | ✅ Se usa sin cambios y se exporta byte a byte | BC-05, BC-06 |
| localStorage escrito por 1.1.0 → abrir 1.0.0 (volver atrás) | ✅ Funciona | BC-07 |
| Re-exportar lo restaurado | ✅ Mismo `data`, `checksum` y `summary` | RT-01, RT-02 |
| Sincronización con Claude (db) | Sin cambios: guarda el mismo objeto `st` | — |

La 1.1.0 **no modificó la forma del estado**. Solo añadió la cabecera del archivo exportado.

**Fase 1:** leerá el formato 1 (cabecera con `schemaVersion: 1` o el estado sin cabecera) y migrará `dataVersion` 1 → 2, guardando antes una copia de seguridad.

## 6. Respaldo de ejemplo anonimizado

- `samples/backup-sample-anon-v1.1.0.json` es **sintético**: no deriva de los datos de ninguna persona.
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
tests/run-all.sh                                   # todas las suites → tests/results/phase0-results.txt
python3 -I tests/verify_backup.py ARCHIVO.json     # auditar cualquier respaldo (sin navegador)
python3 -I tests/verify_backup.py --vectors        # vectores de checksum
node tests/make-sample.js                          # regenerar el ejemplo (mismo checksum)
```

Requisitos: Node ≥18 con Playwright y Chromium, Python 3 (`jsonschema` es opcional; sin él, la validación de esquema aparece como SKIP) y git (para extraer la 1.0.0).
