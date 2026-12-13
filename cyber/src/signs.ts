import * as T from 'three'
import { block, coal, pi, glow, texture, rgb, rand } from './blocks'
import { fog, scene, shared } from './render'

export async function lettering() {
  const font = new FontFace('Port', 'url(/Port.woff2)', { weight: '700' })
  document.fonts.add(await font.load())
}
export function sign(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  angle: number,
  words: string,
  color: number,
  style = 0,
  gain = 1.55,
) {
  const [title, sub = 'AMAYA  ·  港'] = words.split('|'),
    vertical = h > w
  const W = vertical ? 256 : 1024,
    H = Math.round((W * h) / w)
  const tex = texture(W, H, (c) => {
    const ink = style === 1 ? '#090706' : '#fff'
    c.fillStyle = style === 1 ? 'white' : '#090909'
    c.fillRect(0, 0, W, H)
    c.fillStyle = c.strokeStyle = ink
    c.lineWidth = 4
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    if (style !== 2) c.strokeRect(10, 10, W - 20, H - 20)
    function type(s: string, a: number, b: number, size: number, max: number) {
      c.font = '700 ' + size + 'px Arial, Port, sans-serif'
      c.fillText(s, a, b, max)
    }
    if (vertical) {
      const width = W * 0.79
      type(sub, W / 2, 64, 36, width)
      c.fillRect(31, 102, W - 62, 4)
      const span = (H - 250) / title.length
      title
        .split('')
        .forEach((ch, i) => type(ch, W / 2, 139 + span * (i + 0.43), Math.min(span * 0.91, W * 0.84), width))
      c.fillRect(31, H - 115, W - 62, 4)
      for (let i = 0; i < 32; i++) c.fillRect(35 + i * 6, H - 88, 1 + rand() * 5, 43)
    } else {
      if (style !== 2) {
        c.save()
        c.translate(H * 0.5, H * 0.49)
        c.lineWidth = H * 0.034
        for (let i = 0; i < 3; i++) {
          c.beginPath()
          c.arc(0, 0, H * (0.29 - i * 0.083), 0.25, pi * 1.83)
          c.stroke()
        }
        c.restore()
        type(title, (W + H * 0.78) / 2, H * 0.435, H * 0.57, W - H * 1.3)
        type(sub, (W + H * 0.78) / 2, H * 0.79, H * 0.135, W - H * 1.4)
      } else type(title, W * 0.5, H * 0.5, H * 0.8, W * 0.95)
    }
  })
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: {
        ...shared,
        board: { value: tex },
        tint: { value: rgb(color, gain) },
        shift: { value: rand() * 6 },
      },
      vertexShader: `varying vec2 v;varying vec3 p;void main(){v=uv;p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:
        fog +
        `
 varying vec2 v;varying vec3 p;uniform vec3 tint;uniform sampler2D board;uniform float shift;
 void main(){
 float scan=1.-smoothstep(0.,.05,abs(v.y-fract(uTime*.24+shift)));
 float f=texture2D(board,v).r*(.97+.03*cos(v.y*720.)+.25*scan);
 if(fract(uTime*.27+shift)<.003)f*=.3;
 gl_FragColor=vec4(mist(tint*(f+.03)+.016,p),1.);
 }`,
    }),
  )
  m.position.set(x, y, z)
  m.rotation.y = angle
  scene.add(m)
  const a = Math.sin(angle),
    b = Math.cos(angle)
  block(x - a * 0.118, y, z - b * 0.118, w + 0.13, h + 0.14, 0.22, coal, 0, 1, angle)
  glow(x + a * 0.24, y, z + b * 0.24, color, w * 2.45, h * 1.63, style === 1 ? 0.27 : 0.19)
  return m
}
