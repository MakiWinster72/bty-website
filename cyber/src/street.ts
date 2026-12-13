import * as T from 'three'
import {
  amber,
  ball,
  block as box,
  coal,
  glow,
  group,
  ice,
  ivory,
  moving,
  pi,
  pick,
  pole,
  rand,
  red,
  rust,
  zinc,
} from './blocks'
import { scene } from './render'
import { sign } from './signs'

const shadowPlane = new T.PlaneGeometry(1, 1)
const shadeMaterial = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 v; void main(){float r=length(v-.5);gl_FragColor=vec4(.004,.009,.016,.95*(1.-smoothstep(.04,.5,r)));}`,
})
function shadow(g: T.Group, w: number, d: number, y: number) {
  const o = new T.Mesh(shadowPlane, shadeMaterial)
  o.rotation.x = -pi / 2
  o.position.y = y
  o.scale.set(w, d, 1)
  g.add(o)
}
const canopy = new T.ConeGeometry(0.68, 0.29, 12, 1, false)
const shoulder = new T.CylinderGeometry(0.46, 0.54, 1, 10)
function commuter(x: number, z: number, umbrella: boolean, walk = 0) {
  const person = new T.Group()
  scene.add(person)
  group(person)
  const coat = pick([0x1a1921, 0x282633, 0x0d1114, 0x242731, 0x644433])
  const fabric = pick([0x161925, 0x231728, 0x191723, 0xae2821])
  const scale = 0.91 + rand() * 0.14
  person.scale.setScalar(scale)
  const height = Math.abs(x) > 4 ? 0.13 : 0.001
  shadow(person, 1.36, 1.87, 0.011)
  person.position.set(x, height, z)
  person.rotation.y = walk < 0 ? pi : walk > 0 ? 0 : pi + (rand() - 0.5) * 1.92
  const legs: T.Group[] = []
  for (const side of [-1, 1]) {
    const leg = new T.Group()
    legs.push(leg)
    person.add(leg)
    leg.position.set(0.1 * side, 0.83, 0)
    group(leg)
    pole(0, -0.21, 0, 0.154, 0.47, coal)
    box(0, -0.612, -0.035, 0.127, 0.38, 0.126, coal, 0, 1, 0, 0.129)
    ball(0, -0.77, 0.028, 0.148, 0.13, 0.277, 0x111216)
    group(person)
    ball(0.225 * side, 1.175, 0, 0.16, 0.32, 0.204, coat)
    box(0.262 * side, 1.025, 0, 0.13, 0.38, 0.147, coat, 0, 1, 0, 0.14, 0.11 * side)
    if (!umbrella || side === -1) box(0.276 * side, 0.778, 0.07, 0.116, 0.314, 0.128, coat, 0, 1, 0, -0.42)
    else box(0.242, 1.06, 0.155, 0.12, 0.35, 0.13, coat, 0, 1, 0, 0.73)
  }
  box(0, 0.977, 0, 0.475, 0.74, 0.328, coat, 0, 1, 0, -0.06, 0, shoulder)
  ball(0, 1.297, 0, 0.5, 0.18, 0.316, coat)
  ball(0, 1.51, 0.043, 0.23, 0.31, 0.24, 0x231918)
  ball(0, 1.578, -0.008, 0.258, 0.244, 0.26, coal)
  ball(0, 1.371, -0.06, 0.38, 0.217, 0.34, coat)
  if (rand() > 0.47) {
    box(0, 1.108, -0.17, 0.34, 0.413, 0.206, coal)
    box(0, 1.022, -0.29, 0.257, 0.138, 0.057, coat)
    box(0, 1.157, -0.283, 0.194, 0.018, 0.02, ice, 3, 0.42)
  }
  if (umbrella) {
    pole(0.215, 1.583, 0.227, 0.021, 0.943, zinc)
    box(0.127, 1.927, 0.11, 1, 1, 1, fabric, 0, 1, 0, 0.095, -0.1, canopy)
    pole(0.127, 2.104, 0.11, 0.032, 0.108)
    for (let i = 0; i < 12; i++) {
      const a = (i * pi) / 6
      box(
        0.127 + Math.sin(a) * 0.335,
        1.93 - 0.031 * Math.sin(a) - 0.031 * Math.cos(a),
        0.11 + Math.cos(a) * 0.335,
        0.012,
        0.014,
        0.732,
        zinc,
        0,
        1,
        a,
        0.4 + 0.095 * Math.sin(a) + 0.095 * Math.cos(a),
      )
    }
  }
  const phase = rand() * 6.28
  if (walk)
    moving.push((t) => {
      person.position.z = z + walk * (((t + phase) % 32) - 16)
      person.position.y = height + 0.017 * Math.abs(Math.sin(t * 3.54 + phase))
      legs[0].rotation.x = Math.sin(t * 3.54 + phase) * 0.41
      legs[1].rotation.x = -legs[0].rotation.x
    })
  group()
}
function cab(x: number, z: number, alt = 0) {
  const vehicle = new T.Group()
  scene.add(vehicle)
  group(vehicle)
  const hull = alt ? 0x394755 : 0x292931
  if (!alt) shadow(vehicle, 4.13, 7.6, 0.025)
  box(0, 0.522, 0, 1.99, 0.49, 4.38, hull)
  box(0, 0.784, 0.06, 1.875, 0.198, 4.06, hull)
  box(0, 1.025, -0.22, 1.68, 0.59, 2.81, 0x142231)
  box(0, 1.04, 1.21, 1.67, 0.06, 0.96, 0x233041, 0, 1, 0, 0.706)
  box(0, 1.35, -0.31, 1.75, 0.11, 2.51, zinc)
  for (const s of [-1, 1]) {
    box(0.91 * s, 0.685, -0.22, 0.24, 0.35, 3.54, hull)
    box(0.89 * s, 0.99, -0.33, 0.035, 0.65, 0.158, zinc)
    box(0.89 * s, 0.84, 0.92, 0.421, 0.12, 0.22, hull)
    for (const p of [-1, 1]) {
      box(0.91 * s, 0.457, 1.39 * p, 0.25, 0.34, 1.21, coal)
      if (!alt) {
        pole(s * 0.92, 0.34, p * 1.39, 0.666, 0.214, 0x0c0d10, pi / 2)
        pole(s * 0.93, 0.34, p * 1.39, 0.386, 0.224, zinc, pi / 2)
      } else box(s * 0.9, 0.281, p * 1.39, 0.23, 0.052, 1.09, ice, 3, 1.65)
      box(0, 0.698, 2.203 * p, 1.86, 0.212, 0.053, coal)
      const c = p === 1 ? 0xb8efff : red
      box(s * 0.66, 0.73, p * 2.24, 0.526, 0.071, 0.053, c, 3, 2.65)
      glow(s * 0.66, 0.73, p * 2.29, c, 3.1, 1.18, 0.79)
    }
  }
  box(0, 0.7, -2.245, 1.74, 0.035, 0.047, red, 3, 2.22)
  box(0, 0.462, -2.207, 0.43, 0.131, 0.033, amber, 3, 0.92)
  box(0, 1.482, -0.16, 0.54, 0.18, 0.24, amber, 3, 1.5)
  box(0, 0.375, -2.209, 1.83, 0.06, 0.072, coal)
  for (let i = -3; i <= 3; i++) box(i * 0.14, 1.04, -1.64, 0.074, 0.35, 0.061, coal)
  box(0, 1.025, -1.659, 1.48, 0.31, 0.035, 0x141e25)
  box(0, 1.245, -1.656, 1.53, 0.055, 0.082, zinc)
  vehicle.position.set(x, alt, z)
  vehicle.rotation.y = x > 0 ? 0 : pi
  group()
  if (alt)
    moving.push((t) => {
      vehicle.position.x = ((x + t * 7 + 71) % 142) - 71
      vehicle.rotation.y = pi * 0.5
      vehicle.position.y = alt + Math.sin(t * 1.76) * 0.12
    })
}
function kiosk(x: number, z: number) {
  box(x, 1.32, z, 1.28, 2.5, 0.85, 0x822d27)
  box(x, 1.685, z + 0.44, 1.12, 1.15, 0.08, ivory, 3, 0.84)
  for (let j = 0; j < 3; j++) {
    const y = 1.23 + j * 0.36
    box(x, y, z + 0.52, 1.13, 0.05, 0.04, coal)
    for (let i = -3; i <= 3; i++) {
      pole(x + i * 0.149, y + 0.16, z + 0.51, 0.115, 0.217, pick([red, ice, amber, ivory]), 0, 3, 0.76)
      box(x + i * 0.149, y + 0.046, z + 0.56, 0.055, 0.021, 0.019, ice, 3, 1.6)
    }
  }
  sign(x, 0.84, z + 0.52, 0.95, 0.31, 0, '循 環 水', ivory, 2)
  box(x, 0.416, z + 0.45, 0.85, 0.245, 0.08, coal)
  glow(x, 1.67, z + 0.74, ivory, 2.31, 2.23, 0.245)
}
export function life() {
  commuter(-3.38, -8.45, true)
  commuter(-3.1, -10.9, true)
  commuter(3.31, -10.57, true)
  commuter(4.51, -7, false)
  commuter(-4.59, -13, false)
  for (const axis of [0, 34]) {
    for (let i = 0; i < 23; i++) {
      const s = i % 2 ? -1 : 1
      commuter(
        axis + s * (2.89 + rand() * (axis ? 0.38 : 1.01)),
        rand() * 53 - 49,
        i % 4 !== 0,
        pick([-0.95, 0.85, 0]),
      )
    }
  }
  kiosk(4.68, -6.34)
  kiosk(-4.73, -20.4)
  cab(1.69, -15.56)
  cab(-1.63, -26.52)
  cab(8, -33, 3.2)
  cab(64, -33, 4.7)
  cab(0, -70, 15)
  for (let i = 0; i < 18; i++) cab(rand() * 90, [-33, 3, 39, -69][i % 4] + rand() * 1.2, 18 + i * 3.5)
  for (let i = 0; i < 34; i++) {
    const s = i % 2 ? 1 : -1
    const z = -5 - rand() * 23
    const x = s * (4.28 + 0.19 * rand())
    for (let k = 0; k < rand() * 3; k++) {
      box(x, k * 0.355 + 0.293, z, 0.4, 0.34, 0.53, pick([rust, coal, zinc]))
      for (let n = 0; n < 4; n++)
        box(x - s * 0.21, k * 0.355 + 0.211 + n * 0.059, z, 0.019, 0.021, 0.49, coal)
    }
  }
  for (const [x, z] of [
    [3.93, -8.42],
    [-4.09, -16.1],
    [4.04, -21.21],
    [-4.11, -24.6],
  ]) {
    const s = Math.sign(x)
    pole(x, 3, z, 0.113, 6, coal)
    box(x - s * 0.66, 5.94, z, 1.46, 0.095, 0.13, zinc)
    box(x - s * 1.35, 5.92, z, 0.39, 0.12, 1.12, coal)
    box(x - s * 1.35, 5.84, z, 0.225, 0.047, 0.79, 0xffefd3, 3, 1.51)
    glow(x - s * 1.35, 5.73, z, ivory, 3.7, 2.02, 0.32)
    glow(x - s * 1.35, 4, z, ivory, 2.71, 6, 0.111)
  }
}
