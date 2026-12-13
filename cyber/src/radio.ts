import { Vector3, Raycaster, Vector2, Sphere } from 'three'
import { camera } from './render'
import { chime } from './sound'

const stations: [string, string, Vector3, number][] = [
  [
    'Tide Market · Port service',
    'The jelly tracks the outer tide. When its tentacles turn white, take the stairs to the high road.',
    new Vector3(0, 10, -24.5),
    3.7,
  ],
  [
    'Halo Junction · Last train',
    'Night shift, keep your orange passes. The last train to the upper wards will wait for the pump crews.',
    new Vector3(7, 8, -34),
    3.4,
  ],
  [
    'The Spillway · Water exchange',
    'Two clean filters earn a day of running water. Bring them to tank nine before sunrise.',
    new Vector3(34, 8, -27),
    3.6,
  ],
  [
    'Cloud Pier · Dock channel',
    'No berth fees tonight. Any pilot who can lift a hospital battery, light your cabin red.',
    new Vector3(-16, 49, -53),
    10,
  ],
  [
    'Tide Market · Vendor channel',
    'The tea shop has a dry room above the kitchen. Leave your wet boots by the vent.',
    new Vector3(-5.45, 6.28, -9.86),
    2.45,
  ],
  [
    'Tide Market · Night desk',
    'Beds by the hour. Bring a ferry stub and the drying locker is free.',
    new Vector3(5.48, 5.67, -8.94),
    2.25,
  ],
]
const receiver = document.getElementById('radio')!
let timeout = 0
const ray = new Raycaster(),
  area = new Sphere()
export function signal(x: number, y: number) {
  ray.setFromCamera(new Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera)
  let result = -1,
    closest = 45
  stations.forEach(([, , loc, r], i) => {
    const distance = camera.position.distanceTo(loc)
    if (distance < closest && ray.ray.intersectsSphere(area.set(loc, r))) {
      result = i
      closest = distance
    }
  })
  return result
}
export function silence() {
  receiver.hidden = true
  clearTimeout(timeout)
}
export function tune(station: number) {
  silence()
  if (station < 0) return
  const [label, line] = stations[station]
  receiver.children[0].textContent = label
  receiver.children[1].textContent = line
  receiver.hidden = false
  chime(station)
  timeout = window.setTimeout(silence, 7300)
}
