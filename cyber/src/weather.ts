import * as T from 'three'
import { fog, scene, shared } from './render'
import { glow, moving, pi, rand, texture } from './blocks'

// Each filament is a separate curve so the sculpture has parallax from every street.
export function medusa() {
  const jelly = new T.Group()
  scene.add(jelly)
  const skin = new T.ShaderMaterial({
    uniforms: shared,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
 uniform float uTime;
 varying vec2 v;varying float facing;
 void main(){
 v=uv;vec3 p=position; float a=v.x*6.283;
 p.xz*=1.+.022*cos(a*16.)-.064*sin(uTime*1.7+v.y*3.);
 p.y+=.12*cos(a*16.)*(1.-v.y)+.18*sin(uTime*1.7+v.y*2.);
 vec4 mv=modelViewMatrix*vec4(p,1.);
 facing=abs(dot(normalize(normalMatrix*normal),normalize(mv.xyz)));
 gl_Position=projectionMatrix*mv;
 }`,
    fragmentShader:
      fog +
      `
 varying vec2 v;varying float facing;
 void main(){
 float a=v.x*6.283;
 float fleck=hash(floor(v*vec2(320.,125.)));
 float vein=pow(.5+.5*sin(a*16.+sin(v.y*12.)*.33),8.);
 float edge=pow(1.-facing,3.);
 float ring=pow(1.-v.y,14.);
 float pulses=.5+.5*cos(v.y*250.+a*2.-uTime*6.);
 float f=.052+.2*vein+.3*edge+ring*.38+.02*pulses+.19*pow(fleck,7.);
 vec3 color=mix(vec3(1.,.063,.22),vec3(1.,.48,.62),edge+vein*.3+ring*.3);
 gl_FragColor=vec4(color*f,1.);
 }`,
  })
  const cap = new T.Mesh(new T.SphereGeometry(3.45, 160, 52, 0, 2 * pi, 0, 1.74), skin)
  cap.scale.y = 0.75
  jelly.add(cap)
  const verts: number[] = [],
    colors: number[] = []
  function path(a: number[], b: number[], k: number) {
    verts.push(...a, ...b)
    colors.push(k, k * 0.18, k * 0.34, k, k * 0.24, k * 0.42)
  }
  for (let i = 0; i < 135; i++) {
    const angle = i * 2.4,
      r = rand() ** 2 * 3.22,
      len = (0.7 + rand() * 5.88) * (1 - r * 0.16)
    const phase = rand() * 7,
      brightness = 0.21 + rand() * 0.65
    function pt(v: number) {
      const radius = r * (1 - v * 0.27) + Math.sin(v * 6 + phase) * 0.29
      return [
        radius * Math.cos(angle) + Math.sin(v * 9 + phase) * 0.32 + v * v * 1.45,
        -0.27 - len * v,
        Math.sin(angle) * radius + Math.cos(v * 13 + phase) * 0.24,
      ]
    }
    for (let j = 0; j < 44; j++) path(pt(j / 44), pt((j + 1) / 44), brightness * (1 - j / 55))
  }
  for (let i = 0; i < 9; i++) {
    const a = (i * pi * 2) / 9
    for (let j = 0; j < 240; j++) {
      const pt = (u: number) => [
        Math.cos(a) * (1 + Math.sin(u) * 0.63),
        0.35 + Math.cos(u) * 0.38,
        Math.sin(a) * (1 + Math.sin(u) * 0.63),
      ]
      path(pt(j * 0.0262), pt((j + 1) * 0.0262), 0.58)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setAttribute('tint', new T.Float32BufferAttribute(colors, 3))
  const lines = new T.LineSegments(
    g,
    new T.ShaderMaterial({
      uniforms: shared,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `uniform float uTime;attribute vec3 tint;varying vec3 color;
 void main(){vec3 p=position;
 float t=uTime*1.74+p.y*2.+p.z;
 p.x+=.19*sin(t)+.2*cos(t*.36);p.z+=.12*sin(t*.75);p.y+=.13*sin(uTime*1.7);
 color=tint*(.75+.23*cos(t));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 color;void main(){gl_FragColor=vec4(color,1.);}`,
    }),
  )
  jelly.add(lines)
  const haze = glow(0, 0, 0, 0xff2345, 19, 15, 0.54)
  jelly.add(haze)
  moving.push((t) => {
    jelly.position.set(-0.05, 10.97 + 0.3 * Math.sin(t * 0.98), -24.5)
    jelly.rotation.set(0.1, Math.sin(t * 0.26) * 0.28, 0.15)
  })
}

export function weather() {
  const g = new T.BufferGeometry(),
    a = []
  for (let i = 0; i < 7200; i++) {
    const x = rand() * 34,
      y = rand() * 19,
      z = rand() * 34
    a.push(x, y, z, x, y, z)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(a, 3))
  const drops = new T.LineSegments(
    g,
    new T.ShaderMaterial({
      uniforms: shared,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float uRain,uTime;
 varying float opacity;
 void main(){
 float tail=mod(float(gl_VertexID),2.);
 vec3 area=vec3(34.,19.,34.);
 vec3 p=mod(position+uTime*vec3(.87,-13.,.45)-cameraPosition,area)-area*.5;
 vec3 w=cameraPosition+p+tail*vec3(.026,-.39,.012);
 opacity=step(position.z,uRain*34.)*step(.03,w.y)*(.11+.178*fract(position.y))*tail*smoothstep(1.,3.,length(p));
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
 }`,
      fragmentShader: `varying float opacity;void main(){gl_FragColor=vec4(.67,.79,1.,opacity);}`,
    }),
  )
  drops.frustumCulled = false
  scene.add(drops)
  const cloud = texture(128, 128, (c) => {
    for (let i = 0; i < 300; i++) {
      const a = rand() * 6.28,
        r = rand() * 43,
        x = 64 + r * Math.sin(a),
        y = 64 + r * Math.cos(a),
        s = 5 + rand() * 16
      const g = c.createRadialGradient(x, y, 0, x, y, s)
      g.addColorStop(0, 'rgba(255,255,255,.14)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = g
      c.fillRect(0, 0, 128, 128)
    }
  })
  for (const [x, z] of [
    [-4, -8],
    [4, -16],
    [-3.8, -26],
    [3.4, -34],
    [31, -30],
    [6, 10],
  ]) {
    for (let j = 0; j < 7; j++) {
      const m = new T.SpriteMaterial({
        map: cloud,
        depthWrite: false,
        blending: T.AdditiveBlending,
        color: x < 0 ? 0xff926a : 0x90dfff,
      })
      const sprite = new T.Sprite(m)
      scene.add(sprite)
      moving.push((t) => {
        const u = (t * 0.24 + j / 7) % 1
        sprite.position.set(
          x - u * 0.92 + Math.sin(j * 8 + u * 6) * 0.3,
          u * 2.64,
          z + Math.cos(u * 4 + j) * 0.36,
        )
        sprite.scale.setScalar(0.64 + u * 3)
        m.opacity = 0.22 * Math.sin(pi * u)
      })
    }
  }
}
