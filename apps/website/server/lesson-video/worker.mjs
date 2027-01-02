// T27 lesson video worker: queue, presentation frames, voice, MP4.
//
//   node worker.mjs                       # serve the API on 127.0.0.1:8110 and process the queue
//   node worker.mjs --batch --course t27-basics --lang ru   # enqueue a whole course (nightly timer)
//
// A job: {lesson, lang, aspect: "16x9"|"9x16", voice}. The worker
//   1. opens public/widgets/dust-lesson/index.html?embed=1&tab=lesson#<course>/<lesson>/<lang>
//      in headless Chromium (Playwright), hides the page chrome and screenshots every slide;
//   2. asks the local tts service (POST /tts) for each slide text and caches the WAV in
//      OUT/<lesson>/<lang>/voice/<sha256(text|voice|lang)>.wav; a voice change only adds new files;
//   3. builds tutorial-<aspect>.mp4 (H.264 + AAC) and poster-<aspect>.jpg with ffmpeg.
// Progress is visible at GET /api/lesson-video/jobs/:id; the finished file is served at
// /lesson-video/<lesson>/<lang>/tutorial-<aspect>.mp4 with Range support.
import { createServer, request as httpRequest } from 'node:http'
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync, statSync, createReadStream, readdirSync } from 'node:fs'
import { join, dirname, extname, resolve, sep } from 'node:path'
import { randomBytes, createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const HERE = dirname(fileURLToPath(import.meta.url))
const SITE = process.env.LV_SITE || join(HERE, 'site')
const DATA = process.env.LV_DATA || '/var/lib/t27-lesson-video'
const OUT = join(DATA, 'out')
const WORK = join(DATA, 'work')
const JOBS_FILE = join(DATA, 'jobs.json')
const TTS = process.env.LV_TTS || 'http://127.0.0.1:8098'
const PORT = Number(process.env.LV_PORT || '8110')
const SITE_PORT = Number(process.env.LV_SITE_PORT || '8210')
const GATHER_MS = Number(process.env.LV_GATHER_MS || '2600')
const CHROME = process.env.LV_CHROME || ''

mkdirSync(OUT, { recursive: true })
mkdirSync(WORK, { recursive: true })

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.mp4': 'video/mp4', '.wav': 'audio/wav', '.t27': 'text/plain; charset=utf-8' }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// ---- lesson catalog (same data the presentation uses) ----
const HTML = join(SITE, 'widgets/dust-lesson/index.html')
let CATALOG = { courses: [] }
try {
  const html = readFileSync(HTML, 'utf8')
  const a = html.indexOf('window.T27_LESSONS=') + 'window.T27_LESSONS='.length
  const b = html.indexOf('</script>', a)
  CATALOG = JSON.parse(html.slice(a, b).trim().replace(/;$/, ''))
} catch (e) {
  console.error('lesson catalog not loaded:', e.message)
}
function findLesson(id) {
  for (const c of CATALOG.courses || []) {
    const n = c.ids.indexOf(id)
    if (n >= 0) return { course: c, n, title: (c.title.ru && c.title.ru[n]) || (c.title.en && c.title.en[n]) || id }
  }
  return null
}

// ---- jobs ----
let jobs = []
try { jobs = JSON.parse(readFileSync(JOBS_FILE, 'utf8')) } catch (e) { jobs = [] }
for (const j of jobs) if (j.state === 'running') { j.state = 'queued'; j.message = 'В очереди…' }
const saveJobs = () => { try { writeFileSync(JOBS_FILE, JSON.stringify(jobs.slice(-200), null, 1)) } catch (e) {} }
const now = () => new Date().toISOString()
const pubJob = (j) => ({
  id: j.id, lesson: j.lesson, course: j.course, lang: j.lang, aspect: j.aspect, voice: j.voice,
  state: j.state, phase: j.phase || '', progress: j.progress || 0, message: j.message || '',
  stepIndex: j.stepIndex || 0, stepCount: j.stepCount || 0, steps: j.steps || [],
  videoUrl: j.videoUrl || null, posterUrl: j.posterUrl || null, durationSec: j.durationSec || 0,
  error: j.error || null, warnings: j.warnings || [], createdAt: j.createdAt, updatedAt: j.updatedAt,
})
function touch(j, patch) { Object.assign(j, patch, { updatedAt: now() }); saveJobs() }

function enqueue({ lesson, lang = 'ru', aspect = '16x9', voice = 'Aiden' }) {
  const found = findLesson(lesson)
  if (!found) return { error: `unknown lesson ${lesson}`, status: 400 }
  if (!['ru', 'en'].includes(lang)) return { error: 'lang must be ru or en', status: 400 }
  if (!['16x9', '9x16'].includes(aspect)) return { error: 'aspect must be 16x9 or 9x16', status: 400 }
  voice = String(voice || 'Aiden')
  const same = jobs.find((j) => j.lesson === lesson && j.lang === lang && j.aspect === aspect && j.voice === voice && (j.state === 'queued' || j.state === 'running'))
  if (same) return { job: same, existing: true }
  const job = {
    id: randomBytes(6).toString('hex'), lesson, course: found.course.id, lang, aspect, voice,
    state: 'queued', phase: 'queued', progress: 0, message: 'В очереди…', stepIndex: 0, stepCount: 0,
    steps: [], createdAt: now(), updatedAt: now(), warnings: [], cancel: false,
  }
  jobs.push(job); saveJobs(); kick()
  return { job, existing: false }
}

// ---- queue: one job at a time ----
let running = null
kick()
function kick() {
  if (running) return
  const next = jobs.find((j) => j.state === 'queued')
  if (!next) return
  running = processJob(next).catch((e) => {
    if (next.state !== 'cancelled') touch(next, { state: 'error', phase: 'error', error: String(e && e.message ? e.message : e), message: 'Ошибка: ' + (e && e.message ? e.message : e) })
    console.error('job failed:', next.id, e)
  }).finally(() => { running = null; kick() })
}

function ff(args, timeout = 900000) {
  const r = spawnSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args], { encoding: 'utf8', timeout })
  if (r.status !== 0) throw new Error('ffmpeg: ' + String(r.stderr || r.error || r.status).slice(0, 400))
}
function ffprobeDuration(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file], { encoding: 'utf8', timeout: 30000 })
  const d = Number(String(r.stdout || '').trim())
  return Number.isFinite(d) ? d : 0
}
function wavDuration(file) {
  try {
    const b = readFileSync(file)
    if (b.length < 44 || b.toString('ascii', 0, 4) !== 'RIFF') return 0
    const byteRate = b.readUInt32LE(28)
    let off = 12
    while (off + 8 <= b.length) {
      const id = b.toString('ascii', off, off + 4), size = b.readUInt32LE(off + 4)
      if (id === 'data') return byteRate ? size / byteRate : 0
      off += 8 + size + (size & 1)
    }
  } catch (e) {}
  return 0
}
function safeRm(dir) { try { rmSync(dir, { recursive: true, force: true }) } catch (e) {} }

