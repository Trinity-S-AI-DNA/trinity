// Share-frame proof for nn-relu. Scene must sit fully above the Z-rail.
//   node qa/nn-relu-share.mjs
import pw from '/tmp/pw/node_modules/playwright/index.js'
const { chromium } = pw
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SITE = dirname(dirname(fileURLToPath(import.meta.url)))
const OUT = join(SITE, 'qa/proofs')
const URL = 'http://127.0.0.1:8934/ru/?nocache=1#v-neural-networks'
const VIEWS = [[390, 844], [768, 1024], [1440, 900], [1920, 1080]]
const browser = await chromium.launch({
  executablePath: '/Applications/BrowserOS.app/Contents/MacOS/BrowserOS',
  headless: true,
})
mkdirSync(OUT, { recursive: true })
let failed = 0
const lines = []
function report(ok, msg) {
  lines.push((ok ? 'PASS' : 'FAIL') + ' ' + msg)
  if (!ok) failed += 1
}

for (const [w, h] of VIEWS) {
  const page = await browser.newPage({ viewport: { width: w, height: h } })
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 30000 })
  const frame = page.frameLocator('iframe[src*="nn-relu"]')
  await frame.getByRole('tab', { name: /урок/i }).click({ timeout: 15000 })
  await frame.locator('.ls-scene').waitFor({ timeout: 15000 })
  const shot = join(OUT, `nn-relu-share-${w}x${h}.png`)
  await page.screenshot({ path: shot })
  const fit = await page.evaluate(() => {
    const zrs = [...document.querySelectorAll('.zr')]
    const zr = zrs.map((el) => el.getBoundingClientRect()).filter((r) => r.height > 20).sort((a, b) => a.top - b.top)[0]
    const view = [...document.querySelectorAll('.panel > .view')].find((v) => {
      const s = getComputedStyle(v)
      return s.visibility !== 'hidden' && parseFloat(s.top) < 100
    })
    const iframe = view && view.querySelector('iframe')
    const doc = iframe && iframe.contentDocument
    const scene = doc && doc.querySelector('.ls-scene')
    const sr = scene && scene.getBoundingClientRect()
    const ir = iframe && iframe.getBoundingClientRect()
    const samples = doc ? [...doc.querySelectorAll('.ls-scene .ls-k, .ls-scene .ls-share-value, .ls-scene .ls-takeaway, .ls-scene .nn-ask')] : []
    const visual = samples.reduce((m, el) => {
      const r = el.getBoundingClientRect()
      const px = el.offsetWidth ? parseFloat(getComputedStyle(el).fontSize) * r.width / el.offsetWidth : 0
      return Math.min(m, px || m)
    }, 999)
    const svgText = (doc && doc.querySelector('.ls-scene svg') && doc.querySelector('.ls-scene svg').textContent) || ''
    const labels = doc ? doc.querySelectorAll('.ls-scene .ls-share-label').length : 0
    return {
      sw: document.documentElement.scrollWidth,
      cw: document.documentElement.clientWidth,
      isw: doc ? doc.documentElement.scrollWidth : 0,
      icw: doc ? doc.documentElement.clientWidth : 0,
      sceneBottom: sr && ir ? ir.top + sr.bottom : 0,
      sceneTop: sr && ir ? ir.top + sr.top : 0,
      sceneH: sr ? sr.height : 0,
      zrTop: zr ? zr.top : 0,
      visual,
      has0: svgText.includes('0'),
      labels,
      take: !!(doc && doc.querySelector('.ls-takeaway')),
    }
  })
  report(fit.sw <= fit.cw + 1, `${w}x${h} no h-scroll page ${fit.sw}<=${fit.cw}`)
  report(fit.isw <= fit.icw + 1, `${w}x${h} no h-scroll iframe ${fit.isw}<=${fit.icw}`)
  report(fit.sceneH > 40, `${w}x${h} scene visible h=${Math.round(fit.sceneH)}`)
  report(fit.sceneBottom <= fit.zrTop + 1, `${w}x${h} scene bottom ${Math.round(fit.sceneBottom)} <= z-rail ${Math.round(fit.zrTop)}`)
  report(fit.visual >= 14, `${w}x${h} value font visual ${fit.visual.toFixed(1)}px >= 14`)
  report(fit.has0, `${w}x${h} chart Y shows 0`)
  report(fit.labels > 0 && fit.labels <= 3 && fit.take, `${w}x${h} labels=${fit.labels} takeaway=${fit.take}`)
  console.log('saved', shot)
  await page.close()
}

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 30000 })
const frame = page.frameLocator('iframe[src*="nn-relu"]')
await frame.getByRole('tab', { name: /урок/i }).click()
await frame.locator('.ls-scene').waitFor()
const exports = [
  ['plate', 1080, 1350, 'image/png'],
  ['numbers', 1080, 1350, 'image/png'],
  ['takeaway', 1080, 1350, 'image/png'],
  ['plate', 1080, 1080, 'image/png'],
  ['plate', 1080, 1920, 'image/png'],
  ['plate', 1200, 630, 'image/png'],
  ['plate', 1200, 630, 'image/jpeg'],
]
for (const [variant, w, h, mime] of exports) {
  const b64 = await frame.locator('.ls-scene').evaluate(async (el, arg) => {
    const blob = await window.__t27ShareRender(arg.variant, arg.w, arg.h, arg.mime)
    const buf = await blob.arrayBuffer()
    let s = ''
    const bytes = new Uint8Array(buf)
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i])
    return { b64: btoa(s), size: bytes.length }
  }, { variant, w, h, mime })
  const ext = mime === 'image/jpeg' ? 'jpg' : 'png'
  const file = join(OUT, `nn-relu-share-export-${variant}-${w}x${h}.${ext}`)
  writeFileSync(file, Buffer.from(b64.b64, 'base64'))
  const okSize = mime !== 'image/jpeg' || b64.size < 600 * 1024
  report(okSize && b64.size > 1000, `export ${variant} ${w}x${h} ${ext} ${b64.size} bytes`)
  console.log('saved', file)
}
await browser.close()
console.log(lines.join('\n'))
if (failed) {
  console.log(`FAIL ${failed}`)
  process.exit(1)
}
console.log('PASS share-frame')
