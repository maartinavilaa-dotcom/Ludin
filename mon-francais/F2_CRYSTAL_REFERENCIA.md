# F2 Crystal · Referencia visual «Liquid Glass» para la web

**Estado:** documento de referencia. **No modifica la aplicación**: no cambia `src/`, `index.html` ni el artifact principal. Se aplicará en F2, después de cerrar las auditorías de F1 y con autorización explícita.

**Fuente consultada:** `liquid-glass-skill-main_1.zip`, aportado por el usuario.
- Es un plugin de Claude Code con documentación de SwiftUI para iOS 26 (licencia MIT, sin ejecutables).
- Solo se ha leído. **No se ha instalado.**
- Sus API (`glassEffect`, `GlassEffectContainer`, `.interactive()`, `glassEffectID`) no existen en la web. Aquí se traducen sus **principios** a HTML, CSS y JS sin dependencias.

---

## 1. Principios que se adoptan

| Principio de Liquid Glass | Traducción a Mon Français |
|---|---|
| El vidrio es la **capa de navegación**, que flota sobre el contenido | Solo llevan vidrio la barra superior, la barra de pestañas, los controles flotantes, los avisos (toasts), los avisos de persistencia y las hojas modales |
| El contenido **no** es vidrio | Lecciones, ejercicios, tablas de conjugación, resultados y progreso van en tarjetas **opacas**, con texto de alto contraste |
| Los elementos de vidrio cercanos se **agrupan** (`GlassEffectContainer`) | Un solo contenedor de vidrio por grupo (por ejemplo, la barra de pestañas entera, no cada botón): menos capas desenfocadas, mejor rendimiento en iPhone |
| Variantes `regular`, `clear` y `identity` | Tres materiales: `--glass-regular` (por defecto), `--glass-clear` (solo sobre fondos tranquilos) y **opaco** (accesible y de reserva) |
| `.interactive()`: respuesta al toque | Un leve cambio de escala o de brillo al pulsar, desactivado con `prefers-reduced-motion` |
| Accesibilidad del sistema | Se respetan reducir transparencia, aumentar contraste y reducir movimiento |

**Se descarta explícitamente:**
- la estética de libreta: hoy `.cahier` dibuja líneas de cuaderno y margen rojo con `repeating-linear-gradient` en `app.css`, y se sustituye por una tarjeta lisa;
- vidrio sobre el texto pedagógico;
- reflejos animados, refracción simulada con SVG o WebGL, ruido, brillos decorativos y fondos animados;
- más de dos capas desenfocadas superpuestas a la vez.

---

## 2. Tokens (propiedades personalizadas de CSS)

Se definen en `src/styles/tokens.css`, que es el archivo previsto en D7. Ejemplo orientativo; los valores definitivos se ajustan tras medir el contraste.

```css
:root{
  color-scheme: light dark;
  /* Superficies */
  --bg:            #f2f2f7;   /* fondo de la app */
  --surface:       #ffffff;   /* tarjetas de contenido: OPACAS */
  --surface-2:     #f7f7fa;
  --text:          #1c1c1e;
  --text-2:        #3a3a3c;   /* secundario, AA sobre --surface */
  --accent:        #0a5fd6;   /* AA con texto blanco y sobre blanco */
  --ok:#1b7f3b; --warn:#8a5a00; --err:#b3261e;
  /* Materiales de vidrio */
  --glass-regular: rgb(255 255 255 / .72);
  --glass-clear:   rgb(255 255 255 / .45);
  --glass-border:  rgb(255 255 255 / .55);
  --glass-shadow:  0 8px 24px rgb(0 0 0 / .08);
  --glass-blur:    saturate(180%) blur(20px);
  /* Forma y ritmo */
  --r-sm:10px; --r-md:16px; --r-lg:22px; --r-pill:999px;
  --space:8px;
  --font: -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, "Segoe UI", Roboto, sans-serif;
}
[data-theme="dark"]{
  --bg:#000; --surface:#1c1c1e; --surface-2:#2c2c2e;
  --text:#f2f2f7; --text-2:#c7c7cc; --accent:#4c9bff;
  --glass-regular: rgb(30 30 32 / .70);
  --glass-clear:   rgb(30 30 32 / .45);
  --glass-border:  rgb(255 255 255 / .12);
  --glass-shadow:  0 8px 24px rgb(0 0 0 / .45);
}
@media (prefers-color-scheme: dark){
  [data-theme="auto"]{ /* mismos valores que [data-theme="dark"] */ }
}
```

---

## 3. Material de vidrio con reserva

