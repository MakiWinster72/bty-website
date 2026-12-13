import './style.css'
import {
  $,
  byId,
  clamp,
  clock,
  ease,
  mix,
  objects,
  period,
  presets,
  reduced,
  save,
  state,
  tracks,
  weather,
} from './state'
import { ico } from './icons'
import {
  asset,
  dimensions,
  draw,
  floor,
  lens,
  plan,
  point,
  preload,
  setupPlate,
  focus,
  aperture,
} from './scenery'
import * as audio from './audio'
import type { create } from './walk'

const app = $('#app'),
  panel = $('#panels'),
  scene = $('#scene'),
  plate = $('#plate'),
  spots = $('#objects'),
  hint = $('#hint')
const icon = (name: string, size = 20) => ico(name, size)
const btn = (label: string, action: string, ic = '', cls = '') =>
  `<button class="${cls}" data-do="${action}">${ic ? icon(ic, 17) : ''}${label}</button>`
const tool = (ic: string, action: string, label: string, cls = '') =>
  `<button class="tool ${cls}" data-do="${action}" aria-label="${label}" title="${label}">${icon(ic)}</button>`
const slider = (key: string, value: number, min = 0, max = 100) =>
  `<input aria-label="${key}" type="range" min="${min}" max="${max}" value="${value}" data-input="${key}">`
const pad = (n: number) => String(n + 1).padStart(2, '0')
const escapeHTML = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
document
  .querySelectorAll<HTMLElement>('[data-i]')
  .forEach((el) => (el.outerHTML = icon(el.dataset.i!, el.dataset.i === 'ChevronDown' ? 14 : 20)))
let viewer: ReturnType<typeof create> | undefined,
  loading = false,
  walking = false,
  hidden = false,
  active = '',
  detail = '',
  generation = 0,
  sceneReady = false
let current = { x: 0, y: 0, scale: 1 },
  target = { ...current },
  origin = { ...current },
  start = 0,
  length = 1
let driftX = 0,
  driftY = 0,
  lastX = 0,
  lastY = 0,
  manualZoom = 1,
  modeTimer = 0
let keys = new Set<string>(),
  joyX = 0,
  joyY = 0,
  hoverId = '',
  lastToast = 0
