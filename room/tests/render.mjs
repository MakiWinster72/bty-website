import { launch, artifacts } from './inspect.mjs'
import fs from 'node:fs'
const { b, p, wait } = await launch()
try {
  await p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w' })))
  await p.waitForSelector('.real')
  await p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'w' })))
  for (const id of ['walk', 'chair', 'window', 'door']) {
    if (id !== 'walk')
      await p.evaluate((s) => {
        document.querySelector('#help').click()
        document.querySelector('[data-do=' + s + ']').click()
        if (s === 'door') document.querySelector('[data-do=turn]').click()
      }, id)
    await p.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))),
    )
    console.log('capture', id)
    const buf = await p.evaluate(() => document.querySelector('#walk canvas').toDataURL('image/jpeg', 0.91))
    fs.writeFileSync(artifacts + '/' + id + '.jpg', Buffer.from(buf.split(',')[1], 'base64'))
  }
} finally {
  await b.close()
}
