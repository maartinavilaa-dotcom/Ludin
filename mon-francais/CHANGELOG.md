# Changelog

Formato: versión · fecha · cambios · probado · no probado.

## 1.3.0-f · 2026-12-19 · B-12 rev3 · Correcciones autorizadas (en auditoría; solo en el artifact privado)
- Borrador del ejercicio mostrado ligado a cuenta, generación del progreso, sesión y secuencia: no reaparece tras adoptar la cuenta (D-04), con otra cuenta (D-05) ni tras la cuarentena (D-06); lo mostrado antes de leer la cuenta no sobrevive a la adopción (D-11).
- Guardado veraz tras un error (D-08): «Tu avance está guardado.» solo con escritura verificada; si no, se dice.
- Cambio de cuenta en el mismo navegador: el progreso y las posiciones de la cuenta anterior nunca se envían ni se mezclan con la nueva (D-10, D-12); quedan en copia verificada. Ningún envío sale mientras se decide con la cuenta.
- Secuencias de versiones futuras: fuera del límite de 64 KB (límite propio de 1 MB); una reparación nunca las descarta; si no caben, cuarentena sin reparación automática (V-03, V-05).
- Pruebas: `b12-draft` 17/17 (nueva en N1/N2; contra 1.3.0-e: 9/17), `b12-continuity` 66/66, `d1-golden` 26/26 con regla declarada P9 (frase de guardado) y control negativo de 9 mutaciones.
- F-18 aprobado dentro de F2 con las reglas de conservación de t20 (sin herencia automática de estados). Se implementa tras cerrar B-12.
- Crystal Lagune, ids, catálogo, APP_VERSION 1.2.0 y progreso sin cambios.

## Auditoría preliminar de 1.3.0-e · 2026-12-17 (solo documentación y pruebas de auditoría; la app no cambia: index.html idéntico)
- **F-18 (nuevo):** separación temática, una ficha por contenido (cardinales, ordinales, días, meses, estaciones, colores, hora, fecha, abecedario), en todo el catálogo; auditoría automática (`tests/catalog-separation-audit.js`): t20 reúne siete de esos contenidos; ids y progreso se conservan (D4). Fase F2.
- **B-12:** auditoría del borrador (`tests/b12-draft-audit.js`, 9/13): reinicio, restauración y «Deshacer» correctos; **4 hallazgos abiertos** (el borrador vuelve tras adoptar la cuenta, con otra cuenta y tras la cuarentena; «Tu avance se conserva» con el guardado fallido). Corrección propuesta, no implementada. Versiones futuras: original preservado y sin escrituras incompatibles; límite registrado (descarte propuesto si superan 64 KB).
- **D6:** continuidad de sesiones entre dispositivos, conflictos por secuencia, generaciones de reinicio y sin resurrección.
- Fases de F-01, F-10, F-15, F-17, FIA-1, F-05/F-06 y pronunciación verificadas sin adelantar. R-06, R-07 y R-08 siguen abiertos.

## 1.3.0-e · 2026-12-16 · B-12 rev2 · Condiciones de la auditoría de 1.3.0-d (en auditoría; solo en el artifact privado)
- Un solo «Passer» visible: al mostrar la explicación de un error se retira el de la fila principal.
- El ejercicio mostrado y aún sin responder se conserva al navegar, recargar, cerrar y reabrir (borrador local `monfrancais-v2-draft`, ligado a la secuencia). Mostrarlo no escribe progreso ni cuenta intentos.
- «Reiniciar estadísticas» borra también las secuencias en curso (`prefs.runs`) y el borrador, con confirmación que lo dice, copia previa y «Deshacer». La cuenta no devuelve secuencias anteriores al reinicio.
- Validación estricta de las secuencias guardadas (`src/js/core/runs.js`) en el estado, las copias, las restauraciones y la cuarentena (descarta solo la secuencia dañada). Versión futura: se usa en memoria y no se sobrescribe. El formato de 1.3.0-d se convierte al leer. Esquemas de copia actualizados (`prefs.runs`).
- Métricas separadas: aciertos al primer intento (precisión), resueltos tras un error, pendientes de revisión e intentos fallidos. La conversación ya no cuenta en la sesión de Práctica (solo en estadísticas).
- `d1-golden` endurecido: comparación paso a paso; solo admite las diferencias declaradas de B-12 (P0–P8, S1); control negativo con 7 mutaciones.
- Registros: F-01 confirmado para F3 («on» y «vous» contextuales, audio individual); verificación de abecedario, pronunciación audible y FIA-1 sin duplicados («separación de temas»: no localizada, pendiente de que la auditoría indique la solicitud); R-08 sigue abierto; resolución de conflictos de `prefs.runs` añadida al alcance de D6.
- Crystal Lagune, ids, catálogo, APP_VERSION 1.2.0 y progreso real sin cambios. Código +3,4 % sobre 1.3.0-d (a9bc782).
- Pruebas: `b12-continuity` 66/66, `d1-golden` 26/26. N1 A/B y N2: ver `tests/results` y la evidencia.

