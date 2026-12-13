import { state } from './state'
let ctx: AudioContext,
  master: GainNode,
  music: GainNode,
  rain: GainNode,
  wind: GainNode,
  traffic: GainNode,
  pan: StereoPannerNode,
  room: StereoPannerNode
let step = 0,
  next = 0
function level(dest: AudioNode, value: number) {
  const gain = ctx.createGain()
  gain.gain.value = value
  gain.connect(dest)
  return gain
}
function noise(dest: AudioNode, hz: number, band: boolean, scale: number) {
  const data = ctx.createBuffer(2, ctx.sampleRate * 6, ctx.sampleRate)
  for (let n = 0; n < 2; n++) {
    const arr = data.getChannelData(n)
    for (let j = 0; j < arr.length; j++) arr[j] = Math.random() * 2 - 1
  }
  const source = ctx.createBufferSource()
  source.buffer = data
  source.loop = true
  const f = ctx.createBiquadFilter()
  f.type = band ? 'bandpass' : 'lowpass'
  f.frequency.value = hz
  f.Q.value = 0.7
  const gain = level(dest, scale)
  source.connect(f)
  f.connect(gain)
  source.start()
  return gain
}
export function enable() {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    master = level(ctx.destination, 0)
    room = ctx.createStereoPanner()
    room.connect(master)
    pan = ctx.createStereoPanner()
    pan.connect(master)
    music = level(pan, 0)
    rain = noise(room, 2200, true, 0)
    wind = noise(room, 390, true, 0)
    traffic = noise(room, 138, false, 0)
    noise(master, 88, false, 0.12)
    setInterval(compose, 95)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  sync()
}
export function sync() {
  if (!ctx) return
  const t = ctx.currentTime
  master.gain.setTargetAtTime(state.audio ? 0.55 : 0, t, 0.075)
  rain.gain.setTargetAtTime([0, 0, 0.12, 0.21][state.weather], t, 0.5)
  wind.gain.setTargetAtTime([0.027, 0.067, 0.069, 0.18][state.weather], t, 0.5)
  music.gain.setTargetAtTime(state.music ? 0.53 : 0, t, 0.1)
}
export function spatial(yaw = 0, x = 0, z = 1) {
  if (!ctx) return
  const t = ctx.currentTime
  pan.pan.setTargetAtTime(Math.sin(yaw + Math.atan2(1.65 - x, 1.75 + z)) * 0.75, t, 0.2)
  room.pan.setTargetAtTime(Math.sin(yaw + Math.atan2(-x, 2.1 + z)) * 0.8, t, 0.2)
  traffic.gain.setTargetAtTime((1.5 - z * 0.25) * (0.104 + Math.sin(t * 0.33) * 0.05), t, 0.25)
}
function tone(
  dest: AudioNode,
  hz: number,
  amp: number,
  time: number,
  len: number,
  type: OscillatorType = 'sine',
  end = hz,
) {
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(hz, time)
  o.frequency.exponentialRampToValueAtTime(end, time + len)
  const g = level(dest, 0)
  g.gain.setValueAtTime(0, time)
  g.gain.linearRampToValueAtTime(amp, time + Math.min(0.034, len * 0.12))
  g.gain.exponentialRampToValueAtTime(0.0001, time + len)
  o.connect(g)
  o.start(time)
  o.stop(time + len)
  o.onended = () => {
    o.disconnect()
    g.disconnect()
  }
}
export function effect(kind = 'tap', n = 0) {
  if (!ctx || !state.audio) return
  const t = ctx.currentTime
  if (kind === 'thunder') {
    for (let i = 0; i < 32; i++)
      tone(
        master,
        40 + Math.random() * 46,
        0.065,
        t + Math.random() * 0.78,
        2 + Math.random() * 3,
        'sine',
        24,
      )
  } else if (kind === 'guitar') {
    const chord = [
      [146.83, 220, 293.66, 369.99, 440],
      [110, 164.81, 220, 277.18, 329.63],
      [98, 146.83, 196, 246.94, 392],
      [82.41, 123.47, 164.81, 196, 329.63],
    ][n]
    chord.forEach((h, i) => {
      tone(master, h, 0.19, t + i * 0.042, 2.8, 'triangle')
      tone(master, h * 2, 0.048, t + i * 0.042, 0.8)
    })
  } else if (kind === 'door') tone(master, 134, 0.24, t, 0.37, 'triangle', 40)
  else if (kind === 'camera') {
    tone(master, 930, 0.14, t, 0.08, 'triangle', 120)
    tone(master, 640, 0.15, t + 0.16, 0.11, 'triangle', 80)
  } else tone(master, kind === 'lamp' ? 800 : 480, 0.09, t, 0.073, 'sine', 148)
}
export function restart() {
  step = 0
  next = 0
}
function compose() {
  if (!state.music || !state.audio) return
  const t = ctx.currentTime
  if (next < t) next = t + 0.02
  const scores = [
    [
      [50, 57, 61, 64],
      [45, 52, 57, 61],
      [47, 54, 57, 62],
      [43, 50, 54, 57],
    ],
    [
      [48, 55, 59, 62],
      [40, 52, 55, 59],
      [45, 52, 55, 60],
      [41, 48, 55, 57],
    ],
    [
      [41, 53, 57, 60],
      [43, 50, 55, 62],
      [40, 47, 55, 59],
      [45, 52, 60, 64],
    ],
  ]
  while (next < t + 0.35) {
    const i = step % 8,
      notes = scores[state.track][Math.floor(step / 8) % 4],
      beat = [0.51, 0.67, 0.39][state.track]
    const hz = (k: number) => 440 * 2 ** ((k - 69) / 12)
    if (!i) notes.forEach((m, j) => tone(music, hz(m), 0.108, next + j * 0.045, beat * 10))
    if (i === 4) tone(music, hz(notes[0] - 12), 0.15, next, beat * 6)
    if ([0, 2, 3, 5, 7].includes(i)) {
      const n = hz(notes[[2, 0, 1, 3, 1, 2, 3, 1][(i + Math.floor(step / 32)) % 8]] + 12)
      tone(music, n, 0.125, next, beat * 4)
      tone(music, n * 2.003, 0.028, next, beat * 2)
    }
    next += beat
    step++
  }
}
