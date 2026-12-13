import { launch } from './inspect.mjs'
const { b, p, snap, wait } = await launch()
const press = async (s) => {
  await wait(260)
  await p.evaluate((s) => {
    const el = document.querySelector(s),
      r = el.getBoundingClientRect(),
      hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
    if (!el.contains(hit)) throw Error(s + ' covered by ' + hit.outerHTML.slice(0, 120))
    el.click()
  }, s)
}
try {
  await press('#help')
  await press('[data-do=desk]')
  await snap('deskshot', 700)
  await press('[data-do=app-Photos]')
  await snap('desktop2', 900)
  await press('[data-do=close]')
  await press('.spot[data-id=journal]')
  await snap('journalshot')
  await press('[data-do=close]')
  await p.setViewportSize({ width: 390, height: 844 })
  await snap('roomportrait')
  await press('#two')
  await snap('isoportrait')
} finally {
  await b.close()
}