## 1.3.0-d · 2026-12-16 · B-12 · Continuidad de ejercicios (en auditoría; solo en el artifact privado)
- **B-12 (nuevo id):** una respuesta incorrecta reiniciaba la secuencia. Causa raíz: la posición vivía solo en memoria y cada redibujado (adoptar la cuenta en el visor, navegar, recargar, cuarentena) la ponía a cero; además, tras el último ejercicio se volvía al 1.
- Ante un error: se queda en el ejercicio, explica el error y ofrece «Réessayer» (repite solo ese ejercicio) y «Passer» (sigue y lo deja pendiente). Avanza al resolverlo.
- La posición se guarda por secuencia (`prefs.runs`): recargar, cerrar y reabrir vuelven al mismo punto. Fin de secuencia con resumen y «Repasar solo los errores».
- Reiniciar solo por acción voluntaria y confirmada. Las estadísticas cuentan el primer intento de cada ejercicio: reintentos y repasos no las inflan.
- Alcance: temas, lección de clase y Práctica (7 modos de ejercicios). Examen, conversación y flashcards sin cambios a propósito.
- **F-01 reforzado y auditado** en su entrada existente (sin duplicar): 48 tablas, 2 en 6 filas, 34 con «vosotros» (B-09), 0 con cada tiempo en su propio desplegable. Sigue aprobado para F3; no se implementa.
- Crystal Lagune, ids, catálogo, formato de copia (APP_VERSION 1.2.0) y progreso sin cambios. Código +4,7 % sobre 1.3.0-c.
- Pruebas: nueva `b12-continuity` (43/43). Regresión completa local OK. N1 A/B: ver `tests/results` y la evidencia.

## 1.3.0-c · 2026-12-16 · R-08 · Lecturas vacías del almacenamiento (en auditoría; solo en el artifact privado)
- Diagnóstico reproducible (`tests/r08-diagnosis.js` → `tests/results/r08-diagnostico.json`): en este Chromium, un documento abierto desde `file://` puede quedar ligado a un área de `localStorage` **vacía** aunque el progreso exista. Ocurre también con una página en blanco, sin la app; el navegador tampoco ve elementos para esa clave. No es transitorio dentro del documento (0 casos) ni depende de esperar antes de recargar. Con HTTP local: 0 casos. IndexedDB no se ve afectado.
- Nuevo `src/js/core/guard.js`: **testigo** en IndexedDB (solo hora de guardado y huella, sin datos del progreso) tras cada escritura verificada, y **compuerta** al arrancar. Si la pestaña lee el progreso vacío o más antiguo que el testigo, el estado es ambiguo: no se escribe, inicializa, migra, reinicia ni restaura nada. Aviso con «Recargar», «Volver a comprobar» y «Seguir con lo que muestra esta pestaña» (con confirmación). Lo guardado mientras se comprueba se aplaza y no se pierde. Sin IndexedDB, la app funciona como antes (sin verificar).
- Visor: si la pestaña arrancó sin progreso local y se practicó antes de leer la cuenta, la cuenta **no** se sobrescribe. Lo practicado queda en una copia verificada y se adopta la versión de la cuenta. Cambia lo esperado en `d2` P-24.
- Pruebas: todas las suites usan un servidor HTTP local (`tests/lib-http.js`) en lugar de `file://`, sin esperas añadidas, reintentos ni exclusiones. Nueva suite `r08-storage` (50 casos), en N1 y en la regresión completa.
- Crystal Lagune, ids, catálogo, formato de copia (APP_VERSION 1.2.0) y funciones sin cambios. Código +3,5 % sobre 1.3.0-b.
- N1 en `e8ae103`: A (repo) OK y B (clon limpio) OK, sin fallos intermitentes. `r08-storage` 50/50 en ambas, con 4 y 2 lecturas vacías reales en `file://` contenidas. Regresión completa (N2): no ejecutada en esta entrega.

## 1.3.0-b · 2026-12-16 · F2 · Crystal Lagune (en auditoría; solo en el artifact privado)
- Segunda referencia visual: vídeo «Admin Dashboard V2». Fusión de mosaico Bento, vidrio esmerilado con fondo ambiental y Liquid Glass en la navegación y los controles (`F2_CRYSTAL_REFERENCIA.md` §10).
- Paleta nueva «Lagune»: petróleo y aguamarina con luces pervinca y lila, en claro y oscuro. Se mantienen los colores pedagógicos.
- Aujourd’hui y Bibliothèque pasan a mosaico Bento: portada, anillo de Parcours, tarjetas En cours, cifras del día y accesos.
- Indicador líquido entre secciones, controles con relieve y presión, luz especular con el puntero y transiciones de entrada.
- Desenfoque solo en la navegación (máx. 3 superficies). Contenido pedagógico opaco. Contraste ≥ 4,5:1 medido en el peor fondo.
- Sin dependencias nuevas; el motor WebGL del skill no se incorpora. Código +6,7 % sobre 1.3.0-a.
- Pruebas: `f2-crystal` 37/37 (C-01, C-02 y C-09 actualizados). N1: B (clon limpio) OK; A con un fallo intermitente de `r-reset` (RF-02c), registrado como R-08 en el BACKLOG (también ocurre con 1.3.0-a). Sin cambios de estado, ids ni formato de copia.

