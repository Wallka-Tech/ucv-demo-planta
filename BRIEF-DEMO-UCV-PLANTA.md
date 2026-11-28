# Brief para Claude Code: demo WebAR "Planta de producción" para UCV Virtual

Copia todo este documento en un chat nuevo de Claude Code. Contiene el contexto, las rutas, las especificaciones y el orden de trabajo.

---

## 1. Contexto

- **Quién soy:** Iversen Arroyo Unchupaico, CEO de **XR Ventures** (nombre comercial de Ventures Group S.A.C.), agencia de desarrollo de software y tecnologías inmersivas de Lima, Perú.
- **Cliente:** **UCV Virtual**, de la Universidad César Vallejo. Les enviamos una cotización de realidad aumentada **100 % web** (sin apps que descargar) para un aula de 40 estudiantes durante 12 meses, con 12 experiencias para 8 carreras.
- **Para qué es esta demo:** llevarla a la reunión con UCV. El directivo apunta su celular a una lámina impresa y de ella sale una **planta de producción en miniatura** que cobra vida. Debe impresionar en los primeros 5 segundos y dejar claro cómo serán las experiencias para sus estudiantes.
- **Carrera que representa:** Ingeniería Industrial, tema **balance de línea y cuello de botella**.
- **Duración de la experiencia:** unos 2 minutos. Corta, una sola idea, interacción simple.

## 2. Rutas en mi PC (Windows)

| Qué | Ruta |
|---|---|
| Proyecto base de 8th Wall (ejemplo oficial "Studio: Image Targets") | `C:\Users\Iversen\Documents\practicas ra\studio-image-targets-example` |
| Nuevo proyecto de la demo (crear copiando el anterior) | `C:\Users\Iversen\Documents\practicas ra\ucv-demo-planta` |
| Assets de Blender, audio y lámina (dentro del nuevo proyecto) | `...\ucv-demo-planta\src\assets\ucv-planta\` |
| Manual de marca XR Ventures (colores, logos, tipografías) | `C:\Users\Iversen\Desktop\XR Ventures Marca` (si no está ahí, búscala en el escritorio) |
| Guía técnica de marca | `...\XR Ventures Marca\00 Manual\MARCA-XRVENTURES.md` |

**Importante:** no modifiques el proyecto de ejemplo. Copia la carpeta completa a `ucv-demo-planta` y trabaja solo en la copia. El proyecto usa Git LFS para los assets pesados.

### Lo que ya sabemos del proyecto base
- Motor 8th Wall con la librería de componentes `@8thwall/ecs`, que se edita en la app de escritorio **8th Wall Studio**.
- `src/app.js` registra los image targets con `XR8.XrController.configure({ imageTargetData: [...] })`, y cada target tiene su `.json` en `image-targets/`.
- Componentes de ejemplo en TypeScript que conviene leer antes de programar:
  - `src/magic-photos/video-pause-on-lost.ts`: escucha `reality.imagefound` y `reality.imagelost`.
  - `src/toggle-slam/toggle-slam-on-found.ts`: posiciona contenido cuando se encuentra el target.
  - `src/common/space-selector.ts` y `options-toggle.ts`: UI y máquinas de estado.
- Build con webpack (`npm run build`, `npm run serve`) y publicación automática en GitHub Pages con `.github/workflows/deploy.yml`.
- Antes de usar cualquier API de `@8thwall/ecs` (modelos glTF, animaciones, audio, clics), revisa los tipos en `node_modules/@8thwall/ecs` y la documentación de 8th Wall. No inventes nombres de API.

## 3. Identidad visual (marca XR Ventures)

| Color | Hex | Uso en la escena |
|---|---|---|
| Noche | `#05040B` | Base y zócalo de la plataforma |
| Superficie | `#17142C` | Piso de la planta |
| Violeta XR | `#7E23D9` | Color principal: estructuras y máquinas |
| Púrpura | `#6236D9` | Detalles y sombras de color |
| Azul Eléctrico | `#0476D9` | Cinta transportadora, datos, flujo |
| Magenta XR | `#FF22E3` | Solo brillos y acentos puntuales |
| Bruma | `#F7F6FC` | Cajas y textos claros |
| Estado OK | `#3DDC97` | Luces de estación funcionando |
| Estado aviso | `#FFC857` | Estación saturada |
| Estado error | `#FF6B81` | Cuello de botella |

- Tipografías: **Sora** (títulos y botones) e **Inter** (textos). Están en `XR Ventures Marca\09 Tipografia`.
- Estilo: **low poly estilizado**, limpio, "maqueta de diseño". Bordes biselados suaves, nada fotorrealista.
- Textos de la interfaz en **español**, tuteando al usuario. No uses rayas largas (em dash) en ningún texto.

## 4. Fase 1: Blender (con el MCP de Blender)

### 4.1 Escena
Una planta de producción en miniatura sobre una plataforma, vista como maqueta:

