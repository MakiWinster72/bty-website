import * as T from 'three'
export const shared = {
  uTime: { value: 0 },
  uRain: { value: 0.65 },
  uDawn: { value: 0 },
  uFog: { value: new T.Vector3(0.19, 0.46, 0.56) },
}
export const fog = `
uniform float uTime,uDawn,uRain;
uniform vec3 uFog;
float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec3 mist(vec3 c,vec3 p){
 float d=distance(cameraPosition,p);
 float h=max(0.,p.y)*.028;
 vec3 f=mix(uFog,vec3(.045,.113,.207)+uDawn*vec3(.42,.36,.31),1.-exp(-h*.85));
 float m=1.-exp(-d*(.013+.008*uRain)*(.55+.45/(1.+h)));
 return mix(c,f,m*m*(2.-m));
}
`
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(61, 1, 0.075, 390)
const mirror = camera.clone()
camera.rotation.order = mirror.rotation.order = 'YXZ'
export const renderer = new T.WebGLRenderer({
  canvas: document.querySelector('canvas')!,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
})
const hdr = renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType
const target = (depthBuffer = true) => new T.WebGLRenderTarget(1, 1, { type: hdr, depthBuffer })
const frame = target(),
  reflection = target(),
  levels = [target(false), target(false), target(false), target(false)]
