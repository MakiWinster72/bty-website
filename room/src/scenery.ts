import { $, byId, lighting, mix, reduced, state, type Pt } from './state'
const base = $<HTMLCanvasElement>('#picture'),
  live = $<HTMLCanvasElement>('#life')
const c = base.getContext('2d', { alpha: false, willReadFrequently: true })!,
  fx = live.getContext('2d', { willReadFrequently: true })!
export const images: Record<string, HTMLImageElement> = {}
export function asset(key: string): string {
  const inline = (window as Window & { stillImages?: Record<string, string> }).stillImages
  return inline?.[key] ?? '/' + key + '.webp'
}
export function preload(keys: string[]) {
  return Promise.all(
    keys.map((key) => {
      const i = (images[key] ??= new Image())
      if (!i.src) i.src = asset(key)
      return i.decode()
    }),
  )
}
export let plan = false
export const floorPoint = (x: number, z: number): Pt => [627 + x * 230, 627 + z * 230]
export function point(id: string): Pt {
  const o = byId(id)
  if (state.mode === 3 && innerWidth / innerHeight < 0.82 && id === 'camera') return [883, 405]
  if (plan && id === 'books') return [958, 165]
  if (plan && id === 'music') return [1065, 193]
  if (plan && id === 'door') return [177, 1030]
  if (plan && id === 'curtain') return [853, 124]
  return state.mode === 3 ? o.photo : plan ? floorPoint(o.pt[0], o.pt[2]) : o.iso
}
let last = '',
  lastT = 0,
  close = state.curtain,
  glow = state.lamp
export function floor(v: boolean) {
  plan = v
  last = ''
}
export function dimensions() {
  return state.mode === 2 ? [1254, 1254] : [1672, 941]
}
export function setupPlate() {
  const [w, h] = dimensions()
  for (const canvas of [base, live]) {
    canvas.width = w
    canvas.height = h
  }
  last = ''
  draw(0, true)
}
function drawPlan() {
  const { light, gold } = lighting()
  c.fillStyle = '#181e24'
  c.fillRect(0, 0, 1254, 1254)
  c.strokeStyle = '#ffffff10'
  for (let i = 0; i < 1254; i += 23) {
    c.strokeRect(i, 0, 1, 1254)
    c.strokeRect(0, i, 1254, 1)
  }
  const color = '#ebdbc3'
  c.font = '22px monospace'
  c.textAlign = 'center'
  c.fillStyle = color
  c.strokeStyle = color
  c.lineWidth = 2
  c.fillText('4.40 m', 627, 52)
  c.save()
  c.translate(50, 627)
  c.rotate(-Math.PI / 2)
  c.fillText('4.40 m', 0, 0)
  c.restore()
  function line(x: number, y: number, u: number, v: number) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
  }
  for (const x of [121, 1133]) {
    line(x, 64, x, 105)
    line(64, x, 105, x)
  }
  line(121, 82, 1133, 82)
  line(82, 121, 82, 1133)
  c.fillStyle = `rgba(230,190,130,${0.04 + light * 0.09})`
  c.fillRect(121, 121, 1012, 1012)
  c.lineWidth = 13
  c.strokeRect(121, 121, 1012, 1012)
  c.fillStyle = '#191e24'
  c.fillRect(314, 111, 614, 22)
  c.fillRect(133, 1123, 205, 22)
  c.lineWidth = 2
  for (let y of [114, 120, 126]) line(314, y, 928, y)
  line(133, 1133, 133, 928)
  c.beginPath()
  c.arc(133, 1133, 205, -Math.PI / 2, 0)
  c.stroke()
  function rect(x: number, y: number, w: number, h: number, r = 1, fill = '#3b3834') {
    c.fillStyle = fill
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
    c.stroke()
  }
  rect(125, 339, 185, 596)
  rect(158, 542, 24, 247)
  rect(221, 570, 52, 181)
  rect(264, 613, 180, 180, 38)
  rect(410, 623, 35, 158, 16)
  rect(932, 126, 194, 91)
  for (let i = 944; i < 1118; i += 11) line(i, 132, i, 209)
  rect(981, 286, 144, 138)
  rect(665, 457, 458, 416, 18)
  rect(989, 476, 123, 177, 20)
  rect(989, 674, 123, 177, 20)
  line(950, 457, 950, 873)
  line(922, 457, 922, 873)
  c.setLineDash([12, 7])
  c.strokeRect(479, 480, 173, 448)
  c.setLineDash([])
  for (let [x, y, r] of [
    [423, 234, 44],
    [569, 211, 53],
    [1049, 366, 42],
    [1019, 200, 30],
    [1087, 200, 12],
  ]) {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.stroke()
  }
  radial(c, 1049, 366, 180, 'rgba(255,172,74,' + glow / 180 + ')')
  radial(c, 604, 125, 620, `rgba(255,198,122,${light * (0.07 + gold * 0.14) * (1 - close)})`)
  c.fillStyle = color
  c.fillText('1 m', 1000, 1216)
  line(885, 1180, 1115, 1180)
  line(885, 1170, 885, 1190)
  line(1115, 1170, 1115, 1190)
}
function radial(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, 'transparent')
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}
function clip(ctx: CanvasRenderingContext2D, path: string) {
  ctx.save()
  ctx.clip(new Path2D(path))
}
export let aperture = 0,
  focus = 0.5