function httpJson(url, body, timeout = 900000) {
  return new Promise((resolveP, rejectP) => {
    const u = new URL(url)
    const data = Buffer.from(JSON.stringify(body))
    const req = httpRequest({ hostname: u.hostname, port: u.port, path: u.pathname + u.search, method: 'POST', headers: { 'content-type': 'application/json', 'content-length': data.length } }, (res) => {
      const chunks = []
      res.on('data', (c) => chunks.push(c))
      res.on('end', () => resolveP({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }))
    })
    req.setTimeout(timeout, () => { req.destroy(new Error('timeout')) })
    req.on('error', rejectP)
    req.end(data)
  })
}
async function ttsSay(text, voice, lang, cacheFile) {
  if (existsSync(cacheFile) && statSync(cacheFile).size > 100) return { cached: true, seconds: wavDuration(cacheFile) }
  let lastErr = ''
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const res = await httpJson(TTS + '/tts', { text, voice, lang }, 660000)
      const ct = String(res.headers['content-type'] || '')
      if (res.status === 200 && ct.startsWith('audio/wav') && res.body.length > 100 && res.body.toString('ascii', 0, 4) === 'RIFF') {
        writeFileSync(cacheFile + '.tmp', res.body)
        try { rmSync(cacheFile, { force: true }) } catch (e) {}
        writeFileSync(cacheFile, res.body)
        try { rmSync(cacheFile + '.tmp', { force: true }) } catch (e) {}
        return { cached: false, seconds: wavDuration(cacheFile), took: res.headers['x-took'] || '' }
      }
      lastErr = `HTTP ${res.status} ${String(res.body || '').slice(0, 160)}`
    } catch (e) { lastErr = String(e && e.message ? e.message : e) }
    await sleep(5000 * attempt)
  }
  throw new Error(lastErr || 'tts failed')
}

