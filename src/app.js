// Image target de la demo: la lámina "ucv-planta".
// Se carga en cuanto exista image-targets/ucv-planta.json (lo genera 8th Wall Studio
// al subir src/assets/ucv-planta/lamina-planta-ucv-1536.png con ese nombre).
const TARGETS_UCV = require.context('../image-targets', false, /^\.\/ucv-planta\.json$/)

const onxrloaded = () => {
  XR8.XrController.configure({
    imageTargetData: TARGETS_UCV.keys().map(k => TARGETS_UCV(k)),
  })
  XR8.addCameraPipelineModule(LandingPage.pipelineModule())
}
window.XR8 ? onxrloaded() : window.addEventListener('xrloaded', onxrloaded)
