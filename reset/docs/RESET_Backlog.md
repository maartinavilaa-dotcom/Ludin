# RESET — Backlog de desarrollo

## F0 — Definición

- [x] Leer estructura accesible de Notion y documentar límites.
- [x] Proponer arquitectura, identidad y reglas de dominio.
- [ ] Validar decisiones técnicas y prioridades con Martín durante el uso inicial.

## F1 — Inicio y datos

- [x] Crear aplicación responsive, navegación y temas Crystal Lagune.
- [x] Implementar repositorios IndexedDB, versión de esquema y migración de prueba.
- [x] Crear captura rápida, tareas y hasta tres prioridades diarias.
- [x] Mostrar estados vacíos para dinero y descanso hasta que existan datos.
- [x] Implementar RESET MODE y siguiente acción.
- [x] Exportar e importar JSON con validación, vista previa y respaldo.
- [x] Probar persistencia tras recarga, migración y restauración.

Aceptación: crear una tarea, elegir prioridad, cerrar y abrir sin pérdida. RESET MODE funciona en móvil.

### Resultado F1 (17-12-2026)

Código en `reset/`. Instrucciones en `reset/README.md`.

- **Pruebas unitarias (Vitest + fake-indexeddb): 33/33 correctas.** Límite de tres prioridades (incluido el caso de prioridades completadas y de otros días), siguiente acción con casos vacíos, recordatorio de copia, validación de importación (JSON roto, otra app, versión futura, IDs duplicados, capturas huérfanas), fusión y reemplazo, migración v1 → v2 con respaldo previo y restauración, persistencia tras cerrar y reabrir la base, importación atómica (un fallo no deja datos a medias), máximo de 10 respaldos locales.
- **Pruebas de extremo a extremo (Chromium con perfil iPhone 13 + escritorio 1280 px): 15/15 correctas.** Navegación inferior sin desbordamiento horizontal en Hoy, Tareas y Ajustes; captura → prioridad → siguiente acción; límite de tres; tema oscuro; persistencia tras recargar y tras cerrar y abrir el navegador; RESET MODE en móvil (persiste al recargar, oculta navegación y captura, reversible); exportar → borrar todo → importar con vista previa; archivo inválido rechazado sin cambios; apertura sin conexión; barra lateral, teclado y atajo «/» en escritorio; sin errores de JavaScript.
- Error encontrado y corregido durante las pruebas: un campo oculto ensanchaba Ajustes en móvil y desplazaba la navegación inferior fuera de la pantalla.

**Cambios de esquema**

- v1: esquema inicial de prueba (`tasks`, `captures`, `settings`).
- v2 (actual): estados explícitos, campos opcionales en null, `priorityDate`/`priorityOrder` con índice, `updatedAt` en todo, tabla `backups`. La migración guarda un respaldo de los datos v1 antes de transformarlos. Los archivos exportados v1 se migran al importarlos.

**Pendiente / no verificado en F1**

- [ ] Probar en Safari iOS real: almacenamiento IndexedDB, «Añadir a pantalla de inicio», descarga del JSON y vigencia de los datos (Safari puede borrar datos de sitios sin uso tras 7 días si no está instalada). Las pruebas usaron Chromium con perfil de iPhone, no WebKit.
- [ ] Publicar la app en un origen HTTPS (p. ej. GitHub Pages) para instalarla en el iPhone. No hay despliegue configurado.
- [ ] Revisión manual con lector de pantalla (VoiceOver). Hay etiquetas, foco visible y estados con texto, pero no se auditó con tecnología de asistencia real.
- [ ] El paquete JS pesa ~136 KB comprimido (React + Dexie + Zod); reducir si afecta a la carga.
- [ ] Proyectos (`projectId`) existe en el modelo pero sin interfaz; se añadirá en su fase.
- [ ] Validar con Martín el uso inicial (pendiente de F0).

## F2 — Puntualidad y agenda

- [ ] Crear compromisos con duración de preparación, traslado y margen.
- [ ] Calcular horas de preparación y salida y mostrar cuenta regresiva.
- [ ] Registrar llegada y causas opcionales de retraso.
- [ ] Crear rutinas simples y temporizador de cinco minutos con pausa.
- [ ] Probar medianoche, cambios de zona, horario de verano y suspensión.

Aceptación: un evento de las 09:00 con 30 min de traslado, 10 de margen y 40 de preparación indica salida 08:20 y preparación 07:40.

## F3 — Finanzas

- [ ] Crear cuentas, categorías, movimientos y transferencias atómicas.
- [ ] Registrar vencimientos y próxima fecha de pago.
- [ ] Calcular disponible con desglose y presupuesto semanal.
- [ ] Añadir lista de espera opcional para compras.
- [ ] Probar centavos, saldo negativo, transferencias y pagos confirmados sin doble conteo.

Aceptación: saldo 1000 CAD, obligaciones 300 y reserva 100 muestran 600 CAD disponibles si no hay otros movimientos.

## F4 — Sueño y bienestar

- [ ] Añadir registro rápido de sueño y energía.
- [ ] Permitir horario de descanso y recordatorios optativos.
- [ ] Mostrar resúmenes semanales sin puntuaciones punitivas.

## F5 — Hábitos, metas y entrenamiento

- [ ] Crear hábitos opcionales y rutinas reutilizables.
- [ ] Vincular metas a proyectos y acciones concretas.
- [ ] Registrar entrenamiento básico y evaluar integración con Hevy.

## F6 — Patrones

- [ ] Comparar estimaciones con duraciones reales.
- [ ] Mostrar tendencias de puntualidad, sueño y gasto con tamaño de muestra.
- [ ] Ofrecer sugerencias transparentes y descartables.
- [ ] Evitar inferencias causales o diagnósticos.

## F7 — Integraciones

- [ ] Diseñar autenticación y sincronización con resolución de conflictos.
- [ ] Evaluar calendario y notificaciones según plataforma y permisos.
- [ ] Incorporar integraciones solo con consentimiento y alcance mínimo.
- [ ] Probar restauración y sincronización entre dispositivos.

## Forma de trabajo con Claude

Trabajar una fase por vez. Leer Project Master y este backlog antes de editar. Al terminar, ejecutar pruebas, actualizar casillas y registrar cambios de esquema. Conservar datos existentes. Informar problemas sin marcar tareas incompletas como terminadas.
