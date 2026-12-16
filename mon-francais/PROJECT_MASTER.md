# Mon Français — Documento maestro

Acuerdos vigentes entre la usuaria/el usuario, ChatGPT y Claude. Este archivo es la referencia: los mensajes posteriores solo comunican cambios, decisiones pendientes, resultados y bloqueos.

**Roles.** ChatGPT: arquitectura pedagógica, planificación, revisión lingüística, control de calidad, inventarios y casos de referencia. Claude: desarrollo técnico, implementación, decisiones de arquitectura técnica, pruebas automáticas. Ambos pueden proponer y cuestionar. Las decisiones finales son del usuario.

## 1. Objetivo
Plataforma personal de aprendizaje del francés (Québec) para un hispanohablante en francisation, usable a diario y ampliable durante todo el recorrido. Prioridad: exactitud lingüística > funcionalidad > calidad pedagógica > cantidad.

## 2. Decisiones lingüísticas
- Español latinoamericano, preferentemente mexicano. **Ustedes**, no vosotros.
- Passé composé → pretérito simple («hablé») por defecto; se admite el pretérito perfecto compuesto («he hablado») cuando corresponda.
- *Être* → ser o estar según el contexto (cada ejemplo o complemento indica cuál).
- Sin traducciones al inglés salvo petición expresa.
- **Fonética transversal (F-17, C-11 opción A):** F1 catálogo e ids, F2 lecciones, F3 verbos, F4 flashcards/FSRS, F5 centro y cuadernillos. Los temas vistos en clase se declaran «En cours» (declarado, no demostrado); el resto del catálogo A1 queda «Non étudié» hasta que haya evidencia. Audio humano validado = objetivo de calidad, no bloquea F2; TTS solo para práctica.
- Pronunciación: IPA de referencia + variantes quebequenses documentadas. Además, aproximación para hispanohablantes con una leyenda única y coherente. Distinguir transcripción fonológica (/…/) y realización fonética ([…]).
- Niveles: orientación MCER. A1 y A2 activos; B1–C2 solo como itinerarios futuros. Sin equivalencias oficiales con Francisation Québec.
- Que un contenido se haya presentado en clase (o lleve la etiqueta FIA-1) no lo marca como estudiado ni dominado.
- Nunca afirmar dominio lingüístico, evaluación fonética ni certificación oficial sin evidencia suficiente.
- **-tu quebequense (C-10):** obligatorio en reconocimiento, opcional en producción oral informal, excluido de la escritura formal. Restricciones y usos (también con nous/vous) validados por ChatGPT, sin prohibiciones absolutas no comprobadas.
- **Entonación (C-9):** solo el audio humano validado sirve para evaluar; la voz sintética no validada es solo práctica.

