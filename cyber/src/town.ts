import * as T from 'three'
import {
  block as box,
  coal,
  zinc,
  red,
  amber,
  ice,
  ivory,
  pick,
  pi,
  rand,
  limits,
  pole,
  ball,
  glow,
  cable,
  group,
  moving,
  rust,
} from './blocks'
import { scene } from './render'
import { sign } from './signs'

const shops = [
  '潮 汐 食 堂|T I D E   K I T C H E N',
  '夜 行 電 機|Y A K O    /    REPAIRS',
  '雨 薬 局|A M E   PHARMACY',
  '港 旅 館|P O R T   I N N',
  '波 音|N A M I    RADIO',
  '魚 市 場|FISH   EXCHANGE',
  '循 環 水|R E C L A I M',
  '海 月 茶|K U R A G E   TEA',
  '海 運|FERRY   OFFICE',
  '夢 回 路|S L E E P    LAB',
]
const paint = [0x45515a, 0x343748, 0x504448, 0x384454, 0x222b35]
function tower(x: number, z: number, w: number, d: number, h: number, base: number, far = false) {
  const c = pick(paint)
  box(x, base + h / 2, z, w, h, d, c, 1)
  if (!far) limits.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2, base, base + h])
  let y = h + base
  const light = pick([ice, red, 0x7fbbdd, amber])
  for (let i = 0; i < 2; i++) {
    box(x, y + 0.18, z, w + 0.44, 0.4, d + 0.44, zinc)
    const a = rand() * 7 + 1
    w *= 0.64
    d *= 0.73
    box(x, y + a / 2, z, w, a, d, pick(paint), i)
    y += a
  }
  if (rand() > 0.45) {
    pole(x, y + 3, z, 0.18, 7)
    ball(x, y + 6.5, z, 0.34, 0.32, 0.34, red, 3, 3)
  }
  if (far) return
  const wide = w / 0.4096,
    deep = d / 0.5329
  if (rand() > 0.5) {
    for (const side of [-1, 1]) {
      const X = x + side * (wide * 0.5 - 0.4)
      box(X, base + h / 2, z, 1.4, h + 1, deep + 0.73, c)
      box(X + side * 0.72, base + h * 0.83, z + deep * 0.43, 0.08, h * 0.31, 0.14, light, 3, 1.4)
      box(X, base + h * 0.85, z + deep * 0.5 + 0.39, 0.14, h * 0.29, 0.09, light, 3, 1.5)
    }
  }
  const step = pick([3, 6, 9, 12])
  for (let j = step; j < h; j += step) {
    box(x, base + j, z, wide + 0.53, 0.27, deep + 0.55, pick([coal, c]))
    if (rand() < 0.13) box(x, base + j + 0.17, z, wide + 0.42, 0.08, deep + 0.42, light, 3, 0.86)
  }
}
function skyline() {
  for (let i = -7; i <= 7; i++)
    for (let j = -7; j <= 7; j++) {
      const x = i * 34 + 17,
        z = j * 36 + 19
      if (Math.abs(i + 0.5) > 2 || Math.abs(j + 0.35) > 2) {
        tower(x, z, 12 + rand() * 16, 13 + rand() * 15, 32 + rand() * 130, 0, true)
        continue
      }
      const height = x === -17 && z === -53 ? 22 : 14 + rand() * 28
      tower(x, z, 19.5, 24, height, 0)
      if (x !== -17 || z !== -53) {
        tower(x + Math.sign(x) * 2, z - 4, 12 + rand() * 4, 11 + rand() * 4, 19 + rand() * 84, height)
        tower(x + 4, z + 7, 8, 8, 5 + rand() * 42, height)
      }
      for (const s of [-1, 1]) {
        const X = x + s * 9.9
        for (let k = 0; k < 6; k++) {
          const zz = z - 10 + k * 4
          box(X, height * 0.5, zz, 0.66, height, 0.62, pick(paint))
          if (k % 3 === 0) pole(X + s * 0.4, height * 0.5, zz, 0.23, height, pick([rust, zinc]))
          if (Math.abs(X) > 44 || Math.abs(z) > 45) continue
          for (let y = 5; y < Math.min(height, 24); y += 3) {
            if (rand() > 0.64) {
              box(X + s * 0.31, y, zz + 1.6, 1, 0.94, 1.83, zinc)
              for (let i = 0; i < 8; i++)
                box(
                  X + s * 0.83,
                  y - 0.35 + i * 0.1,
                  zz + 1.6,
                  0.055,
                  0.05,
                  1.5,
                  coal,
                  0,
                  1,
                  0,
                  0,
                  0,
                  undefined,
                  true,
                )
            }
            if (rand() > 0.53) box(X + s * 0.37, y + 1.23, zz + 2, 0.8, 0.12, 3.94, zinc)
          }
        }
      }
    }
}
function shop(axis: number, side: number, z: number, index: number) {
  const X = (n: number) => axis + side * n
  const c = side === -1 ? pick([amber, red, 0xff773e]) : pick([ice, 0x76aaff, ivory])
  const a = (-side * pi) / 2
  box(X(7), 2, z, 0.7, 4.3, 5.96, coal)
  box(X(6.62), 1.6, z, 0.08, 2.64, 5.46, c, 3, 0.63)
  sign(X(6.38), 3.54, z, 5.45, 0.92, a, shops[index % shops.length], c, index % 4 === 2 ? 1 : 0)
  for (let j = -2; j <= 2; j++) box(X(6.49), 1.52, z + j * 1.14, 0.22, 2.96, 0.075, coal)
  if (index % 4 === 2) {
    box(X(6), 1.52, z, 0.35, 2.89, 5.7, zinc)
    for (let j = 0; j < 25; j++) box(X(5.8), 0.18 + j * 0.1, z, 0.045, 0.047, 5.62, coal)
    sign(X(5.66), 1.53, z, 1.25, 0.81, a, '夜間|CLOSED', red, 0, 0.85)
  } else
    for (let i = 0; i < 3; i++) {
      box(X(6.42), 0.85 + i * 0.7, z, 0.36, 0.076, 5.5, zinc)
      for (let j = 0; j < 23; j++) {
        const h = rand() * 0.31 + 0.09
        box(
          X(6.36),
          0.87 + i * 0.7 + h * 0.5,
          z + j * 0.23 - 2.57,
          0.16,
          h,
          rand() * 0.15 + 0.04,
          pick([coal, rust, c, zinc]),
          0,
          1,
          0,
          0,
          0,
          undefined,
          true,
        )
      }
    }
  if (index % 4 !== 2) {
    box(X(6.15), 0.5, z, 0.93, 1, 5.45, pick(paint))
    box(X(6.08), 1.02, z, 1.22, 0.09, 5.58, zinc)
  }
  if (index % 2 === 1) {
    for (let j = -2; j <= 2; j++) {
      box(X(5.27), 2.18, z + j, 0.04, 0.71 + (j % 2) * 0.09, 0.95, rust)
      box(X(5.24), 1.94, z + j, 0.016, 0.029, 0.95, amber, 3, 0.51)
    }
  }
  box(X(6.2), 2.71, z, 0.13, 0.08, 5.42, c, 3, 2.35)
  glow(X(5.9), 2.5, z, c, 5.5, 3, 0.45)
  const awning = side === -1 ? pick([rust, 0x962e21, coal]) : pick(paint)
  box(X(5.89), 2.94, z, 1.93, 0.12, 5.89, awning, 0, 1, 0, 0, side * 0.23)
  box(X(4.96), 2.61, z, 0.085, 0.29, 5.88, awning)
  for (const k of [-1, 1]) {
    pole(X(5.1), 1.38, z + 2.78 * k, 0.065, 2.75)
    box(X(5.9), 2.85, z + 2.78 * k, 1.9, 0.085, 0.1, zinc, 0, 1, 0, 0, side * 0.23)
  }
  if (side < 0 && index % 4 !== 2) {
    for (let j = 0; j < 5; j++) {
      const Z = z - 2.2 + j * 1.1
      pole(X(4.94), 2.28, Z, 0.23, 0.75, coal)
      ball(X(4.94), 2.29, Z, 0.42, 0.64, 0.42, 0xff5322, 4, 1.86)
      glow(X(4.79), 2.28, Z, red, 1.7, 1.7, 0.59)
    }
  } else sign(X(4.89), 2.63, z, 4.36, 0.35, a, index % 2 ? 'N I G H T   •   2 4 H' : '夜 間 営 業', c, 2, 1.1)
  if (index % 2) {
    for (let j = 0; j < 3; j++) {
      const Z = z - 1.1 + j
      pole(X(5.33), 0.36, Z, 0.084, 0.61)
      pole(X(5.33), 0.67, Z, 0.43, 0.08, rust)
    }
  } else {
    box(X(5.42), 0.66, z - 1.7, 0.78, 1.22, 0.7, zinc)
    sign(X(5.38), 0.8, z - 1.33, 0.61, 0.82, 0, '氷|ICE', c, 1, 0.98)
  }
}
function market(axis: number, center: number) {
  for (const side of [-1, 1]) {
    const X = (n: number) => axis + side * n
    for (let i = 0; i < 4; i++)
      shop(axis, side, center + 9 - i * 6, Math.abs(axis + center + i + (side < 0 ? 0 : 4)))
    limits.push([X(5.91) - 0.98, X(5.91) + 0.98, center - 12, center + 12, 0, 4.13])
    box(X(5.6), 0.054, center, 3.18, 0.108, 24, zinc)
    for (let i = -11; i <= 11; i++) {
      box(X(4.07), 0.087, center + i, 0.17, 0.145, 0.965, 0x8c8683)
      if (i % 4 === 0) {
        pole(X(4.14), 0.48, center + i, 0.135, 0.84, coal)
        pole(X(4.14), 0.78, center + i, 0.14, 0.09, amber, 3, 0.84)
      }
    }
    for (let j = 0; j < 3; j++) {
      const z = center + j * 9 - 11.7
      pole(X(4.87), 3.65, z, 0.14, 7.3, coal)
      pole(X(4.87), 1, z, 0.245, 2, zinc)
      box(X(4.87), 4, z, 0.29, 0.85, 0.44, zinc)
      box(X(4.87), 6.82, z, 0.58, 0.14, 0.54, coal)
      for (let i = 0; i < 3; i++)
        cable([X(4.87 + i * 0.14), 6.91, z], [X(4.87), 6.98, z + 9], 0.42 + rand() * 0.67, 0.023)
    }
  }
}
function blade(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  words: string,
  c: number,
  style = 0,
  k = 1.65,
) {
  const s = Math.sign(x),
    a = -s * 0.19
  sign(x, y, z, w, h, a, words, c, style, k)
  for (const d of [-1, 1])
    box((s * (7 + Math.abs(x))) / 2, y + d * h * 0.36, z - 0.18, 7.7 - Math.abs(x), 0.12, 0.13, zinc)
}
export function town() {
  skyline()
  for (const z of [-60, -24, 12, 48]) market(0, z + 7)
  for (const z of [-24, 12]) market(34, z + 7)
  blade(-5.45, 6.28, -9.86, 1.49, 5.47, '海月市場|KURAGE', red, 0, 2.36)
  blade(5.48, 5.67, -8.94, 1.26, 4.8, '雨宿旅館|AMAYADO', ice, 0, 1.67)
  blade(4.72, 4.9, -13.71, 0.94, 2.75, '温泉|BATH', 0xff5f42, 1, 1.32)
  blade(-4.81, 5.5, -15.28, 0.98, 3.24, '夜行|YAKO', amber, 1, 1.4)
  blade(-5.3, 9.5, -19.24, 1.38, 5, '深海通信|ABYSS', ice)
  blade(5.28, 7.12, -21, 1.5, 4.25, '夢回路|NEM', 0xff3861)
  for (let i = 0; i < 12; i++) {
    const z = -43 - i * 1.97
    blade(
      (i % 2 ? -1 : 1) * (4.7 + rand() * 1.2),
      4.7 + rand() * 5,
      z,
      1,
      2.4 + rand() * 2.8,
      pick(['海運|PORT', '水道局|WATER', '食堂|NIGHT', '珈琲|CAFE']),
      pick([red, amber, ice]),
      i % 3,
    )
  }
  for (const z of [-6, -53, 6]) {
    for (let i = 0; i < 6; i++) {
      const y = 11.5 + rand() * 3
      cable([-7, y, z + i * 0.15], [7, y - 1, z - 4], 1 + rand() * 2, 0.012 + rand() * 0.031)
    }
  }
  for (const z of [-39.5, -72, 3, 37]) {
    limits.push([-33, 33, z - 1.88, z + 1.88, 6, 7.77])
    box(0, 7, z, 66, 1.53, 3.76, coal)
    box(0, 6.16, z, 65, 0.18, 3.25, zinc)
    box(0, 7.37, z, 64, 0.063, 3.84, ice, 3, 1.43)
    for (let i = -31; i < 33; i++) {
      box(i, 8.23, z + 1.81, 0.055, 1.2, 0.05, zinc)
      if (i % 4 === 0) box(i, 6, z, 1.5, 0.1, 0.22, ivory, 3, 1.8)
    }
    box(0, 8.8, z + 1.81, 65, 0.065, 0.06, zinc)
    for (const s of [-1, 1]) box(6 * s, 3, z, 0.85, 6, 1.75, zinc)
    sign(0, 7.03, z + 1.96, 5.35, 0.83, 0, '⟵   04    潮 線    TIDELINE', ivory, 2)
  }
  for (const z of [-39.5, 3]) {
    const train = new T.Group()
    group(train)
    scene.add(train)
    for (let i = -2; i <= 2; i++) {
      const x = i * 7
      box(x, 0, 0, 6.84, 2.16, 2.3, zinc)
      box(x, 0.14, 0, 6.81, 1.24, 2.36, coal)
      for (let j = -2; j <= 2; j++) box(x + j * 1.19, 0.12, 0, 1, 0.87, 2.41, ivory, 3, 0.9)
      box(x, -0.66, 0, 6.8, 0.14, 2.39, red, 3, 1.8)
    }
    group()
    moving.push((t) => train.position.set(((t * 7 + 45) % 108) - 54, 8.94, z))
  }
}
