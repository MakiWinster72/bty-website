import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export const V = T.Vector3;
let seed = 42;
export function rnd() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
export const cube = new T.BoxGeometry(),
  tube = new T.CylinderGeometry(1, 1, 1, 10),
  leaf = new T.IcosahedronGeometry(1, 0);
const matrix = new T.Matrix4(),
  q = new T.Quaternion(),
  up = new V(0, 1, 0);
export class Batch {
  parts = new Map<T.BufferGeometry, { m: T.Matrix4; c: T.Color }[]>();
  constructor(public group: T.Object3D) {}
  add(
    shape: T.BufferGeometry,
    c: T.ColorRepresentation,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rotation: number | T.Quaternion = 0,
  ) {
    if (!this.parts.has(shape)) this.parts.set(shape, []);
    this.parts
      .get(shape)!
      .push({
        m: matrix
          .compose(
            new V(x, y, z),
            typeof rotation === "number"
              ? q.setFromAxisAngle(up, rotation)
              : rotation,
            new V(w, h, d),
          )
          .clone(),
        c: new T.Color(c),
      });
  }
  box(
    c: T.ColorRepresentation,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
  ) {
    this.add(cube, c, x, y, z, w, h, d, r);
  }
  line(c: string, a: number[], b: number[], r: number) {
    const start = new V(...a),
      end = new V(...b),
      mid = start.clone().lerp(end, 0.5),
      dir = end.sub(start);
    this.add(
      tube,
      c,
      mid.x,
      mid.y,
      mid.z,
      r,
      dir.length(),
      r,
      q.setFromUnitVectors(up, dir.normalize()),
    );
  }
  flush(shadows = true, mat: T.Material = new T.MeshLambertMaterial()) {
    for (const [geo, items] of this.parts) {
      const mesh = new T.InstancedMesh(geo, mat, items.length);
      items.forEach(({ m, c }, i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c);
      });
      mesh.castShadow = shadows;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }
    this.parts.clear();
  }
}
export function rounded(
  parent: T.Object3D,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r: number,
) {
  const mesh = new T.Mesh(
    new RoundedBoxGeometry(w, h, d, 3, r),
    new T.MeshStandardMaterial({ color: c }),
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
export function sign(
  parent: T.Object3D,
  txt: string,
  bg: string,
  fg: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  angle = 0,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = Math.round((512 * h) / w);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, canvas.height);
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `bold ${canvas.height * 0.72}px sans-serif`;
  ctx.fillText(txt, 256, canvas.height * 0.48, 475);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const panel = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map }),
  );
  panel.position.set(x, y, z);
  panel.rotation.y = angle;
  parent.add(panel);
  return panel;
}
