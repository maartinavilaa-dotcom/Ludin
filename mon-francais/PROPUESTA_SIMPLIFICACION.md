# Propuesta · Simplificación de la infraestructura, la metodología y el presupuesto de tamaño

**Estado:** propuesta pendiente de decisión del usuario y de revisión de ChatGPT.
- **No modifica la aplicación**: no cambia `src/`, `index.html`, el artifact principal ni el progreso real.
- No se aplica nada hasta cerrar la auditoría de D3 rev3 y recibir autorización.

**Objetivo:**
- dedicar más esfuerzo a lo pedagógico;
- reducir dependencias, pruebas redundantes y ciclos de auditoría;
- **sin comprometer el progreso existente**.

---

## 1. Diagnóstico (datos medidos)

| Aspecto | Situación actual | Coste |
|---|---|---|
| Dependencias de compilación | 1: `esbuild` 0.28.2, fijada, solo en desarrollo, usada únicamente para minificar | 12 MB en `node_modules`; ninguna en tiempo de ejecución |
| Dependencias en tiempo de ejecución | Google Fonts (Atkinson Hyperlegible, Fraunces) | Necesita red; es el único recurso externo |
| Pruebas | 12 suites, 291 casos en `TEST_CASES.json`, 324 comprobaciones por ejecución | Algunas solo tienen sentido durante F1 (equivalencia con la 1.1.2) |
| Comprobaciones de compilación | BD-01…BD-06 | BD-01, BD-03 y BD-06 frenan cambios legítimos de catálogo y de F2 |
| Auditoría | ZIP completo por entrega y revisión (repositorio copiado, registros, visor, manifiesto) | 14 paquetes, 9 MB en `audit/`; 3 rondas por entrega (D2 y D3) |
| Tamaño | 235 558 B = 114,9 % del límite del 115 %; quedan 211 B | Bloquea D4 aunque solo añada contenido |

**Composición del código fuente** (252 772 B sin minificar):
- **Datos pedagógicos**, `topics.js` y `verbs.js`: 83 856 B (33 %); comprimidos con gzip, 29 401 B.
- **Persistencia y protección**, `persist`, `quarantine`, `state`, `remote` y `backup`: 61 828 B (24 %).
- **Interfaz y motor:** el resto.

---

## 2. Invariantes no negociables (protegen el progreso)

Se mantienen siempre, aunque se simplifique todo lo demás:

1. **Clave y formato:**
   - `monfrancais-v1` y el formato de respaldo 1 no cambian sin una migración con copia previa permanente;
   - «Exportar para 1.1.2» sigue disponible.
2. **Toda escritura destructiva tiene una copia recuperable previa y es atómica:** restaurar, reiniciar, deshacer, recuperar, reparar e importar.
3. **Cuarentena no destructiva:**
   - un estado dañado nunca se sobrescribe sin copia verificada;
   - en el visor, la copia es la de cuenta verificada por servidor.
4. **El artifact principal** solo se actualiza tras la autorización del usuario, con respaldo previo y AI-01b real superada.
5. **Honestidad de evidencia:** nada se declara superado sin ejecutarse. El estado declarado es distinto del dominio demostrado.

Estas cinco forman el **núcleo protegido**. Su conjunto de pruebas es obligatorio en toda entrega (§3).

---

## 3. Pruebas: tres niveles en lugar de todas siempre

| Nivel | Contenido | Cuándo |
|---|---|---|
| **N1 · Núcleo** (≈ 2 min) | Persistencia, cuarentena y reparación, respaldo e importación (compatibilidad con 1.1.2), reinicio y deshacer, motor de corrección | **Toda entrega**, en una sola ejecución; dos solo si cambia algún archivo del núcleo |
| **N2 · Regresión completa** | Todas las suites, con instantáneas | Antes de publicar en el principal y al cerrar cada fase |
| **N3 · Real** | AI-01b en Safari de iPhone, iPad y Mac; carga en iPhone | Antes de publicar en el principal; **no se declara superada sin ejecutarse** |

**Consolidación propuesta:**
- `ai01` y `ai01b` se integran en `d2-persistence`, porque prueban lo mismo con otro arnés.
- `d1-golden`, la equivalencia exacta con la 1.1.2, se **retira al empezar F2**. F2 cambia lo visual a propósito y se sustituye por las capturas aprobadas de F2.
- Las pruebas de contenido nuevo son **validaciones de datos** (esquema, ids únicos, sin alias en ciclo, ortografía y concordancia de ejemplos), no pruebas de navegador.

---

## 4. Comprobaciones de compilación

| Comprobación | Propuesta |
|---|---|
| BD-01, linaje 1.1.2 | Se retira al cerrar F1; queda la etiqueta `v1.1.2` como referencia |
| BD-02, determinismo | **Se mantiene** |
| BD-03, 115 % | **Se sustituye** por el presupuesto de §6 |
| BD-04, `index.html` = `dist` | **Se mantiene** |
| BD-05, sin recursos externos nuevos | **Se mantiene**; con F2 pasa a «ninguno» si se adopta la fuente del sistema |
| BD-06, archivos cambiados | Se sustituye por la lista de archivos declarada en cada autorización, solo informativa salvo en el núcleo |

**`esbuild`:**
- Se recomienda **mantenerlo**: es una sola dependencia de desarrollo, fijada y sin efecto en tiempo de ejecución.
- Quitarlo obligaría a publicar sin minificar (unos 255 KB frente a 236 KB) o a escribir un minificador propio. Eso es más complejidad, no menos.

