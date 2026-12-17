# RESET — Project Master

## Propósito

Ayudar a Martín a llegar a tiempo, descansar y saber cuánto dinero puede gastar. Reducir decisiones y mantenimiento diario. El éxito consiste en estabilidad y tiempo libre. El nombre y las decisiones técnicas son propuestas sujetas a revisión.

## Principios

- Pantalla inicial con próxima obligación, siguiente acción, hasta tres prioridades, dinero disponible y descanso.
- RESET MODE reduce la pantalla a esos elementos esenciales. Activación manual, reversible y disponible siempre.
- Captura en pocos pasos. Campos opcionales y valores predeterminados razonables.
- Sin rachas punitivas, culpa, puntuaciones de valor personal ni alertas repetitivas.
- Los patrones son descriptivos. No diagnosticar TDAH ni sustituir atención médica.
- Priorizar sueño, puntualidad y finanzas. Las funciones posteriores se habilitan por fase.

## Identidad visual

Inspiración Crystal Lagune de MON FRANÇAIS. Tarjetas Bento, superficies translúcidas suaves, petróleo, aguamarina, azul y lila. Temas claro y oscuro. Texto con contraste accesible, estados legibles sin depender del color, soporte de teclado y movimiento reducido. En iPhone una columna principal y navegación inferior; en escritorio barra lateral y cuadrícula adaptable. Evitar efectos costosos y exceso de tarjetas.

## Arquitectura propuesta

Aplicación web instalable (PWA) responsive, con TypeScript y React. Usar una capa de dominio independiente de la interfaz y repositorios para persistencia. IndexedDB para datos locales mediante una biblioteca ligera como Dexie. Sin servidor en F1. La elección facilita uso sin conexión y desarrollo por fases. Validar compatibilidad y almacenamiento en Safari iOS antes de prometer instalación o notificaciones.

Capas

1. Interfaz con navegación Hoy, Agenda, Finanzas y Ajustes. Los módulos posteriores aparecen al implementarse.
2. Servicios de dominio puros para horarios, presupuestos y tendencias.
3. Repositorios con IDs UUID, fechas de creación y modificación, versión de esquema y migraciones probadas.
4. Exportación JSON versionada e importación validada con vista previa. Copias descargables. Los datos del navegador pueden borrarse por el sistema; mostrar recordatorio discreto de copia.
5. Sincronización entre dispositivos en F7 mediante backend autenticado y cifrado en tránsito. Hasta entonces cada dispositivo conserva su propia copia. Exportar e importar permite traslado manual.

## Modelo de datos

- Task: id, título, estado, proyectoId opcional, fecha límite opcional, minutos estimados, prioridad del día, siguiente acción.
- Event: id, título, inicio y fin con zona horaria, lugar opcional, minutos de preparación, traslado y margen, estado.
- TimingLog: id, eventId o taskId, inicio real, fin real, llegada real opcional, causa opcional.
- Account: id, nombre, moneda, saldo inicial conciliado, fecha de saldo.
- Transaction: id, cuentaId, fecha, importe en centavos, tipo ingreso/gasto/transferencia, categoría y estado pendiente o confirmado. Una transferencia vincula origen y destino y se registra atómicamente.
- ScheduledPayment: id, importe, vencimiento, cuenta, recurrencia, estado. Evitar contar dos veces un pago al confirmarlo.
- SleepLog: id, inicio y fin opcionales, energía autodeclarada opcional.
- Capture: id, texto, fecha y estado pendiente o procesado.
- Project, Habit, HabitLog, Workout y FocusSession se incorporan en sus fases. Mantener relaciones opcionales y evitar tablas vacías innecesarias.

## Reglas de negocio

### Puntualidad

Para un compromiso con hora de inicio T, calcular salida = T − traslado − margen; preparación = salida − duración de preparación. Mostrar cuenta regresiva a la siguiente acción y avisar si ya se pasó la hora. Permitir ajustes manuales. Manejar cruces de medianoche y cambios de horario con zona horaria explícita. Registrar llegada real y diferencia en minutos. Sugerir márgenes usando duraciones reales suficientes, con explicación y posibilidad de ignorar.

### Concentración

Inicio de cinco minutos sobre una tarea concreta. Temporizador con pausa y reanudación, basado en marcas de tiempo para resistir suspensión. Máximo tres prioridades seleccionadas por día. Al terminar, ofrecer continuar o descansar.

### Finanzas

Moneda inicial CAD. Usar enteros en centavos. Dinero disponible hasta el próximo pago = saldos líquidos conciliados − pagos pendientes antes del pago − reserva elegida. Mostrar desglose y fecha de corte. El ingreso esperado no aumenta el disponible hasta confirmarse. Separar cuentas personales y de negocio con etiqueta de ámbito; transferencias internas no cuentan como gasto o ingreso. Permitir saldo negativo visible. Presupuesto semanal calculado sobre fechas definidas. Compras impulsivas con lista de espera voluntaria y revisión posterior.

### Descanso

Registro opcional de sueño y energía con baja fricción. Priorizar una hora de descanso elegida y recordatorios configurables. No inferir diagnósticos. Mostrar tendencias solo cuando haya datos suficientes.

## Privacidad

Datos locales por defecto. Sin analítica externa ni credenciales en archivos exportados. Confirmar borrado y restauración. Antes de importar, validar versión, formato, duplicados e integridad. Respaldar antes de migrar. Evitar registrar datos sensibles en logs técnicos.

## Criterios de aceptación generales

- Una tarea o gasto se captura rápidamente desde el inicio.
- Los datos sobreviven recarga, cierre y actualización de esquema.
- Las fórmulas tienen pruebas para límites y casos vacíos.
- La interfaz funciona en móvil y escritorio, con teclado y temas claro y oscuro.
- Cada fase incluye pruebas y una lista explícita de pendientes.
- Notificaciones de fondo y sincronización solo se ofrecen tras validar soporte y permisos.

## Fuera del alcance inicial

Automatización bancaria, diagnóstico médico, gestión completa de clientes, importación masiva de Notion y seguimiento exhaustivo de cada minuto. Mantener Notion intacto. Evaluar integraciones únicamente cuando reduzcan trabajo real.

## Estado

F0 documentado como propuesta. F1 implementado en `reset/` (ver resultados en RESET_Backlog.md); pendiente de prueba en Safari iOS real. Revisar prioridades con uso real antes de ampliar módulos. Ver RESET_Backlog.md y RESET_Auditoria_Notion.md.