## 1.3.0-a · 2026-12-16 · F2 · Crystal (en auditoría; solo en el artifact privado)
- **Bloque 1.2.0-e cerrado** (D8 + D9 + D11 aprobadas).
- **Crystal:** vidrio inspirado en iOS 26 solo en la barra superior y la de secciones (máx. 2 superficies con desenfoque); contenido pedagógico opaco; sin estética de libreta; tipografía del sistema (sin Google Fonts).
- **Navegación en 5 grupos** (Aujourd’hui · Parcours · Bibliothèque · Pratique · Progression) con subsecciones: barra inferior flotante en iPhone, barra flotante arriba en iPad, barra lateral en escritorio.
- **Apariencia:** Automática / Clara / Oscura y transparencia reducida, guardadas en `prefs.ui` (viajan en la copia; la 1.1.2 las ignora sin error). Movimiento reducido, enlace «Saltar al contenido», impresión editorial.
- **Colores pedagógicos** con contraste ≥ 4,5:1 en ambos temas: francés azul, español verde, pronunciación morada, cambios gramaticales rojos.
- **Bloques** À comprendre → À mémoriser → Astuces → À pratiquer en los 27 temas y en la lección de clase; explicaciones sencillas, desplegables y progresivas.
- **Clases:** futur proche y présent continu (12-16-2026) y los 8 temas fonéticos (12-14-2026) se muestran «En cours» solo donde no hay elección guardada; el progreso guardado manda y no se escribe nada al navegar. Lección nueva `#lec-fppc` con ejercicios que cuentan en f0 / f2.
- **Significados** diferenciados por campo semántico, tipo, definición, registro y marca de Québec (176 sentidos, 16 identidades polisémicas); +17 ids de significado, ninguno anterior cambiado.
- Bibliothèque: verbos, pronunciación (grafemas, IPA, liaison, h, elisión), vocabulario por campo y gramática.
- Corregido: «!» literal en algunas fórmulas de la 1.1.2.
- Pruebas: `f2-crystal` 37/37; `d1-golden` 22/22 (GP retirado por el rediseño); N1 ×2. Capturas en la evidencia.
- No probado: Safari / VoiceOver / safe-area en dispositivos reales (N3), AI-01b real, etiqueta remota `v1.1.2`, garantías D6, R-06, R-07.

## 1.2.0-e · 2026-12-16 · F1 · D8 + D9 + D11 y revisión lingüística (en auditoría; solo en el artifact privado)
- Catálogo: identidad lingüística (siempre la forma correcta), significado y contexto pedagógico separados; «il faut» como expresión reutilizable; «j'ai faim» y «je ne peux pas parler» como identidades, con las formas incorrectas solo en ejercicios de corrección. Ids y progreso intactos.
- D8: esquema fonético (fonemas, grafemas, contextos, leyenda, h por lexema, liaison con fuente; sin realizaciones sin fuente; TTS solo práctica).
- D9: esquema de lecciones y bloques, tres ejes de estado separados, registro de clases (2026-12-15 y 2026-12-16: futur proche y présent continu «En cours»).
- D11: taxonomía de errores con las 19 etiquetas de la 1.1.2 como alias.
- Sin cambio visible ni de estado. Pruebas: `d8911-pedagogy` 26/26; N1 ×2; `d1-golden` 26/26.

## 1.2.0-d rev2 · 2026-12-16 · F1 · Correcciones de la auditoría D4+D5 (solo en el artifact privado)
- La confirmación de sincronización de la 1.1.2 ya no se hereda: el formato 2 solo cuenta como sincronizado tras escribir y releer `progress-v2`.
- Las copias permanentes y descartadas nunca se sobrescriben, ni ante colisiones de huella.
- Pruebas: `d45-catalog-migration` 81/81 (A-05…A-08, I-14, I-14b, I-15); contraprueba contra la compilación auditada 75/81. Nuevo `tests/run-n1.sh` (N1).

## 1.2.0-d · 2026-12-16 · F1 · D4 + D5 Catálogo central, ids permanentes y estado v2 (en auditoría; solo en el artifact privado)
### Cambios en la app
- **Catálogo central** con 624 ids permanentes en 4 niveles (27 temas, 15 lexemas, 255 elementos, 327 tarjetas) y 328 alias de la 1.1.2 (`ids.lock.json`). Sin cambios visibles: el DOM es el de la 1.1.2.
- **Estado v2** en `monfrancais-v2`, con `meta.schemaVersion` 2 y cartas con ids canónicos. `APP_VERSION` 1.2.0.
- **Migración al abrir**, pura, determinista e idempotente: copia permanente del v1, diario, escritura verificada. `monfrancais-v1` y el documento `progress` de la cuenta no se escriben nunca. Si se interrumpe, al reabrir se repite desde v1; si el v2 ya tenía progreso posterior (diario sin cerrar), se conserva ese v2.
- **Cuenta:** documento nuevo `progress-v2`; el de la 1.1.2 se lee solo si falta el nuevo.
- **Respaldo formato 2**; se siguen importando los de formato 1. Botón nuevo **«Exportar para 1.1.2»** (formato 1 con los ids originales).
- Copias automáticas de la 1.1.2: se listan y se restauran (migradas), sin modificarlas.
- Corregido un defecto latente heredado de la 1.1.2 (verbo modal guardado como verbo del laboratorio), solo en ejecución.
### Compilación
- BD-03 nuevo: gzip ≤ 256 000 B bloqueante; código +8 % orientativo; datos sin límite. BD-06: lista de cambios declarada frente a `d788c7d`.
### Pruebas
- Nuevas: `d45-catalog-migration` 75/75, `perf-budget` 3/3. Las demás suites, adaptadas a v2, en verde (F1_PLAN §17.5).
- `run-all.sh`: nuevas suites, verificador sobre 4 ejemplos y regeneración idéntica de los ejemplos 1.1.2 (con la 1.1.2 congelada) y 1.2.0.
### Tamaño
- 258 658 B; gzip 87 557 B (≤ 256 000 B); código 160 029 B (+5,1 % sobre `d788c7d`); datos 98 629 B. Carga: mediana 0,17–0,30 s con CPU ×4 (≤ 1 s).
### No probado
- Visor real (AI-01b real), etiqueta remota `v1.1.2`, garantías de D6, R-06 y R-07: pendientes antes de publicar.