const road = new T.Mesh(
  new T.PlaneGeometry(600, 600),
  new T.ShaderMaterial({
    uniforms: { ...shared, city: { value: reflection.texture } },
    vertexShader: `varying vec3 world; varying vec4 proj;
 void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=proj=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader:
      fog +
      `
 uniform sampler2D city;
 varying vec3 world; varying vec4 proj;
 void main(){
 vec2 uv=proj.xy/proj.w*vec2(.5,-.5)+.5;
 vec2 q=world.xz;
 float d=distance(cameraPosition,world);
 float coarse=noise(q*vec2(2.,5.))*.45+noise(q*vec2(5.,16.))*.32+noise(q*vec2(19.,51.))*.23;
 float grain=hash(floor(q*175.));
 float wet=smoothstep(.29,.62,noise(q*1.3)*.38+noise(q*.45)*.62+.12*uRain);
 float rough=(1.15-.93*wet);
 float t=uTime*1.65;
 vec2 cell=q*2.2;
 float life=fract(t+hash(floor(cell)));
 float ripple=sin((length(fract(cell)-.5)-life*.48)*65.)*(1.-life)*uRain*(1.-smoothstep(0.,.15,abs(length(fract(cell)-.5)-life*.48)));
 float n=(coarse-.5)*rough+(grain-.5)*.14+.16*ripple;
 uv+=vec2(n*.09,(n*.34+.03*(noise(q*12.)-.5)))*min(1.,8./d);
 float r=(.001+.017*rough)*min(1.,9./d);
 vec3 refl=texture2D(city,uv).rgb*.4;
 for(int i=1;i<4;i++){
 vec2 off=vec2(r*.25,r)*float(i);
 refl+=.1*(texture2D(city,uv+off).rgb+texture2D(city,uv-off).rgb);
 }
 vec2 s=abs(mod(q+vec2(17,17),vec2(34,36))-vec2(17,18));
 float mark=step(abs(s.x-3.65),.048)+step(s.x,.055)*step(2.,mod(q.y,4.));
 mark*=step(7.,s.y);
 mark+=step(s.x,3.35)*step(abs(s.y-6.),.91)*step(.48,fract(q.x*1.36));
 mark*=smoothstep(.13,.58,coarse+grain*.27);
 float fres=pow(1.-abs(cameraPosition.y)/d,3.);
 vec3 base=vec3(.037,.052,.067)*(grain+.52)+mark*vec3(.25,.24,.19);
 vec3 col=base+refl*(.29+wet*.46+fres*.42)*(.65+grain*.32+coarse*.24);
 float rails=exp(-abs(abs(s.x)-1.74)*3.)*step(6.,s.y);
 col*=1.-rails*.17;
 // Pools of light beneath the idle cabs, broken by the aggregate in the asphalt.
 vec2 l=q-vec2(1.69,-13.3);
 col+=vec3(.38,.66,.9)*exp(-abs(abs(l.x)-.66)*2.8-abs(l.y-.75)*.71)*(.16+.48*wet)*grain;
 l=q-vec2(-1.63,-24.3);
 col+=vec3(.9,.046,.02)*exp(-abs(abs(l.x)-.66)*2.4-abs(l.y-.6)*.76)*(.2+.43*wet)*grain;
 gl_FragColor=vec4(mix(col,mist(col,world),.54),1.);
 }`,
  }),
)
road.rotation.x = -Math.PI / 2
scene.add(road)
const sky = new T.Mesh(
  new T.SphereGeometry(340, 24, 16),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: shared,
    vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:
      fog +
      `varying vec3 v;void main(){
 float h=normalize(v).y;
 gl_FragColor=vec4(mix(uFog,vec3(.026,.059,.114)+uDawn*vec3(.24,.36,.48),smoothstep(0.,.9,h)),1.);
 }`,
  }),
)
sky.renderOrder = -2
scene.add(sky)
const postCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
function pass(fragmentShader: string, uniforms: T.ShaderMaterialParameters['uniforms']) {
  return new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: 'varying vec2 v;' + fragmentShader,
    }),
  )
}
const down = { src: { value: frame.texture }, stepSize: { value: new T.Vector2() }, first: { value: 1 } }
const blur = pass(
  `uniform sampler2D src;uniform vec2 stepSize;uniform float first;
 void main(){
 vec3 a=vec3(0);
 for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){
 vec3 b=texture2D(src,v+vec2(i,j)*stepSize).rgb;
 a+=max(vec3(0),b-.54*first)*float((2-abs(i))*(2-abs(j)));
 }gl_FragColor=vec4(a/16.,1.);
 }`,
  down,
)
const finish = pass(
  `uniform sampler2D src,b0,b1,b2,b3;
 void main(){
 vec3 c=texture2D(src,v).rgb;
 vec3 glow=texture2D(b0,v).rgb*.31+texture2D(b1,v).rgb*.45+texture2D(b2,v).rgb*.65+texture2D(b3,v).rgb*.86;
 c+=glow;
 c*=1.12-dot(v-.5,v-.5)*.83;
 c=max(vec3(0),c-.018);
 c=mix(c,1.-.32*exp(-(c-.68)*3.125),step(.68,c));
 float g=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
 gl_FragColor=vec4(c+(g-.5)*.032,1.);
 }`,
  {
    src: { value: frame.texture },
    ...Object.fromEntries(levels.map((l, i) => ['b' + i, { value: l.texture }])),
  },
)
export let quality = 1
let scale = 1,
  elapsed = 0,
  count = 0
export function resize(preset = quality, ratio = 1) {
  quality = preset
  scale = ratio
  reuse = false
  count = elapsed = 0
  const w = innerWidth,
    h = innerHeight
  camera.aspect = w / h
  camera.fov = w < h ? 78 : 61
  camera.updateProjectionMatrix()
  const factor =
    scale *
    Math.min(
      devicePixelRatio,
      preset === 2 ? 2 : 1.5,
      Math.sqrt([640000, 2100000, 4100000][preset] / (w * h)),
    )
  renderer.setSize((w * factor) | 0, (h * factor) | 0, false)
  frame.setSize((w * factor) | 0, (h * factor) | 0)
  const m = preset === 2 ? 0.8 : 0.5
  reflection.setSize((w * factor * m) | 0, (h * factor * m) | 0)
  levels.forEach((l, i) =>
    l.setSize(Math.max(1, frame.width >> (1 + i)), Math.max(1, frame.height >> (1 + i))),
  )
}
let reuse = false
export function draw(dt: number) {
  if (quality === 1 && dt > 0) {
    elapsed += dt
    count++
    if (count > 55) {
      if (elapsed / count > 0.029 && scale > 0.71) resize(1, Math.max(0.7, scale - 0.1))
      else if (elapsed / count < 0.0175 && scale < 1) resize(1, Math.min(1, scale + 0.05))
      elapsed = count = 0
    }
  }
  const a = shared.uDawn.value
  shared.uFog.value.set(0.215 + 0.55 * a, 0.46 + 0.1 * a, 0.59 - 0.075 * a)
  sky.position.copy(camera.position)
  if (
    !reuse ||
    quality !== 0 ||
    Math.abs(mirror.position.y + camera.position.y) > 0.01 ||
    Math.abs(mirror.position.x - camera.position.x) + Math.abs(mirror.position.z - camera.position.z) >
      0.05 ||
    Math.abs(mirror.rotation.y - camera.rotation.y) > 0.001 ||
    Math.abs(mirror.rotation.x + camera.rotation.x) > 0.001
  ) {
    mirror.copy(camera)
    mirror.position.y *= -1
    mirror.rotation.x *= -1
    road.visible = false
    renderer.setRenderTarget(reflection)
    renderer.render(scene, mirror)
    road.visible = true
    reuse = true
  } else reuse = false
  renderer.setRenderTarget(frame)
  renderer.render(scene, camera)
  let prev = frame
  for (const level of levels) {
    down.src.value = prev.texture
    down.first.value = +(prev === frame)
    down.stepSize.value.set(1.22 / prev.width, 1.22 / prev.height)
    renderer.setRenderTarget(level)
    renderer.render(blur, postCamera)
    prev = level
  }
  renderer.setRenderTarget(null)
  renderer.render(finish, postCamera)
}
export function dispose() {
  const assets = new Set<T.BufferGeometry | T.Material | T.Texture>()
  for (const root of [scene, blur, finish])
    root.traverse((obj) => {
      if (
        obj instanceof T.Mesh ||
        obj instanceof T.Line ||
        obj instanceof T.Points ||
        obj instanceof T.Sprite
      ) {
        assets.add(obj.geometry)
        assets.add(obj.material)
        if (obj.material.map) assets.add(obj.material.map)
        if (obj.material.uniforms?.board) assets.add(obj.material.uniforms.board.value)
        if (obj instanceof T.InstancedMesh) obj.dispose()
      }
    })
  assets.forEach((item) => item.dispose())
  ;[frame, reflection, ...levels].forEach((t) => t.dispose())
  renderer.dispose()
}
