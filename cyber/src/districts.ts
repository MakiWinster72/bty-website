import * as T from 'three'
import {
  amber,
  block as box,
  cable,
  coal,
  glow,
  ice,
  ivory,
  limits,
  moving,
  pi,
  pole,
  red,
  rust,
  zinc,
} from './blocks'
import { scene } from './render'
import { sign } from './signs'

function ring(
  x: number,
  y: number,
  z: number,
  r: number,
  w: number,
  c: number,
  dir: number,
  k = 1,
  arc = pi * 2,
) {
  const hoop = new T.Mesh(
    new T.TorusGeometry(r, w, 8, 96, arc),
    new T.MeshBasicMaterial({ color: new T.Color(c).convertLinearToSRGB().multiplyScalar(k) }),
  )
  hoop.position.set(x, y, z)
  hoop.rotation.set(dir === 1 ? pi / 2 : 0, dir === 2 ? pi / 2 : 0, 0, 'YXZ')
  scene.add(hoop)
  return hoop
}
function station() {
  for (const x of [-5, 7, 16, 25, 43]) {
    const radius = x === 7 ? 4.3 : 3.75
    ring(x, 6, -34, radius, 0.29, 0x23232b, 2, 1, pi)
    ring(x - 0.38, 6, -34, radius, 0.072, x === 7 ? amber : ice, 2, 2.12, pi)
    const spinner = ring(x - 0.46, 6, -34, radius + 0.29, 0.035, ivory, 2, 2, pi * 0.43)
    moving.push((t) => (spinner.rotation.z = 0.88 + 0.77 * Math.sin(t * 0.84 + x)))
    for (const s of [-1, 1]) {
      const z = -34 + s * radius
      box(x, 3, z, 1.38, 6, 0.65, zinc)
      box(x - 0.71, 3, z, 0.05, 5.98, 0.08, ice, 3, 1.82)
      glow(x - 0.82, 3, z, ice, 1.62, 6, 0.25)
      for (let i = 0; i < 6; i++) box(x - 0.79, i * 0.28 + 0.36, z, 0.08, 0.082, 1, amber, 3, 1.24)
    }
    box(x, 10.3, -34, 0.34, 0.41, 13, coal)
  }
  for (let i = -4; i <= 5; i++) {
    if (i === 0) continue
    const x = i * 8
    box(x, 0.18, -30.32, 7.9, 0.36, 2.6, zinc)
    box(x, 0.37, -31.53, 7.85, 0.058, 0.14, amber, 3, 1.42)
    box(x, 3.5, -30.3, 7.98, 0.18, 2.62, coal)
    box(x, 3.4, -31.2, 7.4, 0.072, 0.14, ivory, 3, 1.6)
    pole(x, 1.9, -30.3, 0.17, 3.07)
    if (i % 2 === 0) sign(x, 2.86, -30.1, 2.4, 0.82, -pi / 2, '04  潮 線|RING    EXPRESS', amber)
  }
  sign(7, 8.42, -34, 4.5, 1.13, -pi / 2, '環 状 線    |H A L O     L I N E     0 4', amber)
}
function refinery() {
  for (const s of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const z = -13 - j * 3.04,
        x = 34 + s * 5
      pole(x, 6, z, 2.51, 12, zinc)
      for (const y of [1, 2, 5, 10, 11.5]) pole(x, y, z, 2.72, 0.22, coal)
      pole(x, 8, z, 2.55, 0.17, j % 2 ? amber : ice, 3, 1.3)
      pole(x - s * 1.46, 4.5, z, 0.32, 9, rust)
      pole(x - s * 1.45, 1.2, z, 0.42, 0.76, coal)
      if (j % 2 === 0) {
        pole(x - s * 1.63, 3, z, 0.071, 3.56, ivory, 3, 1.67)
        glow(x - s * 1.88, 3, z, amber, 3, 6, 0.355)
      }
    }
    for (let i = 0; i < 4; i++) cable([34 + s * 4, 11, -12 + i], [34 - s * 4, 13, -24 + i], 3, 0.085)
    sign(
      34 + s * 3.45,
      6.44,
      -15,
      1,
      4.64,
      -s * 0.36,
      s < 0 ? '再生水道|RECLAIM' : '循環工場|FILTER',
      amber,
      1,
    )
  }
  for (let i = 0; i < 5; i++) pole(34, 9 + i * 0.51, -19 + i * 0.33, 0.49, 12, i % 2 ? rust : zinc, pi / 2)
  sign(34, 8.43, -18.55, 5.7, 1.06, 0, '深 海 水   09|A M A Y A    WATER   WORKS', ice)
  for (const y of [6, 7, 8, 12, 16]) {
    const r = ring(34, y, -30, 2, 0.08, ice, 1, 1.8, pi * 1.76)
    moving.push((t) => {
      r.rotation.z = t + y
      r.position.y = y + 0.43 * Math.cos(t + y)
    })
  }
  glow(34, 8, -30, ice, 15, 19, 0.48)
}
function pier() {
  box(0, 42.43, -26, 14, 1.03, 15, zinc)
  limits.push([-7, 7, -33.5, -18.5, 41.91, 42.95])
  for (let i = -7; i <= 7; i++) {
    pole(i, 43.47, -33.5, 0.065, 1.1)
    box(i, 42.98, -26, 0.052, 0.026, 15, coal)
  }
  for (const h of [43.3, 43.6, 44]) box(0, h, -33.5, 14, 0.065, 0.08, zinc)
  box(0, 43, -33, 14, 0.036, 0.08, red, 3, 1.84)
  for (const s of [-1, 1]) {
    const x = 6.8 * s
    box(x, 43.8, -26, 0.09, 0.09, 15, zinc)
    for (let i = 0; i < 5; i++) {
      const z = -31 + i * 2
      pole(x, 44.14, z, 0.18, 2.42)
      pole(x, 45.26, z, 0.15, 0.32, red, 3, 2.8)
      glow(x, 45.26, z, red, 1.84, 1.84, 0.52)
    }
  }
  for (let i = 0; i < 5; i++) {
    const z = -38 - i * 6.7
    box(5, 40, z, 2.55, 0.87, 6.8, zinc)
    box(3.72, 40.24, z, 0.04, 0.12, 6.8, ice, 3, 1.68)
    pole(4, 40.68, z, 0.17, 1.02, coal)
    glow(4, 41.13, z, ice, 1.56, 1.55, 0.69)
  }
  for (const y of [46, 49, 52, 55]) {
    ring(-16, y, -53, 10, 0.22, 0x222638, 1)
    ring(-16, y - 0.25, -53, 10, 0.082, red, 1, 1.92)
  }
  pole(-16, 42, -53, 16, 32, coal)
  for (let j = 0; j < 40; j++) {
    const a = (j * pi) / 20
    const x = -16 + Math.cos(a) * 8.16,
      z = -53 + Math.sin(a) * 8.16
    pole(x, 45, z, 0.31, 26, zinc)
    if (j % 5 === 1) pole(x, 38, z, 0.36, 11, red, 3, 1.52)
  }
  for (let i = 0; i < 13; i++) pole(-16, 31 + i, -53, 16.55, 0.35, zinc)
  for (let j = 0; j < 6; j++) pole(-16, 58 + j, -53, 15 - j * 2, 0.82, j % 2 ? coal : zinc)
  for (let i = -1; i <= 1; i++) {
    pole(-16 + i * 3, 62, -53, 0.3, 14)
    pole(-16 + i * 3, 69, -53, 0.25, 0.4, red, 3, 2.6)
    glow(-16 + i * 3, 69, -53, red, 3, 3, 0.51)
  }
  sign(-16, 49, -42.83, 10.5, 3.3, 0, '雲 港|C L O U D    P I E R', red)
}
export function districts() {
  station()
  refinery()
  pier()
}
