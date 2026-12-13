import { camera, shared } from './render'
import { Vector3 } from 'three'
let ctx: AudioContext | undefined, master: GainNode, rain: GainNode, traffic: PannerNode
const direction = new Vector3()
export let playing = false

function setup() {
  const ac = (ctx = new AudioContext())
  master = ac.createGain()
  master.gain.value = 0
  master.connect(ac.destination)
  rain = ac.createGain()
  rain.connect(master)
  const noise = ac.createBuffer(1, ac.sampleRate * 6, ac.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  function place(x: number, y: number, z: number) {
    const p = ac.createPanner()
    p.positionX.value = x
    p.positionY.value = y
    p.positionZ.value = z
    p.refDistance = 3
    p.connect(master)
    return p
  }
  function layer(hz: number, amount: number, dest: AudioNode, type?: OscillatorType, q = 0.4) {
    const amp = ac.createGain()
    amp.gain.value = amount
    amp.connect(dest)
    if (type) {
      const o = ac.createOscillator()
      o.type = type
      o.frequency.value = hz
      o.connect(amp)
      o.start()
    } else {
      const s = ac.createBufferSource()
      s.buffer = noise
      s.loop = true
      const f = ac.createBiquadFilter()
      f.type = 'bandpass'
      f.frequency.value = hz
      f.Q.value = q
      s.connect(f)
      f.connect(amp)
      s.start(0, Math.random() * 4)
    }
    return amp
  }
  layer(900, 0.16, rain)
  layer(6500, 0.043, rain)
  layer(97, 0.27, master)
  layer(55, 0.033, master, 'sine')
  for (const z of [-24, 13, -62]) {
    const fan = place(-5, 3, z),
      sign = place(5, 6, z + 14)
    layer(213, 0.25, fan)
    layer(79, 0.06, fan, 'triangle')
    layer(121, 0.019, sign, 'sawtooth')
    layer(2550, 0.038, sign, undefined, 2)
    const metal = layer(4800, 0.08, place(-5, 3, z + 13), undefined, 5)
    const mod = ac.createOscillator(),
      depth = ac.createGain()
    mod.frequency.value = 17.23
    depth.gain.value = 0.044
    mod.connect(depth)
    depth.connect(metal.gain)
    mod.start()
  }
  traffic = place(-10, 8, 3)
  layer(195, 0.42, traffic)
  layer(132, 0.062, traffic, 'triangle')
}
export async function toggle() {
  if (!ctx) setup()
  await ctx!.resume()
  playing = !playing
  master.gain.setTargetAtTime(playing ? 0.62 : 0, ctx!.currentTime, 0.12)
  return playing
}
export function listen(time: number) {
  if (!ctx || !playing) return
  const p = camera.position,
    d = camera.getWorldDirection(direction),
    l = ctx.listener
  if (l.positionX) {
    l.positionX.value = p.x
    l.positionY.value = p.y
    l.positionZ.value = p.z
    l.forwardX.value = d.x
    l.forwardY.value = d.y
    l.forwardZ.value = d.z
  }
  rain.gain.setTargetAtTime(shared.uRain.value, ctx.currentTime, 0.1)
  traffic.positionX.value = ((time * 7 + 45) % 108) - 54
}
export function stop() {
  ctx?.close()
}

export function chime(index: number) {
  if (!ctx || !playing) return
  const ac = ctx
  for (const [i, note] of [1, 1.5, 1.125].entries()) {
    const o = ac.createOscillator(),
      env = ac.createGain(),
      t = ac.currentTime + i * 0.105
    o.type = 'sine'
    o.frequency.value = (294 + index * 22) * note
    env.gain.setValueAtTime(0.0001, t)
    env.gain.exponentialRampToValueAtTime(0.063, t + 0.018)
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.6)
    o.connect(env)
    env.connect(master)
    o.start(t)
    o.stop(t + 0.61)
  }
}
