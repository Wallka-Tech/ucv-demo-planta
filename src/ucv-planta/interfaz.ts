// Interfaz HTML sobre la cámara: pantalla de inicio, guía para apuntar, mensajes,
// botón de silencio y tarjeta final. Marca XR Ventures (Sora, Inter, colores de marca).
// Botones de al menos 44 px. Textos en español, tuteando.

const RUTA = {
  sora600: require('../assets/ucv-planta/ui/sora-600.woff2'),
  sora700: require('../assets/ucv-planta/ui/sora-700.woff2'),
  inter400: require('../assets/ucv-planta/ui/inter-400.woff2'),
  inter600: require('../assets/ucv-planta/ui/inter-600.woff2'),
  logo: require('../assets/ucv-planta/ui/logo-xrventures.png'),
  qr: require('../assets/ucv-planta/ui/qr.png'),
} as Record<string, string>

const CSS = `
@font-face { font-family: 'Sora'; font-weight: 600; src: url(${RUTA.sora600}) format('woff2'); font-display: swap; }
@font-face { font-family: 'Sora'; font-weight: 700; src: url(${RUTA.sora700}) format('woff2'); font-display: swap; }
@font-face { font-family: 'Inter'; font-weight: 400; src: url(${RUTA.inter400}) format('woff2'); font-display: swap; }
@font-face { font-family: 'Inter'; font-weight: 600; src: url(${RUTA.inter600}) format('woff2'); font-display: swap; }
#ucv-ui { position: fixed; inset: 0; z-index: 20; pointer-events: none; font-family: Inter, Arial, sans-serif; color: #DAD6F2;
  -webkit-tap-highlight-color: transparent; }
#ucv-ui button, #ucv-ui a { pointer-events: auto; }
#ucv-ui .oculto { display: none !important; }
#ucv-ui .boton { min-height: 48px; min-width: 44px; padding: 0 22px; border: 0; border-radius: 10px; color: #fff; cursor: pointer;
  font: 600 16px Sora, Arial, sans-serif; background: linear-gradient(90deg, #7E23D9, #0476D9);
  box-shadow: 0 6px 20px rgba(126,35,217,.35); }
#ucv-ui .boton:active { filter: brightness(1.08); transform: translateY(1px); }

/* Inicio */
#ucv-inicio { position: absolute; inset: 0; pointer-events: auto; display: flex; flex-direction: column; justify-content: flex-end;
  padding: 32px 24px calc(32px + env(safe-area-inset-bottom)); box-sizing: border-box;
  background: radial-gradient(60% 50% at 100% 0%, rgba(126,35,217,.55), transparent 70%),
              radial-gradient(60% 50% at 0% 100%, rgba(4,118,217,.5), transparent 70%), #05040B; }
#ucv-inicio img { position: absolute; top: calc(28px + env(safe-area-inset-top)); left: 24px; height: 30px; }
#ucv-inicio .eyebrow { font: 600 12px Sora, Arial; letter-spacing: .22em; text-transform: uppercase; color: #B98CFF; }
#ucv-inicio h1 { margin: 10px 0 12px; font: 700 34px/1.08 Sora, Arial; letter-spacing: -.01em; color: #F7F6FC; }
#ucv-inicio h1 span { background: linear-gradient(90deg, #FF6BEB, #B98CFF 50%, #6FB4FF); -webkit-background-clip: text;
  background-clip: text; color: transparent; }
#ucv-inicio p { margin: 0 0 28px; font: 400 16px/1.55 Inter, Arial; max-width: 34ch; }
#ucv-inicio .boton { width: 100%; height: 52px; font-size: 17px; }
#ucv-inicio .nota { margin-top: 14px; font: 400 13px Inter, Arial; color: #8E89AD; text-align: center; }
#ucv-inicio .ra { display: flex; align-items: center; gap: 14px; margin-top: 18px; padding: 12px; border-radius: 14px;
  background: rgba(14,12,28,.8); border: 1px solid #2A2548; }
#ucv-inicio .ra img { position: static; width: 84px; height: 84px; border-radius: 8px; background: #fff; padding: 4px; box-sizing: border-box; }
#ucv-inicio .ra span { font: 400 13px/1.45 Inter, Arial; color: #DAD6F2; }
#ucv-inicio .ra b { display: block; font: 600 14px Sora, Arial; color: #F7F6FC; margin-bottom: 2px; }
#ucv-inicio.pc { justify-content: center; align-items: flex-start; padding-left: max(24px, 8vw); }
#ucv-inicio.pc .contenido { max-width: 440px; }
#ucv-inicio.pc .boton { width: auto; min-width: 220px; }
#ucv-inicio.pc .nota { text-align: left; }
#ucv-inicio .filete { position: absolute; left: 0; right: 0; bottom: 0; height: 5px;
  background: linear-gradient(90deg, #FF22E3, #7E23D9 50%, #0476D9); }

/* Guía para apuntar */
#ucv-guia { position: absolute; inset: 0; display: grid; place-items: center; }
#ucv-guia .marco { width: min(62vw, 300px); aspect-ratio: 3 / 4; position: relative; animation: ucv-respira 2.4s ease-in-out infinite; }
#ucv-guia .marco i { position: absolute; width: 34px; height: 34px; border: 4px solid #F7F6FC; opacity: .9; }
#ucv-guia .marco i:nth-child(1) { top: 0; left: 0; border-right: 0; border-bottom: 0; border-top-left-radius: 14px; }
#ucv-guia .marco i:nth-child(2) { top: 0; right: 0; border-left: 0; border-bottom: 0; border-top-right-radius: 14px; }
#ucv-guia .marco i:nth-child(3) { bottom: 0; left: 0; border-right: 0; border-top: 0; border-bottom-left-radius: 14px; }
#ucv-guia .marco i:nth-child(4) { bottom: 0; right: 0; border-left: 0; border-top: 0; border-bottom-right-radius: 14px; }
@keyframes ucv-respira { 50% { transform: scale(1.04); } }
@media (prefers-reduced-motion: reduce) { #ucv-guia .marco { animation: none; } }

/* Mensaje inferior */
#ucv-mensaje { position: absolute; left: 50%; bottom: calc(28px + env(safe-area-inset-bottom)); transform: translateX(-50%); width: max-content;
  max-width: calc(100vw - 40px); box-sizing: border-box; padding: 12px 18px; border-radius: 14px; text-align: center;
  font: 600 16px/1.35 Sora, Arial; color: #F7F6FC; background: rgba(14,12,28,.86); border: 1px solid #2A2548;
  box-shadow: 0 8px 24px rgba(0,0,0,.35); transition: opacity .25s; }
#ucv-mensaje.alerta { border-color: #FF6B81; }
#ucv-mensaje.ok { border-color: #3DDC97; }

/* Silencio */
#ucv-silencio { position: absolute; top: calc(14px + env(safe-area-inset-top)); right: 14px; width: 48px; height: 48px;
  border-radius: 12px; border: 1px solid #2A2548; background: rgba(14,12,28,.8); display: grid; place-items: center; cursor: pointer; }
#ucv-silencio svg { width: 24px; height: 24px; stroke: #F7F6FC; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

/* Tarjeta final */
#ucv-final { position: absolute; left: 16px; right: 16px; bottom: calc(16px + env(safe-area-inset-bottom)); pointer-events: auto;
  max-width: 440px; margin: 0 auto; padding: 22px; box-sizing: border-box; border-radius: 20px; background: rgba(14,12,28,.94);
  border: 1px solid #2A2548; box-shadow: 0 12px 40px rgba(0,0,0,.45); overflow: hidden; animation: ucv-sube .45s ease-out; }
#ucv-final::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 4px;
  background: linear-gradient(90deg, #FF22E3, #7E23D9 50%, #0476D9); }
#ucv-final img { height: 26px; display: block; }
#ucv-final h2 { margin: 16px 0 4px; font: 700 21px/1.2 Sora, Arial; color: #F7F6FC; }
#ucv-final p { margin: 0 0 16px; font: 400 15px/1.5 Inter, Arial; }
#ucv-final a { color: #B98CFF; font-weight: 600; text-decoration: none; }
#ucv-final .boton { width: 100%; }
@keyframes ucv-sube { from { transform: translateY(24px); opacity: 0; } }
`

