export const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!
export const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(n, b))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, t: number) => {
  let v = clamp((t - a) / (b - a))
  return v * v * (3 - 2 * v)
}
export const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
export type Pt = [number, number]
export type XYZ = [number, number, number]
interface Spot {
  id: string
  name: string
  icon: string
  photo: Pt
  iso: Pt
  pt: XYZ
  show: boolean
}
function spot(id: string, name: string, icon: string, photo: Pt, iso: Pt, pt: XYZ, show = false): Spot {
  return { id, name, icon, photo, iso, pt, show }
}
export const objects = [
  spot('desk', 'Computer', 'Monitor', [216, 353], [300, 528], [-1.91, 1.12, 0.18], true),
  spot('journal', 'Notebook', 'NotebookPen', [367, 517], [363, 622], [-1.48, 0.8, 0.85], true),
  spot('chair', 'Desk chair', 'Armchair', [489, 613], [456, 695], [-1.01, 0.72, 0.42]),
  spot('camera', 'Camera', 'Camera', [199, 543], [249, 676], [-1.64, 0.86, 1.23]),
  spot('curtain', 'Curtains', 'Blinds', [1142, 249], [952, 421], [1.15, 1.63, -1.93]),
  spot('window', 'Window', 'Sunset', [858, 236], [780, 293], [0, 1.59, -2.04], true),
  spot('guitar', 'Guitar', 'Guitar', [623, 492], [605, 492], [-0.84, 0.43, -1.66]),
  spot('books', 'Bookshelf', 'LibraryBig', [1353, 195], [1103, 514], [1.7, 1.55, -1.81], true),
  spot('music', 'Record player', 'Disc3', [1330, 362], [1063, 584], [1.7, 0.94, -1.72], true),
  spot('lamp', 'Paper lamp', 'LampDesk', [1457, 354], [1130, 674], [1.83, 0.98, -1.09], true),
  spot('bed', 'Bed', 'BedDouble', [1226, 636], [823, 879], [1.04, 0.54, 0.49], true),
  spot('door', 'Door', 'DoorOpen', [69, 574], [136, 776], [-1.75, 1.1, 2.16]),
]
export const byId = (id: string) => objects.find((s) => s.id === id)!
export const weather = ['Sunny', 'Cloudy', 'Rainy', 'Stormy']
export const presets = [
  ['Sunrise', 360],
  ['Afternoon', 840],
  ['Golden hour', 1062],
  ['Blue hour', 1140],
  ['Midnight', 0],
] as const
export const tracks = ['A train across the river', 'Late light on the tatami', 'Rain on Route 6']
export const initial = {
  minute: 1062,
  rate: 1,
  weather: 0,
  lamp: 85,
  last: 85,
  curtain: 0,
  audio: false,
  track: 0,
  music: false,
  entry: '',
  notes: '',
  marks: 1,
  mode: 3,
  book: 0,
  wall: 0,
}
export const state: typeof initial = { ...initial }
try {
  Object.assign(state, JSON.parse(localStorage.stillroomV1 || '{}'))
} catch {}
export function save() {
  try {
    localStorage.stillroomV1 = JSON.stringify(state)
  } catch {}
}
export const clock = (v = state.minute) =>
  [Math.floor(v / 60) % 24, Math.floor(v % 60)].map((x) => String(x).padStart(2, '0')).join(':')
export const period = () => {
  let t = state.minute / 60
  return t < 4.8 || t >= 21
    ? 'Midnight'
    : t < 5.6 || t >= 18.6
      ? 'Blue hour'
      : t < 7
        ? 'Sunrise'
        : t < 12
          ? 'Morning'
          : t < 16.6
            ? 'Afternoon'
            : 'Golden hour'
}
export function lighting() {
  const t = state.minute / 60
  const light = smooth(4.7, 6.3, t) * (1 - smooth(17.95, 19.8, t))
  const gold =
    (1 - smooth(6, 8, t) + smooth(15, 17.45, t)) *
    (1 - smooth(18.05, 19.1, t)) *
    (state.weather === 0 ? 1 : 0.08)
  const blue = (1 - light) * light * 3
  return { light, gold, blue }
}
