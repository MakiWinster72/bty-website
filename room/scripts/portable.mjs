import { build } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'

const result = await build({
  logLevel: 'error',
  build: { write: false, rolldownOptions: { output: { codeSplitting: false } } },
})
const outputs = result.output
const source = (name) => outputs.find((file) => file.fileName.endsWith(name)).source
const js = outputs.find((file) => file.type === 'chunk').code.replaceAll('</script', '<\\/script')
const icon = 'data:image/svg+xml;base64,' + readFileSync('public/mark.svg', 'base64')
const assets = Object.fromEntries(
  ['room', 'noon', 'night', 'iso', 'views'].map((key) => [
    key,
    'data:image/webp;base64,' + readFileSync('public/' + key + '.webp', 'base64'),
  ]),
)
const html = source('index.html')
  .replace(/<link rel="preload".*?>/, '')
  .replaceAll('/mark.svg', icon)
  .replace(
    /<link rel="stylesheet".*?>/,
    () => '<style>' + source('.css').replace('/room.webp', assets.room) + '</style>',
  )
  .replace(
    /<script type="module".*?<\/script>/,
    () => '<script type="module">window.stillImages=' + JSON.stringify(assets) + ';\n' + js + '</script>',
  )
writeFileSync('Stillroom.html', html)
