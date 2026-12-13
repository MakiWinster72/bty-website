import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
export const artifacts = join(tmpdir(), 'stillroom-tests')
mkdirSync(artifacts, { recursive: true })
const shell = process.env.CHROMIUM_PATH
export async function launch(url = 'http://room.test/') {
  const b = await chromium.launch({
    executablePath: shell,
    args: process.env.STILLROOM_SOFTWARE
      ? [
          '--disable-accelerated-2d-canvas',
          '--disable-frame-rate-limit',
          '--disable-gpu-vsync',
          '--no-zygote',
          '--single-process',
          '--in-process-gpu',
          '--use-gl=angle',
          '--use-angle=swiftshader',
          '--no-sandbox',
          '--enable-unsafe-swiftshader',
          '--disable-dev-shm-usage',
        ]
      : ['--enable-unsafe-swiftshader'],
  })
  const p = await b.newPage({
    reducedMotion: 'reduce',
    viewport: { width: 1080, height: 670 },
    acceptDownloads: true,
  })
  p.on('console', (msg) => console.log(msg.type(), msg.text().slice(0, 1000)))
  p.on('pageerror', (e) => console.log('PAGE ERROR', e))
  await p.route('http://room.test/**', (route) => {
    let url = new URL(route.request().url())
    let path = 'dist' + (url.pathname === '/' ? '/index.html' : url.pathname)
    return route.fulfill({ path })
  })
  p.setDefaultTimeout(18000)
  await p.goto(url)
  await p.waitForSelector('.ready')
  return {
    b,
    p,
    wait: (ms) => p.waitForTimeout(ms),
    snap: async (id, ms = 450) => {
      await p.waitForTimeout(ms)
      await p.screenshot({ path: join(artifacts, id + '.jpg'), quality: 90 })
    },
  }
}
