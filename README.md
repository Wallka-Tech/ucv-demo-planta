# Planta de producción · UCV Virtual

Demo de realidad aumentada **100 % web** de XR Ventures para UCV Virtual (Ingeniería Industrial, balance de línea).
Apuntas el celular a una lámina impresa y sale una planta de producción en miniatura. Se forma un cuello de botella
y hay que tocar la estación que frena la línea.

**Demo publicada:** https://wallka-tech.github.io/ucv-demo-planta/

Hecho con 8th Wall (`@8thwall/ecs`), a partir del ejemplo "Studio: Image Targets".

## Uso

```bash
npm ci
npm run serve   # desarrollo en local
npm run build   # genera dist/
```

Al hacer push a `main`, `.github/workflows/deploy.yml` publica `dist/` en GitHub Pages.

## Estructura

| Ruta | Contenido |
|---|---|
| `src/.expanse.json` | Escena de 8th Wall Studio: space "UCV Planta" |
| `src/ucv-planta/` | Componente del flujo, mezcla de audio e interfaz |
| `src/assets/ucv-planta/` | GLB, audio, fuentes, renders y láminas (Git LFS) |
| `image-targets/` | Archivos del target `lamina-planta-ucv-1536` generados por 8th Wall Studio |
| `tools/` | Scripts de audio, lámina y visores de prueba |
| `docs/` | Documentación de cada fase |

## Documentación

- [Fase 2: audio](docs/fase-2-audio.md)
- [Fase 3: lámina de escaneo](docs/fase-3-lamina.md)
- [Fase 4: programación en 8th Wall](docs/fase-4-8thwall.md)

Basado en el ejemplo de 8th Wall con licencia MIT (ver `LICENSE`).