## Documentación · 2026-12-16 · Propuestas (sin cambios en la app)
- `F2_CRYSTAL_REFERENCIA.md`: referencia visual «Liquid Glass» para F2, adaptada a HTML/CSS/JS (plugin aportado leído, no instalado).
- `PROPUESTA_SIMPLIFICACION.md`: pruebas en tres niveles, auditoría según riesgo, revisión del límite del 115 %, hoja de ruta reordenada. Pendiente de decisión.
- No cambian `src/`, `index.html` ni el artifact principal. Sin pruebas nuevas: no hay código que probar.

## 1.2.0-c rev3 · 2026-12-16 · F1 · D3 Correcciones de la auditoría D3 rev2 (en auditoría; solo en el artifact privado)
### Cambios en la app
- **Conexión con la cuenta:** solo se decide con una lectura confirmada por el servidor, también cuando el documento no existe. Sin ella no se aplica, no se confirma y no se envía nada; se vuelve a leer.
- **En el visor, restaurar, reiniciar, deshacer y recuperar** guardan antes una copia previa duradera (en la cuenta o descargada); sin ella no se hace nada. Si el progreso cambia mientras tanto, tampoco. La transacción local y su vuelta atrás no cambian.
- **Copia dañada de la cuenta:** su cuarentena se revalida en cada intento de envío hasta que la escritura queda confirmada.
- **Recuperar o descargar de la cuenta** exige lectura del servidor.
- **Inyección controlada de la huella** (solo pruebas) para simular colisiones.
### Pruebas
- `d3-quarantine` 68/68 (Q-10 ajustada; Q-20…Q-24 nuevas). Contraprueba con D3 rev2: 53/68.
- `r-reset`: el simulador de `db` ahora guarda por ruta.
- Arnés de `d3-quarantine`: reaperturas deterministas (Q-02h, Q-11) tras una inestabilidad de `p.reload()` (F1_PLAN §5.6).
### Tamaño
- 235 558 B (114,9 %; límite 115 %; margen 211 B). Presupuesto para D4 y siguientes en F1_PLAN §5.7 (pendiente de decisión).
### No probado
- Visor real (AI-01b real), requisito previo a la publicación.

## 1.2.0-c rev2 · 2026-12-16 · F1 · D3 Correcciones de la auditoría D3 (en auditoría; solo en el artifact privado)
### Cambios en la app
- **Verificación central antes de sustituir:** aplicar, usar la copia de la cuenta, reiniciar, restaurar, deshacer y recuperar vuelven a comprobar la cuarentena justo antes de actuar. Lo mismo hace el envío a la cuenta antes de sobrescribir una copia dañada.
- **«Reintentar» y aplicar re-comprueban las copias ya confirmadas.** Si faltan, se rehacen; si están dañadas, se apartan intactas y se rehacen.
- **Solo cuenta lo confirmado por el servidor:** nunca una lectura de caché, con escrituras pendientes o sin metadatos. Vale para la cuarentena, las copias de versiones sustituidas y «sincronizado».
- **Sin vaciado automático:** si no se puede reparar por partes, no se propone ninguna reparación. Alternativas explícitas: descargar el original, «Empezar de cero» (el original se conserva), la copia de la cuenta o las copias automáticas.
- **Progreso → «Datos en cuarentena»:** también lista las entradas de la cuenta (tras cerrar el visor, sin copia local), con «Descargar» y «Recuperar» (con copia previa; se puede deshacer).
- **Visor:** para sustituir una versión válida distinta hace falta una copia en la cuenta; la copia temporal del visor no basta.
### Pruebas
- `d3-quarantine` 54/54 (Q-03, Q-12 y Q-14 revisadas; Q-15…Q-19 nuevas).
- `d2-persistence` 70/70 (P-37a/b/c nuevas; P-26, P-32 y P-33 exigen que falle también la copia de la cuenta).
- Contraprueba con D3 rev1: 34/49 y 67/70.
- Visor emulado: cuarentena en la cuenta, listado y recuperación tras cerrar.
### No probado
- Visor real (AI-01b real), requisito previo a la publicación.
- Colisión real de huella (no se puede fabricar en una prueba).

