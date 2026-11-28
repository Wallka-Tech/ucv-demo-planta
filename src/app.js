// Image targets de la demo: todos los .json de image-targets/ (los genera 8th Wall Studio).
// Hoy es uno solo: "lamina-planta-ucv-1536", la lámina de src/assets/ucv-planta/.
const TARGETS_UCV = require.context('../image-targets', false, /\.json$/)
const {esPC} = require('./ucv-planta/dispositivo')

const onxrloaded = () => {
  XR8.XrController.configure({
    imageTargetData: TARGETS_UCV.keys().map(k => TARGETS_UCV(k)),
  })
  // En computadoras la demo corre en 3D (sin webcam): no se muestra la pantalla de "escanea con tu celular"
  if (esPC) return
  // En celulares la landing solo aparece si el navegador no es compatible con AR (marca y en español)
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
