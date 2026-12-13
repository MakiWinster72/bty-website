import "./style.css";
import * as T from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { atmosphere } from "./air";
import { world, birds } from "./world";
import { train } from "./train";
import { Director } from "./camera";
import { Soundscape } from "./sound";
import { controls, get } from "./ui";
const canvas = document.querySelector("canvas")!,
  context = canvas.getContext("webgl2", { antialias: false, alpha: false });
if (context) start(context);
else get("article").hidden = false;
function start(context: WebGL2RenderingContext) {
  const renderer = new T.WebGLRenderer({ canvas, context }),
    scene = new T.Scene(),
    d = new Director(),
    audio = new Soundscape(),
    mobile = innerWidth < 760 || matchMedia("(pointer:coarse)").matches;
  const air = atmosphere(
      scene,
      mobile || context.getParameter(context.MAX_TEXTURE_SIZE) < 8192,
    ),
    land = world(scene, air.wind),
    cars = train(scene),
    flock = birds(scene);
  const target = new T.WebGLRenderTarget(1, 1),
    grade = new FullScreenQuad(
      new T.ShaderMaterial({
        uniforms: { frame: { value: target.texture }, seconds: { value: 0 } },
        vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader: `uniform sampler2D frame;uniform float seconds;varying vec2 v;
 void main(){
 vec2 uv=v;
 float heat=exp(-400.*pow(abs(v.y-.46),2.));
 uv.x+=.00038*heat*sin(324.*v.y+seconds*1.4)*sin(96.*v.x+seconds);
 vec3 c=texture2D(frame,uv).rgb;vec3 light=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*2.4;light+=max(vec3(0.),texture2D(frame,v+vec2(cos(a),sin(a))*(.002+.001*float(i))).rgb-.68);}
 c+=light*.055;c=mix(vec3(dot(c,vec3(.25,.62,.13))),c,1.09);c=c*(1.06-.23*dot(v-.5,v-.5))+vec3(.004,.011,.024);gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
      }),
    );
  let level = mobile ? 0 : 2;
  const resize = () => {
    const w = innerWidth,
      h = innerHeight;
    d.cam.aspect = w / h;
    d.cam.updateProjectionMatrix();
    const scale = Math.min(
      devicePixelRatio,
      [1, 1.25, 1.65][level],
      Math.sqrt([930000, 1900000, 3400000][level] / (w * h)),
    );
    renderer.setSize(Math.round(w * scale), Math.round(h * scale), false);
    target.setSize(canvas.width, canvas.height);
  };
  const quality = (i: number) => {
    level = i;
    renderer.shadowMap.enabled = i !== 0;
    renderer.shadowMap.type = T.PCFShadowMap;
    land.grass.geometry.setDrawRange(
      0,
      Math.floor(
        (land.grass.geometry.attributes.position.count / 3) *
          [0.4, 0.72, 1][level],
      ) * 3,
    );
    target.samples = [0, 2, 4][i];
    target.dispose();
    resize();
  };
  function draw() {
    renderer.setRenderTarget(level ? target : null);
    renderer.render(scene, d.cam);
    if (level) {
      renderer.setRenderTarget(null);
      grade.render(renderer);
    }
  }
  const settings = controls(
    d,
    audio,
    quality,
    () => {
      draw();
      const a = document.createElement("a");
      a.download = `shiomi-${Date.now()}.png`;
      a.href = canvas.toDataURL();
      a.click();
    },
    level,
  );
  quality(level);
  window.onresize = resize;
  let last = performance.now(),
    time = 0,
    wind = 0,
    phase = 0,
    cover = 1;
  document.addEventListener("visibilitychange", () => {
    last = performance.now();
  });
  renderer.setAnimationLoop((now) => {
    const dt = T.MathUtils.clamp((now - last) / 1000, 0, 0.5);
    last = now;
    time += dt;
    (grade.material as T.ShaderMaterial).uniforms.seconds.value = time;
    const speed = settings[1] ? 2.8 : 1;
    wind += dt * speed;
    phase = T.MathUtils.damp(phase, settings[0], 2.7, dt);
    cover = T.MathUtils.damp(cover, [1, 0.24, 1.94][settings[2]], 3, dt);
    d.update(dt);
    cars.position.z = d.z;
    air.update(d.cam, time, wind, phase, cover, d.z);
    land.chime.rotation.z = 0.19 * speed * Math.sin(4 * wind);
    flock.position.x = 18 * Math.sin(0.094 * time);
    flock.children.forEach((b, i) => {
      b.rotation.z = 0.22 * Math.sin(3 * time + i);
    });
    audio.update(
      d.cam.position.distanceTo(cars.position),
      speed,
      Math.abs(d.z - 13) < 4 ||
        Math.abs(d.z + 36) < 4 ||
        Math.abs(d.z - 54) < 4,
    );
    draw();
  });
}
