// ¿Celular o computadora?
// - Celular o tablet: realidad aumentada con la cámara sobre la lámina impresa.
// - Computadora: experiencia 3D en pantalla (sin webcam), se gira con el mouse.
// Para probar el modo PC en un celular: agregar ?modo=3d a la URL (y ?modo=ra para forzar AR).

const ua = navigator.userAgent
const esTactilMovil = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)  // iPad con iPadOS
const forzado = new URLSearchParams(location.search).get('modo')

export const esPC = forzado === '3d' ? true : forzado === 'ra' ? false : !esTactilMovil
