// Image targets de la demo: todos los .json de image-targets/ (los genera 8th Wall Studio).
// Hoy es uno solo: "lamina-planta-ucv-1536", la lámina de src/assets/ucv-planta/.
const TARGETS_UCV = require.context('../image-targets', false, /\.json$/)

const onxrloaded = () => {
  XR8.XrController.configure({
    imageTargetData: TARGETS_UCV.keys().map(k => TARGETS_UCV(k)),
  })
  // Pantalla para computadoras (la AR necesita la cámara del celular): marca XR Ventures y en español
  LandingPage.configure({
    mediaSrc: require('./assets/ucv-planta/ui/portada.jpg'),
    mediaAlt: 'Planta de producción en miniatura sobre la lámina, en realidad aumentada',
    logoSrc: require('./assets/ucv-planta/ui/logo-xrventures.png'),
    logoAlt: 'XR Ventures',
    promptPrefix: 'Escanea con tu celular o visita',
    promptSuffix: 'para ver la planta en realidad aumentada',
    backgroundColor: '#05040B',
    textColor: '#F7F6FC',
    font: "'Sora', 'Inter', Arial, sans-serif",
  })
  XR8.addCameraPipelineModule(LandingPage.pipelineModule())
}
window.XR8 ? onxrloaded() : window.addEventListener('xrloaded', onxrloaded)