const ICONO_SONIDO = '<svg viewBox="0 0 24 24"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>'
const ICONO_MUDO = '<svg viewBox="0 0 24 24"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m22 9-6 6M16 9l6 6"/></svg>'

const HTML = `
<div id="ucv-inicio">
  <img src="${RUTA.logo}" alt="XR Ventures">
  <div class="contenido">
  <div class="eyebrow">UCV Virtual · Ingeniería Industrial</div>
  <h1>Planta de producción<br><span>Balance de línea</span></h1>
  <p id="ucv-intro">Apunta tu celular a la lámina impresa y mira cómo la planta cobra vida. Sube el volumen.</p>
  <button class="boton" id="ucv-empezar">Empezar</button>
  <div class="nota" id="ucv-nota">Realidad aumentada en tu navegador, sin instalar apps.</div>
  <div class="ra oculto" id="ucv-ra"><img src="${RUTA.qr}" alt="Código QR de la experiencia">
    <span><b>¿Tienes la lámina impresa?</b>Escanea este código con tu celular y verás la planta sobre el papel, en realidad aumentada.</span></div>
  </div>
  <div class="filete"></div>
</div>
<div id="ucv-guia" class="oculto"><div class="marco"><i></i><i></i><i></i><i></i></div></div>
<div id="ucv-mensaje" class="oculto"></div>
<button id="ucv-silencio" class="oculto" aria-label="Silenciar">${ICONO_SONIDO}</button>
<div id="ucv-final" class="oculto">
  <img src="${RUTA.logo}" alt="XR Ventures">
  <h2>Así aprenderán tus estudiantes</h2>
  <p>XR Ventures, tecnología que se vive.<br>Escríbenos: <a href="mailto:proyectos@xrventures.pe">proyectos@xrventures.pe</a></p>
  <button class="boton" id="ucv-repetir">Repetir</button>
</div>`

