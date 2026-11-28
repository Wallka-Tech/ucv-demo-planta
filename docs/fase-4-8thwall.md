# Fase 4: programación en 8th Wall

## Qué se agregó

| Archivo | Qué hace |
|---|---|
| `src/.expanse.json` | Space nuevo **"UCV Planta"** (space inicial): cámara AR, luces, image target `ucv-planta` con la planta como hija y la entidad "Flujo UCV" con el componente |
| `src/ucv-planta/flujo.ts` | Componente `UCV Planta Flujo` (`ecs.registerComponent` con `stateMachine`, mismo estilo que los ejemplos) |
| `src/ucv-planta/audio.ts` | Mezcla con Web Audio: loops sin hueco, ducking de la música al 25 % con la voz y un reloj que se congela con `imagelost` |
| `src/ucv-planta/interfaz.ts` | Interfaz HTML con la marca: inicio, guía para apuntar, mensajes, silencio y tarjeta final |
| `src/assets/ucv-planta/ui/` | Sora, Inter y el logo de XR Ventures |
| `src/app.js` | Carga solo `ucv-planta.json` en `imageTargetData`, en cuanto el archivo exista |
| `config/webpack.config.js` | No publica el `.blend`, los renders ni las láminas de impresión |
| `src/index.html` | Título y descripción en español, `theme-color` Noche |

## Celular (AR) y computadora (3D)

| Dispositivo | Experiencia |
|---|---|
| Celular o tablet | Realidad aumentada: la planta sale de la lámina impresa (usa la cámara) |
| Computadora | Experiencia 3D en pantalla, **sin webcam**: la planta aparece al pulsar Empezar, se gira con el mouse, se acerca con la rueda y se hace clic en las estaciones. La pantalla de inicio muestra un QR para abrirla en el celular en AR |

- La detección está en `src/ucv-planta/dispositivo.ts` (agente de usuario y pantalla táctil).
- Para probar: `?modo=3d` fuerza la versión de computadora y `?modo=ra` fuerza la de AR.
- En computadora no se muestra la landing de 8th Wall. En celulares solo aparece si el navegador no
  es compatible con AR, y está en español y con la marca.
- En PC la planta se saca del image target (que oculta su contenido si no ve la lámina), se para con
  +Y arriba y la cámara usa `OrbitControls` (distancia de 0.45 a 2.2 m, inclinación de 15° a 80°).
- Zoom con la rueda del mouse: el `OrbitControls` de 8th Wall solo hace zoom con el pellizco de dos dedos,
  así que la rueda se traduce a ese gesto (`gesture-move` con `spreadChange`). Una muesca mueve unos 7 cm.
- Un toque o clic solo cuenta si el puntero casi no se movió: arrastrar para girar no activa estaciones.

## Máquina de estados

| Estado | Entra con | Qué pasa |
|---|---|---|
| `inicio` | Al cargar | Pantalla con el botón **Empezar**. El toque desbloquea el audio (obligatorio en iPhone) |
| `esperando` | Empezar o Repetir | Marco guía y "Apunta tu celular a la lámina". La planta está oculta |
| `aparecer` | `reality.imagefound` de `ucv-planta` | Clip `aparecer`, `sfx-aparecer`, entra la música y a los 1.6 s `voz-01` |
| `produciendo` | 1.5 s después | Clip `loop_linea`, ambiente de fábrica, panel "Producción en marcha" |
| `atasco` | Fin de `voz-01` + 1.2 s, al siguiente pulso | Clip `atasco` (fundido de 0.6 s), `sfx-alerta`, `voz-02`, panel "Atasco en la línea", las estaciones se pueden tocar |
| `solucion` | Toque en `estacion_3_ensamblaje` | Clip `solucion`, `sfx-acierto`, panel "Línea al 100 %", `voz-03`, luego `loop_linea_2brazos` |
| `cierre` | Fin de `voz-03` + 1 s | `voz-04` y tarjeta final con logo, proyectos@xrventures.pe y **Repetir** |

