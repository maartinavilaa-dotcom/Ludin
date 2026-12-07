# Changelog

Formato: versión · fecha · cambios · probado · no probado.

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