**Google Fonts:** se propone retirarlo en F2 (véase `F2_CRYSTAL_REFERENCIA.md` §6), a decisión del usuario.

---

## 5. Auditoría según el riesgo

| Tipo de cambio | Revisión | Evidencia |
|---|---|---|
| **Alto riesgo:** persistencia, migración, sincronización, respaldo | Auditoría completa con ChatGPT y ZIP | Igual que ahora, pero sin copiar el repositorio: hash del commit, registros, manifiesto |
| **Medio:** motor de corrección, catálogo e ids | Revisión de diff y N1 + validaciones de datos | Informe breve con hash del commit y resultados |
| **Bajo:** contenidos, textos, visual | Revisión pedagógica (ChatGPT) y capturas | Lista de cambios y capturas |

**Reglas para acortar ciclos:**
- **Una ronda de auditoría por entrega.** Los hallazgos se clasifican como **bloqueantes**, que se corrigen en la misma entrega, o **no bloqueantes**, que van a `BACKLOG.md` sin abrir una nueva revisión.
- Entregas más pequeñas y más frecuentes en contenido; las de alto riesgo van agrupadas.
- El ZIP se genera solo en las de alto riesgo y al cerrar la fase.

---

## 6. Presupuesto de tamaño: revisión del límite del 115 %

**El problema:**
- El 115 % mide **todo** con una sola cifra relativa a la 1.1.2.
- Cada lección, verbo o ejercicio nuevo consume el mismo margen que el código.
- Con 211 B restantes, el límite **impide crecer al catálogo**, que es justo lo prioritario.

**Lo que importa de verdad al alumno** es que la app cargue rápido y funcione sin fallos en su iPhone. Medido hoy:

| | 1.1.2 | D3 rev3 |
|---|---|---|
| `index.html` | 205 017 B | 235 558 B |
| gzip -9 (lo que viaja por la red) | 70 469 B | 80 125 B |

**Propuesta:**

1. **Código (JS, CSS y HTML sin datos):**
   - un presupuesto por entrega de **+8 % sobre la entrega anterior**, o el que declare la autorización;
   - si se supera, se detiene y se pide decisión, como ahora;
   - se mantiene la regla de no quitar protecciones ni pruebas para cumplirlo.
2. **Datos pedagógicos** (`js/data/*` y el futuro catálogo de D4):
   - **sin límite porcentual**;
   - solo un control de calidad: esquema válido y sin duplicados.
3. **Rendimiento**, que sustituye al límite global y es medible y automatizable en Chromium:
   - tamaño comprimido total ≤ **250 KB** (margen de unas tres veces el actual);
   - análisis y primer pintado ≤ **1 s** con CPU ralentizada ×4, que emula un móvil;
   - la carga real en iPhone se mide dentro de AI-01b y no se declara sin ejecutarse.
4. **Plan de crecimiento:**
   - si los datos superan el presupuesto, el catálogo pasa a un archivo aparte dentro del mismo artifact, cargado por nivel (A1, A2…);
   - no es necesario ahora y sería un cambio estructural con su propia autorización.

**Requiere decisión del usuario:**
- aceptar la separación entre código y datos;
- aceptar el +8 % para el código;
- aceptar los dos umbrales de rendimiento.

Hasta entonces, **BD-03 sigue en el 115 %** y D4 no se inicia (`F1_PLAN.md` §5.7).

---

## 7. Hoja de ruta: más pedagogía antes

| Hoy (F1) | Propuesta |
|---|---|
| D4 catálogo e ids → D5 estado v2 → D6 fusión de sincronización → D7 preferencias → D8 fonética → D9 bloques → D11 errores → D10 pruebas | **1.** Cierre de D3 · **2.** D4 + D5 juntas (catálogo e ids, migración a v2 con copia permanente y prueba de interrupción; alto riesgo, auditoría completa) · **3.** D8 fonética, D9 bloques de lección y D11 taxonomía de errores (riesgo medio o bajo, entregas pequeñas) · **4.** F2 Crystal, que absorbe D7 · **5.** D6 fusión, que se mantiene reservada; la sincronización actual (último escritor con protecciones de D2 y D3) basta mientras el uso sea de un alumno con pocos dispositivos |
| D10 como entrega aparte | D10 se vuelve **continua**: cada entrega trae sus pruebas N1 o validaciones de datos |

**Efecto esperado:**
- se pasa de 10 entregas con 2 o 3 rondas cada una a unas 6, con una ronda;
- el contenido pedagógico llega antes;
- el riesgo sobre el progreso se concentra en una sola entrega muy auditada (D4 + D5).

---

## 8. Decisiones solicitadas

| # | Decisión | Recomendación |
|---|---|---|
| S-1 | Pruebas en tres niveles (§3) | Sí |
| S-2 | Retirar BD-01 y `d1-golden` al empezar F2 | Sí |
| S-3 | Auditoría según el riesgo, en una ronda (§5) | Sí |
| S-4 | Presupuesto: código +8 % por entrega, datos sin porcentaje, rendimiento ≤ 250 KB gzip y ≤ 1 s (§6) | Sí |
| S-5 | Hoja de ruta reordenada (§7) | Sí |
| S-6 | Fuente del sistema en lugar de Google Fonts (F2) | Sí, salvo que se prefiera conservar Atkinson Hyperlegible |
| S-7 | Mantener `esbuild` | Sí |

**Pendiente, y no declarado superado:**
- AI-01b real;
- la etiqueta remota `v1.1.2` (el commit congelado `5de0ba85c78254e378d41a02f71ed2ce9c7d0d54` se conserva);
- el cierre de la auditoría de D3 rev3.
