// Image targets de la demo: todos los .json de image-targets/ (los genera 8th Wall Studio).
// Hoy es uno solo: "lamina-planta-ucv-1536", la lámina de src/assets/ucv-planta/.
const TARGETS_UCV = require.context('../image-targets', false, /\.json$/)

const onxrloaded = () => {
  XR8.XrController.configure({
    imageTargetData: TARGETS_UCV.keys().map(k => TARGETS_UCV(k)),
  })
  XR8.addCameraPipelineModule(LandingPage.pipelineModule())
}
window.XR8 ? onxrloaded() : window.addEventListener('xrloaded', onxrloaded)