const small = () => innerWidth < 700
const two = () => state.mode === 2
const mode2D = () => two() && !walking
const skyIcons = ['Sun', 'Cloud', 'CloudRain', 'CloudLightning']
function toast(msg: string) {
  const el = $('#toast')
  el.textContent = msg
  el.classList.add('shown')
  clearTimeout(lastToast)
  lastToast = window.setTimeout(() => el.classList.remove('shown'), 2600)
}
function hudClock() {
  const now = period(),
    t = clock()
  $('time').textContent = t
  $('#period').textContent = now
  $('#weather').innerHTML = icon(
    state.weather
      ? skyIcons[state.weather]
      : now === 'Midnight'
        ? 'Moon'
        : now === 'Blue hour'
          ? 'CloudMoon'
          : now === 'Sunrise'
            ? 'Sunrise'
            : now === 'Golden hour'
              ? 'Sunset'
              : 'Sun',
    21,
  )
  if ($('#envTime')) $('#envTime').textContent = t
  if (active === 'env')
    document
      .querySelectorAll<HTMLElement>('.presets button')
      .forEach((el) => el.classList.toggle('active', el.title === now))
  const slider = $<HTMLInputElement>('[data-input="Time"]')
  if (slider) slider.value = String(Math.floor(state.minute))
}
function hud() {
  hudClock()
  $('#three').classList.toggle('chosen', !two())
  $('#two').classList.toggle('chosen', two())
  $('#marks').classList.toggle('off', !state.marks)
  $('#sound').innerHTML = icon(state.audio ? 'Volume2' : 'VolumeX')
  $('#sound').ariaLabel = state.audio ? 'Mute' : 'Turn sound on'
  $('#sound').dataset.tip = state.audio ? 'Mute' : 'Sound on'
  $('#playing').innerHTML = state.music ? btn(tracks[state.track], 'music', 'Music2', 'glass playing') : ''
  $('#maptools').innerHTML = mode2D()
    ? `<section><h1>Tokyo studio</h1><p>19.36 m² &nbsp; / &nbsp; 1 room</p><div class="glass modes">${btn('Isometric', 'iso', 'Box', !plan ? 'chosen' : '')}${btn('Plan', 'plan', 'Map', plan ? 'chosen' : '')}</div></section><div class="zoom glass">${tool('Plus', 'in', 'Zoom in')}${tool('Minus', 'out', 'Zoom out')}</div>`
    : ''
  app.classList.toggle('map', mode2D())
  app.classList.toggle('cutaway', mode2D() && !plan)
  app.classList.toggle('walking', walking)
  app.classList.toggle('focused', !!detail)
  if (detail || walking || manualZoom > 1.01) {
    hint.innerHTML = btn(
      detail === 'chair'
        ? 'Stand up'
        : detail === 'window'
          ? 'Step back'
          : mode2D()
            ? 'Reset view'
            : 'Room view',
      'home',
      'ArrowLeft',
      'glass back',
    )
  } else if (mode2D())
    hint.innerHTML = `${icon('Move', 17)} Drag to pan<i></i>${icon('ZoomIn', 17)} Scroll to zoom`
  else
    hint.innerHTML = `<span>${icon('Mouse', 17)} Drag to look</span><i></i><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Move</span><i></i><span>${icon('MousePointerClick', 18)} Click to interact</span>`
  const mobile = small()
  if (mobile && !walking && !detail && manualZoom <= 1.01)
    hint.innerHTML = btn(
      mode2D() ? 'Explore' : 'Walk',
      mode2D() ? 'guide' : 'walk',
      mode2D() ? 'Compass' : 'Footprints',
      'glass back',
    )
}
function frame(id = '', duration = 850) {
  const [w, h] = dimensions()
  const map = mode2D()
  let scale = map
    ? Math.min((innerWidth * 0.91) / w, (innerHeight * 0.84) / h)
    : Math.max(innerWidth / w, innerHeight / h)
  if (id) {
    const zoom = id === 'window' ? 2.68 : id === 'bed' ? 1.47 : 1.74
    scale = map
      ? scale * 1.64
      : Math.max(
          scale * (id === 'window' ? 1.68 : 1.21),
          zoom * Math.max(innerWidth / w, innerHeight / h) * Math.min(1, innerWidth / innerHeight),
        )
  }
  scale *= manualZoom
  const [a, b] = id ? point(id) : [!map && innerWidth / innerHeight < 0.82 ? 777 : w / 2, h / 2]
  const left = id && a > w * 0.5
  const centerX = id && active && !small() ? innerWidth / 2 + (left ? 174 : -174) : innerWidth / 2
  const centerY = id && active && small() ? innerHeight * 0.32 : innerHeight / 2
  const x = centerX - a * scale,
    y = centerY - b * scale
  const v = map
    ? { x, y, scale }
    : { x: clamp(x, innerWidth - w * scale, 0), y: clamp(y, innerHeight - h * scale, 0), scale }
  tween(v, duration)
}
function tween(to: typeof current, duration: number) {
  origin = { ...current }
  start = performance.now()
  length = reduced ? 0 : duration
  target = to
  if (!length) current = { ...target }
}
function movePlate() {
  const [w, h] = dimensions()
  const s = current.scale
  const dx = innerWidth - w * s,
    dy = innerHeight - h * s
  const x = mode2D() ? current.x + driftX : clamp(current.x + driftX, dx, 0)
  const y = mode2D() ? current.y + driftY : clamp(current.y + driftY, dy, 0)
  plate.style.transform = `translate3d(${x}px,${y}px,0) scale(${s})`
  for (const o of objects) {
    const [a, b] = point(o.id)
    position(o.id, x + a * s, y + b * s)
  }
}
const spotEls = new Map<string, HTMLElement>()
for (const o of objects) {
  const item = document.createElement('button')
  item.className = 'spot'
  item.dataset.id = o.id
  item.ariaLabel = o.name
  item.innerHTML = `<b></b><span>${icon(o.icon, 15)}${o.name}</span>`
  item.addEventListener('click', () => interact(o.id))
  item.addEventListener('pointerenter', () => (hoverId = o.id))
  item.addEventListener('pointerleave', () => (hoverId = ''))
  spots.append(item)
  spotEls.set(o.id, item)
}
function position(id: string, x: number, y: number, dist = 0) {
  const el = spotEls.get(id)!
  const near = dist && dist < 2.58
  const off =
    (walking && detail === 'chair' && id === 'chair') ||
    x < 10 ||
    y < 12 ||
    x > innerWidth - 10 ||
    y > innerHeight - 12 ||
    dist > 4.5
  const mobileSpot = small() && !two() && !walking && ['guitar', 'camera'].includes(id)
  const visible =
    state.marks === 2 ||
    (!!state.marks && (mobileSpot || byId(id).show || near || mode2D() || hoverId === id))
  el.hidden = !!off || !!active || !!(detail && !walking && detail === id)
  if (el.hidden) return
  el.style.transform = `translate3d(${x}px,${y}px,0)`
  el.classList.toggle('sub', !visible)
  el.classList.toggle('low', y < 102)
  el.style.setProperty('--shift', clamp(x, 86, innerWidth - 86) - x + 'px')
}
function switchMode(mode: number) {
  if (state.mode === mode) {
    home()
    return
  }
  app.classList.add('change')
  keys.clear()
  close(false)
  detail = ''
  generation++
  manualZoom = 1
  floor(false)
  window.clearTimeout(modeTimer)
  modeTimer = window.setTimeout(
    () => {
      state.mode = mode
      save()
      walking = false
      app.classList.remove('real')
      setupPlate()
      frame('', 0)
      current.scale *= 0.92
      current.x += innerWidth * 0.04
      current.y += innerHeight * 0.04
      frame('', 800)
      hud()
      app.classList.remove('change')
    },
    reduced ? 0 : 300,
  )
}
function home() {
  generation++
  detail = ''
  close(false)
  manualZoom = 1
  if (walking) {
    walking = false
    viewer?.reset()
    app.classList.remove('real')
    audio.spatial()
  }
  frame()
  hud()
}
async function enterWalk(id = '') {
  if (walking) {
    if (id) viewer!.visit(id)
    return
  }
  if (loading) return
  const token = ++generation
  loading = true
  app.classList.add('loading')
  try {
    if (!viewer) {
      const [{ create }] = await Promise.all([import('./walk'), preload(['views'])])
      viewer = create()
    }
    if (generation !== token) return
    if (two()) {
      state.mode = 3
      save()
      setupPlate()
      frame('', 0)
    }
    viewer.reset()
    if (id) viewer.visit(id)
    viewer.render(performance.now() / 1000, 0.016, 0, 0)
    walking = true
    app.classList.add('real')
    hud()
  } catch (e) {
    console.warn('WebGL unavailable', e)
    if (id) {
      frame(id)
      toast('Pan to look around')
    } else {
      switchMode(2)
      toast('Using the illustrated room on this device')
    }
  } finally {
    loading = false
    app.classList.remove('loading')
  }
}
function setSound(v: boolean) {
  state.audio = v
  audio.enable()
  audio.sync()
  save()
  hud()
}
function close(reset = true) {
  if (active === 'photo') {
    lens(0, 0.5)
    hidden = false
    app.classList.remove('hidden')
  }
  active = ''
  panel.innerHTML = ''
  app.classList.remove('panel', 'big', 'shoot')
  if (reset && detail && detail !== 'chair' && detail !== 'window' && !walking) {
    detail = ''
    manualZoom = 1
    frame()
  }
  hud()
}
function interact(id: string) {
  if (id === 'camera') {
    open('photo')
    return
  }
  if (id === 'chair' || id === 'window') {
    close(false)
    detail = id
    manualZoom = 1
    if (id === 'chair' || walking) void enterWalk(id)
    else frame(id, 1300)
    hud()
    return
  }
  if (!byId(id)) {
    open(id)
    return
  }
  detail = id
  manualZoom = 1
  open(id)
  if (walking) viewer!.visit(id)
  else frame(id)
}
function open(id: string) {
  if (active === 'photo' && id !== 'photo') close()
  keys.clear()
  if (id === 'photo' && plan) {
    floor(false)
    setupPlate()
    frame('', 0)
  }
  active = id
  app.classList.add('panel')
  app.classList.toggle('big', ['desk', 'guide'].includes(id))
  app.classList.toggle('shoot', id === 'photo')
  renderPanel()
  hud()
}
const titles: Record<string, string> = {
  env: 'Environment',
  guide: 'Room guide',
  desk: 'Studio',
  photo: 'Camera',
  music: 'Now playing',
  journal: 'Notebook',
  bed: 'Rest awhile',
  lamp: 'Paper lamp',
  books: 'Bookshelf',
  curtain: 'Curtains',
  door: 'By the door',
  guitar: 'Acoustic guitar',
}
const books = [
  [
    'In Praise of Shadows',
    'Jun’ichirō Tanizaki',
    '1933',
    'A little book about the beauty of dim rooms, the patina on bowls and the way light settles on paper.',
    'Bought secondhand in Jinbōchō. I tried turning off the overhead light after reading this. Never went back.',
    '#744834',
  ],
  [
    'The Sound of the Mountain',
    'Yasunari Kawabata',
    '1954',
    'A father listens for a sound in the hills above Kamakura as the lives of his children come apart.',
    'A ginkgo leaf is still pressed between pages 78 and 79.',
    '#365454',
  ],
  [
    'Ways of Seeing',
    'John Berger',
    '1972',
    'Seven essays about the ways reproductions, ownership and advertising change how we look at pictures.',
    'A reminder to put the camera down once in a while.',
    '#933d2b',
  ],
  [
    'Night on the Galactic Railroad',
    'Kenji Miyazawa',
    '1934',
    'Two friends board a train running through the stars. The journey is stranger and lonelier with every stop.',
    'The first thing I unpacked when I moved here.',
    '#2b4059',
  ],
]
let desktop = '',
  photoIndex = 0,
  timer = 1500,
  running = false,
  wall = state.wall
