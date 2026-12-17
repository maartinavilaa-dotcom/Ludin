# RESET — Auditoría de Notion

## Alcance

Lectura mediante el conector de Notion con la cuenta Ludavilaa. La cuenta Ludin Avila g devolvió object_not_found para la página principal. No se modificó Notion. El nombre del espacio es similar en ambas conexiones, pero sus identificadores son distintos. La conexión funcional es LUDIN Edu.

Se leyeron la página principal, páginas de los módulos indicados y esquemas de fuentes seleccionadas. Se consultaron muestras de tres filas de tareas, proyectos, tiempos, gastos, ingresos y hábitos. No se revisó cada registro histórico ni se verificó el código de cada fórmula. Algunas vistas se presentan como bloques o alias sin configuración completa. La auditoría cubre la estructura accesible y requiere revisión adicional antes de migrar datos.

## Inventario

| Área | Evidencia observada | Reutilización propuesta |
| --- | --- | --- |
| [Ludin](https://app.notion.com/p/3241ec706246432483dcdf09459b06d5) | Menú sincronizado, vistas de acciones urgentes, próximas y nuevas, proyectos, calendario, clientes, tiempos y descarga mental. Incluye visión con un plan financiero antiguo. | Una sola pantalla de hoy, captura rápida y enlaces a módulos. |
| [Life Planner](https://app.notion.com/p/29fe1baae5c2802e8b34ef29f3afa305) | Vistas de metas en curso, hábitos semanales, calendario y resumen mensual. [Sander Life Planner](https://app.notion.com/p/29fe1baae5c28041a0ebd905e34721be) organiza enlaces por productividad, nutrición y bienestar. | Resúmenes derivados de los mismos datos. |
| [Finance Tracker](https://app.notion.com/p/99cc3d8d08d345b4b5991af65501abce) | Navegación a cuentas, presupuestos, categorías, ingresos, gastos, transferencias, suscripciones y metas. | Cuenta, movimiento, categoría, vencimiento y presupuesto. |
| [Financial Portal](https://app.notion.com/p/4a4bc753413c46ba8e2f0e98ffc4627b) e [Incomes and Expenses](https://app.notion.com/p/14b992a6ba284c69bcb2d6b94f87521a) | Otros paneles con objetivos financieros y vistas de ingresos y gastos por mes y categoría. | Consolidar vistas cuando se confirme si sus fuentes representan datos distintos. |
| [Tableros de acciones](https://app.notion.com/p/da99945fddc14a5788abf8a79bb4c963) | Varias vistas de la misma fuente Acciones, incluidas pendientes y urgentes. | Acción única con estado, fecha y proyecto opcional. |
| [Hábitos y Diario](https://app.notion.com/p/8f4ba1243a8c4d05989722ac4f34451f) | Habit Tracker con casillas y escalas de agua, ansiedad, sueño y sentimiento; vistas de calendario e historial. | Registro breve opcional de sueño y energía. |
| [Fitness](https://app.notion.com/p/29fe1baae5c280dfa496d7409829b9f1) | Índice con categorías y enlaces internos. Algunos enlaces llegan como alias sin destino legible. | Seguimiento mínimo de entrenamientos; valorar integración futura con Hevy. |
| [My Clients](https://app.notion.com/p/a49b12ad24de4366a7387d446a638412) | Clientes con relaciones a proyectos, contratos y facturas, además de estado y contacto. | Mantener en Notion o herramienta comercial inicialmente. |
| [Business Plan](https://app.notion.com/p/f6ece039f3774ef3a6fe6ee5dfe4c153) | Plantilla con tablas de paquetes, precios y canales, con ejemplos de relleno. | Conservar como referencia comercial fuera del inicio. |
| [Freelancer Timesheet](https://app.notion.com/p/1dae1baae5c28078805cc8d07292f377) | Registro de tiempos y resúmenes por proyecto, servicio y actividad. | Medición opcional de duración para mejorar estimaciones. |
| [Content Hub](https://app.notion.com/p/a6da2b1d70794065b7e4ba7c8778234a) y [Storyhero](https://app.notion.com/p/2a5e1baae5c28133b1eadc2fe305c6c2) | Planificación de contenido por estado y fecha; videos, ideas y ejemplos. | Mantener fuera del núcleo personal. |
| [Learning French](https://app.notion.com/p/2a1e1baae5c280a39ffcdf5497310158) | Plan semanal, registro diario y recursos. | Enlace opcional a MON FRANÇAIS. |
| [MATERIALES ALUMNOS](https://app.notion.com/p/28ce1baae5c282b49f8881824e96abca) | Acceso a la fuente ALUMNOS NEGOCIO. | Mantener como archivo de recursos. |

## Relaciones y fórmulas verificadas en el esquema

- Acciones contiene PROYECTOS, fecha de acción, entrega, Hecho y prioridad. Tabla de proyectos tiene relación inversa a tareas, metas medibles y fórmulas Next Review y Retrasada.
- Expenses se relaciona con Accounts, Category y Subscription. Incomes se relaciona con Accounts. Accounts contiene relaciones a ingresos, gastos y transferencias y cálculos de saldos y totales.
- Category contiene presupuesto mensual, relación a gastos y fórmulas de progreso y remanente.
- Timesheet contiene inicio, fin, estado y fórmula Tracked Minutes.
- Las vistas de Content Tracker comparten una fuente. Habit Tracker se usa en vistas de calendario e historial.
- El conector devolvió nombres, tipos y referencias de fórmulas. Las referencias no bastan para certificar su lógica exacta. Las muestras no demuestran la integridad del historial completo.

## Diagnóstico

**Observado** Hay múltiples paneles y menús sincronizados, varias áreas financieras y numerosos campos en cuentas. Hay registros de ejemplo o sin nombre en las muestras. El plan financiero de la portada incluye decisiones históricas sobre vehículos. Algunas vistas comparten fuente, lo que permite reutilización.

**Riesgos inferidos** La cantidad de campos y pantallas puede aumentar la carga de revisión. Las listas urgentes pueden competir por atención. La captura manual de hábitos puede resultar costosa. La existencia de fuentes diferentes no prueba duplicados de transacciones. Conviene comprobar identidad y fechas antes de importar.

## Decisión propuesta

Conservar Notion intacto. Empezar RESET con datos nuevos y una importación opcional de tareas activas y saldos conciliados. No importar automáticamente historial financiero o datos sensibles. Mantener un mapa de identificadores externos para futuras importaciones sin duplicados. Reutilizar conceptos y flujos valiosos, evitando trasladar todas las propiedades.

## Pendiente

Verificar fórmulas exactas en la interfaz si son necesarias para migración, revisar vistas y filtros específicos, identificar fuentes financieras compartidas o independientes y validar registros históricos antes de cualquier importación.
