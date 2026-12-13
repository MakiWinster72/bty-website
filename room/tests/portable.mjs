import { launch } from './inspect.mjs'
import { pathToFileURL } from 'node:url'
const { p, b, snap, wait } = await launch(pathToFileURL('Stillroom.html').href)
try {
  await snap('portable', 900)
  await p.evaluate(() => document.querySelector('#two').click())
  await snap('roomiso', 750)
  await p.evaluate(() => document.querySelector('#three').click())
  await wait(220)
  await p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w' })))
  await p.waitForSelector('.real')
  await p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'w' })))
  console.log('Tested offline file, 2D and WebGL')
} finally {
  await b.close()
}
