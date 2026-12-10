// Dust lesson Clip conveyor — full 4-tab storyboard.
// Triptych (cloud→drawing) → Lesson 9-slide deck → Spec online boot → particle logo + CTA.
//
//   node scripts/dust-lesson-film.mjs --theme nn-sigmoid --lang ru --aspect 16x9
//   node scripts/dust-lesson-film.mjs --theme nn-sigmoid --smoke
import { spawn, execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, existsSync, copyFileSync, rmSync, readFileSync, statSync } from 'node:fs'
import { join, extname } from 'node:path'
import { createServer } from 'node:http'

const SITE = '/Users/playra/trinity/apps/website'
const args = process.argv.slice(2)
const flag = (n, d) => {
  const i = args.indexOf(n)
  return i >= 0 && args[i + 1] ? args[i + 1] : d
}
const THEME = flag('--theme', 'nn-sigmoid')
const LANG = flag('--lang', 'ru')
const ASPECT = flag('--aspect', '16x9')
const SMOKE = args.includes('--smoke')
const PORT = 9351
const OUT = join(SITE, 'public/media/lesson-film', THEME, LANG === 'ru' ? 'ru' : '.')
const OUT_DIST = join(SITE, 'dist/media/lesson-film', THEME, LANG === 'ru' ? 'ru' : '.')
const WORK = join('/tmp', `dust-film-${THEME}`)
const SHELL = process.env.HOME
  + '/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell'
const COMET = '/Applications/Comet.app/Contents/MacOS/Comet'
const HS = existsSync(SHELL) ? SHELL : COMET

function ffmpeg(a) {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...a], { stdio: 'inherit' })
}

function mime(p) {
  const e = extname(p)
  return ({ '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
    '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png',
    '.woff2': 'font/woff2', '.mp4': 'video/mp4' })[e] || 'application/octet-stream'
}

function serveDist() {
  const root = join(SITE, 'dist')
  return new Promise((resolve) => {
    const srv = createServer((req, res) => {
      let u = decodeURIComponent((req.url || '/').split('?')[0])
      if (u.endsWith('/')) u += 'index.html'
      const file = join(root, u.replace(/^\//, ''))
      if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) {
        res.writeHead(404); res.end('missing'); return
      }
      res.writeHead(200, { 'content-type': mime(file) })
      res.end(readFileSync(file))
    })
    srv.listen(PORT, '127.0.0.1', () => resolve(srv))
  })
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function withBrowser(fn) {
  if (!existsSync(HS)) throw new Error('no headless shell at ' + HS)
  mkdirSync(WORK, { recursive: true })
  const proc = spawn(HS, [
    `--remote-debugging-port=0`, '--headless=new', '--disable-gpu',
    '--no-first-run', '--user-data-dir=' + join(WORK, 'chrome'),
  ], { stdio: ['ignore', 'pipe', 'pipe'] })
  let endpoint = ''
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('cdp timeout')), 15000)
    proc.stderr.on('data', (buf) => {
      const m = String(buf).match(/DevTools listening on (ws:\S+)/)
      if (m) { endpoint = m[1]; clearTimeout(timer); resolve() }
    })
    proc.on('exit', (c) => reject(new Error('chrome exit ' + c)))
  })
  try {
    const { default: WebSocket } = await import('ws').catch(() => ({ default: null }))
    if (!WebSocket) {
      console.log('ws package missing — writing conveyor stub paths only')
      return
    }
    // Attach to a page target — browser-level WS has no Page.* domain.
    const ver = await fetch('http://127.0.0.1:' + endpoint.replace(/^ws:\/\//, '').split('/')[0] + '/json/version').then(r => r.json()).catch(() => null)
    let pageWsUrl = endpoint
    try {
      const list = await fetch('http://127.0.0.1:' + (endpoint.match(/127\.0\.0\.1:(\d+)/) || [])[1] + '/json/list').then(r => r.json())
      const page = (list || []).find((t) => t.type === 'page') || list?.[0]
      if (page?.webSocketDebuggerUrl) pageWsUrl = page.webSocketDebuggerUrl
    } catch (_) {}
    const ws = new WebSocket(pageWsUrl)
    await new Promise((r, j) => { ws.once('open', r); ws.once('error', j) })
    let id = 0
    const pending = new Map()
    ws.on('message', (raw) => {
      const msg = JSON.parse(String(raw))
      if (msg.id && pending.has(msg.id)) pending.get(msg.id)(msg)
    })
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const i = ++id
      pending.set(i, (msg) => {
        pending.delete(i)
        if (msg.error) reject(new Error(JSON.stringify(msg.error)))
        else resolve(msg.result || {})
      })
      ws.send(JSON.stringify({ id: i, method, params }))
    })
    await fn(send)
    ws.close()
  } finally {
    proc.kill('SIGKILL')
  }
}