- **Plataforma:** losa rectangular con esquinas redondeadas, de 1.0 × 0.7 unidades, con un zócalo de color Noche y un filete de luz con el degradado de la marca (magenta, violeta y azul) en el borde.
- **Cinta transportadora** recta o en "L" con rodillos, que cruza la plataforma.
- **5 estaciones** a lo largo de la cinta, cada una con una máquina simple, un brazo robótico y una luz de estado encima:
  1. `estacion_1_recepcion`
  2. `estacion_2_corte`
  3. `estacion_3_ensamblaje`: **el cuello de botella** de la demo
  4. `estacion_4_pintura`
  5. `estacion_5_empaque`
- **Cajas** que viajan por la cinta (8 a 12 instancias de una misma malla, color Bruma con una franja violeta).
- **Detalles:** dos operarios estilizados (geométricos, sin rostro), un montacargas pequeño, estantes con cajas y un panel flotante vacío sobre la planta para mostrar textos desde 8th Wall.
- **Eje y escala:** origen en el centro de la base, la planta apoyada sobre el plano. Exportar con +Y arriba (glTF). La planta debe medir unas 1.0 unidades de ancho para que en 8th Wall cubra el ancho de la lámina.

### 4.2 Materiales
- Usa **solo Principled BSDF**, que exporta bien a glTF.
- Las luces de estado y el filete del borde usan **Emission** para que brillen.
- Si usas nodos procedurales, **hornéalos** a texturas de 1024 px. Pocas texturas, preferir colores planos por material.
- Nombra los materiales: `mat_noche`, `mat_violeta`, `mat_azul`, `mat_luz_ok`, `mat_luz_error`, etc.

### 4.3 Animaciones (acciones separadas, 30 fps)
Cada animación es una **acción con nombre** en el NLA. Hornea constraints y paths antes de exportar.

| Acción | Duración | Qué hace |
|---|---|---|
| `aparecer` | 1.5 s | La plataforma crece desde escala 0 con un pequeño rebote. Las estaciones aparecen escalonadas de izquierda a derecha y el filete del borde se enciende. |
| `loop_linea` | 4 s, en loop | Las cajas avanzan por la cinta, los rodillos giran y los brazos se mueven. Todas las luces están verdes. |
| `atasco` | 3 s, en loop | Las cajas se acumulan antes de la estación 3, su brazo se mueve lento y su luz parpadea en rojo. Las estaciones 4 y 5 quedan esperando. |
| `solucion` | 2 s | Se agrega un segundo brazo en la estación 3 (o el brazo acelera), las cajas acumuladas se liberan, la luz vuelve a verde y queda un destello magenta. Termina en el estado de `loop_linea`. |

### 4.4 Límites para WebAR (obligatorios)
- **Menos de 50 000 triángulos** en total.
- **GLB final de menos de 8 MB**, exportado con **compresión Draco**.
- Las cajas como instancias de una sola malla.
- Cada estación es un objeto separado con su nombre, para poder detectar el toque en 8th Wall.

### 4.5 Entregables de Blender
- `planta-ucv.blend` (archivo fuente)
- `planta-ucv.glb` (con las 4 animaciones)
- `render-hero-1920x1080.png`: render bonito en EEVEE, cámara a 35° de picado, fondo Noche con luz violeta y azul.
- `render-hero-transparente.png`: el mismo render con fondo transparente, para usarlo en la cotización en PDF.
- `lamina-planta-arte.png`: **render cenital (vista desde arriba)** de la planta con mucho detalle. Es la base de la lámina de escaneo de la Fase 3.

Muéstrame un render de vista previa al terminar cada parte (escena, materiales y animaciones) antes de seguir.

## 5. Fase 2: Audio

Tres capas, en MP3 de 128 kbps:

| Archivo | Tipo | Cuándo suena |
|---|---|---|
| `musica-loop.mp3` | Música electrónica suave e inspiradora, 30 s en loop | Toda la experiencia |
| `sfx-aparecer.mp3` | "Materialización" con brillo, 1.5 s | Con la animación `aparecer` |
| `ambiente-fabrica.mp3` | Cinta, motores suaves, en loop | Mientras corre la línea |
| `sfx-alerta.mp3` | Alarma corta y amable | Al iniciar `atasco` |
| `sfx-acierto.mp3` | Acorde positivo | Al tocar la estación correcta |
| `sfx-error.mp3` | Sonido suave de "intenta otra vez" | Al tocar una estación equivocada |
| `voz-01.mp3` a `voz-04.mp3` | Voz en off, un archivo por bloque del guion | Según el guion |

**Regla de mezcla:** la música debe ir sincronizada con la voz en off y con las animaciones. Baja la música al 25 % mientras habla la voz y súbela en las pausas, y haz coincidir los golpes de sonido con los momentos clave de la animación.