let raiz: HTMLDivElement | null = null
const $ = (id: string) => document.getElementById(id) as HTMLElement

function montar() {
  if (raiz) return
  const estilo = document.createElement('style')
  estilo.textContent = CSS
  document.head.appendChild(estilo)
  raiz = document.createElement('div')
  raiz.id = 'ucv-ui'
  raiz.innerHTML = HTML
  document.body.appendChild(raiz)
}

const mostrar = (id: string, si: boolean) => $(id).classList.toggle('oculto', !si)

let pc = false

export const interfaz = {
  montar,

  alEmpezar(fn: () => void) { $('ucv-empezar').onclick = fn },
  alRepetir(fn: () => void) { $('ucv-repetir').onclick = fn },
  alSilenciar(fn: () => boolean) {
    $('ucv-silencio').onclick = () => {
      const mudo = fn()
      $('ucv-silencio').innerHTML = mudo ? ICONO_MUDO : ICONO_SONIDO
      $('ucv-silencio').setAttribute('aria-label', mudo ? 'Activar sonido' : 'Silenciar')
    }
  },

  /** Textos para computadora: experiencia 3D con el mouse, y QR para verla en RA con el celular. */
  modoPC() {
    pc = true
    $('ucv-inicio').classList.add('pc')
    $('ucv-intro').textContent = 'Explora la planta en 3D: gírala con el mouse, acércate con la rueda y haz clic en las estaciones. Sube el volumen.'
    $('ucv-nota').textContent = 'Funciona en tu navegador, sin instalar nada.'
    mostrar('ucv-ra', true)
  },

  /** "Toca" en celular, "Haz clic en" en computadora. */
  toca(resto: string) { return (pc ? 'Haz clic en ' : 'Toca ') + resto },

  inicio(si: boolean) { mostrar('ucv-inicio', si); mostrar('ucv-silencio', !si) },
  guia(si: boolean) { mostrar('ucv-guia', si) },
  final(si: boolean) { mostrar('ucv-final', si) },

  /** Texto inferior. tono: '' normal, 'alerta' borde rojo, 'ok' borde verde. Vacío lo oculta. */
  mensaje(texto: string, tono: '' | 'alerta' | 'ok' = '') {
    const m = $('ucv-mensaje')
    m.textContent = texto
    m.className = texto ? tono : 'oculto'
  },
}
