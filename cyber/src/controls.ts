import { tune, silence, signal } from './radio'
import * as T from 'three'
import { camera, renderer, resize, shared } from './render'
import { limits, V, pi } from './blocks'
import { toggle } from './sound'

const locations: [string, number, number, number, number, number][] = [
  ['Tide Market', 0.24, 1.72, 0, 0, 0.113],
  ['Halo Junction', -16, 1.85, -34.27, -pi / 2, 0.14],
  ['The Spillway', 34, 1.7, -6, 0, 0.13],
  ['Cloud Pier', 1.5, 45, -29, 0.41, 0.083],
]
const el = (id: string) => document.getElementById(id)!
const hud = document.querySelector('main')!,
  view = renderer.domElement
const icon = (d: string) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  d +
  '"/></svg>'
const muted = 'M11 4 5.6 9H2v6h3.6L11 20zM16 10l5 5m-5 0 5-5'
const sound = 'M11 4 5.6 9H2v6h3.6L11 20zM15 9q3 3 0 6m3-9q6 6 0 12'
const right = 'M4 12h16m-7-7 7 7-7 7'
const icons: Record<string, string> = {
  audio: muted,
  settings: 'M3 7h4m4 0h10M3 17h10m4 0h4 M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  full: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  prev: 'M20 12H4m7 7-7-7 7-7',
  next: right,
  up: right,
  down: right,
  close: 'M6 6l12 12M6 18 18 6',
  look: 'M5 9a7 7 0 1 1 14 0v6a7 7 0 1 1-14 0zM12 6v4',
  weather: 'M6 15a4.5 4.5 0 0 1-.3-9 6.5 6.5 0 0 1 12 1 4 4 0 0 1 .5 8M9 14l-2 5m7-5-3 7m7-3-1 2',
  guide: 'M2 6h20v13H2zM5 10h.3m3 0h.3m3 0h.3m3 0h.3m3 0h.3M6 13h.3m3 0h.3m3 0h.3m3 0h.3M8 16h8',
}
let current = 0,
  yaw = 0,
  pitch = 0,
  dawn = 0
const keys = new Set<string>(),
  velocity = new V()
function panel(id = '') {
  const show = !!id && (el('panel').hidden || el(id).hidden)
  el('panel').hidden = !show
  el('preferences').hidden = id !== 'preferences'
  el('instructions').hidden = id !== 'instructions'
  el('settings').classList.toggle('active', id === 'preferences' && show)
}
function travel(index: number, transition = true) {
  silence()
  current = (index + locations.length) % locations.length
  const [name, x, y, z, a, b] = locations[current]
  if (transition)
    view.animate(
      [
        { opacity: 0.15, filter: 'blur(9px)' },
        { opacity: 1, filter: 'blur(0px)' },
      ],
      { duration: 520 },
    )
  document.querySelector('h1')!.textContent = name
  el('num').textContent = '0' + (current + 1)
  Array.from(el('tracks').children).forEach((e, i) => e.classList.toggle('active', current === i))
  camera.position.set(x, y, z)
  yaw = a
  pitch = b
  velocity.setScalar(0)
  panel()
}
function hide() {
  silence()
  panel()
  hud.classList.toggle('off')
}
function save() {
  const a = document.createElement('a')
  a.href = view.toDataURL('image/png')
  a.download = 'Amaya - ' + locations[current][0] + '.png'
  a.click()
  view.animate([{ opacity: 0.48 }, { opacity: 1 }], 260)
}
function options(group: string, fn: (i: number) => void) {
  const list = el(group).querySelectorAll('button')
  list.forEach(
    (b, i) =>
      (b.onclick = () => {
        list.forEach((button) => button.classList.toggle('active', button === b))
        fn(i)
      }),
  )
}
let move = 0,
  strafe = 0
