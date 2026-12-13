import * as T from "three";
import { Batch, rounded, sign } from "./model";
const pine = "#00604e",
  ivory = "#ffefc9",
  dark = "#172633",
  steel = "#9ea6a1",
  gold = "#eab34a";
export function train(scene: T.Scene) {
  const root = new T.Group();
  scene.add(root);
  for (let car = 0; car < 2; car++) {
    const g = new T.Group();
    root.add(g);
    g.position.z = -car * 15.45;
    const b = new Batch(g),
      glass = new Batch(g),
      box = b.box.bind(b),
      rod = b.line.bind(b);
    rounded(g, pine, 0, 0.9, -7.5, 2.86, 0.6, 15, 0.1);
    for (const end of [-0.065, -14.935])
      box(pine, 0, 1.38, end, 2.79, 0.6, 0.13);
    for (const side of [-1, 1])
      box(pine, side * 1.38, 1.365, -7.5, 0.1, 0.54, 14.88);
    for (let i = -5; i <= 5; i++)
      box("#785d49", i * 0.24, 1.257, -7.5, 0.008, 0.003, 14.8);
    box("#837664", 0, 2.18, -14.84, 1.02, 1.89, 0.06);
    box("#e6d7b4", 0, 2.18, -14.79, 0.94, 1.86, 0.05);
    box("#305062", 0, 2.51, -14.74, 0.75, 0.92, 0.04);
    box("#9c9f97", 0.33, 1.96, -14.71, 0.14, 0.05, 0.05);
    sign(
      g,
      "次は　汐見海岸",
      "#172833",
      "#ffd284",
      0,
      3.01,
      -14.69,
      1.02,
      0.16,
    );
    for (const side of [-1, 1]) {
      box("#f6f1d4", side * 0.93, 2.43, -14.76, 0.54, 0.72, 0.07);
      sign(
        g,
        "夏 祭 り",
        "#196d86",
        "#ffffef",
        side * 0.93,
        2.59,
        -14.7,
        0.47,
        0.28,
      );
      sign(
        g,
        "8. 16",
        "#d85939",
        "#fffef3",
        side * 0.93,
        2.28,
        -14.7,
        0.45,
        0.23,
      );
    }
    rounded(g, ivory, 0, 3.41, -7.5, 2.86, 0.53, 15, 0.13);
    rounded(g, "#64767c", 0, 3.68, -7.5, 2.77, 0.35, 14.94, 0.17);
    box("#9c815f", 0, 1.235, -7.5, 2.7, 0.04, 14.9);
    box("#e8d7a9", 0, 3.14, -7.5, 2.74, 0.04, 14.9);
    for (const side of [-1, 1]) {
      const x = side * 1.39;
      box(ivory, x, 1.78, -7.5, 0.09, 0.29, 14.86);
      box(gold, x, 1.615, -7.5, 0.1, 0.045, 14.86);
      box(pine, x, 3.52, -7.5, 0.095, 0.055, 14.86);
      for (let i = 0; i < 11; i++) {
        const z = -0.18 - i * 1.46;
        box(ivory, x, 2.52, z, 0.09, 1.45, 0.19);
        if (i === 10) break;
        const door = i === 1 || i === 8;
        for (const j of [-1, 1]) {
          box(dark, x, 2.54, z - 0.73 + j * 0.624, 0.1, 1.25, 0.04);
          box(steel, x, 2.54 + j * 0.59, z - 0.73, 0.105, 0.053, 1.25);
        }
        box(steel, x, 2.48, z - 0.73, 0.12, 0.036, 1.25);
        glass.box("#85cde2", x, 2.55, z - 0.73, 0.012, 1.18, 1.2);
        if (door) {
          box(ivory, x, 2.07, z - 0.73, 0.112, 2.9, 0.075);
          for (const j of [-1, 1])
            box(dark, x, 2.05, z - 0.73 + j * 0.65, 0.108, 2.86, 0.017);
          box(steel, x, 0.67, z - 0.73, 0.19, 0.08, 1.35);
        }
        if (!door && i !== 0 && i !== 9) {
          box("#157b79", side * 1.13, 1.56, z - 0.73, 0.48, 0.18, 1.46);
          box("#226862", side * 1.302, 1.88, z - 0.73, 0.12, 0.6, 1.46);
        }
        for (let j = 0; j < 2; j++) {
          const zz = z - 0.4 - j * 0.7;
          rod(ivory, [side * 0.78, 2.97, zz], [side * 0.78, 2.75, zz], 0.019);
          b.add(handle, ivory, side * 0.78, 2.68, zz, 1, 1, 1);
        }
      }
      rod(steel, [side * 0.78, 2.98, -0.4], [side * 0.78, 2.98, -14.6], 0.027);
      box("#fff9d9", side * 0.36, 3.08, -7.5, 0.16, 0.07, 13.9);
      for (const z of [-2, -5, -10, -13]) {
        rod(steel, [side * 0.86, 1.24, z], [side * 0.86, 3.1, z], 0.025);
        box(dark, side * 0.9, 0.51, z, 0.47, 0.5, 1.85);
        for (const i of [-0.59, 0.59])
          rod(
            "#2e3841",
            [side * 0.64, 0.45, z + i],
            [side * 0.99, 0.45, z + i],
            0.35,
          );
      }
    }
    box(dark, 0, 0.54, -7.5, 2, 0.59, 13);
    box("#34414a", 0, 0.38, -7.5, 1.85, 0.39, 5);
    for (const z of [-3, -7.5, -12]) {
      box("#939d9c", 0, 3.93, z, 1.57, 0.26, 2);
      for (let i = -4; i <= 4; i++)
        box(steel, 0, 4.07, z + i * 0.18, 1.36, 0.04, 0.068);
    }
    for (const x of [-0.42, 0.42])
      for (const j of [-1, 1]) {
        rod(dark, [x, 4, -11 + j * 1.16], [x, 4.62, -11], 0.036);
        rod(dark, [x, 4, -11 + j * 1.16], [x, 3.87, -11], 0.03);
      }
    rod(dark, [-0.99, 4.62, -11], [0.99, 4.62, -11], 0.044);
    for (const back of [false, true]) {
      const face = new T.Group();
      face.rotation.y = back ? Math.PI : 0;
      face.position.z = back ? -15 : 0;
      g.add(face);
      const f = new Batch(face);
      rounded(face, ivory, 0, 2.44, -0.07, 2.855, 1.64, 0.18, 0.08);
      f.box(gold, 0, 1.61, 0.026, 2.73, 0.05, 0.035);
      f.box(pine, 0, 3.51, 0.009, 2.58, 0.055, 0.02);
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.91;
        rounded(face, "#253637", x, 2.56, 0.044, 0.815, 1.226, 0.091, 0.045);
        rounded(face, "#426984", x, 2.56, 0.087, 0.733, 1.13, 0.035, 0.017);
        const pane = new T.Mesh(new T.PlaneGeometry(0.72, 1.11), windshield);
        pane.position.set(x, 2.56, 0.11);
        face.add(pane);
        if (i !== 0) {
          f.line(dark, [x - 0.3, 1.98, 0.14], [x + 0.15, 2.63, 0.14], 0.016);
          f.line(dark, [x - 0.06, 2.32, 0.14], [x + 0.26, 2.78, 0.14], 0.022);
          f.box(steel, x, 3.15, 0.11, 0.83, 0.045, 0.1);
        }
      }
      for (const s of [-1, 1]) {
        for (const [r, z, c] of [
          [0.165, 0.05, dark],
          [0.135, 0.11, steel],
          [0.109, 0.145, "#fff3ae"],
        ] as const)
          f.line(c, [s * 1.02, 1.32, z], [s * 1.02, 1.32, z + 0.05], r);
        f.line("#d04826", [s * 1.12, 0.92, 0], [s * 1.12, 0.92, 0.07], 0.064);
        f.box("#34444a", s * 0.94, 0.64, 0.03, 0.76, 0.14, 0.17);
        f.box(steel, s * 0.435, 2.13, 0.092, 0.026, 2.02, 0.028);
        f.box("#162f32", s * 0.399, 1.13, 0.044, 0.022, 0.88, 0.03);
      }
      f.box(dark, 0, 0.53, 0.08, 0.51, 0.32, 0.55);
      f.box("#33444a", 0, 0.53, 0.4, 0.37, 0.22, 0.26);
      f.box(steel, 0, 0.685, 0.08, 0.86, 0.053, 0.15);
      sign(
        face,
        "汐 見　SHIOMI",
        "#112221",
        "#fff8da",
        0,
        3.337,
        0.1,
        0.96,
        0.244,
      );
      sign(face, "305", pine, "#fff6cf", 0, 1.234, 0.059, 0.49, 0.23);
      sign(face, "普 通", "#fcf1d9", "#202f35", -0.9, 2.14, 0.138, 0.43, 0.187);
      f.flush();
    }
    b.flush();
    glass.flush(
      false,
      new T.MeshPhongMaterial({
        transparent: true,
        opacity: 0.24,
        shininess: 80,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
  }
  const light = new T.PointLight(0xffe6ba, 1.5, 7);
  root.add(light);
  light.position.set(0, 2.88, -6);
  return root;
}
const handle = new T.TorusGeometry(0.072, 0.013, 5, 12);
const windshield = new T.ShaderMaterial({
  vertexShader: `varying vec3 dir; void main(){vec4 w=modelMatrix*vec4(position,1.);dir=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `varying vec3 dir; void main(){vec3 r=reflect(normalize(dir),vec3(0.,0.,1.));float y=r.y+r.x*.32;vec3 col=mix(vec3(.009,.045,.057),vec3(.14,.39,.54),smoothstep(.02,.26,y));col+=.11*smoothstep(.18,.185,y);gl_FragColor=vec4(col,1.);
#include <colorspace_fragment>
}`,
});