## 1.2.0-c · 2026-12-16 · F1 · D3 Carga estricta y cuarentena no destructiva (en auditoría; solo en el artifact privado)
### Cambios en la app
- **Carga estricta:** un estado guardado inválido no se sobrescribe. El original se guarda intacto en una **cuarentena** propia, una entrada por contenido y verificada.
- **Cuarentena duradera:** en el visor solo cuenta la de la cuenta; la copia del navegador del visor no basta. Sin cuarentena duradera no se escribe nada en ningún sitio, ni al practicar, ni al reintentar, ni al restaurar o reiniciar.
- **Copia de la cuenta dañada** (sin estado, estado nulo, texto, lista o inválido): primero cuarentena y después, si procede, se sustituye. «No encontrado» desde la caché no se trata como vacío.
- **Reparación mínima:** conserva lo válido; muestra cada cambio (campo, antes, después); se puede exportar; solo se guarda con «Aplicar la reparación». Alternativas: la copia válida de la cuenta y las copias automáticas, nunca elegidas solas.
- **Progreso → «Datos en cuarentena»:** lista y descarga de los originales.
- Restaurar y Reiniciar ya no se bloquean por un valor interno inválido (A-03).
### Pruebas
- Nueva suite `d3-quarantine` 38/38 (incluye 300 daños aleatorios). Contraprueba: con la compilación D2 rev3, 2/38.
- Suites adaptadas a la nueva semántica: `b11-restore` 33/33 (LD, RM-03, RM-03b), `r-reset` 43/43 (RV-04/05), `d2-persistence` 67/67 (P-30, P-31a/b).
### No probado
- Visor real (AI-01b real), requisito previo a la publicación.
### Reservado
- Escrituras concurrentes → D6. Diseño de los avisos → F2.

## 1.2.0-b rev3 · 2026-12-15 · F1 · D2 Puntos finales de la auditoría D2 rev2 (en auditoría; solo en el artifact privado)
### Cambios en la app
- **Copia dañada de la cuenta:**
  - solo se sobrescribe si su cuarentena local queda verificada;
  - si no, la cuenta queda bloqueada para escritura, con aviso y «Reintentar».
- **«Usar la versión de este dispositivo»:** solo con una copia verificada de la versión de la cuenta. Sin ella no se ofrece y, aunque se fuerce, no se envía nada.
- **Visor:**
  - «Escrito en este navegador (puede no conservarse al cerrar)»;
  - aviso visible mientras haya cambios sin confirmar en la cuenta.
- **Progreso → Copia de seguridad:**
  - nota de guardado dinámica y veraz;
  - en el navegador normal, el mismo texto que la 1.1.2.
### Pruebas
- `d2-persistence` 66/66 (P-29v, P-30…P-36). Contraprueba: con la compilación rev2, 46/66.
- `d1-golden` 26/26: nueva GD documenta la única diferencia intencionada del DOM (`id="bknote"`).
### No probado
- Visor real (AI-01b real), requisito previo a la publicación.

## 1.2.0-b rev2 · 2026-12-15 · F1 · D2 Correcciones de la auditoría D2 (en auditoría; solo en el artifact privado)
### Cambios en la app
- **Confirmación por contenido:** se relee y compara el estado completo en forma canónica (claves ordenadas), no solo `savedAt`. La revisión se identifica por una huella de contenido.
- **Cambios durante un envío:** se confirma solo lo enviado; lo nuevo sigue pendiente y se reenvía.
- **Marca de pendientes verificada:** se escribe y se relee; si falla, se muestra un aviso con exportación.
- **Copia de la cuenta aplicada:** si no se puede escribir aquí, se dice («sincronizado con tu cuenta · no se pudo guardar en este navegador») y se avisa.
- **Textos y avisos revisados** para las 21 combinaciones: nunca se afirma una copia local no verificada.
- **Reapertura sin pérdidas silenciosas:**
  - incluye lo practicado durante la conexión inicial;
  - toda versión que se va a sustituir (local o de la cuenta) se guarda antes en una copia automática **verificada**; si la copia no se verifica, no se sustituye nada;
  - con igual hora y distinto contenido, nueva situación «Tu cuenta tiene otra versión»: se conserva la local, no se envía nada y aparece el botón «Usar la versión de este dispositivo». No hay fusión (D6).
### Pruebas
- `d2-persistence` 45/45 (P-19…P-29 nuevas; P-10 y P-14b más estrictas). Contraprueba: con la compilación rev1, 32/45.
### No probado
- Visor real (AI-01b real), requisito previo a la publicación.

## 1.2.0-b · 2026-12-15 · F1 · D2 Capa de persistencia (en auditoría; solo en el artifact privado)
### Cambios en la app
- **Estado de guardado visible y veraz (A-02, I-01):**
  - escritura local verificada;
  - estados local ok / fallo / no disponible y remoto comprobando / listo / pendiente / confirmado / fallido;
  - «Progreso sincronizado con tu cuenta.» **solo tras escribir y releer**.
- **Reintentos limitados:** remoto, 4 intentos (2, 4 y 8 s); local, 3; «Reintentar» manual. Sin conexión no se gasta ningún intento.
- **Protección de cambios pendientes:**
  - envío inmediato al ocultar o cerrar la app;
  - marca persistente `monfrancais-v1-sync`;
  - envío al reabrir;
  - si la cuenta trae una versión más nueva, copia automática de los cambios locales sin confirmar.
- **Aviso con «Exportar copia de emergencia»:** capacidad del visor, descarga o texto + Copiar. Incluye el motivo y el uso estimado.
- **I-01:** en el visor sin copia de cuenta, aviso permanente de almacenamiento no duradero.
- **Fuera del visor, sin incidencias, la app es idéntica a la 1.1.2:** mismo DOM, interacción, estado y respaldo (`d1-golden` 22/22). `APP_VERSION` sigue en `1.1.2`.
### Pruebas y herramientas
- `tests/d2-persistence.test.js`: 29/29 (fallos locales, remotos y simultáneos; desconexión; cierre; reapertura; exportación).
- `d1-golden`:
  - corrige la discrepancia de la auditoría: 40 pulsaciones reales (antes 19) y respuestas escritas en la práctica (antes ninguna);
  - los fallos de interacción ya no se silencian;
  - espera determinista tras cada acción;
  - G0 con ambos estados.