### Guion de la voz en off (unos 45 s en total)
- **voz-01** (al aparecer la planta): "Bienvenido a una planta de producción. Esto es realidad aumentada, directamente en tu navegador."
- **voz-02** (al iniciar el atasco): "Algo anda mal. Las cajas se están acumulando. ¿Puedes encontrar el cuello de botella? Toca la estación que está frenando la línea."
- **voz-03** (al acertar): "¡Exacto! La estación de ensamblaje era el cuello de botella. Con un segundo brazo, la línea vuelve a fluir."
- **voz-04** (cierre): "Así aprenderán los estudiantes de Ingeniería Industrial de UCV Virtual. XR Ventures, tecnología que se vive."

La voz la grabo yo o la genero con una herramienta de texto a voz. Déjame los textos y los tiempos listos.

## 6. Fase 3: Lámina de escaneo (image target)

- **Formato:** vertical 3:4 (por ejemplo 1536 × 2048 px), para imprimir en A4 en **papel mate**.
- **Contenido:** el render cenital de la planta como ilustración principal, el título "Ingeniería Industrial · Balance de línea", el logo de XR Ventures, la instrucción "Apunta tu celular aquí" y un espacio para el QR de la experiencia publicada.
- **Para que 8th Wall la reconozca bien:** mucho detalle y contraste, esquinas y texturas en toda la imagen. Evita fondos planos grandes y patrones repetidos.
- **Entregables:** `lamina-planta-ucv.png` en alta resolución y `lamina-planta-ucv.pdf` listo para imprimir.
- Luego la cargo en 8th Wall Studio (pestaña Targets, botón +) con el nombre **`ucv-planta`**, lo que genera los archivos del target en `image-targets/`. Agrégalo a `imageTargetData` en `src/app.js`.

## 7. Fase 4: Programación en 8th Wall

Crea un **space nuevo llamado "UCV Planta"** en el proyecto copiado, que sea el space inicial. Lee primero los componentes de ejemplo para seguir el mismo estilo de código (`ecs.registerComponent` con `stateMachine`).

### Flujo de la experiencia (máquina de estados)
1. **esperando:** pantalla con la instrucción "Apunta tu celular a la lámina". Nada visible en 3D.
2. **aparecer** (al recibir `reality.imagefound` del target `ucv-planta`): se muestra el GLB anclado a la lámina, se reproduce `aparecer`, suenan `sfx-aparecer` y `voz-01`, y arranca la música.
3. **produciendo:** `loop_linea` con sonido ambiente durante unos 6 s.
4. **atasco:** reproduce `atasco` con `sfx-alerta` y `voz-02`. Se muestra el texto "Toca la estación que frena la línea". Las estaciones se vuelven tocables.
   - Toque en `estacion_3_ensamblaje`: pasa a **solucion**.
   - Toque en otra estación: `sfx-error`, una pequeña sacudida de esa estación y el texto "Casi. Mira dónde se acumulan las cajas".
5. **solucion:** reproduce `solucion` con `sfx-acierto` y `voz-03`. El panel flotante muestra "Línea al 100 %".
6. **cierre:** `voz-04` y una tarjeta final con el logo de XR Ventures, "proyectos@xrventures.pe" y un botón **"Repetir"** que vuelve al paso 2.

### Comportamientos extra
- Con `reality.imagelost`, pausa el audio y las animaciones, y retómalos con `reality.imagefound`, igual que en `video-pause-on-lost.ts`.
- Botón de silencio siempre visible.
- Interfaz en español con Sora e Inter y los colores de la marca. Botones de al menos 44 px.
- Todo el contenido debe pesar menos de 15 MB para que cargue rápido con datos móviles.

### Publicación
- Prueba en local con `npm run serve` y en celulares reales (un Android y un iPhone).
- Publica en GitHub Pages con el workflow que ya trae el proyecto (repositorio nuevo para `ucv-demo-planta`).
- Genera el **QR de la URL publicada** e inclúyelo en la lámina.

## 8. Criterios de aceptación

- [ ] La lámina impresa se reconoce en menos de 2 segundos con buena luz.
- [ ] La planta aparece bien anclada a la lámina, sin temblar, y a escala correcta.
- [ ] Las 4 animaciones se reproducen en el orden del flujo.
- [ ] El toque en la estación 3 resuelve el reto y el toque en otra da retroalimentación.
- [ ] La música, la voz y los efectos están sincronizados, y la música baja cuando habla la voz.
- [ ] Funciona en Android y en iPhone desde el navegador, sin instalar nada.
- [ ] Carga en menos de 10 segundos con 4G.
- [ ] La experiencia completa dura unos 2 minutos.

## 9. Forma de trabajo

1. Empieza confirmando que encuentras las rutas y que el MCP de Blender responde.
2. Avanza por fases (Blender, audio, lámina y programación) y muéstrame una vista previa al terminar cada una.
3. Pregúntame antes de tomar decisiones grandes de diseño o de cambiar el alcance.
4. Usa git en el proyecto nuevo y haz commits al cerrar cada fase.