```css
.glass{
  background: var(--surface);                 /* reserva opaca por defecto */
  border: 1px solid var(--glass-border);
  box-shadow: var(--glass-shadow);
}
@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))){
  .glass{
    background: var(--glass-regular);
    -webkit-backdrop-filter: var(--glass-blur);  /* Safari iOS/iPadOS */
            backdrop-filter: var(--glass-blur);
  }
}
/* Accesibilidad: transparencia reducida → opaco */
@media (prefers-reduced-transparency: reduce){ .glass{ background:var(--surface); backdrop-filter:none; -webkit-backdrop-filter:none } }
[data-transparency="reduce"] .glass{ background:var(--surface); backdrop-filter:none; -webkit-backdrop-filter:none }
@media (prefers-contrast: more){ .glass{ background:var(--surface); border-color:var(--text) } }
```

**Notas:**
- Safari aún no expone `prefers-reduced-transparency` de forma fiable. Por eso se añade un **interruptor propio**, «Reducir transparencia», en Preferencias (`prefs.ui.transparency`), que pone `data-transparency="reduce"`.
- El vidrio nunca es el único indicador de estado: los avisos de persistencia llevan además icono y texto.

---

## 4. Modos claro, oscuro y automático

- Se usa el atributo `data-theme` en `<html>`, con los valores `light`, `dark` o `auto`. Por defecto es `auto`, que sigue `prefers-color-scheme`.
- Se guarda en `prefs.ui.theme`, como está previsto en D7. Sobrevive a recargar, exportar, restaurar y sincronizar.
- Se aplica **antes del primer pintado**, con un script mínimo en `<head>`, para evitar el destello de tema incorrecto.
- `<meta name="theme-color">` se pone en dos variantes, con `media="(prefers-color-scheme: …)"`, para la barra de Safari.

---

## 5. Diseño por dispositivo

| Dispositivo | Navegación | Contenido |
|---|---|---|
| **iPhone** (≤ 600 px) | Barra de pestañas inferior de vidrio con `padding-bottom: env(safe-area-inset-bottom)`; barra superior compacta | Una columna; tarjetas opacas a ancho completo con margen de 16 px |
| **iPad** (601–1024 px) | Barra superior de vidrio y pestañas en la parte superior, o barra lateral en horizontal | Dos columnas cuando caben (por ejemplo, Original/Transformada) |
| **Escritorio** (> 1024 px) | Barra lateral fija de vidrio | Ancho máximo de lectura de unos 72 caracteres en el texto pedagógico |

**Requisitos comunes:**
- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, con márgenes que usan `env(safe-area-inset-*)`.
- Objetivos táctiles de al menos 44×44 px.
- Foco visible con `:focus-visible` y un anillo de 2 px en el color de acento.
- Texto escalable: tamaños en `rem`, sin bloquear el zoom.
- Para las animaciones de interacción se usan solo `transform` y `opacity`, con un máximo de 200 ms. Con `prefers-reduced-motion` no hay ninguna.

---

## 6. Tipografía y recursos externos

- Se propone sustituir Google Fonts (Atkinson Hyperlegible y Fraunces) por la **pila tipográfica del sistema** (SF Pro en Apple).
- Ventajas:
  - es coherente con iOS 26;
  - elimina la única dependencia externa en tiempo de ejecución;
  - funciona sin conexión;
  - reduce el tiempo de carga.
- Atkinson Hyperlegible se eligió por legibilidad. **Esto lo decide el usuario.** Alternativa: incrustarla como `woff2` en un subconjunto, lo que añade tamaño.

---

## 7. Rendimiento en iPhone

- Como máximo **dos** superficies con `backdrop-filter` visibles a la vez (por ejemplo, la barra superior y la de pestañas). Las hojas modales sustituyen a las otras, no se suman.
- No se aplica `backdrop-filter` a elementos que se desplazan dentro de listas largas.
- Radio de desenfoque ≤ 20 px.
- Se prueba el desplazamiento con un catálogo completo dentro de AI-01b real.

---

## 8. Criterios de aceptación de F2 (automatizables)

1. **Contraste:**
   - WCAG AA: 4,5:1 en texto normal y 3:1 en texto grande y en componentes.
   - Se comprueba con un script que lee los tokens resueltos en claro, en oscuro y con vidrio sobre los fondos reales (en el peor caso, contenido detrás de la barra).