- `build --check`: BD-01 sobre las fuentes de D1 (`db225a8`); BD-06 nuevo (solo cambian los archivos declarados).
- Visor emulado: con y sin `db`, estados y aviso correctos.
### No probado
- Visor real (iPhone y escritorio): AI-01b real, requisito previo a la publicación.
- Cuota real de Safari/iOS.
- Concurrencia entre dispositivos (D6).

## 1.2.0-a · 2026-12-15 · F1 · D1 Arquitectura modular (en auditoría; no publicada en el artifact principal)
### Cambios
- El `index.html` de la 1.1.2 se divide sin pérdidas en `src/`: 4 archivos HTML/CSS y 20 de JS, con ámbito compartido y el mismo orden.
- `build/build.mjs` lo compila con **esbuild 0.28.2** (versión fija, `package-lock.json`): solo elimina espacios; no renombra ni reordena.
- `index.html` es ahora el resultado compilado (201 448 B, sha256 `f38834a8…0b30`).
- Comportamiento, contenidos, interfaz y progreso: **sin cambios**.
- `APP_VERSION` sigue en `1.1.2`, porque el formato de respaldo 1 la valida y compara. La etiqueta `1.2.0-a` aparece solo en un comentario HTML.
- Pruebas:
  - `make-sample.js` y `run-all.sh` aceptan `APP_VERSION` con comillas dobles (esbuild cambia el estilo de comillas);
  - `run-all.sh` ejecuta también `build --check` y `d1-golden`.
- Etiqueta `v1.1.2` creada localmente en `5de0ba8`; subida rechazada por el proxy (HTTP 403), pendiente de que la cree el usuario.
- Artifact privado de prueba `29e117fc-…bbaf4bb` (versión `1797354178-84d4`), sin capacidades declaradas.
- Precisiones D6, D8, D9 y D11 registradas en `F1_PLAN.md`.
### Probado
- `build --check` 5/5 (BD-01 reconstrucción byte a byte de la 1.1.2, BD-02 determinismo, BD-03 tamaño 98,3 %, BD-04, BD-05).
- `d1-golden` 21/21 (1.1.2 congelada frente a la compilada). *Corrección posterior (auditoría): la interacción del laboratorio hacía 19 pulsaciones, no 40, y la práctica no escribía respuestas; corregido en 1.2.0-b.*
  - DOM de 32 vistas;
  - capturas de 6 vistas;
  - laboratorio y 8 modos de práctica;
  - estado y respaldo;
  - consola;
  - con datos de ejemplo y vacíos, en 390 y 1280 px.
- Suites de F0 contra la compilada: b11-restore 32/32, r-reset 43/43, phase0-backup-export 21/21, phase0-compat 39/39, diagnosis-ui, engine-exhaustive, verificador Python con 3 ejemplos y regeneración byte a byte. Dos ejecuciones completas en verde.
### Incidencia I-01 · AI-01 no superada (iPhone, 2026-12-15)
- **Aislamiento correcto; persistencia fallida:** el artifact de prueba vuelve a 0 ejercicios al reabrirlo.
- **Causa:** el artifact de prueba no tiene la capacidad `db` y el visor del iPhone no conserva `localStorage`. El principal sobrevive gracias a `db`.
- **No es el código:** `tests/ai01-persistence.test.js` (8/8, dos ejecuciones) reproduce el síntoma con la 1.1.2 congelada y con D1 por igual.
- **Solución propuesta**, pendiente de autorización (`F1_PLAN.md` §4.3): declarar `db`, `user`, `dictation` y `downloads` solo en el artifact de prueba, y repetir la prueba como AI-01b con datos ficticios.
- **Para D2:** aviso visible cuando no haya almacenamiento duradero.
- D1 sigue abierta.
- **Solución aplicada solo en el artifact de prueba** (autorizada):
  - capacidades declaradas: `db`, `user`, `dictation`, `downloads`;
  - nueva versión `1797360609-e110`;
  - código sin cambios.
- **Aislamiento de las bases de datos verificado antes de escribir:**
  - mismo id de usuario y misma ruta en los dos artifacts;
  - principal: 1 documento; prueba: 0;
  - son almacenes separados por artifact.
- I-01 incorporada al requisito de persistencia de D2: clasificación duradera / solo local / ninguna, y aviso visible.
### AI-01b automatizada (sin pruebas manuales; solo datos ficticios)
- **Servidor real:**
  - escritura ficticia en el db de prueba y relectura idéntica (versión 1);
  - el principal sigue con 1 documento y 2 922 B antes y después.
- **Visor emulado** (contrato 0.2.110, mismas capacidades): `db` disponible, aviso de sincronización y progreso conservado tras borrar `localStorage` y reabrir (3 → 3).
- **App:** `tests/ai01b-reopen.test.js` 10/10 en dos ejecuciones. La 1.1.2 y D1 recuperan el documento real del servidor con `localStorage` vacío.
### No probado
- **B5 (escribir en el principal no cambia la prueba):** pendiente pasiva; se comprobará con `db_get` tras el uso normal del principal.
- **B3-iOS / escritorio real:** visor real con la sesión del usuario. Se agrupa en una validación final antes de publicar en el principal (`F1_PLAN.md` §4.3).
- Safari/iOS y la cuota real (pendientes de F0, sin cambios).

