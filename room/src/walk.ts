import * as T from 'three'
import { build } from './models'
import { $, clamp, lighting, state, mix, objects, byId, ease, reduced, type XYZ } from './state'
import { aperture, focus } from './scenery'
import { spatial } from './audio'

export function create() {
  const scene = new T.Scene()
  const renderer = new T.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.autoUpdate = false
  $('#walk').append(renderer.domElement)
  const camera = new T.PerspectiveCamera(62, 1, 0.03, 20)
  camera.rotation.order = 'YXZ'
  const sun = new T.DirectionalLight(0xffcb81, 3.38)
  sun.position.set(-2, 3.16, -7.65)
  sun.target.position.set(0.32, 0.05, 1)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3, bottom: -3, near: 1, far: 15 })
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.normalBias = 0.012
  sun.shadow.bias = -0.0003
  sun.shadow.radius = 3
  const ambient = new T.HemisphereLight(0xffe8ce, 0xf8c8a2, 1.7)
  const bounce = new T.PointLight(0xffd5a3, 2.7, 5)
  bounce.position.set(0, 1.88, -1.55)
  scene.add(ambient, sun, sun.target, bounce)
  const animate = build(scene)
  const home = [0, 1.399, 2.055, 0, -0.181]
  let pose = [...home],
    yaw = 0,
    pitch = home[4],
    zoom = 62
  let scale = Math.min(devicePixelRatio, 1.4),
    slow = 0,
    lastKey = '',
    seated = false,
    opened = false,
    walking = 0
  let fly: { start: number; from: number[]; end: number[]; duration: number } | null = null
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(scale)
    renderer.setSize(innerWidth, innerHeight)
  }
  resize()
  const points = objects.map((o) => ({ id: o.id, world: new T.Vector3(...o.pt) }))
  function look(dx: number, dy: number) {
    fly = null
    yaw -= ((dx * zoom) / 62) * 0.0033
    pitch = clamp(pitch - ((dy * zoom) / 62) * 0.0033, -1.36, 1.28)
  }
  function go(pos: XYZ, target: XYZ, sit = false, door = false) {
    seated = sit
    opened = door
    const v = new T.Vector3(...target).sub(new T.Vector3(...pos)).normalize()
    yaw = Math.atan2(-v.x, -v.z)
    yaw += Math.round((pose[3] - yaw) / (2 * Math.PI)) * Math.PI * 2
    pitch = Math.asin(v.y)
    fly = {
      start: performance.now(),
      from: pose.slice(),
      end: [...pos, yaw, pitch],
      duration: reduced ? 1 : 1100,
    }
  }
  function visit(id: string) {
    const dest: Record<string, XYZ> = {
      desk: [-0.63, 1.31, 0.02],
      chair: [-1.03, 1.19, 0.33],
      books: [1.16, 1.37, -0.8],
      music: [1.26, 1.28, -0.91],
      window: [0.03, 1.58, -1.46],
      door: [-1.18, 1.48, 1.15],
      lamp: [0.75, 1.21, -0.45],
      journal: [-0.81, 1.32, 0.9],
      guitar: [-0.39, 1.02, -0.68],
      curtain: [0.16, 1.44, -0.98],
      bed: [-0.26, 1.15, 1.65],
      camera: [-0.76, 1.25, 1.27],
    }
    go(
      dest[id],
      id === 'chair'
        ? [-1.92, 1.127, 0.1]
        : id === 'window'
          ? [0.1, 1.55, -4.5]
          : id === 'door'
            ? [-1.56, 1.39, 2.19]
            : byId(id).pt,
      id === 'chair',
      id === 'door',
    )
  }
  function reset() {
    seated = false
    opened = false
    fly = null
    pose = [...home]
    yaw = 0
    pitch = home[4]
    zoom = 62
  }
  const collision = (x: number, z: number) =>
    (x < -1.27 && z > -1.415 && z < 1.57) ||
    (x > 0.08 && z > -0.72 && z < 1.42) ||
    (x > 1.25 && z < -0.65) ||
    (x < 0.01 && x > -1.18 && z < -1.35) ||
    (x > -0.64 && x < 1.66 && z > 1.56 && pose[2] < 1.57) ||
    (x < -0.66 && x > -1.3 && z > 0.03 && z < 0.81 && !seated)
  // Use a depth texture to focus the lens in photography mode
  const rt = new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1) })
  const lensScene = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const lens = new T.ShaderMaterial({
    uniforms: {
      frame: { value: rt.texture },
      depth: { value: rt.depthTexture },
      sharp: { value: 1 },
      blur: { value: 1 },
      aspect: { value: 1 },
    },
    vertexShader: 'varying vec2 coord; void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 coord;uniform sampler2D frame,depth;uniform float sharp,blur,aspect;
  void main(){
   float z=texture2D(depth,coord).x;
   float d=.6/(20.-19.97*z);
   float r=clamp(abs(d-sharp)/max(.1,d),0.,1.)*blur*.001;
   vec3 col=texture2D(frame,coord).rgb;
   for(int i=1;i<27;i++){
    float a=float(i)*2.4;
    vec2 offset=vec2(cos(a)/aspect,sin(a))*sqrt(float(i)/27.)*r;
    col+=texture2D(frame,coord+offset).rgb;
   }
   gl_FragColor=vec4(col/27.,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`,
  })
  lensScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), lens))
  function render(t: number, dt: number, mx: number, mz: number) {
    if (dt > 0.04 && scale > 0.61) slow++
    else slow = Math.max(0, slow - 1)
    if (slow > 30) {
      slow = 0
      scale = Math.max(0.6, scale * 0.8)
      resize()
    }
    const moving = Math.hypot(mx, mz)
    if (moving > 0.03) {
      if (seated) {
        seated = false
        pose[0] = -0.49
        pose[1] = 1.39
      }
      fly = null
      opened = false
      const step = (Math.min(0.08, dt) * 1.46) / Math.max(1, moving)
      const nx = clamp(pose[0] + (mx * Math.cos(yaw) + mz * Math.sin(yaw)) * step, -2.01, 2.01)
      const nz = clamp(pose[2] + (mz * Math.cos(yaw) - mx * Math.sin(yaw)) * step, -1.82, 2.055)
      if (!collision(nx, pose[2])) pose[0] = nx
      if (!collision(pose[0], nz)) pose[2] = nz
      walking += step * 6
      pose[1] = mix(pose[1], 1.46, 0.13)
    }
    const inertia = reduced ? 1 : 1 - Math.exp(-dt * 15)
    if (fly) {
      const progress = clamp((performance.now() - fly.start) / fly.duration)
      pose = fly.from.map((v, i) => mix(v, fly!.end[i], ease(progress)))
      if (progress === 1) fly = null
    } else {
      pose[3] = mix(pose[3], yaw, inertia)
      pose[4] = mix(pose[4], pitch, inertia)
    }
    camera.position.set(
      pose[0],
      pose[1] + (reduced ? 0 : 0.003 * Math.sin(t) + 0.012 * Math.sin(walking)),
      pose[2],
    )
    camera.rotation.set(pose[4], pose[3], 0)
    camera.fov = mix(camera.fov, zoom, inertia)
    camera.updateProjectionMatrix()
    const { light, gold, blue } = lighting()
    const day = light * (1 - state.curtain * 0.63) * (1 - state.weather * 0.19)
    sun.intensity = state.weather === 0 ? day * 6.12 : 0.16
    sun.color.set(0xfffaf0).lerp(new T.Color(0xffab52), gold)
    ambient.intensity = 0.38 + day * 0.86
    ambient.color
      .set(0x5576ae)
      .lerp(new T.Color(0xfff8ef), day)
      .lerp(new T.Color(0xffcb98), gold * day * 0.66)
    ambient.groundColor.set(0x3e435f).lerp(new T.Color(0xcd8b62), day)
    bounce.intensity = 0.48 + day * 1.44
    bounce.color.set(0x3854af).lerp(sun.color, day * (1 - blue))
    renderer.toneMappingExposure = 0.84 + day * 0.05
    animate(t, seated, opened)
    const key = [state.curtain, opened, seated].join()
    if (key !== lastKey) {
      lastKey = key
      renderer.shadowMap.needsUpdate = true
    }
    if (aperture) {
      rt.setSize(renderer.domElement.width, renderer.domElement.height)
      renderer.setRenderTarget(rt)
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      lens.uniforms.sharp.value = 0.25 + focus * 4.8
      lens.uniforms.blur.value = aperture
      lens.uniforms.aspect.value = camera.aspect
      renderer.render(lensScene, flat)
    } else renderer.render(scene, camera)
    spatial(pose[3], pose[0], pose[2])
    return points.map(({ id, world }) => {
      const v = world.clone().project(camera)
      return {
        id,
        x: ((v.x + 1) * innerWidth) / 2,
        y: ((1 - v.y) * innerHeight) / 2,
        dist: v.z > 1 || v.z < 0 ? 99 : world.distanceTo(camera.position),
      }
    })
  }
  return {
    render,
    look,
    visit,
    reset,
    resize,
    canvas: renderer.domElement,
    zoom: (n: number) => {
      zoom = clamp(zoom + n, 25, 82)
    },
  }
}
