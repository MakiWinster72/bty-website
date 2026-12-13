import * as T from "three";
import { Batch, leaf, rnd, sign } from "./model";
const steel = "#48565b",
  cream = "#fff3d1",
  wood = "#76543e",
  yellow = "#ffba15";
export function world(scene: T.Scene, wind: { value: number }) {
  const b = new Batch(scene),
    box = b.box.bind(b),
    line = b.line.bind(b);
  box("#8baf44", 12, -1.6, 0, 37, 3, 380);
  box("#71685a", 0, -0.135, 0, 4, 0.25, 380);
  box("#374045", -6.45, -1.7, 0, 0.23, 2.9, 380);
  for (let i = -185; i < 185; i += 0.68) {
    box(rnd() > 0.48 ? "#564334" : "#433737", 0, 0.008, i, 2.66, 0.12, 0.23);
    for (const x of [-0.79, 0.79]) box(steel, x, 0.094, i, 0.28, 0.078, 0.17);
  }
  for (const x of [-0.79, 0.79]) {
    box("#895339", x, 0.116, 0, 0.115, 0.13, 376);
    box("#b5bcc2", x, 0.19, 0, 0.118, 0.036, 376);
  }
  for (let i = 0; i < 3400; i++)
    b.add(
      leaf,
      rnd() < 0.5 ? "#a29581" : "#635b58",
      rnd() * 4 - 2,
      0.003,
      rnd() * 82 - 45,
      0.075 + rnd() * 0.09,
      0.045,
      0.085,
      rnd() * 4,
    );
  b.flush(false);
  for (let z = -166; z < 165; z += 22) {
    line("#666661", [3.35, -0.12, z], [3.35, 7.82, z], 0.136);
    line(steel, [3.35, 5.38, z], [-0.81, 5.38, z], 0.073);
    line(steel, [3.35, 6.86, z], [-0.4, 5.38, z], 0.046);
    line(steel, [3.28, 4.69, z], [0.03, 4.69, z], 0.035);
    line(steel, [1.9, 5.38, z], [0.6, 4.69, z], 0.036);
    for (const y of [5.37, 7.11]) {
      box(steel, 3.35, y, z, 2.25, 0.105, 0.1);
      for (const x of [2.4, 3.05, 3.77, 4.35]) {
        line("#252636", [x, y, z], [x, y + 0.27, z], 0.046);
        for (let j = 1; j <= 3; j++)
          line(
            cream,
            [x, y + 0.06 * j, z],
            [x, y + 0.06 * j + 0.032, z],
            0.076,
          );
      }
    }
    for (const [x, y] of [
      [0, 4.68],
      [0, 5.39],
      [2.4, 7.38],
      [3.77, 7.38],
      [4.35, 7.38],
      [4.35, 5.6],
      [3.8, 5.6],
    ])
      for (let i = 0; i < 8; i++) {
        const pt = (j: number) => [
          x,
          y - (y > 5 ? 0.46 : 0) * Math.sin((j * Math.PI) / 8),
          z + (22 * j) / 8,
        ];
        line("#273543", pt(i), pt(i + 1), x === 0 ? 0.018 : 0.024);
      }
  }
  for (let z = -130; z < 130; z += 3) {
    box("#b1b8ad", -6.26, 0.32, z, 0.115, 0.91, 0.115);
    for (const y of [0.25, 0.69])
      line("#d3dacd", [-6.26, y, z], [-6.26, y, z + 3], 0.033);
  }
  // Crossing and station on the inland side
  for (const z of [-36, 13, 54]) {
    box("#777368", 9, 0.035, z, 28, 0.27, 3.4);
    for (const x of [-2.68, 2.68]) {
      const Z = z + Math.sign(x) * 1.96;
      for (let i = 0; i < 14; i++)
        box(
          i % 2 ? "#232936" : yellow,
          x,
          0.12 + i * 0.223,
          Z,
          0.146,
          0.23,
          0.15,
        );
      for (const j of [-1, 1]) {
        line(yellow, [x - j * 0.45, 2.72, Z], [x + j * 0.45, 3.62, Z], 0.079);
        for (const k of [-1, 1])
          line(
            "#272935",
            [x + j * k * 0.18, 3.17 + k * 0.18, Z],
            [x + j * k * 0.34, 3.17 + k * 0.34, Z],
            0.082,
          );
        line(
          "#20272a",
          [x + j * 0.21, 2.38, Z - 0.18],
          [x + j * 0.21, 2.38, Z + 0.18],
          0.198,
        );
        line(
          j > 0 ? "#fb3c13" : "#681c1a",
          [x + j * 0.21, 2.38, Z + 0.18],
          [x + j * 0.21, 2.38, Z + 0.2],
          0.13,
        );
      }
      box("#333631", x, 0.66, Z, 0.29, 0.62, 0.42);
      for (let j = 0; j < 12; j++)
        box(
          j % 2 ? "#26262a" : yellow,
          x,
          0.81,
          Z - Math.sign(x) * j * 0.32,
          0.08,
          0.09,
          0.32,
        );
    }
  }
  box("#958c7e", 4.77, 0.51, -11, 6.22, 1.27, 29);
  box("#d7d3be", 4.73, 1.14, -11, 6.18, 0.14, 29);
  box("#ffc047", 2.08, 1.218, -11, 0.34, 0.025, 29);
  for (let z = -24; z <= 3; z += 1.5)
    box("#837970", 4.78, 1.214, z, 6, 0.009, 0.015);
  for (let z = -20; z < 1; z += 5) {
    for (const x of [3.9, 7.2]) box(wood, x, 2.75, z, 0.17, 3.1, 0.17);
    box(wood, 4.95, 4.22, z, 5.9, 0.18, 0.18);
    line(wood, [3.9, 3.27, z], [2.85, 4.2, z], 0.08);
    box(wood, 6.2, 1.56, z, 0.69, 0.6, 2.9);
    box("#db8648", 6.2, 1.87, z, 0.85, 0.12, 3.1);
  }
  box("#385466", 5, 4.43, -10, 6.1, 0.26, 22);
  box(cream, 2.04, 4.38, -10, 0.13, 0.29, 22);
  box("#f3e8ce", 5, 3.14, 1.02, 3.3, 1.06, 0.11);
  box(pine, 5, 2.85, 1.09, 3.3, 0.11, 0.03);
  sign(scene, "汐 見　しおみ", cream, "#203740", 5, 3.29, 1.09, 3.16, 0.58);
  sign(scene, "SHIOMI", pine, cream, 5, 2.82, 1.115, 1.32, 0.23);
  box("#e6ded1", 6, 2.15, -2, 0.85, 1.88, 0.62);
  box("#344852", 6, 2.49, -1.68, 0.72, 0.64, 0.04);
  sign(scene, "きっぷ", pine, cream, 6, 2.96, -1.66, 0.74, 0.21);
  box(steel, 6, 1.97, -1.65, 0.46, 0.06, 0.04);
  const chime = new T.Group();
  chime.position.set(3.06, 4.27, 0.87);
  scene.add(chime);
  const bell = new Batch(chime);
  bell.line(wood, [0, 0, 0], [0, -0.27, 0], 0.009);
  bell.add(leaf, "#90cbd4", 0, -0.31, 0, 0.11, 0.1, 0.11);
  bell.box("#ed5b42", 0, -0.54, 0, 0.067, 0.26, 0.01);
  bell.flush();
  b.flush();
  // terraced paddies, tiled roofs, tree crowns
  for (let z = -146; z < 140; z += 13)
    for (let x = 9; x < 58; x += 12) {
      box(
        rnd() > 0.5 ? "#bad44f" : "#85b645",
        x + 5.4,
        -0.055,
        z,
        11.72,
        0.13,
        12.6,
      );
      for (let j = 0; j < 20; j++)
        box("#9bc446", x + j * 0.57, 0.055, z, 0.24, 0.15, 12.56);
    }
  for (let i = 0; i < 84; i++) {
    const x = rnd() * 28 + 5,
      z = rnd() * 240 - 130;
    if (x < 23 && z < 86 && z > -114) continue;
    const h = 3 + rnd() * 3;
    box(rnd() > 0.45 ? "#ffefd8" : "#ced9ca", x, h / 2, z, 4, h, 5);
    box(rnd() > 0.24 ? "#485975" : "#b45634", x, h, z, 4.8, 0.43, 5.83);
    box("#496579", x - 2.02, h - 0.93, z, 0.06, 1.13, 3.4);
    box("#38444e", x, h - 0.83, z + 2.52, 2.5, 1.04, 0.05);
  }
  b.flush(false);
  for (let i = 0; i < 450; i++) {
    const z = rnd() * 264 - 132,
      x = 4 + rnd() * 44;
    if (x < 24 && z < 94 && z > -112) continue;
    const h = rnd() * 6 + 3;
    line(wood, [x, -0.15, z], [x, h, z], 0.19);
    for (let j = 0; j < 19; j++) {
      const s = rnd() * 1.5 + 0.45,
        dy = rnd() * 3;
      b.add(
        leaf,
        ["#175748", "#327844", "#5b963e", "#8bb840"][Math.floor(dy * 1.33)],
        x + rnd() * 4 - 2,
        h + dy,
        z + rnd() * 4 - 2,
        s,
        s * 0.95,
        s,
        rnd() * 4,
      );
    }
  }
  const leaves = new T.MeshLambertMaterial();
  leaves.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind;
    shader.vertexShader = `uniform float wind;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      `
      vec3 transformed=position;
      float height=instanceMatrix[3].y;
      transformed.x += 0.042*smoothstep(3.,9.,height)*sin(wind*1.7+instanceMatrix[3].z*.55+height);
    `,
    );
  };
  b.flush(false, leaves);
  for (let i = 0; i < 800; i++) {
    const z = rnd() * 150 - 85,
      x = -6.5 - rnd() * 1.6;
    b.add(
      leaf,
      "#546168",
      x,
      -1.86,
      z,
      0.55 + rnd(),
      rnd() + 0.22,
      0.86,
      rnd() * 4,
    );
  }
  b.flush(false);
  for (let i = 0; i < 23; i++) {
    const a = i * 2.4,
      dist = 90 + rnd() * 111,
      x = Math.sin(a) * dist,
      z = Math.cos(a) * dist;
    if (z < 0 && x < 0 && x > -115) continue;
    const width = rnd() * 31 + 24;
    // Keep the railway corridor clear even where the shore bends behind the station.
    mountain(
      scene,
      Math.sign(x) * Math.max(Math.abs(x), width + 7),
      z,
      width,
      (x < 0 ? 3 : 11) + rnd() * 11,
    );
  }
  for (let i = 0; i < 9; i++) {
    const x = -24 - rnd() * 83,
      z = -12 - rnd() * 87;
    box(cream, x, -2.01, z, 3, 0.49, 0.87);
    line(steel, [x, -2, z], [x, 2, z], 0.046);
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      "position",
      new T.Float32BufferAttribute([x, 2, z, x, -1.5, z, x + 1.61, -1.5, z], 3),
    );
    scene.add(
      new T.Mesh(
        geo,
        new T.MeshBasicMaterial({ color: cream, side: T.DoubleSide }),
      ),
    );
  }
  b.flush(false);
  const grass = meadow(scene, wind);
  return { grass, chime };
}
const pine = "#006053";
function mountain(scene: T.Scene, x: number, z: number, w: number, h: number) {
  const geo = new T.PlaneGeometry(2, 2, 54, 54),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = p.getY(i),
      y =
        Math.max(0, 1 - u * u - v * v) *
        (0.76 +
          0.11 * Math.sin(u * 9 + v * 4) +
          0.055 * Math.cos(v * 18 - u * 13) +
          rnd() * 0.064);
    p.setXYZ(i, u * w, y * h - 3.3, -v * w);
  }
  geo.computeVertexNormals();
  const mesh = new T.Mesh(
    geo,
    new T.MeshLambertMaterial({
      color: x < 0 ? "#276683" : "#337450",
      flatShading: true,
    }),
  );
  // Sample the same terrain at every third vertex to preserve distant silhouettes.
  const coarse = new T.PlaneGeometry(2, 2, 18, 18);
  for (let row = 0; row <= 18; row++)
    for (let col = 0; col <= 18; col++) {
      const i = 3 * (row * 55 + col);
      coarse.attributes.position.setXYZ(
        row * 19 + col,
        p.getX(i),
        p.getY(i),
        p.getZ(i),
      );
    }
  coarse.computeVertexNormals();
  const lod = new T.LOD();
  lod.addLevel(mesh, 0);
  lod.addLevel(new T.Mesh(coarse, mesh.material), 115, 0.1);
  lod.position.set(x, 0, z);
  scene.add(lod);
}
function meadow(scene: T.Scene, wind: { value: number }) {
  const pts: number[] = [],
    colors: number[] = [],
    weight: number[] = [];
  function tri(
    a: number[],
    b: number[],
    c: number[],
    color: string,
    k: number,
  ) {
    pts.push(...a, ...b, ...c);
    const C = new T.Color(color);
    colors.push(
      ...C.clone().multiplyScalar(k).toArray(),
      ...C.clone().multiplyScalar(k).toArray(),
      ...C.toArray(),
    );
    weight.push(k === 1 ? 1 : 0, k === 1 ? 1 : 0, 1);
  }
  for (let i = 0; i < 62000; i++) {
    let x = -2 - rnd() * 4.46,
      z = i % 3 === 0 ? rnd() * 15 - 2 : rnd() * 134 - 72;
    if (i % 7 === 0) x = 2 + rnd() * 2;
    if ([13, -36, 54].some((v) => Math.abs(z - v) < 1.7) && x > -4.8) continue;
    const h = (0.15 + rnd() * 0.56) * (0.74 + 0.29 * Math.sin(x * 4 + z)),
      d = 0.02 + rnd() * 0.05,
      dx = x + (rnd() - 0.5) * 0.44,
      dz = z + (rnd() - 0.5) * 0.46;
    tri(
      [x - d, -0.13, z - d],
      [x + d, -0.13, z + d],
      [dx, h, dz],
      ["#99c32e", "#ccde51", "#75ae29", "#3b9039", "#70bd38"][i % 5],
      0.24,
    );
    if (rnd() < 0.036) {
      const petal = rnd() < 0.68 ? "#ffbf03" : "#e37f99";
      const c = rnd() < 0.52 ? "#fffbe3" : petal;
      for (let j = 0; j < 6; j++) {
        const a = j * 1.047,
          r = 0.058;
        tri(
          [dx, h, dz],
          [dx + r * Math.sin(a), h + r * Math.cos(a), dz + 0.014],
          [dx + r * Math.sin(a + 0.94), h + r * Math.cos(a + 0.94), dz - 0.018],
          c,
          1,
        );
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("weight", new T.Float32BufferAttribute(weight, 1));
  const material = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    vertexColors: true,
  });
  material.onBeforeCompile = (s) => {
    s.uniforms.wind = wind;
    s.vertexShader =
      `uniform float wind;attribute float weight;\n${s.vertexShader}`.replace(
        "#include <begin_vertex>",
        "vec3 transformed=position; transformed.x+=weight*(.08*sin(wind*2.+position.z*1.7+position.x)+.04*sin(wind*4.+position.x*4.));",
      );
  };
  const mesh = new T.Mesh(geo, material);
  scene.add(mesh);
  return mesh;
}
export function birds(scene: T.Scene) {
  const flock = new T.Group();
  scene.add(flock);
  for (let i = 0; i < 8; i++) {
    const bird = new T.Group();
    bird.position.set(-18 + rnd() * 17, 6 + rnd() * 6, -20 - rnd() * 20);
    flock.add(bird);
    for (const s of [-1, 1]) {
      const b = new Batch(bird);
      b.line("#293f53", [0, 0, 0], [s * 0.26, 0.11, 0], 0.026);
      b.line("#293f53", [s * 0.26, 0.11, 0], [s * 0.49, 0.01, -0.07], 0.017);
      b.flush(false);
    }
  }
  return flock;
}
