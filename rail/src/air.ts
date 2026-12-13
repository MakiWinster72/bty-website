import * as T from "three";
import { rnd, V } from "./model";
const noise = `float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}`;
export function atmosphere(scene: T.Scene, small: boolean) {
  const tex = new T.TextureLoader().load(
    small ? "/cloud-small.webp" : "/cloud.webp",
  );
  tex.wrapS = T.RepeatWrapping;
  const u = {
    cloud: { value: tex },
    time: { value: 0 },
    wind: { value: 0 },
    cover: { value: 1 },
    zen: { value: new T.Color() },
    haze: { value: new T.Color() },
    shade: { value: new T.Color() },
    white: { value: new T.Color() },
    sea: { value: new T.Color() },
    sun: { value: new V() },
    warm: { value: 0 },
  };
  const base = `varying vec3 p; uniform float time,wind,cover,warm;uniform vec3 zen,haze,shade,white,sea,sun;uniform sampler2D cloud;${noise}`;
  const vert = `varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const end = `
 #include <colorspace_fragment>
 }`;
  const sky = new T.Mesh(
    new T.SphereGeometry(750, 48, 32),
    new T.ShaderMaterial({
      uniforms: u,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: vert,
      fragmentShader: `${base}
 void main(){vec3 d=normalize(p-cameraPosition);float y=max(0.,d.y);float a=atan(d.x,-d.z)/6.2831853+.5;
 vec2 uv=vec2(a-.024+wind*.00016,y/max(.01,length(d.xz))*1.29);
 vec4 c=texture2D(cloud,uv);vec4 b=texture2D(cloud,uv*vec2(1.0,2.6)+vec2(.31-wind*.00012,0.));
 vec3 col=mix(haze,zen,1.-exp(-y*5.));float s=max(dot(sun,d),0.);
 col+=vec3(1.,.72,.39)*pow(s,8.)*(.14+warm*.52);
 col=mix(col,mix(shade,white,b.r*.72+.28),b.a*.75*min(1.,cover));
 col=mix(col,mix(shade,white,smoothstep(.0,.94,c.r)),c.a*min(1.,cover));
 col=mix(col,white,b.a*max(0.,cover-1.)*.7);
 col+=vec3(1.,.78,.43)*(pow(s,109.)*.62+smoothstep(.99964,.99973,s)*2.);
 col=mix(haze,col,smoothstep(0.,.095,y));gl_FragColor=vec4(col,1.);${end}`,
    }),
  );
  sky.renderOrder = -2;
  scene.add(sky);
  const ocean = new T.Mesh(
    new T.PlaneGeometry(1350, 1350),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: vert,
      fragmentShader: `${base}
 void main(){vec3 dir=p-cameraPosition;float dist=length(dir);vec2 st=p.xz*vec2(.68,3.6);float t=wind*.48;
 float f=n(st*.31+t*.3)*.48+n(st-t)*.29+n(st*2.8+t)*.16+n(st*6.-t)*.07;
 vec3 col=mix(sea*vec3(.28,1.73,1.3),sea,smoothstep(0.,26.,-p.x+n(p.xz*.3)*5.));
 col*=.65+f*.72;col+=white*(smoothstep(.59,.76,f)*.26+smoothstep(.74,.79,f)*1.18);
 col=mix(col,haze,.65*smoothstep(24.,180.,dist));float sparkle=pow(max(0.,dot(normalize(dir.xz),normalize(sun.xz))),38.);
 col+=white*sparkle*(.13+1.9*smoothstep(.53,.7,f));gl_FragColor=vec4(col,1.);${end}`,
    }),
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -2.3;
  scene.add(ocean);
  const sun = new T.DirectionalLight(0xffecc0, 2.15);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, {
    left: -23,
    right: 23,
    top: 23,
    bottom: -23,
    far: 110,
  });
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.023;
  sun.shadow.radius = 3;
  const ambient = new T.HemisphereLight(0xe2f4ff, 0xbac2c6, 1.65);
  scene.add(sun, sun.target, ambient);
  const fog = new T.FogExp2(0xc0e4fa, 0.008);
  scene.fog = fog;
  const points = new T.BufferGeometry();
  points.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: 900 }, () => rnd() - 0.5),
      3,
    ),
  );
  const dust = new T.Points(
    points,
    new T.PointsMaterial({
      color: 0xfffcc4,
      size: 0.025,
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
    }),
  );
  dust.scale.set(27, 9, 36);
  scene.add(dust);
  const palettes = [
    [0x0057bd, 0xc8f1ff, 0x96bceb, 0xfffefa, 0x037cb3, 0xffedc0, 0xe5f5ff],
    [0x466fae, 0xffcc92, 0xb28eab, 0xffe5bc, 0x356695, 0xffa451, 0xffd7bd],
    [0x142555, 0xf29994, 0x53558b, 0xf4abc0, 0x213764, 0xff8261, 0x8a9ddc],
  ];
  return {
    wind: u.wind,
    update(
      cam: T.Camera,
      t: number,
      wind: number,
      phase: number,
      cover: number,
      z: number,
    ) {
      const k = Math.min(1, Math.floor(phase));
      [
        u.zen.value,
        u.haze.value,
        u.shade.value,
        u.white.value,
        u.sea.value,
        sun.color,
        ambient.color,
      ].forEach((c, i) => {
        c.setHex(palettes[k][i]).lerp(
          new T.Color(palettes[k + 1][i]),
          phase - k,
        );
      });
      fog.color.copy(u.haze.value);
      u.time.value = t;
      u.cover.value = cover;
      u.wind.value = wind;
      u.warm.value = phase;
      sky.position.copy(cam.position);
      u.sun.value.set(-0.61, 0.98 - phase * 0.46, -0.85).normalize();
      sun.target.position.z = z - 5;
      sun.position.set(-27, 39 - 16 * phase, z + 9);
      sun.intensity = 2.25 - phase * 0.67;
      ambient.intensity = 1.65 - phase * 0.26;
      dust.position.set(
        cam.position.x + Math.sin(wind * 0.19) * 3,
        cam.position.y + Math.sin(t * 0.4),
        cam.position.z - 6 + Math.sin(wind * 0.26) * 3,
      );
      dust.rotation.y = wind * 0.025;
    },
  };
}