const shots = ['room', 'night', 'noon']
function desktopView() {
  const appnames = ['Photos', 'Notes', 'Focus', 'Music'],
    appicons = ['Image', 'FileText', 'Timer', 'Headphones']
  let body = ''
  if (desktop === 'Notes')
    body = `<textarea id="notes" placeholder="Write a note…" aria-label="Desktop notes">${escapeHTML(state.notes)}</textarea><small>Saved on this device</small>`
  if (desktop === 'Photos')
    body = `<img class="preview" src="${asset(shots[photoIndex])}"><div class="row">${tool('ArrowLeft', 'prevshot', 'Previous photo')}${btn('Set wallpaper', 'wall', 'Image')}${tool('ArrowRight', 'nextshot', 'Next photo')}</div>`
  if (desktop === 'Focus')
    body = `<div class="count">${countdown()}</div><div class="buttons">${btn(running ? 'Pause' : 'Start', 'timer', running ? 'Pause' : 'Play', 'primary')}${btn('Reset', 'reset', 'RotateCcw')}</div>`
  if (desktop === 'Music') body = player()
  return `<div class="os" style="background-image:url('${asset(shots[wall])}')"><div class="osbar">${icon('Monitor', 16)} Still OS <span id="osTime">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>${tool('Power', 'close', 'Leave computer')}</div>
 <div class="files">${appnames.map((n, i) => btn(n, 'app-' + n, appicons[i], desktop === n ? 'active' : '')).join('')}</div>
 ${desktop ? `<article><div class="row"><strong>${desktop}</strong>${tool('X', 'app-', 'Close app')}</div>${body}</article>` : ''}</div>`
}
function countdown() {
  return [Math.floor(timer / 60), timer % 60].map((x) => String(x).padStart(2, '0')).join(':')
}
function player() {
  return `<div class="turntable ${state.music ? 'spin' : ''}"><span></span></div>
 <h3>${tracks[state.track]}</h3><p class="center">Stillroom sessions &nbsp; / &nbsp; ${pad(state.track)}</p>
 <div class="transport">${tool('SkipBack', 'prevtrack', 'Previous track')}${tool(state.music ? 'Pause' : 'Play', 'play', state.music ? 'Pause' : 'Play', 'primary')}${tool('SkipForward', 'nexttrack', 'Next track')}</div>`
}
function renderPanel() {
  if (!active) return
  const id = active,
    o = byId(id),
    b = books[state.book]
  let content = ''
  switch (id) {
    case 'desk':
      content = desktopView()
      break
    case 'env':
      content = `<div class="row"><label>Time of day</label><output id="envTime">${clock()}</output></div>${slider('Time', state.minute, 0, 1439)}
 <div class="presets">${presets.map(([s, v], i) => tool(['Sunrise', 'Sun', 'Sunset', 'CloudMoon', 'Moon'][i], 'time-' + v, s, period() === s ? 'active' : '')).join('')}</div>
 <div class="row cycle"><span>Day cycle</span><div class="options">${[0, 1, 60, 600].map((rate) => btn(rate ? rate + '×' : 'Off', 'rate-' + rate, '', rate === state.rate ? 'active' : '')).join('')}</div></div>
 <div class="line"></div><label>Weather</label><div class="weathers">${weather.map((s, i) => btn(s, 'sky-' + i, skyIcons[i], i === state.weather ? 'active' : '')).join('')}</div>
 <div class="line"></div><div class="row">${btn('Lamp', 'lamp', 'LampDesk')}${btn(state.curtain ? 'Open curtains' : 'Close curtains', 'togglecurtain', 'Blinds')}</div>`
      break
    case 'guide':
      content = `<p>${small() ? 'Swipe to explore the room. Tap a light point, or choose an object below. In Walk, use the thumbstick to move and drag to look around.' : mode2D() ? 'Drag to pan and scroll to zoom. Select an object in the illustration or floor plan.' : 'Drag to look around. Walk with WASD or the arrow keys. Scroll to zoom. Select any light point to interact.'}</p>
 <div class="index">${objects.map((obj) => btn(obj.name, obj.id, obj.icon)).join('')}</div>
 <div class="line"></div><div class="row">${btn('Room view', 'home', 'RotateCcw')}${btn('Walk inside', 'walk', 'Footprints', 'primary')}</div>${small() ? '' : '<small>Esc to return &nbsp; · &nbsp; H to hide controls &nbsp; · &nbsp; P for photos</small>'}`
      break
    case 'journal':
      content = `<p class="date">${new Date().toLocaleDateString('en-GB', { weekday: 'long', month: 'long', day: 'numeric' })}</p><textarea id="entry" placeholder="What do you want to remember?" aria-label="Journal entry">${escapeHTML(state.entry)}</textarea><div class="row"><small id="saved">Saved on this device</small>${tool('Download', 'export', 'Download journal')}</div>`
      break
    case 'lamp':
      content = `<div class="lamp-art" style="--power:${state.lamp / 100}"><div></div></div><div class="row"><label>Brightness</label><output>${state.lamp}%</output></div>${slider('Brightness', state.lamp)}${btn(state.lamp ? 'Switch off' : 'Switch on', 'power', 'Power', 'primary wide')}`
      break
    case 'curtain':
      content = `<p>${state.curtain ? 'The linen softens the light coming in from the city.' : 'A breeze rises from the street below.'}</p>${btn(state.curtain ? 'Open curtains' : 'Close curtains', 'togglecurtain', 'Blinds', 'primary wide')}`
      break
    case 'music':
      content = player()
      break
    case 'books':
      content = `<div class="book" style="--cloth:${b[5]}"><em>${b[0]}</em><small>${b[1]}</small></div><div class="row"><label>${b[1]}</label><small>${b[2]}</small></div><p>${b[3]}</p><blockquote>${b[4]}</blockquote><div class="row">${tool('ArrowLeft', 'prevbook', 'Previous book')}<small>${pad(state.book)} / 04</small>${tool('ArrowRight', 'nextbook', 'Next book')}</div>`
      break
    case 'photo':
      content = `<div class="row"><label>Depth of field</label><output>${aperture ? 'ƒ/' + (14 - aperture).toFixed(1) : 'Deep'}</output></div>${slider('Aperture', aperture, 0, 13)}
 <div class="row"><label>Focus distance</label><span>Near &nbsp; / &nbsp; Far</span></div>${slider('Focus', focus * 100)}
 <div class="buttons">${btn('Hide UI', 'hide', 'EyeOff')}${btn('Capture', 'capture', 'Camera', 'primary')}</div><small>Tap or press H to restore controls.</small>`
      break
    case 'guitar':
      content = `<p>Four chords for a quiet evening. Tap a chord to strum.</p><div class="buttons">${['D', 'A', 'G', 'Em'].map((n, i) => btn(n, 'chord-' + i, '', 'chord')).join('')}</div>`
      break
    case 'door':
      content = `<div class="postcard"></div><blockquote>Back by the last train. Left the spare key in the blue pot. <br> — Aki</blockquote><p>A postcard from the old neighborhood, tucked behind the door.</p>${btn('Look behind the door', 'turn', 'DoorOpen', 'primary wide')}`
      break
    case 'bed':
      content = `<p>Leave the curtains ${state.curtain ? 'closed' : 'open'} and let the hours pass.</p>${btn('Nap until golden hour', 'rest-1062', 'Sunset', 'wide')}${btn('Sleep until sunrise', 'rest-360', 'Sunrise', 'primary wide')}`
      break
  }
  const dock =
    id === 'env'
      ? 'env'
      : id === 'photo'
        ? 'photo'
        : id === 'desk' || id === 'guide'
          ? 'middle'
          : o && point(id)[0] > dimensions()[0] * 0.5
            ? 'left'
            : 'right'
  const same = !!panel.querySelector('.sheet.' + id)
  panel.innerHTML = `<section class="sheet ${dock} ${id} ${same ? 'steady' : ''}" role="dialog" aria-label="${titles[id]}">${id === 'desk' ? '' : `<div class="head"><h2>${titles[id]}</h2>${tool('X', 'close', 'Close')}</div>`}${content}</section>`
}
function download(url: string, file: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = file
  a.click()
}
function capture() {
  const cv = document.createElement('canvas')
  cv.width = innerWidth * devicePixelRatio
  cv.height = innerHeight * devicePixelRatio
  const c = cv.getContext('2d')!
  if (walking) c.drawImage(viewer!.canvas, 0, 0, cv.width, cv.height)
  else {
    const v = getComputedStyle(plate).transform,
      m = new DOMMatrix(v)
    c.fillStyle = '#181e24'
    c.fillRect(0, 0, cv.width, cv.height)
    c.scale(devicePixelRatio, devicePixelRatio)
    c.transform(m.a, m.b, m.c, m.d, m.e, m.f)
    for (const el of plate.querySelectorAll('canvas')) c.drawImage(el, 0, 0)
  }
  audio.effect('camera')
  flash(1)
  download(cv.toDataURL('image/jpeg', 0.95), 'Stillroom-' + Date.now() + '.jpg')
}
function flash(alpha: number) {
  if (!reduced)
    $('#flash').animate([{ opacity: alpha }, { opacity: 0.08, offset: 0.29 }, { opacity: 0 }], {
      duration: 460,
    })
}
function hide() {
  hidden = !hidden
  app.classList.toggle('hidden', hidden)
  if (hidden && document.activeElement instanceof HTMLElement) document.activeElement.blur()
}
function action(name: string) {
  const [op, arg] = name.split('-'),
    n = Number(arg)
  if (byId(name) || name === 'guide') {
    close(false)
    interact(name)
    return
  }
  switch (op) {
    case 'close':
      close()
      return
    case 'home':
      home()
      return
    case 'iso':
    case 'plan':
      floor(op === 'plan')
      manualZoom = 1
      setupPlate()
      frame()
      hud()
      return
    case 'in':
    case 'out':
      zoom(op === 'in' ? 0.24 : -0.24)
      return
    case 'walk':
      close()
      void enterWalk()
      return
    case 'turn':
      close()
      detail = 'door'
      void enterWalk('door')
      return
    case 'hide':
      hide()
      return
    case 'capture':
      capture()
      return
    case 'time':
      state.minute = n
      break
    case 'rate':
      state.rate = n
      break
    case 'sky':
      state.weather = n
      audio.sync()
      if (n === 3) {
        flash(0.57)
        setTimeout(() => audio.effect('thunder'), 680)
      }
      break
    case 'power':
      state.lamp = state.lamp ? 0 : state.last || 85
      audio.effect('lamp')
      break
    case 'togglecurtain':
      state.curtain = 1 - state.curtain
      break
    case 'rest':
      state.minute = n
      save()
      home()
      if (!reduced) $('#fade').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1650 })
      return
    case 'export':
      download('data:text/plain;charset=utf-8,' + encodeURIComponent(state.entry), 'Stillroom.txt')
      return
    case 'prevbook':
    case 'nextbook':
      state.book = (state.book + (op === 'nextbook' ? 1 : 3)) % 4
      break
    case 'play':
      state.music = !state.music
      if (state.music) setSound(true)
      audio.sync()
      break
    case 'nexttrack':
    case 'prevtrack':
      state.track = (state.track + (op === 'nexttrack' ? 1 : 2)) % 3
      state.music = true
      audio.restart()
      setSound(true)
      break
    case 'chord':
      setSound(true)
      audio.effect('guitar', n)
      return
    case 'app':
      desktop = arg
      break
    case 'timer':
      running = !running
      break
    case 'reset':
      running = false
      timer = 1500
      break
    case 'prevshot':
    case 'nextshot':
      photoIndex = (photoIndex + (op === 'nextshot' ? 1 : 2)) % 3
      break
    case 'wall':
      state.wall = wall = photoIndex
      desktop = ''
      break
  }
  save()
  hud()
  renderPanel()
}
document.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement,
    v = Number(el.value)
  if (el.id === 'entry' || el.id === 'notes') {
    state[el.id] = el.value
    save()
    return
  }
  switch (el.dataset.input) {
    case 'Time':
      state.minute = v
      hudClock()
      break
    case 'Brightness':
      state.lamp = v
      if (v) state.last = v
      $('output').textContent = v + '%'
      $('.lamp-art').style.setProperty('--power', String(v / 100))
      $('.lamp .wide').lastChild!.textContent = v ? 'Switch off' : 'Switch on'
      break
    case 'Aperture':
      lens(v, focus)
      $('output').textContent = v ? 'ƒ/' + (14 - v).toFixed(1) : 'Deep'
      break
    case 'Focus':
      lens(aperture, v / 100)
      break
  }
  save()
})
document.addEventListener('click', (e) => {
  const item = (e.target as Element).closest<HTMLElement>('[data-do]')
  if (item) action(item.dataset.do!)
})
$('#three').onclick = () => switchMode(3)
$('#two').onclick = () => switchMode(2)
$('#home').onclick = home
$('#env').onclick = () => (active === 'env' ? close() : open('env'))
$('#help').onclick = () => (active === 'guide' ? close() : open('guide'))
$('#photo').onclick = () => (active === 'photo' ? close() : open('photo'))
$('#marks').onclick = () => {
  state.marks = (state.marks + 1) % 3
  save()
  hud()
  toast(['Hotspots hidden', 'Nearby hotspots', 'All hotspots'][state.marks])
}
$('#sound').onclick = () => {
  setSound(!state.audio)
  toast(state.audio ? 'Room sound on' : 'Sound muted')
}
$('#full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    toast('Fullscreen is unavailable in this browser')
  }
}
document.onfullscreenchange = () => {
  $('#full').innerHTML = icon(document.fullscreenElement ? 'Minimize' : 'Maximize')
  $('#full').dataset.tip = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen'
}
panel.onclick = (e) => {
  if (e.target === panel) close()
}
function zoom(delta: number) {
  if (walking) {
    viewer!.zoom(-delta * 27)
    return
  }
  manualZoom = clamp(manualZoom * (1 + delta), 1, 3.5)
  frame(detail, 230)
  hud()
}
let drag = false,
  dist = 0,
  downX = 0,
  downY = 0