2. **Capturas** a 390, 820 y 1280 px, en claro, oscuro y transparencia reducida, comparadas con referencias aprobadas.
3. **Sin vidrio en el contenido:** una prueba recorre el DOM y falla si una tarjeta pedagógica hereda `backdrop-filter`.
4. **Reserva:** con `backdrop-filter` desactivado, todo sigue legible y operativo.
5. **Preferencias:** `prefs.ui.theme` y `prefs.ui.transparency` persisten tras recargar, exportar, restaurar y sincronizar.
6. **Accesibilidad:** foco visible, objetivos ≥ 44 px, sin regresiones en lector de pantalla (roles y etiquetas existentes).
7. **Progreso intacto:** F2 no toca el estado ni el formato de respaldo. Todas las suites de persistencia siguen en verde.

**Limitación:**
- En este entorno solo hay Chromium.
- La comprobación en WebKit real (Safari en iPhone, iPad y Mac) **no se puede automatizar aquí**. Queda dentro de AI-01b real y **no se declara superada sin ejecutarse**.

---

## 9. Lo que no cambia

- Contenidos pedagógicos, textos, ejercicios y su orden.
- Estado v1, formato de respaldo 1 y claves de almacenamiento.
- El artifact principal hasta su autorización.

---

## 10. Segunda referencia: «Admin Dashboard V2» y fusión «Crystal Lagune» (1.3.0-b, 2026-12-16)

**Fuentes nuevas:**
- Vídeo aportado por el usuario (`ScreenRecording_12-16-2026_14-19-07_1.mp4`, 26 s). Es un reel que muestra un panel de administración React. Solo se analizaron fotogramas; no se usó su código.
  - Se toma: fondo ambiental petróleo/aguamarina, paneles de vidrio esmerilado con varias capas de profundidad, radios grandes, controles segmentados con la opción activa en cápsula oscura y transiciones suaves.
- Skill `charles-liquid-glass` (LemonFace0309/charles-skills), instalado a petición del usuario con `npx skills add` en el directorio temporal de la sesión, fuera del repositorio.
  - Su motor WebGL (`liquid-glass.js`, 90 KB) **no se incorpora**: está pensado para una lente decorativa arrastrable sobre portadas y solo sirve sobre contenido redibujado, no sobre interfaz viva.
  - Se adopta su ruta para interfaz viva: «frost veil» en CSS (`backdrop-filter`, reflejos internos, sombras dobles), y su presión medida de 0,945 en los controles.
- **Mosaico Bento:** composición en rejilla de 12/6/2 columnas con mosaicos de distinto tamaño. No había en el repositorio un «planificador» con mosaico Bento, así que se interpretó el concepto general.

**Fusión aplicada:**
| Capa | Material | Dónde |
|---|---|---|
| Fondo ambiental | Tres luces radiales (aguamarina, pervinca, lila) que derivan despacio con transform; sin desenfoque. Estáticas con movimiento reducido; ocultas al imprimir | `.amb` |
| Liquid Glass | `backdrop-filter` saturate 185 % + blur 22 px, reflejo superior, borde y sombra doble | Barra superior, barra de secciones y control de subsecciones (máx. 3 superficies) |
| Vidrio esmerilado sin desenfoque | Superficie translúcida (80 % claro / 78 % oscuro), borde luminoso, sombra profunda y luz especular que sigue al puntero (solo punteros finos) | Mosaicos del panel: Aujourd’hui, Bibliothèque, indicadores de Progression, tarjetas y módulos |
| Opaco | Superficie sólida | Contenido pedagógico: bloques, tablas, ejercicios, fichas, pie |

- **Controles:** cápsula de tinta para la opción activa (como en el vídeo); un indicador líquido se desliza entre secciones con rebote. Los botones tienen relieve y reflejo y responden a la presión (0,945).
- **Tipografía:** la del sistema, con títulos de peso 800 e interletra ajustada, cifras con SF Pro Rounded (`ui-rounded`) y antetítulos en versalitas espaciadas.
- **Transiciones:** fundido de cada vista (solo opacidad, para que nada se desplace bajo el dedo) y entrada escalonada de los mosaicos (translate + opacity, 0,55 s). No se aplican con movimiento reducido.
- **Accesibilidad medida:** el contraste de los mosaicos se calcula componiendo su superficie sobre la luz ambiental más intensa (peor caso), y el del vidrio sobre blanco, negro y el fondo. Todos los pares quedan ≥ 4,5:1. La transparencia reducida vuelve opacos el vidrio y los mosaicos.
- **Rendimiento:** sin dependencias nuevas. Las animaciones solo usan transform y opacity. La luz especular escribe dos variables en `<html>` una vez por fotograma; nunca escribe dentro de `#view` ni en el progreso.
