# Fase 3: lámina de escaneo (image target)

## Archivos

| Archivo | Para qué |
|---|---|
| `src/assets/ucv-planta/lamina-planta-ucv.png` | Lámina 3:4 en alta resolución (2400 × 3200 px) |
| `src/assets/ucv-planta/lamina-planta-ucv-1536.png` | La misma a 1536 × 2048 px. **Esta es la que se sube a 8th Wall Studio** |
| `src/assets/ucv-planta/lamina-planta-ucv.pdf` | Hoja A4 para imprimir: la lámina (200 × 266.7 mm) y debajo la franja con el QR |
| `src/assets/ucv-planta/lamina-planta-arte.png` | Render cenital de Blender con fondo transparente, la base de la lámina |
| `tools/lamina/lamina.html` | Diseño de la lámina (HTML/CSS con Sora e Inter) |
| `tools/lamina/lamina-a4.html` | Hoja A4 |
| `tools/lamina/exportar.ps1` | Exporta PNG y PDF con Edge headless |

Para volver a exportar: `powershell -ExecutionPolicy Bypass -File tools/lamina/exportar.ps1`.

## Decisiones

- **El QR queda fuera del target.** Va en la franja inferior de la hoja A4, no dentro de la lámina 3:4.
  Así, cuando cambie la URL publicada, solo se reimprime la hoja: el target subido a 8th Wall sigue igual.
  El QR ya está en el PDF y apunta a https://wallka-tech.github.io/ucv-demo-planta/. Si cambia la URL:
  `python tools/lamina/generar_qr.py NUEVA_URL` y vuelve a exportar.
- **Fondo con marcas técnicas al azar** (cruces, cotas, etiquetas como `t=4.2s` o `WIP`, rutas de flujo).
  Usa una semilla fija, así que siempre sale igual, y no repite patrones. Da al reconocimiento esquinas y
  contraste en toda la hoja, sin fondos planos grandes.
- **Anotaciones sobre el piso de la planta** ("ZONA A", "PASILLO", cotas). El piso del render era una zona
  oscura grande. Sobre la cinta y las máquinas las anotaciones son más escasas y sin texto, para no ensuciar.
- **Pines numerados del 1 al 5** sobre las máquinas y una leyenda neutra. No revela cuál es el cuello de botella.

## Cargarla en 8th Wall Studio

1. Pestaña **Targets**, botón **+**, sube `lamina-planta-ucv-1536.png`.
2. Tipo: plano (flat), sin recorte. El nombre puede ser cualquiera: el flujo usa el del image target
   del que cuelga la planta. Hoy se llama `lamina-planta-ucv-1536`.
3. Revisa la calificación de calidad que muestra Studio. Si sale baja, avísame y subo el contraste del fondo.
4. Studio genera `image-targets/ucv-planta.json` y sus imágenes. Luego se agrega a `imageTargetData` en `src/app.js` (Fase 4).

## Datos para anclar la planta (Fase 4)

- La planta está **centrada** en la lámina (desfase vertical menor a 0.1 %).
- En el render cenital, 1 m del modelo mide 2123 px de los 2400 px de ancho de la lámina.
  Por lo tanto, **escala del modelo = 0.885 × ancho del target**. Con escala 0.885, la plataforma (1.006 m)
  cubre el 89 % del ancho de la lámina y coincide con el dibujo impreso.
- El modelo se exporta con +Y arriba, así que la planta se para sobre la lámina sin rotarla. Si la lámina
  se pone vertical en una pared, se rota 90° en X en 8th Wall.

## Impresión

- Papel **mate**: el brillo crea reflejos que cortan el reconocimiento.
- Tamaño real, sin "ajustar a la página", sin márgenes de la impresora si es posible.
- Los colores de marca son muy vivos y en CMYK se apagan un poco. Pide una prueba de color.