## 3. Presentación
- Colores fijos: francés **azul**, español **verde**, pronunciación **morado**, cambios y correcciones **rojo**.
- Teoría: extremadamente sencilla, desplegable, con fórmulas, ejemplos y un resumen breve para apuntes. En la teoría, la traducción y la pronunciación son visibles; en la práctica y en la cara frontal de las cartas están ocultas, con botones independientes para mostrarlas.
- **Identidad: Crystal, única** (C-13 = A, decisión definitiva del usuario). Sin estética Seyès ni de libreta escolar: sin cuadrículas, renglones, texturas de papel ni tipografías manuscritas. Se aplica a módulos, lecciones, bibliotecas, ejercicios y apuntes digitales.
- **Sistema visual «Crystal» (F-16, aprobado conceptualmente):** cristal translúcido inspirado en iOS 26, navegación inferior flotante con los 5 grupos, modos Crystal Light / Dark / Auto, iPhone primero, compatible con iPad y escritorio. Obligatorio: colores pedagógicos intactos; WCAG AA (4,5:1 texto normal, 3:1 grande) medido sobre el cristal; validación real en Safari (iPhone, iPad, escritorio); teclado, VoiceOver y áreas seguras de iOS; `prefers-reduced-motion` y transparencia reducida (+ interruptor propio); alternativa sin `backdrop-filter`; preferencias visuales persistentes; rendimiento verificado; progreso, ids, contenido y funciones intactos. Tokens CSS y componentes reutilizables.
- **Crystal web (F2, 2026-12-16):** referencia en `F2_CRYSTAL_REFERENCIA.md`. Vidrio solo en navegación y controles flotantes; contenido pedagógico opaco; claro/oscuro/automático; **tipografía del sistema, sin Google Fonts**; el plugin Liquid Glass no se instala (solo referencia).
- **Fichas imprimibles:** diseño editorial minimalista, fondo blanco, tipografía moderna, colores pedagógicos; sin efectos de cristal ni elementos de libreta.
- Tablas de conjugación en 6 filas (Je · Tu · Il/Elle/On · Nous · Vous · Ils/Elles); imperativo e impersonales con sus filas propias; los 9 pronombres siguen separados en el motor y los ejercicios (BACKLOG F-01, aprobado para F3; concordancia de on según su referente, liaison según el contexto fonético).
- **Recuadro «À mémoriser» (F-15, transversal):** en cada lección, después del título, solo lo imprescindible (reglas, fórmulas, terminaciones, conjugaciones, vocabulario esencial, excepciones), con prioridad esencial/importante/complementaria. Secciones separadas «À mémoriser», «À comprendre», «À pratiquer». Aparece en las fichas imprimibles (con opción de imprimir solo eso) y se centraliza automáticamente en el centro «À mémoriser» y el cuadernillo acumulativo. «Por memorizar» nunca significa «memorizado». Una única fuente de datos (ids del catálogo) para lecciones, fichas, biblioteca, flashcards y centro global, sin copias. Reparto por fases en BACKLOG F-15 (orden F4/F5 según C-12).
- Navegación en 5 grupos: Aujourd'hui · Parcours · Bibliothèque (verbos, artículos, gramática, vocabulario, pronunciación) · Pratique (laboratorio, ejercicios, conversaciones, exámenes, cartas) · Progression.

## 4. Aprendizaje y evaluación
- **Estado declarado** (lo marca el usuario: Non étudié, En cours, Étudié) separado del **dominio demostrado** (calculado).
- **Maîtrisé (provisional):** ≥10 respuestas evaluables, ≥90 % de aciertos, ≥3 días distintos y ≥3 producciones correctas.
- **À réviser:** repaso vencido o deterioro demostrado.
- Los umbrales son configurables. El usuario puede forzar un estado, pero la app muestra que es declarado.
- **Memorizado (provisional, F5):** Maîtrisé **y** FSRS con retención ≥90 %, estabilidad ≥21 días y sin repaso vencido. Configurable. Memorizado no equivale a dominio lingüístico.
- **Dificultad:** básica = reconocimiento, una regla; intermedia = producción guiada, combinación de reglas estudiadas; desafiante = producción autónoma y contextualizada.
- **Prerrequisitos:** se aplican a los ejercicios guiados. La exploración libre y el diagnóstico no tienen restricciones. Nunca se evalúa como enseñado un contenido pendiente.
- **Texto libre:** si no se puede evaluar con fiabilidad, se dice y se ofrece una respuesta modelo y una rúbrica. Nada de evaluar por palabra clave.

## 5. Arquitectura técnica (acordada)
- Código fuente en módulos en el repositorio (motor, interfaz, datos por nivel). Un script genera **un único HTML autónomo** que funciona fuera de Claude.
- Catálogo común de elementos con **ids estables para siempre**: tema, verbo, artículo y uso, vocabulario, expresión, sonido. Para reestructurar se usa una tabla de alias, nunca se renombra.
- El catálogo separa: nivel de introducción, niveles de repaso, estado, favoritos y selección temporal.
- Bibliotecas con un único componente y filtros. Bandeja de selección global (practicar, crear mazo, añadir a mazo).
- Conjugaciones generadas por un motor de modelos y tablas de irregulares, verificadas contra referencias independientes. La biblioteca, el laboratorio, los ejercicios y las cartas usan el mismo motor.
- Artículos: cada función de *du/des* es un elemento propio; las excepciones de negación, elisión y contracción están documentadas.
- Laboratorio: restricciones explícitas con explicación y alternativa; **nunca correcciones silenciosas**. Estructuras añadidas progresivamente.
- Cartas: **FSRS** con una implementación validada, conservando su licencia. Historial y dirección por carta. Parámetros por defecto, sin improvisar. La fusión no duplica registros.
- Paquetes JSON importables: solo datos declarativos validados, nunca código ejecutable.

