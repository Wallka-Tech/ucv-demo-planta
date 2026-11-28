// Mezcla de audio de la demo "Planta UCV" con Web Audio.
// - Música y ambiente en loop sin hueco (se corrige el retardo del codificador MP3).
// - La música baja al 25 % mientras habla la voz y sube en las pausas.
// - Un reloj propio (no depende del AudioContext): al pausar (imagelost) se detiene todo,
//   incluidas las acciones programadas con `despues`. Si el navegador no deja sonar el
//   audio, la experiencia sigue igual, en silencio, con los mismos tiempos.
// Valores de mezcla: docs/fase-2-audio.md

const ARCHIVOS = {
  'musica-loop': require('../assets/ucv-planta/audio/musica-loop.mp3'),
  'ambiente-fabrica': require('../assets/ucv-planta/audio/ambiente-fabrica.mp3'),
  'sfx-aparecer': require('../assets/ucv-planta/audio/sfx-aparecer.mp3'),
  'sfx-alerta': require('../assets/ucv-planta/audio/sfx-alerta.mp3'),
  'sfx-acierto': require('../assets/ucv-planta/audio/sfx-acierto.mp3'),
  'sfx-error': require('../assets/ucv-planta/audio/sfx-error.mp3'),
  'voz-01': require('../assets/ucv-planta/audio/voz-01.mp3'),
  'voz-02': require('../assets/ucv-planta/audio/voz-02.mp3'),
  'voz-03': require('../assets/ucv-planta/audio/voz-03.mp3'),
  'voz-04': require('../assets/ucv-planta/audio/voz-04.mp3'),
} as Record<string, string>

export type NombreAudio = keyof typeof ARCHIVOS

const MEZCLA = {musica: 0.55, duck: 0.25, ambiente: 0.3, sfx: 0.9, voz: 1.0, bajar: 0.25, subir: 0.6}
const BPM = 128
const PULSO = 60 / BPM
const LAME_RETARDO = 1105  // muestras de silencio que agrega LAME al inicio

type Programada = {t: number, fn: () => void}

class MezclaAudio {
  private ctx: AudioContext | null = null
  private master: GainNode
  private gMusica: GainNode
  private gAmbiente: GainNode
  private buffers: Record<string, AudioBuffer> = {}
  private carga: Promise<void> | null = null
  private musica: AudioBufferSourceNode | null = null
  private ambiente: AudioBufferSourceNode | null = null
  private voz: AudioBufferSourceNode | null = null
  private cola: Programada[] = []
  private inicioMusica = 0
  private reloj = 0
  private ultimo = 0
  private enPausa = false
  silenciado = false

  /** Crea el AudioContext. Llamar dentro de un toque del usuario (iPhone lo exige). */
  desbloquear() {
    if (!this.ctx) {
      const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext
      this.ctx = new Ctx()
      this.master = this.ctx.createGain()
      this.master.connect(this.ctx.destination)
      this.gMusica = this.ctx.createGain()
      this.gMusica.gain.value = 0
      this.gMusica.connect(this.master)
      this.gAmbiente = this.ctx.createGain()
      this.gAmbiente.gain.value = 0
      this.gAmbiente.connect(this.master)
    }
    this.ctx.resume()
    if (!this.carga) this.carga = this.cargar()
    return this.carga
  }

  private async cargar() {
    // Un archivo que falle no detiene la experiencia: solo no suena
    await Promise.all(Object.entries(ARCHIVOS).map(async ([nombre, ruta]) => {
      try {
        const r = await fetch(ruta)
        const datos = await r.arrayBuffer()
        this.buffers[nombre] = await new Promise<AudioBuffer>((ok, mal) => this.ctx.decodeAudioData(datos, ok, mal))
      } catch (e) {
        console.warn('[ucv-planta] no se pudo cargar el audio', nombre, e)
      }
    }))
  }

  /** Segundos del reloj del flujo (se detiene con pausar()). */
  get ahora() { return this.reloj }

  private get sonando() { return !!this.ctx && this.ctx.state === 'running' }

  private loop(nombre: string, segundos: number, destino: GainNode) {
    if (!this.ctx || !this.buffers[nombre]) return null
    const s = this.ctx.createBufferSource()
    s.buffer = this.buffers[nombre]
    s.loop = true
    // Si el navegador no recortó el retardo del MP3, el buffer dura un poco más de lo esperado
    const extra = s.buffer.duration - segundos
    s.loopStart = extra > 0.01 ? LAME_RETARDO / s.buffer.sampleRate : 0
    s.loopEnd = s.loopStart + segundos
    s.connect(destino)
    s.start(0, s.loopStart)
    return s
  }

