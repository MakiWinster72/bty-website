import { districts } from './districts'
import { controls, update } from './controls'
import { listen, stop } from './sound'

import { life } from './street'
import './style.css'
import { medusa, weather } from './weather'
import { draw, resize, shared, dispose } from './render'
import { build, visibility, moving } from './blocks'
import { lettering } from './signs'
import { town } from './town'
async function init() {
  await lettering()
  town()
  life()
  medusa()
  weather()
  districts()
  build()
  resize()
  controls()
  let prev = performance.now(),
    time = 0
  function loop(now: number) {
    const dt = Math.max(0, (now - prev) * 0.001)
    prev = now
    time += Math.min(0.075, dt)
    shared.uTime.value = time
    update(Math.min(dt, 0.075), time)
    listen(time)
    moving.forEach((fn) => fn(time))
    visibility()
    draw(dt)
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
init()
addEventListener('pagehide', (e) => {
  if (!e.persisted) {
    dispose()
    stop()
  }
})
