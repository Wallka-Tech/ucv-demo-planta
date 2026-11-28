# Fase 2: audio de la demo "Planta UCV"

Todo el audio está en `src/assets/ucv-planta/audio/` (MP3 de 128 kbps, unos 0.9 MB en total).

| Archivo | Duración | Cómo se hizo | Cuándo suena |
|---|---|---|---|
| `musica-loop.mp3` | 30.0 s, loop | Sintetizada por código: 128 BPM, 16 compases, Do maj7, Sol, La m y Fa maj7 | Toda la experiencia |
| `ambiente-fabrica.mp3` | 8.0 s, loop | Zumbido de motores, roce de la cinta, servos (periodo de 2 s) y clics de rodillos | Desde `produciendo` |
| `sfx-aparecer.mp3` | 1.5 s | Barrido, cinco campanas (una por estación) y destello final | Con `aparecer` |
| `sfx-alerta.mp3` | 1.1 s | Dos tonos que se repiten, suaves | Al iniciar `atasco` |
| `sfx-acierto.mp3` | 1.6 s | Arpegio de Do mayor y destello | Al tocar la estación 3 |
| `sfx-error.mp3` | 0.6 s | Dos notas que bajan | Al tocar otra estación |
| `voz-01.mp3` a `voz-04.mp3` | 6.4 / 7.8 / 7.1 / 7.5 s | **Voz final** generada en ElevenLabs, normalizada a −16 LUFS (pico −1.5 dB) | Según el guion |

Para volver a generar todo: `python tools/audio/sintetizar_audio.py` y
`powershell -ExecutionPolicy Bypass -File tools/audio/voces_provisionales.ps1`
(este último sobrescribe las voces finales con las provisionales: no usarlo salvo para pruebas).

## Golpes de sonido sincronizados con la animación

Las animaciones van a 30 fps y los efectos se armaron sobre esos fotogramas:

| Momento | Fotograma | Segundo | Sonido |
|---|---|---|---|
| Pico del rebote de la plataforma | 18 | 0.60 | Fin del barrido de `sfx-aparecer` |
| Aparece cada estación | 14, 18, 22, 26, 30 | 0.47 a 0.93 | Una campana por estación |
| Se enciende el filete del borde | 30 | 1.00 | Destello de `sfx-aparecer` |
| Luz de la estación 3 vuelve a verde | 15 de `solucion` | 0.50 | Destello de `sfx-acierto` |

Además, el paso a `atasco` espera al siguiente pulso de la música (0.469 s) para que el cambio caiga a tiempo.

## Mezcla

| Capa | Volumen |
|---|---|
| Música | 55 % |
| Música mientras habla la voz | 25 % de lo anterior (baja en 0.25 s, sube en 0.6 s) |
| Ambiente | 30 %. En `atasco` baja la velocidad al 80 % (suena "trabado") y vuelve al 100 % en `solucion` |
| Efectos | 90 % |
| Voz | 100 % |

## Línea de tiempo (medida con las voces provisionales)

| Segundo | Estado | Qué pasa |
|---|---|---|
| 0.0 | aparecer | `reality.imagefound`. Clip `aparecer`, `sfx-aparecer` y la música entra en 1 s |
| 1.5 | produciendo | Clip `loop_linea` y entra el ambiente |
| 1.6 | | `voz-01` (la música baja al 25 %) |
| 8.2 | | Termina `voz-01` |
| 9.4 a 9.9 | atasco | 1.2 s después de la voz, en el siguiente pulso. Clip `atasco` (fundido de 0.5 s), `sfx-alerta`, texto "Toca la estación que frena la línea" |
| +0.9 | | `voz-02`. Las estaciones ya se pueden tocar |
| toque | | Estación equivocada: `sfx-error`, sacudida y "Casi. Mira dónde se acumulan las cajas" |
| toque | solucion | Estación 3: corta `voz-02` si sigue sonando, clip `solucion`, `sfx-acierto` |
| +0.5 | | Panel flotante: "Línea al 100 %" |
| +0.7 | | `voz-03` |
| +2.0 | | Clip `loop_linea_2brazos` (la planta sigue con el segundo brazo) |
| fin `voz-03` + 1.0 | cierre | `voz-04` y tarjeta final (logo, proyectos@xrventures.pe, botón "Repetir") |

Con las voces provisionales y un toque rápido, el recorrido dura unos **38 s** hasta la tarjeta final.
Con voz humana (más pausada) y el tiempo que el directivo tarda en encontrar la estación, se acerca al
minuto. Los 2 minutos del brief se completan con la tarjeta final, mientras la planta sigue funcionando
y la música continúa.

## Guion para grabar la voz final

Graba cada bloque en un archivo aparte, con el mismo nombre, y reemplaza los provisionales.
Recomendado: mono, 44.1 kHz, sin música de fondo, con 0.1 s de silencio al inicio y al final.

| Archivo | Texto | Duración objetivo |
|---|---|---|
| `voz-01.mp3` | Bienvenido a una planta de producción. Esto es realidad aumentada, directamente en tu navegador. | 6 a 8 s |
| `voz-02.mp3` | Algo anda mal. Las cajas se están acumulando. ¿Puedes encontrar el cuello de botella? Toca la estación que está frenando la línea. | 9 a 11 s |
| `voz-03.mp3` | ¡Exacto! La estación de ensamblaje era el cuello de botella. Con un segundo brazo, la línea vuelve a fluir. | 7 a 9 s |
| `voz-04.mp3` | Así aprenderán los estudiantes de Ingeniería Industrial de UCV Virtual. XR Ventures, tecnología que se vive. | 7 a 9 s |

La línea de tiempo se ajusta sola a la duración de cada voz: el siguiente paso espera a que termine.

## Notas para la Fase 4

- Los loops MP3 traen un pequeño silencio del codificador (1105 muestras). `tools/preview/flujo.html`
  muestra cómo fijar `loopStart` y `loopEnd` con Web Audio para que el loop no tenga hueco.
- En iPhone el audio solo arranca después de un toque. La pantalla inicial necesita un botón
  ("Empezar") que desbloquee el `AudioContext` antes de apuntar a la lámina.
- Con `reality.imagelost` se suspende el `AudioContext` y se pausa el clip. Con `reality.imagefound` se retoman.