- **Toque equivocado:** `sfx-error`, sacudida de esa estación y "Casi. Mira dónde se acumulan las cajas".
- **Detección del toque:** raycast de three.js contra el GLB. Si se toca una pieza de una estación, cuenta esa estación.
  Si se toca el piso cerca de una estación (a menos de 7.5 cm del modelo en X), también cuenta: los dedos no son precisos.
- **`reality.imagelost`:** pausa el clip y el audio (todo lo programado se congela) y muestra "Vuelve a apuntar a la lámina".
  Con `reality.imagefound` se retoma donde iba.
- **Silencio:** botón arriba a la derecha, siempre visible después de Empezar.
- **Escala:** la planta mide `0.885 × scaledWidth` del target, así coincide con el dibujo impreso (ver `docs/fase-3-lamina.md`).

## Probado en local (sin la lámina)

Con `npm run serve` y el navegador en modo celular, simulando los eventos del target desde la consola:

```js
const w = ecs.application.getWorld()
const cam = w.three.activeCamera
const p = new cam.position.constructor(); cam.getWorldPosition(p)
const d = new cam.position.constructor(); cam.getWorldDirection(d)
const q = new cam.quaternion.constructor(); cam.getWorldQuaternion(q)
const pos = p.clone().add(d.multiplyScalar(1.3))
const datos = {name: 'ucv-planta', type: 'PLANAR', position: {x: pos.x, y: pos.y, z: pos.z},
  rotation: {x: q.x, y: q.y, z: q.z, w: q.w}, scale: 1, scaledWidth: 0.75, scaledHeight: 1}
w.events.dispatch(w.events.globalId, 'reality.imagefound', datos)   // encontrar
w.events.dispatch(w.events.globalId, 'reality.imagelost', {name: 'ucv-planta'})  // perder
```

Verificado: inicio, guía, aparecer, panel con textos, atasco, toque equivocado, toque correcto, solución,
pausa y reanudación por imagelost/imagefound, tarjeta final y Repetir. Sin errores en consola.

**No verificado todavía:** reconocimiento real de la lámina, anclaje y escala sobre el papel, audio en
iPhone y Android, y tiempo de carga con 4G. Requiere el target subido y celulares reales.

## Limpieza del proyecto base

Se quitaron los spaces, componentes, assets e image targets de ejemplo de 8th Wall (cartas, BMO Bites,
Magic Photos, Toggle SLAM y el selector de spaces). La escena solo tiene el space "UCV Planta" y la
publicación pesa 17 MB (14 MB son el runtime de 8th Wall, que el navegador carga por partes).

## Reloj del flujo

Los tiempos los lleva un reloj propio que avanza con cada fotograma y se detiene con `imagelost`. No depende
del audio: si el navegador no deja sonar (por ejemplo, sin un toque real), la experiencia sigue en silencio
con los mismos tiempos, usando la duración de cada voz.

## Peso de lo que carga la demo

| Recurso | Peso |
|---|---|
| `planta-ucv.glb` | 1.5 MB |
| Audio (10 archivos) | 0.9 MB |
| Fuentes y logo | 0.1 MB |
| `bundle.js` | 0.3 MB |

Unos 2.8 MB propios, más el motor de 8th Wall, que se descarga desde su CDN. Queda muy por debajo de 15 MB.

## Pendiente

1. ~~Subir la lámina a 8th Wall Studio.~~ Hecho: target `lamina-planta-ucv-1536` (imagen completa, sin recorte).
2. Probar con la lámina impresa en un Android y un iPhone (ajustar escala o altura si hiciera falta).
3. ~~Publicar en GitHub Pages y generar el QR.~~ Hecho: https://wallka-tech.github.io/ucv-demo-planta/
   (repositorio público `Wallka-Tech/ucv-demo-planta`). Cada push a `main` vuelve a publicar.