  private rampa(g: GainNode, valor: number, seg: number) {
    if (!this.ctx || !g) return
    const t = this.ctx.currentTime
    g.gain.cancelScheduledValues(t)
    g.gain.setValueAtTime(g.gain.value, t)
    g.gain.linearRampToValueAtTime(valor, t + seg)
  }

  iniciarMusica() {
    if (!this.musica) {
      this.musica = this.loop('musica-loop', 30, this.gMusica)
      this.inicioMusica = this.reloj
    }
    this.rampa(this.gMusica, this.voz ? MEZCLA.musica * MEZCLA.duck : MEZCLA.musica, 1.0)
  }

  iniciarAmbiente() {
    if (!this.ambiente) this.ambiente = this.loop('ambiente-fabrica', 8, this.gAmbiente)
    this.velocidadAmbiente(1)
    this.rampa(this.gAmbiente, MEZCLA.ambiente, 0.8)
  }

  /** 1 = normal; 0.8 = la línea suena "trabada" durante el atasco */
  velocidadAmbiente(v: number) {
    if (this.ambiente) this.ambiente.playbackRate.setTargetAtTime(v, this.ctx.currentTime, 0.35)
  }

  efecto(nombre: NombreAudio) {
    if (!this.ctx || !this.buffers[nombre]) return
    const s = this.ctx.createBufferSource()
    s.buffer = this.buffers[nombre]
    const g = this.ctx.createGain()
    g.gain.value = MEZCLA.sfx
    s.connect(g).connect(this.master)
    s.start()
  }

  /** Reproduce una voz con ducking de la música. `alTerminar` no se llama si la voz se corta. */
  hablar(nombre: NombreAudio, alTerminar?: () => void) {
    this.callar()
    if (!this.sonando || !this.buffers[nombre]) {
      // Sin audio: se respeta la duración de la voz para que el flujo siga a tiempo
      const dur = this.buffers[nombre]?.duration ?? 6
      if (alTerminar) this.despues(dur, alTerminar)
      return
    }
    const s = this.ctx.createBufferSource()
    s.buffer = this.buffers[nombre]
    const g = this.ctx.createGain()
    g.gain.value = MEZCLA.voz
    s.connect(g).connect(this.master)
    this.rampa(this.gMusica, MEZCLA.musica * MEZCLA.duck, MEZCLA.bajar)
    s.onended = () => {
      if (this.voz !== s) return
      this.voz = null
      this.rampa(this.gMusica, MEZCLA.musica, MEZCLA.subir)
      if (alTerminar) alTerminar()
    }
    this.voz = s
    s.start()
  }

  callar() {
    if (!this.voz) return
    const v = this.voz
    this.voz = null
    v.onended = null
    v.stop()
    this.rampa(this.gMusica, MEZCLA.musica, MEZCLA.subir)
  }

  get hablando() { return this.voz !== null }

  /** Programa una acción en el reloj de audio (se congela al pausar). */
  despues(seg: number, fn: () => void) {
    this.cola.push({t: this.ahora + seg, fn})
  }

  /** Segundos hasta el siguiente pulso de la música, para que los cambios caigan a tiempo. */
  hastaPulso() {
    if (!this.musica) return 0
    const e = this.ahora - this.inicioMusica
    return Math.ceil(e / PULSO) * PULSO - e
  }

  cancelarProgramadas() { this.cola = [] }

  /** Llamar en cada fotograma. */
  tick() {
    const n = performance.now()
    if (this.ultimo && !this.enPausa) this.reloj += Math.min(0.5, (n - this.ultimo) / 1000)  // saltos mayores (pestaña en segundo plano) no cuentan
    this.ultimo = n
    // Si el sistema suspendió el audio (llamada, otra app), se intenta retomar
    if (this.ctx && this.ctx.state === 'suspended' && !this.enPausa) this.ctx.resume()
    const t = this.reloj
    const listas = this.cola.filter(p => p.t <= t)
    if (!listas.length) return
    this.cola = this.cola.filter(p => p.t > t)
    listas.forEach(p => p.fn())
  }

  pausar() { this.enPausa = true; if (this.ctx) this.ctx.suspend() }
  reanudar() { this.enPausa = false; if (this.ctx) this.ctx.resume() }

  alternarSilencio() {
    this.silenciado = !this.silenciado
    if (this.master) this.master.gain.value = this.silenciado ? 0 : 1
    return this.silenciado
  }

  /** Para "Repetir": corta voz y programadas, deja la música sonando. */
  reiniciar() {
    this.callar()
    this.cancelarProgramadas()
  }
}

export const audio = new MezclaAudio()