export function controls() {
  for (const [id, path] of Object.entries(icons)) {
    const node = el(id)
    node.insertAdjacentHTML('afterbegin', icon(path))
    if (node.ariaLabel) node.title = node.ariaLabel
  }
  locations.forEach(([name], i) => {
    const b = document.createElement('button')
    b.ariaLabel = b.title = name
    b.onclick = () => travel(i)
    el('tracks').appendChild(b)
  })
  el('prev').onclick = () => travel(current - 1)
  el('next').onclick = () => travel(current + 1)
  el('broadcast').onclick = () => {
    panel()
    tune(current)
  }
  el('reset').onclick = () => travel(current)
  el('settings').onclick = () => panel('preferences')
  el('guide').onclick = () => panel('instructions')
  el('close').onclick = () => panel()
  el('audio').onclick = async () => {
    const on = await toggle()
    const n = el('audio')
    n.classList.toggle('active', on)
    n.innerHTML = icon(on ? sound : muted)
    n.title = n.ariaLabel = on ? 'Mute sound' : 'Enable sound'
  }
  if (!document.fullscreenEnabled) el('full').hidden = true
  el('full').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
  document.onfullscreenchange = () => {
    const n = el('full')
    n.innerHTML = icon(document.fullscreenElement ? 'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4' : icons.full)
    n.ariaLabel = n.title = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen'
  }
  el('photo').onclick = save
  el('rain').oninput = (e) => {
    const value = (e.target as HTMLInputElement).value
    shared.uRain.value = +value / 100
    document.querySelector('output')!.textContent = value + '%'
    el('weather').style.opacity = +value > 0 ? '1' : '.3'
  }
  options('quality', (i) => resize(i))
  options('light', (i) => {
    dawn = i
  })
  window.onresize = () => resize()
  window.onkeydown = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
    const k = e.key.toLowerCase()
    if (k === 'escape') {
      silence()
      panel()
      hud.classList.remove('off')
    }
    if (e.target instanceof HTMLInputElement && k.startsWith('arrow')) return
    if (k === 'h') hide()
    if (k === 'f') tune(current)
    if (k === 'r') travel(current)
    if (k === 'p') save()
    if (k === 'arrowleft' || k === 'arrowright') travel(current + (k === 'arrowright' ? 1 : -1))
    keys.add(k)
  }
  window.onkeyup = (e) => keys.delete(e.key.toLowerCase())
  window.onblur = () => {
    keys.clear()
    move = strafe = 0
  }
  for (const [id, key] of [
    ['up', 'e'],
    ['down', 'q'],
  ]) {
    const b = el(id)
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId)
      keys.add(key)
    }
    b.onlostpointercapture = () => keys.delete(key)
  }
  const stick = el('stick')
  let drag = -1,
    joy = -1,
    x = 0,
    y = 0,
    jx = 0,
    jy = 0,
    tap = 0,
    moved = false
  view.onpointerdown = (e) => {
    panel()
    view.setPointerCapture(e.pointerId)
    moved = false
    if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.46) {
      joy = e.pointerId
      jx = e.clientX
      jy = e.clientY
      stick.style.cssText = 'display:block;left:' + jx + 'px;top:' + jy + 'px'
    } else {
      drag = e.pointerId
      x = e.clientX
      y = e.clientY
    }
  }
  view.onpointermove = (e) => {
    if (e.buttons === 0 && e.pointerType === 'mouse') {
      view.style.cursor = signal(e.clientX, e.clientY) >= 0 ? 'pointer' : 'grab'
      return
    }
    if (e.pointerId === drag) {
      moved = true
      const s = e.pointerType === 'touch' ? 0.005 : 0.0035
      yaw -= (e.clientX - x) * s
      pitch = T.MathUtils.clamp(pitch - (e.clientY - y) * s, -1.46, 1.46)
      x = e.clientX
      y = e.clientY
    } else if (e.pointerId === joy) {
      moved = true
      strafe = T.MathUtils.clamp((e.clientX - jx) / 44, -1, 1)
      move = T.MathUtils.clamp((jy - e.clientY) / 44, -1, 1)
      stick.style.setProperty('--x', strafe * 29 + 'px')
      stick.style.setProperty('--y', -move * 29 + 'px')
    }
  }
  view.onlostpointercapture = (e) => {
    if (joy === e.pointerId) {
      joy = -1
      move = strafe = 0
      stick.style.display = 'none'
    }
    if (drag === e.pointerId) drag = -1
  }
  view.onpointerup = (e) => {
    if (!moved) {
      if (performance.now() - tap < 320) hide()
      else if (!hud.classList.contains('off')) tune(signal(e.clientX, e.clientY))
      tap = performance.now()
    }
  }
  travel(0, false)
}
const goal = new V(),
  vertical = new V(0, 1, 0)
export function update(dt: number, t: number) {
  const down = (k: string) => +keys.has(k)
  goal.set(strafe + down('d') - down('a'), down('e') - down('q'), down('s') - down('w') - move)
  goal
    .clampLength(0, 1)
    .applyAxisAngle(vertical, yaw)
    .multiplyScalar(down('shift') ? 13 : 4.7)
  velocity.lerp(goal, 1 - Math.exp(-dt * 12))
  const p = camera.position
  for (const axis of ['x', 'z', 'y'] as const) {
    const prev = p[axis]
    p[axis] += velocity[axis] * dt
    if (
      limits.some(
        ([x, X, z, Z, y, Y]) =>
          p.x > x - 0.34 &&
          p.x < X + 0.34 &&
          p.z > z - 0.34 &&
          p.z < Z + 0.34 &&
          p.y > y - 0.12 &&
          p.y < Y + 0.48,
      )
    )
      p[axis] = prev
  }
  p.clamp(new V(-53, 1.48, -72), new V(53, 101, 52))
  camera.rotation.set(pitch + 0.0015 * Math.sin(t * 0.68), yaw + 0.002 * Math.cos(t * 0.41), 0, 'YXZ')
  shared.uDawn.value = T.MathUtils.damp(shared.uDawn.value, dawn, 1.6, dt)
  const minute = (137 + Math.round(216 * shared.uDawn.value) + Math.floor(t / 60)) % 1440
  document.querySelector('time')!.textContent =
    String((minute / 60) | 0).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0')
}