export function lens(a: number, f: number) {
  aperture = a
  focus = f
  last = ''
}
function paint() {
  const { light, gold, blue } = lighting(),
    iso = state.mode === 2
  const weather = state.weather
  c.save()
  if (iso) {
    c.drawImage(images.iso, 0, 0, 1254, 1254)
    c.fillStyle = `rgba(8,22,47,${0.54 * (1 - light) + weather * 0.085})`
    c.fillRect(0, 0, 1254, 1254)
    clip(c, 'M641 125 L925 273 922 511 627 372 Z')
    c.globalAlpha = (1 - light) * 0.95
    c.transform(0.84, 0.44, -0.03, 1.01, 620, 117)
    c.drawImage(images.night, 687, 76, 342, 328, 0, 0, 370, 245)
    c.restore()
  } else {
    c.drawImage(images.noon, 0, 0, 1672, 941)
    c.globalAlpha = gold
    c.drawImage(images.room, 0, 0, 1672, 941)
    c.globalAlpha = 1 - light
    c.drawImage(images.night, 0, 0, 1672, 941)
    c.globalAlpha = 1
    if (weather > 0) {
      c.fillStyle = `rgba(14,29,49,${weather * 0.15 * light + 0.07})`
      c.fillRect(0, 0, 1672, 941)
      clip(c, 'M596 73H1099V405H580Z')
      c.fillStyle = `rgba(154,169,188,${0.36 * light})`
      c.fillRect(0, 0, 1672, 941)
      c.restore()
    }
    if (blue) {
      c.fillStyle = `rgba(51,79,161,${blue * 0.31})`
      c.fillRect(0, 0, 1672, 941)
    }
    if (state.minute < 500) {
      c.fillStyle = `rgba(255,153,159,${light * gold * 0.12})`
      c.fillRect(0, 0, 1672, 941)
    }
  }
  if (close) {
    c.fillStyle = `rgba(21,13,11,${close * 0.35})`
    c.fillRect(0, 0, 1672, 1254)
  }
  const [x, y] = point('lamp'),
    r = iso ? 43 : 53
  if (glow < 80) {
    const a = 1 - glow / 80
    radial(c, x, y, r * 4, `rgba(25,19,19,${a * 0.92})`)
    c.fillStyle = `rgba(52,47,44,${a * 0.8})`
    c.beginPath()
    c.ellipse(x, y, r, r * 0.85, 0, 0, Math.PI * 2)
    c.fill()
  } else if (!iso && gold < 0.8 && light > 0.65) {
    c.globalAlpha = (light * (1 - gold) * glow) / 120
    clip(c, 'M1408 355 A50 44 0 1 0 1508 355 A50 44 0 1 0 1408 355')
    c.drawImage(images.room, 0, 0, 1672, 941)
    c.restore()
    c.globalAlpha = 1
  }
  c.globalCompositeOperation = 'screen'
  radial(c, x, y, r * 4.9, `rgba(255,128,29,${glow / 390})`)
  radial(c, x, y, r * 1.2, `rgba(255,194,91,${glow / 330})`)
  c.restore()
  if (aperture > 0 && iso) {
    const buf = document.createElement('canvas')
    buf.width = 1254
    buf.height = 1254
    buf.getContext('2d')!.drawImage(base, 0, 0)
    for (let y = 0; y < 1254; y += 48) {
      c.save()
      c.beginPath()
      c.rect(0, y, 1254, 48)
      c.clip()
      c.filter = 'blur(' + Math.abs(1 - y / 1254 - focus) * aperture + 'px)'
      c.drawImage(buf, 0, 0)
      c.restore()
    }
  }
  if (aperture > 0 && !iso) {
    const buf = document.createElement('canvas')
    buf.width = 1672
    buf.height = 941
    buf.getContext('2d')!.drawImage(base, 0, 0)
    for (let [d, path] of [
      [1, 'M0 0H1672V941H0Z'],
      [0.58, 'M0 0H455L500 536L1100 650L1430 410L1672 460V941H0Z'],
      [0.18, 'M0 0H102V506L425 521L530 440L612 458L599 941H0Z M916 635Q930 450 1330 513L1672 416V941H1087Z'],
    ] as const) {
      clip(c, path)
      c.filter = 'blur(' + Math.abs(d - focus) * aperture + 'px)'
      c.drawImage(buf, 0, 0)
      c.restore()
    }
  }
}
const motes = Array.from({ length: 170 }, () => [Math.random(), Math.random(), Math.random(), Math.random()])
function movePatch(x: number, y: number, w: number, h: number, amp: number, t: number) {
  fx.save()
  fx.beginPath()
  fx.ellipse(x + w * 0.5, y + h * 0.5, w * 0.49, h * 0.49, 0, 0, Math.PI * 2)
  fx.clip()
  for (let i = 0; i < h; i += 4)
    fx.drawImage(
      base,
      x,
      y + i,
      w,
      4,
      x + amp * Math.sin(t * 1.5 + i * 0.019 + x) * Math.sin((Math.PI * i) / h),
      y + i,
      w,
      4,
    )
  fx.restore()
}
function animate(t: number) {
  const iso = state.mode === 2,
    { light, gold } = lighting()
  fx.clearRect(0, 0, 1672, 1254)
  if (iso && !aperture) {
    movePatch(924, 303, 46, 224, 1.7, t)
    movePatch(738, 370, 70, 70, 1.8, t)
  }
  if (!iso && !aperture) {
    movePatch(1098, 38, 109, 465, 4, t)
    movePatch(480, 46, 115, 323, 5, t)
    movePatch(699, 349, 153, 155, 2, t)
    movePatch(1197, 4, 92, 291, 2, t)
    movePatch(696, 82, 247, 166, 7, t * 0.07)
  }
  if (close > 0.001) {
    fx.save()
    if (iso) fx.transform(0.59, 0.305, 0, 0.72, 276, -83)
    for (let j = 0; j < 2; j++) {
      const w = close * 267
      const x = j ? 1100 - w : 578
      const h = iso ? 362 : 346
      for (let i = 0; i < w; i += 3) {
        const dx = i / (w + 1),
          sx = 1111 + (i % 74 > 37 ? 74 - (i % 74) : i % 74),
          wave = Math.sin(i * 0.145 + t * 0.48)
        const a = iso ? 932 : sx
        if (iso) fx.drawImage(base, a + (i % 23), 300 + (i % 23) * 0.5, 3, 262, x + i, 73, 3, h + wave * 6)
        else fx.drawImage(base, a, 72, 3, 350, x + i, 71, 3, h + wave * 6 + dx * 4)
      }
    }
    fx.restore()
  }
  clip(
    fx,
    iso
      ? 'M657 132L928 280 918 494 629 365Z'
      : 'M599 73L671 73V380H578Z M685 73H1030V397H850L744 332L685 360Z M1045 73H1099V319H1045Z',
  )
  if (iso) fx.transform(0.56, 0.29, 0, 0.69, 318, -95)
  fx.globalAlpha = 1 - close
  if (state.weather > 1) {
    for (const [a, b, d, e] of motes) {
      const x = 584 + a * 520,
        y = 65 + ((b * 358 + t * (390 + d * 360)) % 358)
      fx.fillStyle = `rgba(201,226,252,${0.1 + e * 0.4})`
      fx.fillRect(x, y, d + 1, d * 16)
      const u = x + 2 * Math.sin(e + t * 0.8),
        v = 70 + ((d * 354 + t * e ** 3 * 59) % 354)
      fx.fillStyle = '#d4edff48'
      fx.beginPath()
      fx.ellipse(u, v, 0.6 + e, 1 + d * 3, 0, 0, Math.PI * 2)
      fx.fill()
      fx.fillStyle = '#ffffff80'
      fx.fillRect(u, v + 1, 1.1, 1.1)
      fx.fillStyle = '#a6cdff22'
      fx.fillRect(u, v - 28 * e ** 3, 1, 30 * e ** 3)
    }
  } else {
    radial(fx, 698, 280, 128 + Math.sin(t * 0.68) * 17, `rgba(255,191,89,${light * gold * 0.23})`)
  }
  fx.restore()
  if (light > 0) {
    fx.globalCompositeOperation = 'screen'
    for (const [a, b, d, e] of motes) {
      const x = 305 + ((a * 989 + t * (e * 6 + 2)) % 989) + Math.sin(t * 0.52 + b * 12) * 12,
        y = 54 + ((b * 878 + t * (3 + d * 6)) % 878)
      const alpha = light * (0.5 + 0.5 * Math.sin(t * 1.55 + a * 80)) * e * (1 - close * 0.88)
      fx.fillStyle = `rgba(255,235,184,${alpha * 0.85})`
      fx.beginPath()
      fx.arc(x, y, 0.4 + d * 1.39, 0, Math.PI * 2)
      fx.fill()
    }
    fx.globalCompositeOperation = 'source-over'
  }
}
export function draw(t: number, force = false) {
  if (!force && t - lastT < 0.038) return
  lastT = t
  close = mix(close, state.curtain, reduced ? 1 : 0.13)
  glow = mix(glow, state.lamp, reduced ? 1 : 0.26)
  if (Math.abs(state.curtain - close) < 0.003) close = state.curtain
  const key = [
    Math.round(state.minute * 2),
    state.weather,
    Math.round(glow),
    close.toFixed(2),
    state.mode,
    plan,
  ].join('/')
  const changed = last !== key
  if (changed) {
    last = key
    plan ? drawPlan() : paint()
  }
  if (!plan && (!reduced || force || changed)) animate(reduced ? 0 : t)
}