async function captureFrames(job, dir, found) {
  const vertical = job.aspect === '9x16'
  const vw = vertical ? 1080 : 1920, vh = vertical ? 1920 : 1080
  const exe = CHROME || undefined
  const browser = await chromium.launch({
    headless: true, executablePath: exe,
    args: ['--no-sandbox', '--force-color-profile=srgb', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1 })
    const url = `http://127.0.0.1:${SITE_PORT}/widgets/dust-lesson/index.html?embed=1&tab=lesson&lang=${job.lang}#${found.course.id}/${job.lesson}/${job.lang}`
    await page.goto(url, { waitUntil: 'networkidle', timeout: 90000 })
    await page.evaluate(() => document.fonts && document.fonts.ready)
    await sleep(3000)
    await page.addStyleTag({ content: '#views,#act,#dots,#menu,#langs,#knobs{display:none!important}' })
    const slideCount = await page.locator('#dots button').count()
    if (!slideCount) throw new Error('no presentation slides on the lesson tab')
    touch(job, { stepCount: slideCount, message: `Слайды: ${slideCount}`, stepIndex: 0 })
    const slides = []
    for (let i = 0; i < slideCount; i += 1) {
      if (job.cancel) throw new Error('cancelled')
      await page.evaluate((k) => { const b = document.querySelectorAll('#dots button')[k]; if (b) b.click() }, i)
      await sleep(GATHER_MS)
      let spoken = ''
      try { spoken = ((await page.locator('#spoken').textContent({ timeout: 3000 })) || '').trim() } catch (e) {}
      const shot = await page.screenshot({ type: 'png' })
      const name = `slide-${String(i + 1).padStart(2, '0')}.png`
      writeFileSync(join(dir, name), shot)
      let text = spoken
      if (i === 0) text = `${found.title}. ${spoken}`
      if (i === slideCount - 1) text = (job.lang === 'ru' ? 'Следующий урок: ' : 'Next lesson: ') + spoken
      if (!text || !text.trim()) text = found.title
      slides.push({ n: i + 1, file: join(dir, name), text: text.slice(0, 600) })
      touch(job, {
        steps: slides.map((s) => ({ n: s.n, text: s.text.slice(0, 90), state: s.n === i + 1 ? 'frame' : 'pending', frame: true })),
        phase: 'frames', stepIndex: i + 1, progress: ((i + 1) / slideCount) * 0.35,
        message: `Слайд ${i + 1} из ${slideCount}: кадр снят`,
      })
      console.log(`[${job.id}] ${job.aspect} frame ${i + 1}/${slideCount}`)
    }
    return slides
  } finally {
    try { await browser.close() } catch (e) {}
  }
}

