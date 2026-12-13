import * as T from 'three'
import { fog, shared, scene, camera } from './render'
export const V = T.Vector3,
  pi = Math.PI
let seed = 3703
export const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
export const pick = <A>(a: A[]) => a[Math.floor(rand() * a.length)]
export const rgb = (hex: number, k = 1) => new T.Color(hex).convertLinearToSRGB().multiplyScalar(k)
export const coal = 0x12171f,
  zinc = 0x414c54,
  rust = 0x754443,
  red = 0xff392c,
  ice = 0x58f5ff,
  amber = 0xff9d48,
  ivory = 0xffeed6
export const moving: ((time: number) => void)[] = []
export const limits: number[][] = []
const material = new T.ShaderMaterial({
  uniforms: shared,
  vertexShader: `
 attribute float kind;
 varying float id;
 varying vec3 world,n,col;
 void main(){
 id=kind;col=instanceColor;
 world=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
 n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,
  fragmentShader:
    fog +
    `
 varying vec3 world,n,col;
 varying float id;
 void main(){
 vec3 p=world;
 vec3 c=col;
 float dist=distance(cameraPosition,p);
 if(id<2.5){
 vec3 N=normalize(n);
 vec2 q=abs(N.x)>.6?p.zy:p.xy;
 if(abs(N.y)>.65)q=p.xz;
 float variation=hash(floor(q*vec2(1.,.5)));
 float streak=noise(q*vec2(13.,.7));
 float grime=.68+.13*variation+.11*streak+.13*hash(floor(q*53.));
 vec3 ambient=vec3(.25,.34,.44)+vec3(.18,.2,.2)*N.y+uDawn*vec3(.53,.32,.23)*(.55+.44*N.x);
 ambient+=.11*abs(N.x);
 float x=mod(p.x+17.,34.)-17.;
 
 float l=min(1.,max(0.,1.-abs(p.y-3.)*.15));
 float b=cos(p.z*1.02+x)*.5+.5;
 vec3 hue=x<0.?vec3(1.,.135,.045):vec3(.05,.56,.77);
 vec3 lit=hue*(.25+b)*l*(1.-smoothstep(3.,8.,abs(x)))+.63*hue*l;
 if(p.y<2.7)lit*=.39+.78*smoothstep(.1,2.7,p.y);
 float spill=exp(-abs(abs(x)-5.)*.94-abs(p.y-5.4)*.34);
 lit+=hue*spill*.81;
 vec3 R=reflect(normalize(p-cameraPosition),N);
 float rim=pow(1.-abs(dot(N,normalize(p-cameraPosition))),4.);
 c=(ambient+lit)*col*grime*.81+rim*(lit+.16)*.145;
 c+=max(0.,R.y)*vec3(.032,.064,.086);
 if(id>1.5)c*=.32;
 if(id>.5&&id<1.5&&abs(N.y)<.7){
 float code=hash(floor((p.xz+vec2(17.,6.))/vec2(34.,36.)));
 vec2 grid=q*vec2(.5+floor(code*4.)*.18,.34)+code*134.;
 vec2 cell=floor(grid),f=fract(grid);
 float u=hash(cell);
 float floorId=hash(vec2(cell.y,code));
 float on=step(.52+code*.33,u);
 float window=step(.19,f.x)*step(f.x,.92)*step(.15,f.y)*step(f.y,.71);
 window*=step(.026,abs(f.x-.58));
 vec3 light=mix(vec3(.22,.58,.73),vec3(.98,.69,.4),step(.71,hash(cell+1.)));
 float blind=step(hash(cell-3.)*.58,f.y);
 vec3 inside=light*(.23+.8*floorId)*on*(.3+.7*blind)*(.66+.24*f.y+.15*step(.6,f.y));
 inside*=.65+.35*step(.14,hash(floor(grid*vec2(4,1))));
 c=mix(c,inside+vec3(.019,.03,.042),window);
 c*=.59+.29*step(.06,f.y);
 }
 }else if(id>3.5){
 c*=.56+.41*abs(n.z)+.12*sin(world.y*126.);
 }
 gl_FragColor=vec4(mist(c,p),1.);
 }`,
})
type Batch = {
  shape: T.BufferGeometry
  matrices: T.Matrix4[]
  colors: T.Color[]
  kinds: number[]
  near: boolean
  parents: T.Object3D[]
}
const batches = new Map<string, Batch>(),
  detail: T.InstancedMesh[] = []
const cube = new T.BoxGeometry(),
  pipe = new T.CylinderGeometry(0.5, 0.5, 1, 10),
  orb = new T.SphereGeometry(0.5, 12, 9)
const dummy = new T.Object3D()
export let root: T.Object3D = scene
export function group(g: T.Object3D = scene) {
  root = g
}
export function block(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color = coal,
  kind = 0,
  gain = 1,
  ry = 0,
  rx = 0,
  rz = 0,
  shape: T.BufferGeometry = cube,
  near = false,
) {
  const k =
    root === scene
      ? root.id + '_' + shape.id + '_' + Math.floor(x / 37) + '_' + Math.floor(z / 37) + '_' + near
      : 'actor_' + shape.id
  if (!batches.has(k)) batches.set(k, { shape, matrices: [], colors: [], kinds: [], near, parents: [] })
  const b = batches.get(k)!
  dummy.position.set(x, y, z)
  dummy.scale.set(w, h, d)
  dummy.rotation.set(rx, ry, rz, 'YXZ')
  dummy.updateMatrix()
  if (root !== scene) b.parents.push(root)
  b.matrices.push(dummy.matrix.clone())
  b.colors.push(rgb(color, gain))
  b.kinds.push(kind)
}
export function pole(
  x: number,
  y: number,
  z: number,
  d: number,
  h: number,
  color = zinc,
  angle = 0,
  kind = 0,
  gain = 1,
) {
  block(x, y, z, d, h, d, color, kind, gain, 0, 0, angle, pipe)
}
export function ball(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number,
  kind = 0,
  gain = 1,
) {
  block(x, y, z, w, h, d, color, kind, gain, 0, 0, 0, orb)
}
export function build() {
  for (const b of batches.values()) {
    const geo = b.shape.clone()
    geo.setAttribute('kind', new T.InstancedBufferAttribute(new Float32Array(b.kinds), 1))
    const mesh = new T.InstancedMesh(geo, material, b.matrices.length)
    b.matrices.forEach((m, i) => {
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, b.colors[i])
    })
    if (b.parents.length) {
      // Pack animated props by geometry. Only their transforms change per frame.
      mesh.frustumCulled = false
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      const transform = new T.Matrix4()
      moving.push(() => {
        let last: T.Object3D | undefined
        b.parents.forEach((parent, i) => {
          if (parent !== last) parent.updateWorldMatrix(true, false)
          last = parent
          mesh.setMatrixAt(i, transform.multiplyMatrices(parent.matrixWorld, b.matrices[i]))
        })
        mesh.instanceMatrix.needsUpdate = true
      })
    } else mesh.computeBoundingSphere()
    scene.add(mesh)
    if (b.near) detail.push(mesh)
  }
  batches.clear()
}
export const closeup: T.Object3D[] = []
export function visibility() {
  for (const o of detail) o.visible = o.boundingSphere!.center.distanceTo(camera.position) < 65
  for (const o of closeup) o.visible = o.position.distanceTo(camera.position) < 58
}
export function cable(a: number[], b: number[], sag: number, r = 0.022, color = coal) {
  const start = new V(...a),
    end = new V(...b),
    mid = start.clone().lerp(end, 0.5)
  mid.y -= 2 * sag
  const wire = new T.Mesh(
    new T.TubeGeometry(new T.QuadraticBezierCurve3(start, mid, end), 16, r, 5, false),
    new T.MeshBasicMaterial({ color: rgb(color, 0.51) }),
  )
  scene.add(wire)
}
export function texture(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d')!)
  const tex = new T.CanvasTexture(canvas)
  tex.anisotropy = 4
  return tex
}
const halo = texture(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  ;[1, 0.6, 0.26, 0.09, 0.025, 0].forEach((a, i) =>
    g.addColorStop([0, 0.06, 0.2, 0.42, 0.68, 1][i], 'rgba(255,255,255,' + a + ')'),
  )
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
export function glow(x: number, y: number, z: number, c: number, w: number, h: number, k: number) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      color: rgb(c, k),
    }),
  )
  sprite.position.set(x, y, z)
  sprite.scale.set(w, h, 1)
  root.add(sprite)
  if (root === scene) closeup.push(sprite)
  return sprite
}