## Estado · 2026-12-15
- **F0 cerrada.** Auditoría independiente satisfactoria. **1.1.2 congelada** como referencia estable (código `5de0ba8`, `index.html` sha256 `6ae3d3f2…96db`, artifact `1797270253-3e65`). Pendiente de validación real: Safari/iOS y cuota real.
- F1 planificada (`F1_PLAN.md`). D1 en auditoría (ver 1.2.0-a).

## 1.1.2 · 2026-12-14 · R-RESET (reinicio de estadísticas seguro)

### Cambios en la app
- **«Reiniciar estadísticas» ya no borra sin respaldo** (A-01). Usa la misma transacción atómica que Restaurar:
  1. la copia previa completa se **valida con `parseBackup`** antes de tocar nada; si el progreso actual no la supera, no se cambia nada y se muestran los motivos;
  2. se guarda y se verifica la copia previa;
  3. se aplica en memoria, se dibujan todas las vistas, se escribe y se verifica;
  4. ante cualquier fallo, reversión exacta («se deshizo. Tu progreso no cambió.»).
- Comportamiento acordado: conserva estados de temas, temas futuros y preferencias; vacía ejercicios, errores, historial y flashcards. Doble confirmación sin cambios.
- **Copias automáticas con rotación:** se guardan las 3 más recientes (`monfrancais-v1-prerestore`, `-2`, `-3`), desplazadas desde la más antigua y verificadas; una copia nunca se sobrescribe sin haberla desplazado antes. No se duplica una copia con el mismo contenido.
- Botón «Deshacer la última operación» (antes «…restauración») y lista «Copias automáticas» con Restaurar y Descargar para cada una.
- **A-04 resuelto también para Restaurar y Deshacer** (declarado aquí, no en silencio): la transacción es común, así que la validación de la copia previa se aplica a las tres operaciones.
- La sincronización con la cuenta solo sube el estado nuevo si la transacción se confirmó.
- Sin cambios en el formato del archivo ni en la forma del estado. Archivos 1.1.0 ↔ 1.1.1 ↔ 1.1.2 compatibles.

### No incluido (clasificado en BACKLOG)
- A-02 (`save()` silencia errores) → F1. A-03 (validación interna en la carga) → F1; mientras tanto, un estado guardado con valores internos inválidos bloquea Restaurar y Reiniciar (seguro, se avisa). A-05 = R-02 → F1.

### Documentación y pruebas
- Nueva suite `tests/r-reset.test.js`: **43/43 PASS**.
  - Comportamiento y conservación (RS-01…07).
  - Copia previa: `parseBackup` y verificador Python (RV-01…05).
  - Almacenamiento lleno, escritura fallida, verificación fallida, dibujado fallido y fallo al desplazar copias (RF-01…05, con recarga).
  - Recarga y recuperación (RR-01…05).
  - Rotación (RO-01…07).
  - Regresión con la copia de la 1.1.1 y móvil 390 px (RG-01…03).
  - Sincronización (RY-01, RY-02).
- Suites anteriores sin regresiones: b11-restore 32/32, phase0-backup-export 21/21 (ajuste de la prueba: la sección de copias sigue abierta tras reiniciar), phase0-compat 39/39, diagnosis-ui, engine-exhaustive.
- `samples/backup-sample-anon-v1.1.2.json`: mismo `data` y checksum (`fnv1a32:e746deb4`).
- `TEST_CASES.json` v4 (131 casos); `BACKUP_SPEC.md` §4.2, §4.5 y §5; `BACKLOG.md` (A-01…A-05, C-9…C-11, memorización, F-14); `PROJECT_MASTER.md`.

### No probado
- Dispositivo real del usuario, dentro de Claude, y el respaldo real. Por decisión del usuario, el respaldo real es **opcional y no bloquea F1**; las pruebas usan respaldos sintéticos. F1 solo necesita autorización expresa.
- Límite real de cuota de cada navegador: se simuló con `QuotaExceededError` inyectado.

## 1.1.1 · 2026-12-07 · Corrección crítica B-11 (restauración segura)

### Cambios en la app
- **Restaurar valida todo antes de tocar nada** (`parseBackup` y `validateState`, equivalentes al esquema rev. 3):
  - el checksum es obligatorio;
  - se comprueban las versiones y la cabecera;
  - el resumen debe coincidir con los datos;
  - se validan tipos y valores de todos los campos.
  Se rechazan los archivos incompletos, corruptos o incompatibles, con la lista de motivos en pantalla.
- **Copia previa automática** antes de cada restauración (`monfrancais-v1-prerestore`), y botón «Deshacer la última restauración».
- **Restauración atómica:** aplicar en memoria → dibujar todas las vistas → escribir → verificar la escritura. Ante cualquier fallo, reversión exacta, y el aviso dice «se deshizo. Tu progreso no cambió.».
- **Carga tolerante:**
  - un progreso guardado dañado (por ejemplo, por B-11 en la 1.1.0) ya no rompe la app;
  - se rellenan solo los contenedores que faltan;
  - el original se conserva intacto (`monfrancais-v1-damaged`), con aviso y botón para descargarlo.
- **Sincronización con la cuenta:** una copia remota no válida ya no reemplaza el progreso local.
- Corrige B-10: la 1.1.0 aceptaba respaldos sin checksum, versiones futuras y tipos incorrectos.
- Sin cambios en el formato del archivo (formato 1) ni en la forma del estado. Archivos 1.1.0 ↔ 1.1.1 compatibles en ambos sentidos.