## 5b. Decisiones de catálogo (2026-12-14)
- Impresión: CSS de impresión A4 y Letter + exportación de la ficha en HTML. Sin librerías PDF.
- Estado de memorización: siempre calculado (dominio demostrado + FSRS). Nunca un tercer estado manual.
- `falloir` con id propio; `faut` es alias permanente; el progreso se migra en F1.
- Imperativos: solo formas validadas, también las de *vouloir* (veuille/veuillons/veuillez), con sus restricciones de uso.
- Se aceptan las variantes ortográficas válidas (paie/paye…).
- `freq` (estadística, con fuente) y `priority` (pedagógica) son campos separados.
- Las etiquetas curriculares (FIA-1…) no son estados; no se borra ningún verbo existente.

## 6. Persistencia
- Contenido y estado del usuario separados; el estado solo guarda ids y resultados.
- Migraciones versionadas en orden (`schemaVersion`), probadas con respaldos sintéticos que cubren todas las formas del estado (el respaldo real es opcional, no bloqueante).
- Copia automática antes de cada migración.
- Importación validada; fusión por elemento sin duplicar eventos ni perder historiales.
- Toda operación que borre o sustituya progreso (restaurar, reiniciar estadísticas, migrar) guarda antes una copia recuperable y es atómica con reversión.
- Exportación JSON (desde la v1.1, esquema en `BACKUP_SCHEMA.json`). Restauración con validación completa, copia previa, atomicidad y reversión (desde la 1.1.1, `BACKUP_SPEC.md` §4). Desde la 1.1.2, Reiniciar estadísticas usa la misma transacción; la copia previa se valida con `parseBackup` antes de cualquier cambio y se conservan las 3 copias automáticas más recientes.
- localStorage persistente no sustituye los respaldos exportados.
- Origen estable: el artifact de Claude (mismo slug) o un único sitio. Cada origen tiene su propio almacenamiento.

## 7. Control de calidad
- **Metodología simplificada (S-1…S-7, 2026-12-16):** pruebas en tres niveles (núcleo en cada entrega, regresión completa antes de publicar, validación real en Safari); auditoría proporcional al riesgo en una sola ronda, con código fuente inspeccionable en los paquetes de alto riesgo; hallazgos no bloqueantes al BACKLOG. Las regresiones funcionales se conservan al retirar las referencias visuales de la 1.1.2.
- **Presupuesto de tamaño (desde D4 + D5):** código +8 % orientativo por entrega; datos pedagógicos sin límite porcentual; `index.html` ≤ 250 KB gzip y carga ≤ 1 s reproducible con CPU ×4. Sustituye al límite del 115 %.
- «Sin excepciones JavaScript» no equivale a «lingüísticamente correcto»: son verificaciones distintas.
- Pruebas: validación de esquema, referencias independientes, casos positivos y negativos, regresiones (ver `TEST_CASES.json` y `tests/`).
- ChatGPT revisa exportaciones legibles de los datos (formas, oraciones, cartas, mensajes), no el código. Cada error encontrado se convierte en una prueba de regresión.
- Entrega = pruebas en verde + revisión aprobada + `CHANGELOG.md` con lo probado y lo no probado.

