// Flujo de la demo "Planta UCV" (Ingeniería Industrial, balance de línea).
//
// inicio -> esperando -> aparecer -> produciendo -> atasco -> solucion -> cierre -> (Repetir) -> aparecer
//
// - La planta es un GLB con los clips: aparecer, loop_linea, atasco, solucion, loop_linea_2brazos.
// - Los tiempos los marca el reloj de audio (audio.despues), que se congela con reality.imagelost.
// - El toque se detecta con un raycast de three.js contra el GLB y se busca el nodo "estacion_N_*".
// Línea de tiempo y mezcla: docs/fase-2-audio.md

import * as ecs from '@8thwall/ecs'
import {audio} from './audio'
import {interfaz} from './interfaz'
import {esPC} from './dispositivo'

// En el render cenital de la lámina, 1 m del modelo = 0.885 del ancho del target (docs/fase-3-lamina.md)
const ESCALA_SOBRE_ANCHO = 0.885
const ESTACION_CORRECTA = 3
const X_ESTACIONES = [-0.34, -0.17, 0, 0.17, 0.34]

const COLORES_PANEL = {azul: '#6FB4FF', rojo: '#FF6B81', verde: '#3DDC97', violeta: '#B98CFF'}

ecs.registerComponent({
  name: 'UCV Planta Flujo',
  schema: {
    // @required
    planta: ecs.eid,
    // Opcional: si queda vacío se usa el image target del que cuelga la planta
    imageTargetName: ecs.string,
  },
  schemaDefaults: {
    imageTargetName: '',
  },
  stateMachine: ({world, eid, schemaAttribute, defineState, defineStateGroup}) => {
    const {planta, imageTargetName} = schemaAttribute.get(eid)
    // Nombre del target: el del image target padre de la planta (así no se rompe si se renombra en Studio)
    const nombreTarget = () => {
      const padre = world.getParent(planta)
      const deEscena = padre && ecs.ImageTarget.has(world, padre) ? ecs.ImageTarget.get(world, padre).name : ''
      return deEscena || imageTargetName
    }
    const THREE = (window as any).THREE

    // ---------------------------------------------------------------- estado compartido
    let estado = 'inicio'
    let targetVisible = false
    let pausado = false
    let raizModelo: any = null      // nodo "planta_ucv" del GLB
    let panel: {ctx: CanvasRenderingContext2D, tex: any} | null = null
    let sacudida: {obj: any, x0: number, t0: number} | null = null
    let modo3DListo = false

    const tEmpezar = ecs.defineTrigger()
    const tEncontrada = ecs.defineTrigger()
    const tProduciendo = ecs.defineTrigger()
    const tAtasco = ecs.defineTrigger()
    const tSolucion = ecs.defineTrigger()
    const tCierre = ecs.defineTrigger()
    const tRepetir = ecs.defineTrigger()

    // Dispara un trigger solo si seguimos en el estado esperado (las voces terminan "tarde")
    const siEstado = (e: string, t: ReturnType<typeof ecs.defineTrigger>) => () => { if (estado === e) t.trigger() }

    // ---------------------------------------------------------------- modelo
    const clip = (nombre: string, loop: boolean, fundido: number) => {
      ecs.GltfModel.mutate(world, planta, (c) => {
        c.animationClip = nombre
        c.loop = loop
        c.paused = false
        c.crossFadeDuration = fundido
      })
    }

    const objetoPlanta = () => world.three.entityToObject.get(planta)

    const prepararModelo = () => {
      if (raizModelo) return true
      const obj = objetoPlanta()
      const raiz = obj && obj.getObjectByName('planta_ucv')
      if (!raiz) return false
      raizModelo = raiz
      crearPanel()
      return true
    }

    // Texto del panel flotante: un plano con CanvasTexture sobre "panel_flotante"
    const crearPanel = () => {
      const nodo = raizModelo.getObjectByName('panel_flotante')
      if (!nodo || !THREE) return
      const lienzo = document.createElement('canvas')
      lienzo.width = 1024
      lienzo.height = 256
      const tex = new THREE.CanvasTexture(lienzo)
      if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace
      const mat = new THREE.MeshBasicMaterial({map: tex, transparent: true, toneMapped: false, depthWrite: false})
      const plano = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.1), mat)
      // El panel está en el plano XZ local del nodo (glTF, +Y arriba): se acuesta el plano
      plano.rotation.x = -Math.PI / 2
      plano.position.y = 0.0045
      plano.name = 'panel_texto'
      nodo.add(plano)
      world.three.notifyChanged(plano)
      panel = {ctx: lienzo.getContext('2d'), tex}
      textoPanel('', 'azul')
    }

    const textoPanel = (texto: string, color: keyof typeof COLORES_PANEL) => {
      if (!panel) return
      const c = panel.ctx
      c.clearRect(0, 0, 1024, 256)
      if (texto) {
        c.fillStyle = COLORES_PANEL[color]
        c.beginPath()
        c.arc(96, 128, 22, 0, Math.PI * 2)
        c.fill()
        c.fillStyle = '#F7F6FC'
        c.font = '700 92px Sora, Arial, sans-serif'
        c.textBaseline = 'middle'
        c.fillText(texto, 150, 132, 840)
      }
      panel.tex.needsUpdate = true
    }

    // ---------------------------------------------------------------- modo PC (3D sin webcam)
    // La planta se para sobre el piso virtual (+Y arriba, 1 m de ancho) y la cámara orbita a su alrededor.
    const prepararModo3D = () => {
      if (modo3DListo) return
      modo3DListo = true
      // El image target oculta a sus hijos mientras no ve la lámina: en PC la planta cuelga de "Flujo UCV"
      world.setParent(planta, eid)
      // OrbitControls arranca mirando desde +X: se gira la planta 90° en Y para que se vea de frente
      world.setQuaternion(planta, 0, Math.SQRT1_2, 0, Math.SQRT1_2)
      world.setPosition(planta, 0, 0, 0)
      world.setScale(planta, 1, 1, 1)
      const cam = world.camera.getActiveEid()
      world.setPosition(cam, 0, 0.75, 1.05)
      ecs.OrbitControls.set(world, cam, {
        focusEntity: planta,
        distanceMin: 0.45,
        distanceMax: 2.2,
        pitchAngleMin: 15,
        pitchAngleMax: 80,
      })
      if (THREE) world.three.scene.background = new THREE.Color('#05040B')
      targetVisible = true
      // OrbitControls de 8th Wall solo hace zoom con el pellizco de dos dedos: la rueda del mouse se
      // traduce a ese mismo gesto, así se respetan los límites de distancia y la inercia del control.
      window.addEventListener('wheel', alGirarRueda, {passive: false})
    }

    const alGirarRueda = (ev: WheelEvent) => {
      if (estado === 'inicio' || (ev.target as HTMLElement)?.closest?.('#ucv-final')) return
      ev.preventDefault()
      const lineas = ev.deltaMode === 1 ? 33 : ev.deltaMode === 2 ? 400 : 1  // Firefox mide en líneas
      const delta = Math.max(-300, Math.min(300, ev.deltaY * lineas))
      // spreadChange positivo aleja la cámara; una muesca de rueda (100) mueve unos 7 cm
      world.events.dispatch(world.events.globalId, ecs.input.GESTURE_MOVE, {
        touchCount: 2, spreadChange: delta * 0.00008, positionChange: {x: 0, y: 0},
      } as any)
    }

    // ---------------------------------------------------------------- toque en estaciones
    const raycaster = THREE ? new THREE.Raycaster() : null

    const estacionDe = (obj: any): number => {
      for (let o = obj; o; o = o.parent) {
        const m = /^estacion_(\d)/.exec(o.name || '')
        if (m) return Number(m[1])
      }
      return 0
    }

    const elegirEstacion = (clientX: number, clientY: number): {n: number, obj: any} | null => {
      if (!raycaster || !prepararModelo()) return null
      const ndc = new THREE.Vector2((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1)
      raycaster.setFromCamera(ndc, world.three.activeCamera)
      const hits = raycaster.intersectObject(raizModelo, true)
      if (!hits.length) return null
      // 1) el nodo tocado pertenece a una estación
      let n = estacionDe(hits[0].object)
      // 2) si no, se toma la estación más cercana en X (toques generosos con el dedo)
      if (!n) {
        const p = raizModelo.worldToLocal(hits[0].point.clone())
        const i = X_ESTACIONES.reduce((best, x, k) => (Math.abs(x - p.x) < Math.abs(X_ESTACIONES[best] - p.x) ? k : best), 0)
        if (Math.abs(X_ESTACIONES[i] - p.x) < 0.075 && p.z > -0.2 && p.z < 0.12) n = i + 1
      }
      if (!n) return null
      return {n, obj: raizModelo.children.find((c: any) => c.name.startsWith(`estacion_${n}_`))}
    }

    // Un toque o clic cuenta solo si el dedo o el mouse casi no se movió (si no, era un arrastre para girar)
    let inicioToque: {x: number, y: number, t: number} | null = null
    const alPresionar = (ev: PointerEvent) => { inicioToque = {x: ev.clientX, y: ev.clientY, t: performance.now()} }
    const alTocar = (ev: PointerEvent) => {
      const ini = inicioToque
      inicioToque = null
      if (!ini || Math.hypot(ev.clientX - ini.x, ev.clientY - ini.y) > 10 || performance.now() - ini.t > 600) return
      if (estado !== 'atasco' || pausado) return
      if ((ev.target as HTMLElement)?.closest?.('button, a')) return
      const tocada = elegirEstacion(ev.clientX, ev.clientY)
      if (!tocada) return
      if (tocada.n === ESTACION_CORRECTA) {
        tSolucion.trigger()
      } else {
        audio.efecto('sfx-error')
        interfaz.mensaje('Casi. Mira dónde se acumulan las cajas', 'alerta')
        if (tocada.obj) sacudida = {obj: tocada.obj, x0: sacudida?.obj === tocada.obj ? sacudida.x0 : tocada.obj.position.x, t0: performance.now()}
      }
    }
    window.addEventListener('pointerdown', alPresionar, true)
    window.addEventListener('pointerup', alTocar, true)

    const animarSacudida = () => {
      if (!sacudida) return
      const t = (performance.now() - sacudida.t0) / 1000
      const {obj, x0} = sacudida
      if (t > 0.45) {
        obj.position.x = x0
        sacudida = null
      } else {
        obj.position.x = x0 + 0.008 * Math.sin(t * 55) * (1 - t / 0.45)
      }
      world.three.notifyChanged(obj)
    }

    // ---------------------------------------------------------------- interfaz
    interfaz.montar()
    if (esPC) interfaz.modoPC()
    interfaz.alEmpezar(() => {
      audio.desbloquear()   // dentro del toque: necesario en iPhone
      if (esPC) prepararModo3D()
      tEmpezar.trigger()
    })
    interfaz.alRepetir(() => tRepetir.trigger())
    interfaz.alSilenciar(() => audio.alternarSilencio())

    // ---------------------------------------------------------------- estados
    defineState('inicio')
      .initial()
      .onEnter(() => {
        estado = 'inicio'
        ecs.Hidden.set(world, planta)
        interfaz.inicio(true)
      })
      .onExit(() => interfaz.inicio(false))
      .onTrigger(tEmpezar, 'esperando')

    defineState('esperando')
      .onEnter(() => {
        estado = 'esperando'
        ecs.Hidden.set(world, planta)
        if (!esPC) {
          interfaz.guia(true)
          interfaz.mensaje('Apunta tu celular a la lámina')
        }
      })
      .onTick(() => {
        if (targetVisible) tEncontrada.trigger()
      })
      .onExit(() => interfaz.guia(false))
      .onTrigger(tEncontrada, 'aparecer')

    defineState('aparecer')
      .onEnter(() => {
        estado = 'aparecer'
        audio.reiniciar()
        prepararModelo()
        ecs.Hidden.remove(world, planta)
        interfaz.mensaje('')
        interfaz.final(false)
        textoPanel('', 'azul')
        clip('aparecer', false, 0)
        audio.desbloquear().then(() => {
          audio.efecto('sfx-aparecer')
          audio.iniciarMusica()
          audio.despues(1.5, siEstado('aparecer', tProduciendo))
          audio.despues(1.6, () => audio.hablar('voz-01', () => {
            // 1.2 s de pausa tras la voz y luego al siguiente pulso de la música
            audio.despues(1.2, () => audio.despues(audio.hastaPulso(), siEstado('produciendo', tAtasco)))
          }))
        })
      })
      .onTrigger(tProduciendo, 'produciendo')

    defineState('produciendo')
      .onEnter(() => {
        estado = 'produciendo'
        clip('loop_linea', true, 0.3)
        audio.iniciarAmbiente()
        textoPanel('Producción en marcha', 'azul')
      })
      .onTrigger(tAtasco, 'atasco')

    defineState('atasco')
      .onEnter(() => {
        estado = 'atasco'
        clip('atasco', true, 0.6)
        audio.efecto('sfx-alerta')
        audio.velocidadAmbiente(0.8)
        textoPanel('Atasco en la línea', 'rojo')
        interfaz.mensaje(interfaz.toca('la estación que frena la línea'), 'alerta')
        audio.despues(0.9, () => { if (estado === 'atasco') audio.hablar('voz-02') })
      })
      .onTrigger(tSolucion, 'solucion')

    defineState('solucion')
      .onEnter(() => {
        estado = 'solucion'
        audio.callar()
        clip('solucion', false, 0.2)
        audio.efecto('sfx-acierto')
        audio.velocidadAmbiente(1)
        interfaz.mensaje('¡Exacto! Ese era el cuello de botella', 'ok')
        audio.despues(0.5, () => textoPanel('Línea al 100 %', 'verde'))
        audio.despues(0.7, () => audio.hablar('voz-03', () => audio.despues(1.0, siEstado('solucion', tCierre))))
        audio.despues(2.0, () => { if (estado === 'solucion' || estado === 'cierre') clip('loop_linea_2brazos', true, 0.3) })
      })
      .onTrigger(tCierre, 'cierre')

    defineState('cierre')
      .onEnter(() => {
        estado = 'cierre'
        interfaz.mensaje('')
        audio.hablar('voz-04')
        audio.despues(1.2, () => { if (estado === 'cierre') interfaz.final(true) })
      })
      .onExit(() => interfaz.final(false))
      .onTrigger(tRepetir, 'reinicio')

    // Vuelve a 'aparecer' pasando por un clip vacío para que el GLB reinicie la animación
    defineState('reinicio')
      .onEnter(() => {
        estado = 'reinicio'
        audio.reiniciar()
        clip('', false, 0)
      })
      .wait(150, 'esperando')

    // ---------------------------------------------------------------- en todos los estados
    defineStateGroup()
      .onTick(() => {
        audio.tick()
        animarSacudida()
        if (!raizModelo) prepararModelo()
      })
      .listen(world.events.globalId, 'reality.imagefound', (e) => {
        const d = e.data as any
        if (d.name !== nombreTarget()) return
        targetVisible = true
        // Escala para que la planta coincida con el dibujo impreso
        if (d.scaledWidth) {
          const s = ESCALA_SOBRE_ANCHO * d.scaledWidth
          world.setScale(planta, s, s, s)
        }
        if (pausado) {
          pausado = false
          audio.reanudar()
          ecs.GltfModel.mutate(world, planta, (c) => { c.paused = false })
          if (estado === 'atasco') interfaz.mensaje(interfaz.toca('la estación que frena la línea'), 'alerta')
          else if (estado !== 'esperando') interfaz.mensaje('')
        }
      })
      .listen(world.events.globalId, 'reality.imagelost', (e) => {
        const d = e.data as any
        if (d.name !== nombreTarget()) return
        targetVisible = false
        if (['aparecer', 'produciendo', 'atasco', 'solucion', 'cierre'].includes(estado)) {
          pausado = true
          audio.pausar()
          ecs.GltfModel.mutate(world, planta, (c) => { c.paused = true })
          interfaz.mensaje('Vuelve a apuntar a la lámina')
        }
      })
  },
})
