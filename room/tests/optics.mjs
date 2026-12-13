import { launch, artifacts } from './inspect.mjs'
import assert from 'node:assert/strict'
const { p, b, wait } = await launch()
const errors = []
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
try {
  await p.setViewportSize({ width: 784, height: 472 })
  const key = (type, key) =>
    p.evaluate(([type, key]) => window.dispatchEvent(new KeyboardEvent(type, { key })), [type, key])
  const frame = () =>
    p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1)))))
  await key('keydown', 'w')
  await p.waitForSelector('.real')
  await key('keyup', 'w')
  const position = () => p.evaluate(() => document.querySelector('[data-id=window]').style.transform)
  const before = await position()
  await key('keydown', 'a')
  await frame()
  await key('keyup', 'a')
  assert.notEqual(before, await position())
  await p.evaluate(() => {
    document.querySelector('#photo').click()
    const slider = document.querySelector('[data-input=Aperture]')
    slider.value = 9
    slider.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await frame()
  const download = p.waitForEvent('download')
  await p.evaluate(() => document.querySelector('[data-do=capture]').click())
  const photo = await download
  await photo.saveAs(artifacts + '/focus.jpg')
  await key('keydown', 'Escape')
  await key('keydown', 'Escape')
  await wait(120)
  assert.equal(await p.locator('#app.real').count(), 0)
  assert.deepEqual(errors, [])
  console.log('Walk, lens and return passed')
} finally {
  await b.close()
}