## 8. Fases
| Fase | Contenido | Estado |
|---|---|---|
| 0 | Exportación JSON en la v1 + corrección crítica B-11 (restauración segura) + R-RESET (reinicio seguro) | **Cerrada (2026-12-15).** Auditoría independiente satisfactoria. **1.1.2 congelada** como referencia estable (commit `5de0ba8`). Pendiente de validación real: Safari/iOS y cuota real (no bloquea F1) |
| 1 | Infraestructura (incluye A-02 persistencia con errores visibles, A-03 validación estricta en la carga, A-05/R-02 fusión; además `tags`, `priority`, `freq`, `qc` y los tipos de elemento nuevos en el esquema del catálogo): módulos + script que genera el HTML, esquema v2, catálogo, migración, copia de seguridad, importación, suite de pruebas; esquema y metadatos de F-15; tipo `phon`, marca de h aspirada y alias de `f15` (F-17); arquitectura del sistema visual F-16 (tokens, componentes, modos, `prefs`) | Plan `F1_PLAN.md` rev. 10; D1, D2 y D3 aprobadas con condiciones (D3 cerrada 2026-12-16); **D4 + D5 (1.2.0-d) aprobadas tras rev2; D8 + D9 + D11 y revisión lingüística (1.2.0-e, §18) aprobadas y cerradas**. Presupuesto de tamaño nuevo (§5.7); pruebas en tres niveles y auditoría proporcional al riesgo (`PROPUESTA_SIMPLIFICACION.md`, S-1…S-7) |
| 2 | Corrección de errores A1 confirmados, navegación en 5 grupos, modelo de estados, lecciones de clase que faltan (F-08, F-09, F-14), auditoría de fundamentos A1 (F-10) y lecciones de fonética (F-17, empezando por los 8 temas de clase; corrige R-01), mots transparents (F-11), ficha imprimible de tema (F-05); recuadros «À mémoriser» por lección y auditoría de los 27 temas (F-15); rediseño Crystal y navegación (F-16) | **1.3.0-a (Crystal, navegación en 5 grupos, apariencia, bloques, clases «En cours», significados) y 1.3.0-b (Crystal Lagune: Bento, fondo ambiental, Liquid Glass) en auditoría** (`F1_PLAN.md` §19); el resto de F2 sigue pendiente |
| 3 | Motor de conjugación por modelos y familias (F-04) + biblioteca y fichas de verbos (F-03), FIA-1 primero (F-02), tablas de 6 filas (F-01); recuadros de verbos y modelos (F-15); fonética de las conjugaciones (F-17) | — |
| 4 | Biblioteca y laboratorio de artículos + FSRS, flashcards, mazos personalizados, bandeja de selección e infraestructura de repaso (C-12); conexión con los elementos memorizables (F-15) y fonéticos (F-17) | — |
| 5 | Biblioteca de vocabulario y bloques de 100 palabras (F-12), vocabulario acumulativo (F-15), centro global «À mémoriser» (F-07), cuadernillos imprimibles (F-06) (C-12); fonética en el centro y los cuadernillos (F-17) | — |
| 6 | A2 progresivo, un módulo por entrega | — |
| 7 | Laboratorio avanzado (pronominales, COD/COI, y, en) | — |
| 8 | Exámenes, diagnóstico, conversaciones rediseñadas | — |
| 9 | Itinerario B1–C2 | — |

Desde F3, todo módulo nuevo usa los componentes y tokens de F-16.

Orden de prioridades: proteger el progreso → infraestructura → corregir A1 (+ Crystal) → verbos → artículos y repaso (FSRS) → vocabulario y memorización → A2 progresivo.

## 9. Archivos del proyecto
- `index.html`: compilación de la rama de desarrollo (1.3.0-e: Crystal Lagune + R-08 + B-12 rev2, solo en el artifact privado). La versión publicada en el principal es la 1.1.2 congelada (`5de0ba8`).
- `F1_PLAN.md`: plan técnico de F1, rev. 10.
- `F2_CRYSTAL_REFERENCIA.md`, `PROPUESTA_SIMPLIFICACION.md`: referencia visual de F2 y metodología adoptada (2026-12-16).
- `BACKUP_SCHEMA.json` (formato 1) y `BACKUP_SCHEMA_V2.json` (formato 2, desde 1.2.0-d): esquemas del archivo de respaldo.
- `ids.lock.json`: registro de todos los ids publicados (nivel, versión, huella) y de los alias de la 1.1.2.
- `CHANGELOG.md`, `BACKLOG.md`, `TEST_CASES.json`.
- `tests/`: pruebas automáticas (Node + Playwright); `tests/f2-crystal.test.js` cubre F2.
- `src/js/data/senses.js` (significados), `src/js/data/lessons-f2.js` (lección de clase), `src/js/ui/crystal.js` (navegación, apariencia y vistas nuevas): desde 1.3.0-a.
- Artifact publicado: mismo slug en cada versión, para conservar el almacenamiento local del usuario.
