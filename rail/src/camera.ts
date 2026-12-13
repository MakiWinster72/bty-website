import * as T from "three";
import { gsap } from "gsap";
import { V } from "./model";
export const shots = [
  ["汐見海岸", "SHIOMI COAST", "海边"],
  ["夏の車窓", "WINDOW SEAT", "车窗"],
  ["午後の電車", "AFTERNOON LOCAL", "车厢"],
  ["汐見駅", "SHIOMI STATION", "站台"],
  ["青葉の丘", "AOBA HILL", "俯瞰"],
];
export class Director {
  cam = new T.PerspectiveCamera(45, 1, 0.035, 850);
  shot = 0;
  elapsed = 0;
  free = false;
  playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  busy = false;
  yaw = 0;
  pitch = 0;
  zoom = 0;
  keys = new Set<string>();
  stick = new T.Vector2();
  z = 0;
  change = () => {};
  select(index: number) {
    if (this.busy) return;
    this.busy = true;
    const fade = document.querySelector("#fade");
    gsap
      .timeline({
        onComplete: () => {
          this.busy = false;
        },
      })
      .to(fade, { opacity: 1, duration: 0.27 })
      .call(() => {
        this.shot = (index + shots.length) % shots.length;
        this.free = false;
        this.elapsed = this.yaw = this.pitch = this.zoom = 0;
        this.change();
      })
      .to(fade, { opacity: 0, duration: 0.44 });
  }
  explore() {
    if (this.free) {
      this.select(this.shot);
      return;
    }
    this.free = true;
    this.playing = false;
    this.cam.rotation.reorder("YXZ");
    this.pitch = this.cam.rotation.x;
    this.yaw = this.cam.rotation.y;
    this.change();
  }
  update(dt: number) {
    const cam = this.cam,
      mobile = cam.aspect < 1;
    if (this.free) {
      const key = (s: string) => Number(this.keys.has(s));
      cam.rotation.set(this.pitch, this.yaw, 0, "YXZ");
      const move = new V(
        key("d") - key("a") + this.stick.x,
        key("e") - key("q"),
        key("s") - key("w") + this.stick.y,
      );
      cam.position.add(
        move.applyQuaternion(cam.quaternion).multiplyScalar(dt * 6),
      );
      cam.position.clamp(new V(-110, -1.7, -148), new V(58, 60, 148));
      return;
    }
    if (this.playing) this.elapsed += dt;
    if (this.elapsed >= 24) this.select(this.shot + 1);
    const t = this.elapsed / 24,
      a = Math.sin(t * 2.4),
      pos = cam.position,
      aim = new V();
    let fov = 45;
    switch (this.shot) {
      case 0:
        this.z = -1.3 + 1.45 * a;
        pos.set(
          -5.1 - a * 0.58,
          2.06 + 0.32 * a,
          (mobile ? 12.8 : 9.6) + 1.6 * a,
        );
        aim.set(mobile ? -1.97 : -3.35, 2.55, -2);
        if (mobile) fov = 68;
        break;
      case 1:
        this.z = 5 + 78 * t;
        pos.set(-0.85, 2.355, -6.64 + this.z);
        aim.set(-10, 2.52, -9 + a * 4 + this.z);
        fov = 64;
        break;
      case 2:
        this.z = -97 + 98 * t;
        pos.set(0.12, 2.42, this.z - 2.6 - 5 * t);
        aim.set(-0.29, 2.13, this.z - 12);
        fov = 70;
        break;
      case 3:
        this.z = -26 + 26 * (1 - (1 - t) ** 3);
        pos.set(2.63, 2.67, 2.83);
        aim.set(0.25, 2.24, -4 + 2 * a);
        fov = 58;
        break;
      default:
        this.z = -76 + 135 * t;
        pos.set(17 - 4 * a, 14 + 4 * a, 16 + this.z);
        aim.set(0, 1, this.z - 5);
        fov = 56;
    }
    cam.lookAt(aim);
    cam.rotateY(this.yaw);
    cam.rotateX(this.pitch);
    cam.fov = fov + this.zoom;
    cam.updateProjectionMatrix();
  }
}