### Documentación y pruebas
- `BACKUP_SCHEMA.json` rev. 3: `prefs.lab.verb` limitado a los 14 verbos; descripción alineada con la app.
- `BACKUP_SPEC.md` §4–5 reescritas: reglas, restauración atómica, carga tolerante, sincronización, límites, compatibilidad.
- `samples/backup-sample-anon-v1.1.1.json`: mismo `data` y checksum que el de la 1.1.0.
- `tests/verify_backup.py`:
  - falta de checksum = FAIL (antes era WARN);
  - modo `--batch`;
  - robusto ante tipos incorrectos: la prueba diferencial lo hacía fallar con una excepción.
- **Nueva suite** `tests/b11-restore.test.js` (32/32):
  - diferencial app ↔ Python en 73 documentos;
  - 64 rechazos con progreso intacto byte a byte;
  - 3 fallos inyectados con reversión;
  - copia previa y deshacer;
  - 6 casos de carga;
  - 3 de sincronización.
- `phase0-compat` (39/39):
  - VR-07 a VR-09 ahora esperan rechazo;
  - KB-B11 sustituido por B11-01 (corregido);
  - nuevos casos de compatibilidad 1.1.0 ↔ 1.1.1 (BC-08 a BC-10).
- `phase0-backup-export`: la semilla de prueba usaba formas que la app nunca escribe (`tags` como {ok,n}, `hist.ok` numérico). Corregida.
- `tests/run-all.sh`: incluye la nueva suite, los dos ejemplos y la regeneración byte a byte.

### Probado / no probado
- Probado: ver `tests/results/phase0-results.txt`.
- No probado:
  - la descarga real y la restauración en el dispositivo del usuario;
  - el almacenamiento lleno real (simulado por inyección).

## Documentación y pruebas · 2026-12-07 (sin cambios en la app; index.html sigue siendo 1.1.0)
- `BACKUP_SCHEMA.json` rev. 2: corrige `stats.tags`, `stats.conf`, `future`, `hist` y `prefs.lab` tras contrastarlos con el código. La rev. 1 era inexacta.
- `BACKUP_SPEC.md`: estructura, algoritmo del checksum con vectores, reglas de validación reales, matriz de compatibilidad, anonimización y cómo reproducir.
- `samples/backup-sample-anon-v1.1.0.json`: respaldo sintético exportado por la app real; regeneración idéntica byte a byte.
- `tests/verify_backup.py`: verificador independiente en Python.
- `tests/phase0-compat.test.js`: checksum (app = Python), ejemplo, ida y vuelta, reglas de validación, compatibilidad 1.0↔1.1, anonimato: 35/35.
- `tests/run-all.sh` y `tests/results/phase0-results.txt`.
- Error nuevo encontrado y reproducido, sin corregir: **B-11** (Restaurar con JSON incompleto sobrescribe el progreso).

## 1.1.0 · 2026-12-07 · Fase 0: exportación de respaldo

### Cambios
- Nuevo botón **«Descargar copia (.json)»** en Progreso → Copia de seguridad y reinicio. Debajo, una línea explica qué incluye el archivo y recomienda guardarlo fuera del navegador.
- El archivo sigue `BACKUP_SCHEMA.json`: cabecera (formato, versiones, fecha), resumen, checksum y `data` = estado v1 exacto, sin transformar.
- La descarga depende del entorno:
  - en Claude, usa el permiso de descargas del artifact (el visor pide confirmación);
  - fuera de Claude, hace una descarga normal del navegador;
  - si ninguna de las dos funciona, el JSON aparece en el cuadro de texto, seleccionado para copiarlo.
- **Restaurar** (ya existía, mediante pegar texto) ahora también acepta el archivo nuevo completo: extrae `data` y rechaza el archivo si el checksum no coincide. Sigue aceptando el formato antiguo (texto copiado con «Copiar copia de seguridad»).
- Se añadió la etiqueta `<meta name="claude:search">` que exige la plataforma de artifacts. No es visible.
- No se modificó ninguna otra funcionalidad.

### Probado (`tests/phase0-backup-export.test.js`, 21/21)
- El nombre del archivo usa la fecha local.
- La cabecera es correcta.
- `data` es idéntico byte a byte al localStorage.
- Se conservan los 8 campos del estado.
- El checksum coincide y el resumen es correcto.
- El ciclo exportar → reiniciar → restaurar recupera el estado.
- Un archivo alterado se rechaza sin modificar el estado.
- El formato antiguo sigue restaurándose.
- No hay scroll horizontal a 390 px ni errores de consola.
- Dentro de Claude (simulado): guardado aceptado, rechazado y sin permiso de descargas (vuelta al cuadro de texto).
- Regresión: `engine-exhaustive` sin errores; `diagnosis-ui` convertido en aserciones, 13/13 diagnósticos correctos.

### No probado
- La descarga real dentro del visor de Claude (iOS, Android, escritorio). Debe validarse a mano.
- Tamaño máximo del archivo: no se midió con datos reales. `hist` está limitado a 150 entradas en la v1, así que el archivo debería quedarse en decenas de KB.

## 1.0.0 · 2026-11 · Primera versión
27 temas A1 en 14 módulos, laboratorio gramatical, 9 modos de práctica con diagnóstico, flashcards Leitner, progreso, audio fr-CA, sincronización opcional con Claude.