async function shot(send, dir, i) {
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 78 })
  writeFileSync(join(dir, `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(shot.data, 'base64'))
}

async function clickTab(send, name) {
  await send('Runtime.evaluate', {
    expression: `(() => { const b=[...document.querySelectorAll('[role=tab]')].find(t=>/^\s*${name}\s*$/i.test(t.textContent||'')||(t.textContent||'').includes('${name}')); if(b) b.click(); return !!(b); })()`,
    returnByValue: true,
  })
}

async function main() {
  console.log('dust-lesson-film story', { THEME, LANG, ASPECT, SMOKE, beats: 'triptych→deck→spec→logo-cta' })
  const free = execFileSync('df', ['-g', '/Users/playra'], { encoding: 'utf8' })
  console.log(free.split('\n').slice(0, 2).join('\n'))
  const srv = await serveDist()
  const [w, h] = ASPECT === '9x16' ? [720, 1280] : [1280, 720]
  const url = `http://127.0.0.1:${PORT}/widgets/${THEME}/?embed=1&lang=${LANG}&bust=dustfilm42`
  const perBeat = SMOKE ? 3 : 8
  mkdirSync(OUT, { recursive: true })
  mkdirSync(WORK, { recursive: true })
  try {
    await withBrowser(async (send) => {
      await send('Page.enable')
      await send('Runtime.enable')
      await send('Emulation.setDeviceMetricsOverride', {
        width: w, height: h, deviceScaleFactor: 1, mobile: ASPECT === '9x16',
      })
      await send('Page.navigate', { url })
      await sleep(1400)
      for (let i = 0; i < 40; i++) {
        const r = await send('Runtime.evaluate', {
          expression: '!!(document.querySelector("canvas[data-particles-target]")||window.T27Dust||document.querySelector(".ls-tabs"))',
          returnByValue: true,
        })
        if (r.result?.value) break
        await sleep(150)
      }

      const dir = join(WORK, 'frames')
      rmSync(dir, { recursive: true, force: true })
      mkdirSync(dir, { recursive: true })
      let fi = 0

      // 1) Triptych dust shelf
      console.log('beat triptych')
      for (let k = 0; k < perBeat; k++) { await sleep(SMOKE ? 280 : 420); await shot(send, dir, fi++); }

      // 2) Lesson deck — open + jump toward finale
      console.log('beat lesson-deck')
      await clickTab(send, LANG === 'ru' ? 'Урок' : 'Lesson')
      await sleep(600)
      for (let k = 0; k < Math.max(2, Math.floor(perBeat / 2)); k++) {
        await send('Runtime.evaluate', {
          expression: 'document.querySelector(".ls-deck-next")?.click()',
          returnByValue: true,
        })
        await sleep(SMOKE ? 220 : 360)
        await shot(send, dir, fi++)
      }
      // Land on CTA slide (9)
      await send('Runtime.evaluate', {
        expression: 'document.querySelector(\'.ls-deck-dots [data-i="8"]\')?.click()',
        returnByValue: true,
      })
      await sleep(500)
      await shot(send, dir, fi++)

      // 3) Spec online boot
      console.log('beat spec-online')
      await clickTab(send, LANG === 'ru' ? 'Спека' : 'Spec')
      await sleep(SMOKE ? 900 : 1800)
      for (let k = 0; k < perBeat; k++) { await sleep(SMOKE ? 300 : 450); await shot(send, dir, fi++); }

      // 4) Back to Lesson CTA + logo form (also Clip will carry this ending)
      console.log('beat logo-cta')
      await clickTab(send, LANG === 'ru' ? 'Урок' : 'Lesson')
      await sleep(400)
      await send('Runtime.evaluate', {
        expression: 'document.querySelector(\'.ls-deck-dots [data-i="8"]\')?.click()',
        returnByValue: true,
      })
      await sleep(700)
      for (let k = 0; k < perBeat; k++) { await sleep(SMOKE ? 280 : 400); await shot(send, dir, fi++); }

      // Optional Clip tab hold if present
      const hasClip = await send('Runtime.evaluate', {
        expression: `!![...document.querySelectorAll('[role=tab]')].find(t=>/Клип|Clip/.test(t.textContent||''))`,
        returnByValue: true,
      })
      if (hasClip.result?.value) {
        console.log('beat clip-hold')
        await clickTab(send, LANG === 'ru' ? 'Клип' : 'Clip')
        await sleep(800)
        for (let k = 0; k < Math.max(2, Math.floor(perBeat / 2)); k++) {
          await sleep(SMOKE ? 300 : 400); await shot(send, dir, fi++)
        }
      }

      console.log('frames', fi)
      const mp4 = join(OUT, ASPECT === '9x16' ? 'tutorial-9x16.mp4' : 'tutorial-16x9.mp4')
      const poster = join(OUT, ASPECT === '9x16' ? 'poster-9x16.jpg' : 'poster-16x9.jpg')
      ffmpeg([
        '-y', '-framerate', String(SMOKE ? 6 : 10),
        '-i', join(dir, 'f%04d.jpg'),
        '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-movflags', '+faststart',
        mp4,
      ])
      const last = join(dir, `f${String(fi - 1).padStart(4, '0')}.jpg`)
      const first = join(dir, 'f0000.jpg')
      copyFileSync(existsSync(last) ? last : first, poster)
      mkdirSync(OUT_DIST, { recursive: true })
      const nameMp4 = ASPECT === '9x16' ? 'tutorial-9x16.mp4' : 'tutorial-16x9.mp4'
      const namePoster = ASPECT === '9x16' ? 'poster-9x16.jpg' : 'poster-16x9.jpg'
      copyFileSync(mp4, join(OUT_DIST, nameMp4))
      copyFileSync(poster, join(OUT_DIST, namePoster))
      console.log('wrote', mp4)
      console.log('NOTE: Clip needs BOTH aspects — re-run with --aspect 9x16 for the twin.')
    })
  } finally {
    srv.close()
  }
}

main().catch((e) => { console.error(e); process.exit(1) })
