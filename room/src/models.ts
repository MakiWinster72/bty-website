import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { images } from './scenery'
import { lighting, state, reduced } from './state'

type Mat = T.Material
type XYZ = [number, number, number]
const pi = Math.PI
function canvasMap(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d')!)
  const t = new T.CanvasTexture(el)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
function detail(x: number, y: number, w: number, h: number, key = 'noon') {
  return canvasMap(w, h, (c) => c.drawImage(images[key], x, y, w, h, 0, 0, w, h))
}
function grain(cloth = false) {
  const t = canvasMap(512, 512, (c) => {
    c.fillStyle = '#c1b7a9'
    c.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 37000; j++) {
      c.fillStyle = Math.random() > 0.5 ? '#fffcee37' : '#29180d28'
      c.fillRect(
        Math.random() * 512,
        Math.random() * 512,
        cloth ? 1 + Math.random() * 4 : Math.random() * 99,
        Math.random() * 1.3,
      )
    }
    if (cloth) {
      c.fillStyle = '#ffebd42c'
      for (let i = 0; i < 512; i += 3) c.fillRect(i, 0, 1, 512)
    }
  })
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}
export function build(scene: T.Scene) {
  let seed = 1234
  const rnd = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
  const woodMap = grain(),
    fabric = grain(true)
  const sunlight = { value: 1 }
  const pbr = (color: number, map?: T.Texture, metalness = 0.03, roughness = 0.75) => {
    const m = new T.MeshStandardMaterial({ color, roughness, metalness })
    if (map) {
      m.map = map
      m.bumpMap = map
      m.bumpScale = 0.006
    }
    m.onBeforeCompile = (shader) => {
      shader.uniforms.sunlight = sunlight
      shader.vertexShader =
        'varying vec3 roomPos;\n' +
        shader.vertexShader.replace(
          '#include <worldpos_vertex>',
          '#include <worldpos_vertex>\nroomPos=(modelMatrix*vec4(transformed,1.)).xyz;',
        )
      shader.fragmentShader =
        'varying vec3 roomPos; uniform float sunlight;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
   vec3 p=roomPos;
   float edge=min(2.2-abs(p.x),2.2-abs(p.z));
   float floorAO=smoothstep(-0.15,0.36,p.y);
   float wallAO=smoothstep(-0.05,0.52,edge);
   float occlusion=0.47+0.53*max(floorAO,wallAO);
   occlusion*=0.67+0.33*smoothstep(0.,.67,2.75-p.y);
   if(p.y<.68){
    float deskEdge=max(p.x+1.53,abs(p.z-.05)-1.36);
    float bedEdge=max(.19-p.x,abs(p.z-.36)-.88);
    occlusion*=.32+.68*smoothstep(-.08,.34,min(deskEdge,bedEdge)+p.y);
   }
   vec2 q=p.xy+vec2(-.29,.38)*(p.z+2.2);
   float strip=smoothstep(.011,.062,abs(abs(q.x)-.72));
   float light=strip*(1.-smoothstep(.99,1.15,abs(q.x)))*smoothstep(.78,.87,q.y)*(1.-smoothstep(2.34,2.45,q.y));
   float bounce=light*sunlight*smoothstep(-1.9,-1.,p.z);
   vec3 worldN=inverseTransformDirection(normal,viewMatrix);
   outgoingLight=outgoingLight*occlusion+diffuseColor.rgb*vec3(3.8,1.64,.56)*bounce*max(dot(worldN,normalize(vec3(-.29,.38,-1.))),0.);
   #include <opaque_fragment>`,
        )
    }
    return m
  }
  const raw = (map: T.Texture) => new T.MeshBasicMaterial({ map })
  const walnut = pbr(0xb77246, woodMap),
    oak = pbr(0xdf9961, woodMap),
    trim = pbr(0x62341c, woodMap)
  const dark = pbr(0x1a1719, undefined, 0.25, 0.32),
    steel = pbr(0x504a42, undefined, 0.5, 0.34),
    cream = pbr(0xf6e8d3),
    leather = pbr(0x39312b, fabric),
    brass = pbr(0xc58843, undefined, 0.57, 0.24)
  const wall = pbr(0xd2c5b5)
  const group = (pos: XYZ, parent: T.Object3D = scene) => {
    const g = new T.Group()
    parent.add(g)
    g.position.set(...pos)
    return g
  }
  function mesh(g: T.BufferGeometry, m: Mat, p: XYZ, parent: T.Object3D = scene, shadow = true) {
    const o = new T.Mesh(g, m)
    o.position.set(...p)
    o.castShadow = shadow
    o.receiveShadow = true
    parent.add(o)
    return o
  }
  const box = (p: XYZ, d: XYZ, m: Mat, r = 0, parent: T.Object3D = scene) =>
    mesh(r ? new RoundedBoxGeometry(...d, 2, r) : new T.BoxGeometry(...d), m, p, parent)
  const plane = (p: XYZ, w: number, h: number, m: Mat, parent: T.Object3D = scene) =>
    mesh(new T.PlaneGeometry(w, h), m, p, parent, false)
  const cyl = (p: XYZ, rt: number, rb: number, h: number, m: Mat, parent: T.Object3D = scene) =>
    mesh(new T.CylinderGeometry(rt, rb, h, 32), m, p, parent)
  const ball = (p: XYZ, d: XYZ, m: Mat, parent: T.Object3D = scene) => {
    const o = mesh(new T.SphereGeometry(1, 24, 16), m, p, parent)
    o.scale.set(...d)
    return o
  }
  function wire(pts: XYZ[], m: Mat, r = 0.005, parent: T.Object3D = scene) {
    return mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), 28, r, 7, false),
      m,
      [0, 0, 0],
      parent,
    )
  }
  const shade = canvasMap(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 5, 64, 64, 64)
    g.addColorStop(0, 'rgba(20,7,1,.9)')
    g.addColorStop(0.6, 'rgba(19,8,1,.46)')
    g.addColorStop(1, 'transparent')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  const ao = new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false })
  function shadow(x: number, y: number, z: number, w: number, d: number, parent: T.Object3D = scene) {
    plane([x, y, z], w, d, ao, parent).rotation.x = -pi / 2
  }
  // Shell and mortised floorboards
  const boards = [0x98512a, 0x88401f, 0xa05c36, 0xb46a38, 0xad5929].map((v) => pbr(v, woodMap, 0.09, 0.39))
  box([0, -0.066, 0], [4.45, 0.1, 4.45], trim)
  for (let i = 0; i < 26; i++)
    for (let j = 0; j < 4; j++) {
      const o = box(
        [-1.65 + j * 1.1 + (i % 3) * 0.28, 0.001, -2.125 + i * 0.17],
        [1.099, 0.028, 0.169],
        boards[Math.floor(rnd() * 5)],
        0.002,
      )
      o.castShadow = false
      if (!j && i % 3)
        box([-2.48, 0.001, -2.125 + i * 0.17], [1.11, 0.028, 0.169], boards[i % 5]).castShadow = false
    }
  for (const s of [-1, 1]) {
    box([s * 2.255, 1.38, 0], [0.11, 2.76, 4.51], wall)
    box([s * 2.182, 0.07, 0], [0.046, 0.14, 4.4], trim, 0.009)
    box([s * 2.18, 2.67, 0], [0.06, 0.14, 4.4], trim, 0.009)
    box([s * 1.77, 1.39, -2.245], [0.86, 2.78, 0.09], wall)
    box([s * 1.35, 1.5, -2.185], [0.069, 1.8, 0.11], trim)
    box([s * 0.72, 1.56, -2.201], [0.038, 1.69, 0.065], trim)
  }
  box([0, 2.77, 0], [4.5, 0.05, 4.45], wall)
  box([0, 1.38, 2.255], [4.4, 2.76, 0.11], wall)
  box([0, 0.385, -2.245], [2.69, 0.77, 0.09], wall)
  box([0, 2.585, -2.245], [2.69, 0.37, 0.09], wall)
  box([0, 0.775, -2.1], [2.82, 0.065, 0.31], walnut, 0.011)
  box([0, 2.41, -2.17], [2.84, 0.08, 0.11], trim)
  box([0, 0.06, -2.17], [4.4, 0.1, 0.05], trim)
  const rugMap = canvasMap(512, 900, (c) => {
    c.fillStyle = '#943b2a'
    c.fillRect(0, 0, 512, 900)
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 3; j++) {
        c.drawImage(images.noon, 693, 637, 209, 190, i * 256, j * 300, 256, 300)
      }
    ;['#59271d', '#deaf7b', '#3a3740', '#a94220', '#ddb485', '#51332f'].forEach((v, i) => {
      c.strokeStyle = v
      c.lineWidth = 5
      c.strokeRect(5 * i, 5 * i, 512 - 10 * i, 900 - 10 * i)
    })
  })
  plane([0.03, 0.021, 0.59], 1.4, 2.09, pbr(0xcfbba6, rugMap)).rotation.x = -pi / 2
  // The skyline sits behind the window for parallax
  const city = canvasMap(768, 512, () => {})
  const sky = raw(city)
  plane([-0.27, 1.72, -3.32], 5.35, 3.53, sky)
  city.wrapS = city.wrapT = T.MirroredRepeatWrapping
  for (const side of [-1, 1]) {
    const edge = plane([-0.27 + 5.35 * side, 1.72, -3.32], 5.35, 3.53, sky)
    edge.scale.x = -1
  }
  const skyGlow = halo([-0.715, 1.45, -3.29], 1.04)
  const horizon = city.image.getContext('2d')!
  function updateSky(l: number, g: number) {
    for (const [name, alpha] of [
      ['noon', 1],
      ['room', g],
      ['night', 1 - l],
    ] as const) {
      horizon.globalAlpha = alpha
      horizon.drawImage(
        images.views,
        name === 'night' ? 769 : 1,
        name === 'noon' ? 513 : 1,
        766,
        510,
        0,
        0,
        768,
        512,
      )
    }
    city.needsUpdate = true
  }
  const glass = new T.MeshPhysicalMaterial({
    transparent: true,
    opacity: 0.045,
    color: 0x99bbdd,
    roughness: 0.15,
    depthWrite: false,
  })
  plane([0, 1.58, -2.18], 2.68, 1.6, glass)
  const curtains: T.Mesh[] = []
  const linen = pbr(0xfff6de, fabric)
  linen.side = T.DoubleSide
  linen.transparent = true
  linen.opacity = 0.86
  for (const side of [1, -1]) {
    const g = new T.PlaneGeometry(1, 2.29, 80, 18)
    const drape = mesh(g, linen, [side * 1.405, 1.36, -1.98])
    curtains.push(drape)
  }
  const lampLight = new T.PointLight(0xff9340, 1.2, 3.65)
  lampLight.position.set(1.73, 1.04, -1.02)
  scene.add(lampLight)
  const lit = new T.MeshBasicMaterial({ color: 0xffc074 })
  const bulb = new T.MeshBasicMaterial({ color: 0xffe0a7 })
  box([1.83, 0.35, -1.09], [0.64, 0.67, 0.54], walnut, 0.017)
  shadow(1.83, 0.022, -1.09, 1.31, 1.28)
  for (let i = 0; i < 3; i++) {
    box([1.82, 0.15 + i * 0.205, -0.806], [0.59, 0.19, 0.043], oak, 0.005)
    ball([1.83, 0.15 + i * 0.205, -0.771], [0.03, 0.024, 0.024], brass)
  }
  for (let i = 0; i < 3; i++) {
    const t = (i * 2 * pi) / 3
    wire(
      [
        [1.83 + 0.134 * Math.sin(t), 0.69, -1.09 + 0.134 * Math.cos(t)],
        [1.83, 0.95, -1.09],
      ],
      dark,
      0.008,
    )
  }
  ball([1.83, 0.985, -1.09], [0.199, 0.177, 0.199], lit)
  for (let i = -9; i <= 9; i++) {
    const r = 0.2 * Math.sqrt(1 - (i / 10) ** 2)
    mesh(new T.TorusGeometry(r, 0.0014, 5, 48), oak, [1.83, 0.985 + i * 0.0177, -1.09]).rotation.x = pi / 2
  }
  function halo(p: XYZ, size: number, parent: T.Object3D = scene) {
    const map = canvasMap(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 1, 64, 64, 64)
      g.addColorStop(0, '#ffb453')
      g.addColorStop(0.48, '#ff863332')
      g.addColorStop(1, '#ff761400')
      c.fillStyle = g
      c.fillRect(0, 0, 128, 128)
    })
    const s = new T.Sprite(
      new T.SpriteMaterial({ map, blending: T.AdditiveBlending, transparent: true, depthWrite: false }),
    )
    s.position.set(...p)
    s.scale.setScalar(size)
    parent.add(s)
    return s
  }
  const lightGlow = halo([1.76, 1, -0.92], 1.14)
  // Wrapped duvet, puckered weave and cushions
  const linenWhite = pbr(0xfff9f2, fabric),
    throwMat = pbr(0x934e2b, fabric),
    sheet = pbr(0xe6dacc, fabric)
  box([1.23, 0.19, 0.36], [1.96, 0.33, 1.77], trim, 0.05)
  box([1.23, 0.365, 0.36], [1.98, 0.245, 1.81], sheet, 0.095)
  shadow(1.22, 0.027, 0.39, 3.48, 3.17)
  function quilt(cover: boolean) {
    const g = new T.PlaneGeometry(1, 1, 144, 124)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) + 0.5,
        v = pos.getY(i) + 0.5
      let x = u * (cover ? 1.83 : 2.32) - 0.16,
        z = v * (cover ? 0.85 : 2.55) + (cover ? 0.66 : -0.91)
      if (cover) {
        x += Math.cos(v * 4) * 0.063
        z += Math.sin(u * 6) * 0.075
      }
      const a = Math.max(0.245 - x, 0),
        b = Math.max(Math.abs(z - 0.36) - 0.89, 0)
      const ripple =
        Math.sin(20 * z + 4 * Math.sin(4 * x) + 2.7 * x) +
        0.5 * Math.sin(41 * x + 14 * z) +
        0.29 * Math.sin(73 * z + 9 * x + 3 * Math.sin(8 * x))
      const folds =
        Math.sin(z * 7 + x * 4) + 0.62 * Math.cos(x * 11 - z * 6) + 0.44 * Math.sin(z * 15 + Math.cos(x * 7))
      const h =
        0.577 +
        0.041 * folds +
        0.016 * ripple +
        0.012 * Math.sin(x * 38 + z * 4 + folds * 3) +
        0.015 * Math.sin(x * 9 + z * 17 + folds * 2) +
        (cover ? 0.048 + 0.015 * Math.cos(z * 22 + x * 16) : 0)
      pos.setXYZ(
        i,
        x + a * 0.8 + 0.032 * ripple * a + Math.sin(z * 25) * 0.007,
        h - Math.hypot(a, b) * 1.04,
        z - Math.sign(z - 0.36) * b * 0.77 + 0.022 * ripple * b,
      )
    }
    g.computeVertexNormals()
    const m = cover ? throwMat : linenWhite
    m.side = T.DoubleSide
    mesh(g, m, [0, 0, 0])
  }
  quilt(false)
  quilt(true)
  for (let i = 0; i < 4; i++) {
    const pillow = box(
      [i < 2 ? 1.97 : 1.75, 0.66, i % 2 === 0 ? -0.04 : 0.72],
      [0.27, 0.6, 0.76],
      i === 3 ? throwMat : linenWhite,
      0.135,
    )
    pillow.rotation.z = -0.26 - rnd() * 0.6
    pillow.rotation.x = rnd() * 0.3
  }
  // Book spines, turntable and stacked paperbacks
  const colors = [
    0x422f25, 0x392a23, 0x445458, 0x7d301d, 0x8e6a3e, 0xad824d, 0xd1b485, 0x283635, 0x66422f,
  ].map((v) => pbr(v))
  function book(x: number, y: number, z: number, w: number, h: number, parent: T.Object3D) {
    const m = colors[Math.floor(rnd() * colors.length)]
    box([x, y + h / 2, z], [w, h, 0.177], m, 0, parent)
    for (let i = 0; i < 3; i++)
      box(
        [x, y + h * (i === 0 ? 0.12 : 0.76 + i * 0.055), z + 0.089],
        [w * 0.7, i === 0 ? 0.009 : 0.004, 0.002],
        rnd() > 0.5 ? brass : cream,
        0,
        parent,
      )
  }
  box([1.78, 1.3, -2.155], [0.82, 2.6, 0.06], trim)
  for (let i = 0; i < 2; i++) box([1.402 + 0.75 * i, 1.3, -1.96], [0.04, 2.6, 0.39], walnut)
  for (let i = 0; i < 8; i++) {
    const y = 0.09 + i * 0.352
    box([1.78, y, -1.96], [0.8, 0.032, 0.39], walnut)
    if (i === 2 || i === 5) continue
    for (let x = 1.43; x < 2.06;) {
      const w = 0.017 + rnd() * 0.046
      book(x + w / 2, y + 0.018, -1.9 + rnd() * 0.025, w, 0.21 + rnd() * 0.114, scene)
      x += w + 0.003
    }
  }
  box([1.748, 0.876, -1.915], [0.55, 0.107, 0.367], oak, 0.014)
  box([1.748, 0.927, -1.915], [0.526, 0.023, 0.355], dark, 0.003)
  const disc = cyl([1.711, 0.952, -1.916], 0.157, 0.157, 0.017, dark)
  const recordStripe = box([1.71, 0.966, -1.916], [0.053, 0.002, 0.007], cream)
  const indicator = ball(
    [1.647, 0.876, -1.727],
    [0.008, 0.008, 0.008],
    new T.MeshBasicMaterial({ color: 0x9afcb8 }),
  )
  cyl([1.711, 0.962, -1.916], 0.051, 0.051, 0.004, colors[3])
  wire(
    [
      [1.972, 0.95, -2.01],
      [1.96, 1, -1.95],
      [1.826, 0.98, -1.804],
    ],
    steel,
    0.008,
  )
  for (let i = 0; i < 3; i++)
    cyl([1.916 - i * 0.078, 0.882, -1.719], 0.019, 0.019, 0.028, steel).rotation.x = pi / 2
  // Desk in local coordinates, +Z points into the room
  const table = group([-1.81, 0, 0.05])
  table.rotation.y = pi / 2
  const deskBox = (p: XYZ, d: XYZ, m: Mat, r = 0) => box(p, d, m, r, table)
  deskBox([0, 0.75, 0], [2.73, 0.074, 0.79], oak, 0.014)
  shadow(0, 0.023, 0, 3.7, 1.73, table)
  for (let i of [-1, 1]) {
    deskBox([i * 1.27, 0.38, 0], [0.085, 0.73, 0.73], walnut, 0.008)
    deskBox([i * 0.72, 1, 0.0], [0.156, 0.4, 0.17], dark, 0.016)
    for (let j = 0; j < 2; j++) {
      const y = 0.931 + j * 0.164,
        r = 0.065 - j * 0.024
      cyl([i * 0.72, y, 0.09], r, r, 0.023, steel, table).rotation.x = pi / 2
      ball([i * 0.72, y, 0.111], [r * 0.56, r * 0.56, 0.018], dark, table)
    }
  }
  deskBox([0, 0.802, -0.13], [0.4, 0.026, 0.23], steel, 0.016)
  deskBox([0, 0.957, -0.18], [0.073, 0.32, 0.057], steel, 0.012)
  deskBox([0, 1.16, -0.129], [1.05, 0.513, 0.058], dark, 0.016)
  const display = raw(detail(769, 541, 766, 383, 'views'))
  plane([0, 1.16, -0.098], 1.017, 0.474, display, table)
  const screenLight = new T.PointLight(0x91bdff, 0.26, 1.42)
  screenLight.position.set(0.07, 1.24, 0.064)
  table.add(screenLight)
  deskBox([0, 0.801, 0.22], [0.506, 0.025, 0.172], steel, 0.009)
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 15; j++) {
      if (!i && j > 4 && j < 10) continue
      const space = !i && j === 4
      deskBox(
        [space ? -0.016 : -0.224 + 0.032 * j, 0.822, 0.286 - i * 0.031],
        [space ? 0.187 : 0.029, 0.026, 0.028],
        j === 14 ? oak : cream,
        0.004,
      )
    }
  ball([0.392, 0.807, 0.218], [0.051, 0.026, 0.071], dark, table)
  wire(
    [
      [0.39, 0.81, 0.19],
      [0.49, 0.794, -0.109],
      [0.35, 0.798, -0.295],
      [0.055, 0.8, -0.36],
      [0, 1, -0.18],
    ],
    dark,
    0.004,
    table,
  )
  wire(
    [
      [0, 0.805, 0.158],
      [-0.25, 0.791, 0.025],
      [-0.5, 0.795, 0.044],
      [-0.55, 0.791, -0.28],
      [-0.17, 0.79, -0.32],
      [0, 0.89, -0.18],
    ],
    dark,
    0.004,
    table,
  )
  const notebook = group([-0.505, 0.806, 0.25], table)
  notebook.rotation.y = -0.27
  for (let i of [-1, 1]) {
    box([i * 0.078, 0, 0], [0.15, 0.026, 0.212], cream, 0.005, notebook).rotation.z = i * 0.07
    for (let j = 0; j < 11; j++)
      box(
        [i * 0.078, 0.014, -0.082 + j * 0.014],
        [0.065 + rnd() * 0.044, 0.002, 0.0017],
        steel,
        0,
        notebook,
      ).rotation.z = i * 0.07
  }
  cyl([-0.7, 0.829, 0.31], 0.005, 0.005, 0.166, dark, table).rotation.z = 1.37
  cyl([-0.91, 0.87, 0.184], 0.076, 0.058, 0.162, cream, table)
  cyl([-0.91, 0.952, 0.184], 0.068, 0.068, 0.001, trim, table)
  mesh(new T.TorusGeometry(0.041, 0.009, 8, 24), cream, [-0.99, 0.875, 0.184], table)
  shadow(-0.91, 0.79, 0.184, 0.26, 0.26, table)
  function camera(parent: T.Object3D, p: XYZ) {
    const g = group(p, parent)
    box([0, 0.068, 0], [0.2, 0.127, 0.092], dark, 0.012, g)
    box([0, 0.13, 0], [0.192, 0.023, 0.09], steel, 0.004, g)
    cyl([0.066, 0.152, 0], 0.02, 0.02, 0.022, dark, g)
    for (let j = 0; j < 7; j++)
      cyl(
        [0, 0.068, 0.043 + j * 0.015],
        j === 6 ? 0.038 : 0.055,
        j === 6 ? 0.038 : 0.055,
        0.016,
        j % 2 ? steel : dark,
        g,
      ).rotation.x = pi / 2
    g.rotation.y = -0.34
  }
  camera(table, [-1.15, 0.79, 0.16])
  camera(scene, [1.76, 1.88, -1.97])
  camera(scene, [0.31, 0.813, -2.07])
  const phones = group([0.677, 0.859, 0.212], table)
  wire(
    [
      [-0.113, 0, 0],
      [-0.136, 0.044, -0.143],
      [0, 0.066, -0.213],
      [0.136, 0.044, -0.143],
      [0.113, 0, 0],
    ],
    dark,
    0.019,
    phones,
  )
  for (const s of [-1, 1]) {
    ball([s * 0.088, 0, 0], [0.045, 0.067, 0.078], leather, phones)
    cyl([s * 0.13, 0, 0], 0.06, 0.06, 0.04, dark, phones).rotation.z = pi / 2
  }
  for (let i = 0; i < 7; i++)
    deskBox([1.075, 0.815 + i * 0.046, 0.058], [0.326, 0.043, 0.222], colors[i], 0.003).rotation.y =
      rnd() * 0.36
  deskBox([0.86, 1.7, -0.256], [0.99, 0.048, 0.26], walnut)
  for (let i = 0; i < 10; i++) book(0.71 + i * 0.057, 1.724, -0.245, 0.054, 0.22 + rnd() * 0.109, table)
  camera(table, [0.535, 1.726, -0.246])
  cyl([0.83, 0.811, -0.192], 0.104, 0.119, 0.044, dark, table)
  for (let s of [-1, 1])
    wire(
      [
        [0.83 + s * 0.013, 0.82, -0.2],
        [0.719 + s * 0.013, 1.356, -0.18],
        [0.873 + s * 0.013, 1.56, 0.12],
      ],
      dark,
      0.008,
      table,
    )
  cyl([0.88, 1.494, 0.127], 0.048, 0.143, 0.152, dark, table)
  cyl([0.88, 1.414, 0.127], 0.134, 0.134, 0.009, bulb, table)
  const task = new T.PointLight(0xffa147, 1.25, 2.15)
  task.position.set(0.88, 1.35, 0.127)
  table.add(task)
  halo([0.88, 1.4, 0.127], 0.48, table)
  // Wall prints
  const prints = [
    [151, 117, 37, 55],
    [147, 6, 64, 56],
    [183, 248, 46, 31],
    [1519, 44, 92, 187],
    [732, 76, 290, 251],
    [121, 297, 155, 131],
    [728, 163, 300, 222],
  ]
  function art(x: number, y: number, w: number, h: number, i: number, parent: T.Object3D) {
    box([x, y, 0], [w + 0.033, h + 0.033, 0.019], i > 2 ? trim : cream, 0, parent)
    box([x, y, 0.011], [w, h, 0.01], cream, 0, parent)
    const [a, b, u, v] = prints[i]
    plane([x, y, 0.018], w * 0.9, h * 0.9, pbr(0xffffff, detail(a, b, u, v, i % 2 ? 'noon' : 'room')), parent)
  }
  const left = group([-2.183, 0, 0.05])
  left.rotation.y = pi / 2
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 5; i++)
      art(
        -1.35 + i * 0.341,
        1.615 + j * 0.321 + rnd() * 0.05,
        0.235 + rnd() * 0.067,
        0.21 + rnd() * 0.062,
        (j * 5 + i) % 7,
        left,
      )
  const right = group([2.18, 0, 0.33])
  right.rotation.y = -pi / 2
  art(-0.56, 1.731, 0.66, 0.934, 3, right)
  art(0.35, 1.6, 0.92, 0.718, 4, right)
  art(0.98, 1.51, 0.23, 0.292, 2, right)
  const rear = group([0.47, 0, 2.179])
  rear.rotation.y = pi
  for (let j = 0; j < 4; j++) art(-0.9 + j * 0.57, 1.5, 0.45, 0.59, j + 2, rear)
  box([0.5, 0.41, 1.94], [2, 0.77, 0.48], walnut, 0.015)
  shadow(0.5, 0.02, 1.95, 3.7, 1)
  for (let j = 0; j < 4; j++) {
    box([-0.24 + j * 0.49, 0.4, 1.687], [0.472, 0.69, 0.027], oak, 0.006)
    ball([-0.12 + j * 0.49, 0.48, 1.658], [0.02, 0.02, 0.02], brass)
  }
  const door = group([-2.1, 0, 2.165])
  box([0.478, 1.082, 0], [0.956, 2.164, 0.067], walnut, 0.011, door)
  ball([0.838, 1, -0.07], [0.052, 0.052, 0.049], brass, door)
  for (let j = 0; j < 2; j++) box([0.48, 0.53 + j * 1.06, -0.039], [0.77, 0.91, 0.029], trim, 0.01, door)
  for (const i of [0, 1]) box([-2.133 + i * 1.026, 1.12, 2.16], [0.07, 2.24, 0.09], trim)
  box([-1.62, 2.195, 2.16], [1.07, 0.07, 0.09], trim)
  // Chair
  const chair = group([-0.99, 0, 0.42])
  chair.rotation.y = -pi / 2 + 0.23
  cyl([0, 0.28, 0], 0.036, 0.047, 0.43, steel, chair)
  shadow(0, 0.023, 0, 1.25, 1.14, chair)
  for (let i = 0; i < 5; i++) {
    const leg = group([0, 0.09, 0], chair)
    leg.rotation.y = i * pi * 0.4
    box([0, 0, 0.183], [0.043, 0.033, 0.37], dark, 0.009, leg)
    ball([0, -0.031, 0.34], [0.027, 0.042, 0.041], dark, leg)
  }
  box([0, 0.488, 0], [0.6, 0.147, 0.564], leather, 0.071, chair)
  box([0, 0.791, -0.288], [0.553, 0.73, 0.14], leather, 0.069, chair).rotation.x = -0.159
  for (const s of [-1, 1])
    wire(
      [
        [s * 0.283, 0.441, 0.15],
        [s * 0.306, 0.681, 0.173],
        [s * 0.303, 0.699, -0.22],
        [s * 0.273, 0.623, -0.26],
      ],
      dark,
      0.023,
      chair,
    )
  box([0.099, 0.931, -0.377], [0.287, 0.51, 0.07], throwMat, 0.032, chair).rotation.x = -0.16
  // Hand-shaped acoustic body and frets
  const guitar = group([-0.86, 0.065, -1.695])
  guitar.rotation.z = 0.144
  guitar.rotation.x = -0.12
  const outline = new T.Shape()
  outline.moveTo(0, 0)
  outline.bezierCurveTo(-0.189, 0, -0.219, 0.133, -0.141, 0.237)
  outline.bezierCurveTo(-0.095, 0.31, -0.231, 0.437, 0, 0.464)
  outline.bezierCurveTo(0.231, 0.437, 0.095, 0.31, 0.141, 0.237)
  outline.bezierCurveTo(0.219, 0.133, 0.189, 0, 0, 0)
  mesh(
    new T.ExtrudeGeometry(outline, {
      depth: 0.106,
      bevelThickness: 0.009,
      bevelSize: 0.009,
      bevelSegments: 3,
    }),
    oak,
    [0, 0, 0],
    guitar,
  )
  cyl([0, 0.296, 0.117], 0.063, 0.063, 0.009, dark, guitar).rotation.x = pi / 2
  box([0, 0.628, 0.099], [0.058, 0.543, 0.041], trim, 0.005, guitar)
  box([0, 0.927, 0.099], [0.082, 0.168, 0.05], walnut, 0.009, guitar)
  box([0, 0.14, 0.125], [0.153, 0.035, 0.025], trim, 0, guitar)
  for (let j = 0; j < 15; j++) box([0, 0.38 + j * 0.031, 0.12], [0.06, 0.002, 0.002], brass, 0, guitar)
  for (let j = 0; j < 6; j++) box([-0.021 + j * 0.008, 0.551, 0.13], [0.001, 0.822, 0.002], cream, 0, guitar)
  box([-0.544, 0.19, -1.88], [0.523, 0.36, 0.29], leather, 0.019)
  box([-0.544, 0.171, -1.729], [0.477, 0.27, 0.022], walnut, 0.007)
  // Leaf clusters
  const leafM = [0x3b591f, 0x51692c, 0x7c943e, 0x869532].map((x) => pbr(x))
  const leafG = new T.SphereGeometry(1, 14, 10)
  const verts = leafG.attributes.position
  for (let i = 0; i < verts.count; i++) {
    let x = verts.getX(i),
      y = verts.getY(i),
      z = verts.getZ(i)
    verts.setXYZ(i, x, y * 0.25 - 3.7 * x * x + 1.8 * Math.abs(z), z * (1 - 0.59 * x))
  }
  leafG.computeVertexNormals()
  function plant(x: number, y: number, z: number, s: number) {
    const pot = group([x, y, z])
    pot.scale.setScalar(s)
    cyl([0, 0.13, 0], 0.153, 0.125, 0.26, walnut, pot)
    cyl([0, 0.245, 0], 0.163, 0.163, 0.041, oak, pot)
    cyl([0, 0.268, 0], 0.145, 0.145, 0.008, trim, pot)
    shadow(0, 0.005, 0, 0.6, 0.6, pot)
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4,
        r = 0.15 + rnd() * 0.17,
        h = 0.42 + rnd() * 0.52,
        u = r * Math.cos(a),
        v = r * Math.sin(a)
      wire(
        [
          [0, 0.253, 0],
          [u * 0.59, h * 0.82, v * 0.5],
          [u, h, v],
        ],
        leafM[0],
        0.006,
        pot,
      )
      for (let j = 0; j < 6; j++) {
        const b = a + j * 2.4
        const l = mesh(
          leafG,
          leafM[j % 4],
          [u * 0.84 + 0.074 * Math.cos(b), h - 0.11 + j * 0.029, v * 0.84 + 0.074 * Math.sin(b)],
          pot,
        )
        l.scale.set(0.112, 0.012, 0.046)
        l.rotation.order = 'YXZ'
        l.rotation.set(rnd() - 0.5, -b, rnd() - 0.48)
      }
    }
  }
  plant(-0.187, 0.019, -1.715, 1.18)
  plant(0.99, 0.81, -2.039, 0.48)
  plant(-0.536, 0.81, -2.057, 0.38)
  plant(-2.003, 1.726, -0.335, 0.79)
  plant(1.178, 0.797, 1.935, 1)
  // Pothos vines draped over the shelves
  for (const [x, y, z] of [
    [1.463, 2.676, -1.642],
    [-1.926, 1.755, -0.652],
  ]) {
    for (let i = 0; i < 5; i++) {
      const length = 0.28 + rnd() * 0.78
      const trace: XYZ[] = []
      for (let j = 0; j < 16; j++) {
        const u = x + 0.061 * Math.sin(i * 13 + j * 0.44),
          v = y - (j * length) / 16,
          w = z + 0.077 * Math.sin(i * 5 + j * 0.66)
        trace.push([u, v, w])
        const leaf = mesh(leafG, leafM[(j + 1) % 4], [u, v, w])
        leaf.rotation.set(0.48 + rnd(), rnd() * 5, (-0.9 + rnd()) * 1.8)
        leaf.scale.set(0.082, 0.009, 0.047)
      }
      wire(trace, leafM[0], 0.0024)
    }
  }
  // Keepsakes on the wall behind the door
  const postcards = group([-1.56, 1.5, 2.18])
  postcards.rotation.y = pi
  for (const [i, a] of [-0.133, 0.046, 0.17].entries()) {
    const card = group([i * 0.19 - 0.175, -i * 0.207 + 0.17, 0.012], postcards)
    card.rotation.z = a
    box([0, 0, 0], [0.29, 0.196, 0.004], cream, 0, card)
    plane(
      [0, 0.007, 0.003],
      0.268,
      0.157,
      raw(detail(i === 1 ? 769 : 1, i === 2 ? 513 : 1, 766, 510, 'views')),
      card,
    )
    ball([0, 0.082, 0.009], [0.008, 0.008, 0.009], brass, card)
  }
  const noteGlow = new T.PointLight(0xffc681, 0.21, 1.52)
  noteGlow.position.set(-1.47, 1.76, 1.74)
  scene.add(noteGlow)
  const clockFace = canvasMap(256, 256, () => {})
  plane(
    [-0.86, 1.66, 2.177],
    0.276,
    0.276,
    new T.MeshBasicMaterial({ map: clockFace, transparent: true }),
  ).rotation.y = pi
  const clockCanvas = clockFace.image.getContext('2d')!
  let previousTime = 0
  function tick() {
    const d = new Date()
    if (previousTime === d.getSeconds()) return
    previousTime = d.getSeconds()
    const c = clockCanvas
    c.save()
    c.translate(128, 128)
    c.fillStyle = '#e3cfa9'
    c.lineWidth = 13
    c.strokeStyle = '#563321'
    c.beginPath()
    c.arc(0, 0, 120, 0, pi * 2)
    c.fill()
    c.stroke()
    for (let j = 0; j < 12; j++) {
      c.rotate(pi / 6)
      c.fillStyle = '#422413'
      c.fillRect(-2, 91, 4, 13)
    }
    for (const [a, w, h] of [
      [((d.getHours() + d.getMinutes() / 60) * pi) / 6, 9, 58],
      [(d.getMinutes() * pi) / 30, 6, 86],
      [(d.getSeconds() * pi) / 30, 2, 97],
    ]) {
      c.save()
      c.rotate(a)
      c.fillRect(-w * 0.5, -h, w, h + 11)
      c.restore()
    }
    c.restore()
    clockFace.needsUpdate = true
  }
  // Batch static geometry by material.
  scene.updateMatrixWorld()
  const batches = new Map<string, T.Mesh[]>()
  scene.traverse((o) => {
    if (
      !(o instanceof T.Mesh) ||
      o.material.transparent ||
      o === indicator ||
      o === recordStripe ||
      o === disc ||
      o.parent === door ||
      o.parent === chair ||
      o.parent?.parent === chair
    )
      return
    const k = o.material.uuid + o.castShadow
    if (!batches.has(k)) batches.set(k, [])
    batches.get(k)!.push(o)
  })
  for (const list of batches.values()) {
    if (list.length < 3) continue
    const geo = list.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
      g.applyMatrix4(o.matrixWorld)
      o.removeFromParent()
      return g
    })
    const joined = mergeGeometries(geo)
    if (joined) mesh(joined, list[0].material as Mat, [0, 0, 0], scene, list[0].castShadow)
    geo.forEach((g) => g.dispose())
  }
  const rainG = new T.BufferGeometry()
  const drops = new Float32Array(300 * 3)
  for (let i = 0; i < drops.length; i++)
    drops[i] = (rnd() - 0.5) * (i % 3 === 0 ? 2.64 : i % 3 === 1 ? 1.57 : 0.02)
  rainG.setAttribute('position', new T.BufferAttribute(drops, 3))
  const rain = new T.Points(
    rainG,
    new T.PointsMaterial({ size: 0.011, color: 0xb1c8db, transparent: true, opacity: 0.64 }),
  )
  rain.position.set(0, 1.6, -2.183)
  scene.add(rain)
  const dust = new T.Points(
    new T.BufferGeometry().setAttribute(
      'position',
      new T.BufferAttribute(
        Float32Array.from({ length: 780 }, () => rnd() * 4 - 2),
        3,
      ),
    ),
    new T.PointsMaterial({ size: 0.005, color: 0xffe6ac, transparent: true, opacity: 0.49 }),
  )
  dust.position.y = 1.3
  scene.add(dust)
  let last = '',
    closed = state.curtain
  return (t: number, sitting: boolean, opened: boolean) => {
    const { light, gold } = lighting()
    const key = [Math.round(state.minute), state.weather].join(',')
    if (key !== last) {
      updateSky(light, gold)
      last = key
    }
    tick()
    indicator.visible = state.music
    if (state.music && !reduced) recordStripe.rotation.y = t * 3.49
    const skyStrength = state.weather ? 0 : gold * light
    skyGlow.material.opacity = skyStrength * 0.73
    sunlight.value = skyStrength * (1 - closed)
    if (!reduced) city.offset.x = Math.sin(t * 0.035) * 0.008
    const power = state.lamp / 85
    lampLight.intensity = 0.93 * power
    lit.color.setRGB(0.146 + 1.74 * power, 0.102 + 0.594 * power, 0.065 + 0.108 * power)
    lightGlow.material.opacity = 0.44 * power
    door.rotation.y += (Number(opened) * 1.61 - door.rotation.y) * (reduced ? 1 : 0.13)
    chair.visible = !sitting
    rain.visible = state.weather > 1
    sky.color.setScalar(1.3 - state.weather * 0.23)
    dust.material.opacity = light * 0.44
    if (!reduced) {
      dust.rotation.y = t * 0.018
      dust.position.y = 1 + Math.sin(t * 0.22) * 0.23
    }
    if (rain.visible) {
      for (let i = 1; i < drops.length; i += 3)
        drops[i] = 0.79 - ((t * ((i % 11) + 1) * 0.21 + i * 0.34) % 1.57)
      rainG.attributes.position.needsUpdate = true
    }
    closed += (state.curtain - closed) * 0.085
    curtains.forEach((o, k) => {
      const p = o.geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        const u = (i % 81) / 80,
          v = Math.floor(i / 81) / 18
        const wave = Math.cos(u * 47 + v * 2 + (reduced ? 0 : Math.sin(t * 0.84 + v * 3) * 0.37))
        p.setXYZ(
          i,
          (k ? 1 : -1) * u * (0.391 + 1.045 * closed + 0.086 * v),
          1.15 - v * 2.3 + 0.023 * v * wave,
          0.063 * wave + 0.027 * Math.sin(u * 18 + v * 4 + (reduced ? 0 : t)),
        )
      }
      p.needsUpdate = true
      o.geometry.computeVertexNormals()
    })
  }
}