async function processJob(job) {
  const found = findLesson(job.lesson)
  if (!found) throw new Error('unknown lesson')
  touch(job, { state: 'running', phase: 'frames', message: 'Запуск: открываю презентацию урока', progress: 0, error: null })
  const base = join(OUT, job.lesson, job.lang)
  const voiceDir = join(base, 'voice')
  mkdirSync(voiceDir, { recursive: true })
  const dir = join(WORK, job.id)
  mkdirSync(dir, { recursive: true })
  let slides = []
  try {
    // 1. frames from the real presentation (browser is closed before the model runs)
    slides = await captureFrames(job, dir, found)
    if (job.cancel) { touch(job, { state: 'cancelled', phase: 'cancelled', message: 'Сборка отменена' }); return }

    // 2. voice, one slide at a time, cached by text+voice+lang
    const n = slides.length
    for (let i = 0; i < n; i += 1) {
      if (job.cancel) { touch(job, { state: 'cancelled', phase: 'cancelled', message: 'Сборка отменена' }); return }
      const sl = slides[i]
      const key = createHash('sha256').update(`${job.voice}|${job.lang}|${sl.text}`).digest('hex')
      const cacheFile = join(voiceDir, key + '.wav')
      const step = job.steps[i] || { n: sl.n, text: sl.text.slice(0, 90), state: 'pending' }
      step.state = 'voice'; step.frame = true
      job.steps[i] = step
      touch(job, { phase: 'voice', stepIndex: i, progress: 0.35 + ((i + 0.2) / n) * 0.55, message: `Слайд ${i + 1} из ${n}: озвучка (${job.voice})` })
      try {
        const r = await ttsSay(sl.text, job.voice, job.lang, cacheFile)
        sl.voice = cacheFile; sl.seconds = r.seconds || wavDuration(cacheFile); sl.cached = r.cached
        step.state = 'done'; step.voice = true; step.cached = !!r.cached; step.seconds = Math.round(sl.seconds * 10) / 10
        touch(job, { progress: 0.35 + ((i + 1) / n) * 0.55, message: `Слайд ${i + 1} из ${n}: озвучено ${sl.seconds.toFixed(1)} с${r.cached ? ' (из кеша)' : ''}` })
      } catch (e) {
        sl.voice = null; sl.error = String(e && e.message ? e.message : e)
        step.state = 'failed'; step.error = sl.error; step.voice = false
        job.warnings = job.warnings || []; job.warnings.push(`slide ${i + 1}: ${sl.error}`)
        touch(job, { progress: 0.35 + ((i + 1) / n) * 0.55, message: `Слайд ${i + 1} из ${n}: озвучка не удалась — ${sl.error.slice(0, 80)}` })
      }
      job.steps = job.steps.map((s) => s)
      touch(job, { steps: job.steps })
    }
    if (job.cancel) { touch(job, { state: 'cancelled', phase: 'cancelled', message: 'Сборка отменена' }); return }

    // 3. MP4: slide frames + voice track
    touch(job, { phase: 'mux', progress: 0.92, message: 'Сборка MP4 (ffmpeg): видео + звук' })
    const durations = slides.map((s, i) => {
      const d = Math.max(2.5, (s.seconds || 0) + 0.7)
      const failed = job.steps[i] && job.steps[i].state === 'failed'
      return failed ? Math.max(3.0, d) : d
    })
    const listFile = join(dir, 'frames.txt')
    const lines = []
    slides.forEach((s, i) => { lines.push(`file '${s.file.replace(/'/g, "'\\''")}'`); lines.push(`duration ${durations[i].toFixed(3)}`) })
    lines.push(`file '${slides[slides.length - 1].file.replace(/'/g, "'\\''")}'`)
    writeFileSync(listFile, lines.join('\n') + '\n')

    const args = ['-f', 'concat', '-safe', '0', '-i', listFile]
    const filters = []
    slides.forEach((s, i) => {
      const d = durations[i].toFixed(3)
      if (s.voice && existsSync(s.voice)) args.push('-i', s.voice)
      else args.push('-f', 'lavfi', '-t', d, '-i', 'anullsrc=r=24000:cl=mono')
      filters.push(`[${i + 1}:a]apad,atrim=0:${d},asetpts=N/SR/TB[a${i}]`)
    })
    const audioIn = slides.map((_, i) => `[a${i}]`).join('')
    const filter = `${filters.join(';')};${audioIn}concat=n=${slides.length}:v=0:a=1[a]`
    const vertical = job.aspect === '9x16'
    const vw = vertical ? 1080 : 1920, vh = vertical ? 1920 : 1080
    const tmpMp4 = join(dir, `out-${job.aspect}.mp4`)
    ff([...args, '-filter_complex', filter, '-map', '0:v:0', '-map', '[a]',
      '-vf', `fps=30,scale=${vw}:${vh}:flags=lanczos,format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-r', '30',
      '-c:a', 'aac', '-b:a', '128k', '-ar', '24000', '-ac', '1', '-shortest', '-movflags', '+faststart', tmpMp4])

    mkdirSync(base, { recursive: true })
    const mp4 = join(base, `tutorial-${job.aspect}.mp4`)
    const poster = join(base, `poster-${job.aspect}.jpg`)
    // move into place (rename across same fs)
    writeFileSync(mp4, readFileSync(tmpMp4))
    ff(['-i', slides[0].file, '-vf', `scale=${vw}:${vh}:flags=lanczos`, '-q:v', '3', poster], 60000)
    const durationSec = ffprobeDuration(mp4) || durations.reduce((a, b) => a + b, 0)
    const rel = `/lesson-video/${job.lesson}/${job.lang}/tutorial-${job.aspect}.mp4`
    const relPoster = `/lesson-video/${job.lesson}/${job.lang}/poster-${job.aspect}.jpg`
    job.steps = job.steps.map((s, i) => (s && s.state === 'failed' ? s : { ...s, state: 'done' }))
    touch(job, { state: 'done', phase: 'done', progress: 1, stepIndex: slides.length,
      message: `Готово: ${vw}×${vh}, ${durationSec.toFixed(1)} с, ${slides.length} слайдов`,
      videoUrl: rel, posterUrl: relPoster, durationSec, steps: job.steps })
    console.log(`[${job.id}] done ${mp4} ${durationSec.toFixed(1)}s`)
  } finally {
    safeRm(dir)
  }
}

// ---- static site for the presentation page ----
function serveRoot(root, req, res, { range = false, cors = true } = {}) {
  let u = decodeURIComponent((req.url || '/').split('?')[0])
  if (u.endsWith('/')) u += 'index.html'
  const file = resolve(root, '.' + u)
  const rootResolved = resolve(root) + sep
  if (!file.startsWith(rootResolved) || !existsSync(file) || statSync(file).isDirectory()) {
    res.writeHead(404, cors ? { 'content-type': 'text/plain', 'access-control-allow-origin': '*' } : { 'content-type': 'text/plain' })
    res.end('missing'); return
  }
  const mime = MIME[extname(file).toLowerCase()] || 'application/octet-stream'
  const size = statSync(file).size
  const headers = { 'content-type': mime, 'accept-ranges': 'bytes' }
  if (cors) headers['access-control-allow-origin'] = '*'
  if (range && req.headers.range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range)
    let start = m && m[1] ? Number(m[1]) : 0
    let end = m && m[2] ? Number(m[2]) : size - 1
    if (!Number.isFinite(start) || start < 0) start = 0
    if (!Number.isFinite(end) || end >= size) end = size - 1
    if (start > end) { res.writeHead(416, { ...headers, 'content-range': `bytes */${size}` }); res.end(); return }
    res.writeHead(206, { ...headers, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': String(end - start + 1) })
    createReadStream(file, { start, end }).pipe(res); return
  }
  res.writeHead(200, { ...headers, 'content-length': String(size) })
  if (req.method === 'HEAD') { res.end(); return }
  createReadStream(file).pipe(res)
}
createServer((req, res) => serveRoot(SITE, req, res, { range: false, cors: false })).listen(SITE_PORT, '127.0.0.1', () => console.log(`site on 127.0.0.1:${SITE_PORT}`))

// ---- API + media server ----
function readBody(req) {
  return new Promise((resolveP, rejectP) => {
    const chunks = []; let n = 0
    req.on('data', (c) => { n += c.length; if (n > 200000) { rejectP(new Error('body too large')); req.destroy(); return } chunks.push(c) })
    req.on('end', () => resolveP(Buffer.concat(chunks)))
    req.on('error', rejectP)
  })
}
const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'Content-Type, Authorization, Range',
  'access-control-expose-headers': 'Content-Length, Content-Range, Accept-Ranges',
}
const sendJson = (res, code, obj) => { const b = Buffer.from(JSON.stringify(obj)); res.writeHead(code, { ...cors, 'content-type': 'application/json; charset=utf-8', 'content-length': b.length, 'cache-control': 'no-store' }); res.end(b) }

const api = createServer(async (req, res) => {
  const u = new URL(req.url || '/', 'http://127.0.0.1')
  const path = u.pathname
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return }
  try {
    if (path.startsWith('/lesson-video/')) { req.url = req.url.replace(/^\/lesson-video\//, '/'); return serveRoot(OUT, req, res, { range: true, cors: true }) }
    if (path === '/api/lesson-video/health') {
      let tts = null
      try { const r = await fetch(TTS + '/health', { signal: AbortSignal.timeout(3000) }); tts = await r.json() } catch (e) { tts = { ok: false, error: String(e.message || e) } }
      return sendJson(res, 200, { ok: true, queue: jobs.filter((j) => j.state === 'queued').length, running: running ? runningId : null, tts })
    }
    if (path === '/api/lesson-video/jobs' && req.method === 'GET') {
      const lesson = u.searchParams.get('lesson'), lang = u.searchParams.get('lang'), aspect = u.searchParams.get('aspect')
      let list = jobs.slice()
      if (lesson) list = list.filter((j) => j.lesson === lesson)
      if (lang) list = list.filter((j) => j.lang === lang)
      if (aspect) list = list.filter((j) => j.aspect === aspect)
      list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      return sendJson(res, 200, list.slice(0, 50).map(pubJob))
    }
    if (path === '/api/lesson-video/jobs' && req.method === 'POST') {
      const b = JSON.parse((await readBody(req)).toString('utf8') || '{}')
      const r = enqueue({ lesson: b.lesson, lang: b.lang || 'ru', aspect: b.aspect || '16x9', voice: b.voice || 'Aiden' })
      if (r.error) return sendJson(res, r.status || 400, { error: r.error })
      return sendJson(res, r.existing ? 200 : 202, { ...pubJob(r.job), existing: r.existing })
    }
    const mJob = /^\/api\/lesson-video\/jobs\/([a-f0-9]{6,24})(\/cancel)?$/.exec(path)
    if (mJob) {
      const job = jobs.find((j) => j.id === mJob[1])
      if (!job) return sendJson(res, 404, { error: 'job not found' })
      if (mJob[2] && req.method === 'POST') {
        job.cancel = true
        if (job.state === 'queued') touch(job, { state: 'cancelled', phase: 'cancelled', message: 'Сборка отменена' })
        else touch(job, { message: 'Отмена…' })
        return sendJson(res, 200, pubJob(job))
      }
      if (req.method === 'GET') return sendJson(res, 200, pubJob(job))
    }
    if (path === '/api/lesson-video/batch' && req.method === 'POST') {
      const b = JSON.parse((await readBody(req)).toString('utf8') || '{}')
      const course = (CATALOG.courses || []).find((c) => c.id === b.course)
      if (!course) return sendJson(res, 400, { error: 'unknown course' })
      const ids = Array.isArray(b.lessons) && b.lessons.length ? b.lessons : course.ids
      const out = []
      for (const id of ids) {
        const r = enqueue({ lesson: id, lang: b.lang || 'ru', aspect: b.aspect || '16x9', voice: b.voice || 'Aiden' })
        if (r.job) out.push(pubJob(r.job))
      }
      return sendJson(res, 202, { course: course.id, count: out.length, jobs: out })
    }
    if (path === '/api/lesson-video/courses' && req.method === 'GET') {
      return sendJson(res, 200, { courses: (CATALOG.courses || []).map((c) => ({ id: c.id, name: c.name, lessons: c.ids })) })
    }
    return sendJson(res, 404, { error: 'not found' })
  } catch (e) {
    return sendJson(res, 500, { error: String(e && e.message ? e.message : e) })
  }
})
let runningId = null
const origProcess = processJob
// track the running job id for /health
setInterval(() => { runningId = jobs.find((j) => j.state === 'running')?.id || null }, 1000).unref()

api.listen(PORT, '127.0.0.1', () => console.log(`lesson-video api on 127.0.0.1:${PORT}`))

// ---- CLI batch mode: enqueue a whole course through the local API ----
if (process.argv.includes('--batch')) {
  const flag = (n, d) => { const i = process.argv.indexOf(n); return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : d }
  const body = JSON.stringify({ course: flag('--course', 't27-basics'), lang: flag('--lang', 'ru'), aspect: flag('--aspect', '16x9'), voice: flag('--voice', 'Aiden') })
  const r = await fetch(`http://127.0.0.1:${PORT}/api/lesson-video/batch`, { method: 'POST', headers: { 'content-type': 'application/json' }, body })
  console.log(r.status, await r.text())
  process.exit(0)
}