function hit(x: number, y: number) {
  const [w, h] = dimensions(),
    m = new DOMMatrix(getComputedStyle(plate).transform)
  const px = (x - m.e) / m.a,
    py = (y - m.f) / m.d
  const hot = objects
    .map((o) => {
      const [u, v] = point(o.id)
      const size: Record<string, number[]> = {
        door: [58, 410],
        desk: [104, 95],
        window: [244, 158],
        lamp: [75, 69],
        curtain: [63, 208],
        books: [117, 146],
        music: [76, 44],
        chair: [98, 162],
        guitar: [47, 109],
        bed: [357, 166],
      }
      const [a, b] = two() ? [58, 60] : size[o.id] || [49, 42]
      return { id: o.id, d: Math.hypot((px - u) / a, (py - v) / b) }
    })
    .sort((a, b) => a.d - b.d)[0]
  if (px < 0 || px > w || py < 0 || py > h) return ''
  return hot.d < 1.08 ? hot.id : ''
}
document.addEventListener('pointerdown', (e) => {
  if (state.audio) audio.enable()
  if ((e.target as Element).closest('button')) audio.effect()
  if ((e.target as Element).closest('#scene') && active && active !== 'photo') {
    close()
    return
  }
  if (!(e.target as Element).closest('#scene')) return
  drag = true
  dist = 0
  downX = e.clientX
  downY = e.clientY
  scene.setPointerCapture(e.pointerId)
  app.classList.add('drag')
})
document.addEventListener('pointermove', (e) => {
  const dx = e.clientX - downX,
    dy = e.clientY - downY
  lastX = e.clientX / innerWidth - 0.5
  lastY = e.clientY / innerHeight - 0.5
  if (!drag) {
    if (!walking && sceneReady && !active && e.pointerType !== 'touch') {
      const obj = hit(e.clientX, e.clientY)
      scene.classList.toggle('hover', !!obj && !active)
      for (const [id, el] of spotEls) el.classList.toggle('nearby', obj === id)
    }
    return
  }
  downX = e.clientX
  downY = e.clientY
  dist += Math.hypot(dx, dy)
  if (dist < 4) return
  if (walking) viewer!.look(dx, dy)
  else if (two() || manualZoom > 1 || detail || innerWidth / innerHeight < 1.1 || active === 'photo') {
    const [w, h] = dimensions()
    const x = target.x + dx,
      y = target.y + dy,
      s = target.scale
    tween(
      {
        x: two() ? clamp(x, 70 - w * s, innerWidth - 70) : clamp(x, innerWidth - w * s, 0),
        y: two() ? clamp(y, 70 - h * s, innerHeight - 70) : clamp(y, innerHeight - h * s, 0),
        scale: s,
      },
      0,
    )
  } else if (dist > 9) {
    void enterWalk()
    viewer?.look(dx, dy)
  }
})
scene.addEventListener('pointerup', (e) => {
  if (drag && dist < 5) {
    if (hidden) hide()
    else if (!active && !walking) {
      const id = hit(e.clientX, e.clientY)
      if (id && id !== detail) interact(id)
      else if (detail) home()
    }
  }
  drag = false
  app.classList.remove('drag')
})
scene.onlostpointercapture = () => {
  drag = false
  app.classList.remove('drag')
}
scene.onwheel = (e) => {
  e.preventDefault()
  zoom(clamp(-e.deltaY * 0.0013, -0.28, 0.28))
}
const joystick = $('#joystick')
joystick.onpointerdown = (e) => {
  joystick.setPointerCapture(e.pointerId)
}
joystick.onpointermove = (e) => {
  if (!joystick.hasPointerCapture(e.pointerId)) return
  const r = joystick.getBoundingClientRect()
  joyX = clamp((e.clientX - r.left - r.width * 0.5) / 31, -1, 1)
  joyY = clamp((e.clientY - r.top - r.height * 0.5) / 31, -1, 1)
  $('#joystick div').style.transform = `translate(${joyX * 26}px,${joyY * 26}px)`
}
joystick.onlostpointercapture = () => {
  joyX = joyY = 0
  $('#joystick div').style.transform = ''
}
const moves = ['w', 's', 'a', 'd', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown']
window.onkeydown = (e) => {
  const k = e.key.toLowerCase()
  if (k === 'escape') {
    if (hidden) hide()
    else if (active) close()
    else home()
    return
  }
  if (
    e.target instanceof HTMLTextAreaElement ||
    e.target instanceof HTMLInputElement ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey
  )
    return
  if (state.audio && !e.repeat) audio.enable()
  if (k === 'h') {
    if (!e.repeat) hide()
    return
  }
  if (k === 'p') {
    if (!e.repeat) active === 'photo' ? close() : open('photo')
    return
  }
  if (k === ' ' && active === 'photo') {
    e.preventDefault()
    capture()
    return
  }
  if (active && active !== 'photo') return
  if (moves.includes(k)) {
    e.preventDefault()
    keys.add(k)
    if (!walking && !two()) void enterWalk()
    else if (walking && detail) {
      detail = ''
      hud()
    }
  }
}
window.onkeyup = (e) => keys.delete(e.key.toLowerCase())
window.onblur = () => {
  keys.clear()
  drag = false
  joyX = joyY = 0
}
window.onresize = () => {
  viewer?.resize()
  frame(detail, 0)
  hud()
}
window.addEventListener('pagehide', save)
let last = 0,
  lastMinute = -1,
  nextThunder = 0
const axis = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
function loop(now: number) {
  requestAnimationFrame(loop)
  const t = now / 1000,
    dt = Math.min(0.14, t - last)
  last = t
  if (document.hidden) return
  if (state.rate) state.minute = (state.minute + (dt * state.rate) / 60) % 1440
  if (lastMinute !== Math.floor(state.minute)) {
    lastMinute = Math.floor(state.minute)
    hudClock()
  }
  if (state.weather === 3 && !reduced && t > nextThunder) {
    nextThunder = t + 11 + Math.random() * 16
    flash(0.39)
    setTimeout(() => audio.effect('thunder'), 1300)
  }
  const dx = axis('d', 'arrowright') - axis('a', 'arrowleft') + joyX,
    dz = axis('s', 'arrowdown') - axis('w', 'arrowup') + joyY
  if (walking) {
    for (const p of viewer!.render(t, dt, dx, dz)) position(p.id, p.x, p.y, p.dist)
  } else {
    if (two() && (dx || dz))
      tween(
        {
          x: clamp(current.x - dx * dt * 300, 90 - 1254 * current.scale, innerWidth - 90),
          y: clamp(current.y - dz * dt * 300, 90 - 1254 * current.scale, innerHeight - 90),
          scale: current.scale,
        },
        0,
      )
    const f = length ? ease(clamp((now - start) / length)) : 1
    current = {
      x: mix(origin.x, target.x, f),
      y: mix(origin.y, target.y, f),
      scale: mix(origin.scale, target.scale, f),
    }
    if (!reduced && !drag && !active) {
      const factor = two() ? 11 : 4
      driftX = mix(driftX, lastX * factor, 0.035)
      driftY = mix(driftY, lastY * factor, 0.035)
    }
    movePlate()
    draw(t)
  }
}
setInterval(() => {
  if (running && --timer <= 0) {
    running = false
    timer = 1500
    toast('Focus session complete')
    audio.effect('guitar', 1)
    if (active === 'desk') renderPanel()
  }
  if ($('.count')) $('.count').textContent = countdown()
  if ($('#osTime'))
    $('#osTime').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}, 1000)
async function startApp() {
  await preload(['room', 'night', 'noon', 'iso'])
  setupPlate()
  hud()
  frame('', 0)
  if (!reduced) {
    current.scale *= 1.13
    current.x -= innerWidth * 0.065
    current.y -= innerHeight * 0.05
    frame('', 2450)
  }
  sceneReady = true
  requestAnimationFrame(loop)
  app.classList.add('ready')
  if (state.audio) audio.enable()
  if (!two())
    window.setTimeout(() => {
      void import('./walk').catch(() => {})
      void preload(['views']).catch(() => {})
    }, 1800)
}
startApp().catch((e) => {
  console.error(e)
  $('#fade').textContent = 'The room could not load. Refresh to try again.'
})
