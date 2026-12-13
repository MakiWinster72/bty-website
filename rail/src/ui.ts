import {
  createElement,
  Maximize,
  Camera,
  EyeOff,
  SlidersHorizontal,
  Compass,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide";
import { Director, shots } from "./camera";
import { Soundscape } from "./sound";
export const get = (selector: string) =>
  document.querySelector<HTMLElement>(selector)!;
export function controls(
  d: Director,
  audio: Soundscape,
  quality: (n: number) => void,
  snapshot: () => void,
  initial: number,
) {
  const main = get("main"),
    menu = get("#panel"),
    stations = get("#stations"),
    canvas = get("canvas"),
    stick = get("#joystick");
  main.hidden = false;
  const values = [0, 0, 0, initial];
  let timer = 0;
  const tip = (s: string) => {
    const el = get("#tip");
    el.textContent = s;
    el.style.opacity = "1";
    clearTimeout(timer);
    timer = window.setTimeout(() => (el.style.opacity = "0"), 3600);
  };
  const close = () => {
    menu.hidden = stations.hidden = true;
  };
  const icon = (id: string, i: typeof Camera) =>
    get(`#${id}`).replaceChildren(createElement(i));
  const update = () => {
    const [name, en] = shots[d.shot];
    get(".name").textContent = d.free ? "自由探索" : name;
    get("#en").textContent = d.free ? "FREE EXPLORATION" : en;
    get(".count b").textContent = `0${d.shot + 1}`;
    icon("play", d.playing ? Pause : Play);
    get("#fly").classList.toggle("on", d.free);
    stick.hidden = !d.free || !matchMedia("(pointer:coarse)").matches;
    Array.from(stations.children).forEach((el, i) => {
      el.classList.toggle("on", i === d.shot);
    });
    close();
  };
  d.change = update;
  const actions: Record<string, () => void> = {
    prev: () => d.select(d.shot - 1),
    next: () => d.select(d.shot + 1),
    play: () => {
      if (d.free) d.select(d.shot);
      d.playing = !d.playing;
      update();
    },
    fly: () => {
      d.explore();
      if (d.free)
        tip(
          stick.hidden
            ? "WASD 移动 · Q/E 升降 · 拖动环顾 · G 返回"
            : "左侧摇杆移动 · 拖动环顾 · 罗盘返回",
        );
    },
    settings: () => {
      stations.hidden = true;
      menu.hidden = !menu.hidden;
    },
    chapter: () => {
      menu.hidden = true;
      stations.hidden = !stations.hidden;
    },
    sound: () => {
      const on = audio.toggle();
      get("#sound span").textContent = on ? "声音开启" : "声音关闭";
      get("#sound").classList.toggle("on", on);
    },
    hide: () => {
      close();
      main.hidden = !main.hidden;
    },
    photo: () => {
      snapshot();
      tip("已保存无界面截图");
    },
    expand: () =>
      document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen?.(),
  };
  [
    Maximize,
    Camera,
    EyeOff,
    SlidersHorizontal,
    Compass,
    ChevronLeft,
    ChevronRight,
  ].forEach((i, k) => {
    icon(["expand", "photo", "hide", "settings", "fly", "prev", "next"][k], i);
  });
  if (!document.fullscreenEnabled) get("#expand").style.display = "none";
  for (const id in actions) {
    const el = get(`#${id}`);
    el.onclick = actions[id];
    el.setAttribute("aria-label", el.title);
  }
  shots.forEach(([name, , label], i) => {
    const el = document.createElement("button");
    el.textContent = `0${i + 1}　${label} · ${name}`;
    el.onclick = () => {
      close();
      d.select(i);
    };
    stations.append(el);
  });
  [
    ["时间", "正午", "黄昏", "傍晚"],
    ["风力", "微风", "强风"],
    ["天空", "晴朗", "少云", "多云"],
    ["画质", "低", "中", "高"],
  ].forEach(([name, ...list], i) => {
    const row = document.createElement("div");
    const label = document.createElement("label");
    label.textContent = name;
    row.append(label);
    menu.append(row);
    list.forEach((text, j) => {
      const el = document.createElement("button");
      el.textContent = text;
      el.classList.toggle("on", j === values[i]);
      row.append(el);
      el.onclick = () => {
        row.querySelector(".on")?.classList.remove("on");
        el.classList.add("on");
        values[i] = j;
        if (i === 3) quality(j);
      };
    });
  });
  update();
  tip("拖动环顾 · 点击地名切换机位");
  let x = 0,
    y = 0,
    moved = false;
  canvas.onpointerdown = (e) => {
    close();
    x = e.clientX;
    y = e.clientY;
    moved = false;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    const dx = e.clientX - x,
      dy = e.clientY - y;
    if (!moved && Math.hypot(dx, dy) < 3) return;
    moved = true;
    d.yaw -= dx * 0.004;
    d.pitch = Math.max(-1.45, Math.min(1.45, d.pitch - dy * 0.004));
    x = e.clientX;
    y = e.clientY;
  };
  canvas.onpointerup = () => {
    if (!moved && main.hidden) main.hidden = false;
  };
  canvas.onwheel = (e) => {
    if (d.free) d.cam.translateZ(Math.sign(e.deltaY));
    else d.zoom = Math.max(-19, Math.min(23, d.zoom + e.deltaY * 0.018));
  };
  stick.onpointerdown = (e) => stick.setPointerCapture(e.pointerId);
  stick.onpointermove = (e) => {
    if (!stick.hasPointerCapture(e.pointerId)) return;
    const r = stick.getBoundingClientRect();
    d.stick
      .set((e.clientX - r.left - 46) / 32, (e.clientY - r.top - 46) / 32)
      .clampLength(0, 1);
    get("#joystick i").style.transform =
      `translate(${d.stick.x * 32}px,${d.stick.y * 32}px)`;
  };
  stick.onlostpointercapture = () => {
    d.stick.set(0, 0);
    get("#joystick i").style.transform = "";
  };
  window.onkeydown = (e) => {
    const k = e.key.toLowerCase();
    d.keys.add(k);
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    if (k === "escape") {
      main.hidden = false;
      close();
      if (d.free) d.explore();
    }
    if (/^[1-5]$/.test(k)) d.select(+k - 1);
    const action: Record<string, string> = {
      " ": "play",
      arrowleft: "prev",
      arrowright: "next",
      m: "sound",
      p: "photo",
      f: "expand",
      h: "hide",
      g: "fly",
    };
    if (action[k]) {
      e.preventDefault();
      actions[action[k]]();
    }
  };
  window.onkeyup = (e) => d.keys.delete(e.key.toLowerCase());
  window.onblur = () => d.keys.clear();
  return values;
}
