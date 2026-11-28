const TARGETS_UCV = require.context('../image-targets', false, /^\.\/ucv-planta\.json$/)

const onxrloaded = () => {
  XR8.XrController.configure({
    imageTargetData: [
      require('../image-targets/20_Element_Fire.json'),
      require('../image-targets/22_Element_Air.json'),
      require('../image-targets/23_Element_Water.json'),
      require('../image-targets/25_Element_Earth.json'),
      require('../image-targets/bmo-bites.json'),
      require('../image-targets/toggle-slam.json'),
      require('../image-targets/waves.json'),
      // Lámina de la demo UCV. Se agrega sola cuando exista image-targets/ucv-planta.json
      // (lo genera 8th Wall Studio al subir el target con el nombre "ucv-planta").
      ...TARGETS_UCV.keys().map(k => TARGETS_UCV(k)),
    ],
  })
  XR8.addCameraPipelineModule(LandingPage.pipelineModule())
}
window.XR8 ? onxrloaded() : window.addEventListener('xrloaded', onxrloaded)

