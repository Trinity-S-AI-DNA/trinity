// lesson-shell.js -- Triptych / Lesson / Spec / Clip.
// SSOT: specs/theme/lesson_shell.t27.
// Clip mounts only when both SAY_TUTORIAL_VIDEO_16X9 and
// SAY_TUTORIAL_VIDEO_9X16 are set. Viewport picks 9:16 on a tall phone;
// the bar still offers both. Autoplay on select, like Spec.
// nn-relu mounts one 16:9 tv.svg. Other lessons keep cube parts. Reduce = static SVG.

const SPEC_PATH_RE = /^specs\/[A-Za-z0-9_\-/.]+\.t27$/

function prefersReducedMotion() {
  try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) }
  catch (_) { return false }
}

// Living assistant: the approved portrait stays. One longer owner-voice clip
// (welcome.mp4, the full reel speech) plays once per lesson open. Tab changes
// do not post again. A missing welcome falls back to that tab's chapter.
function postOwnerLipsync(which) {
  try { if (parent && parent.t27LipFilm) parent.t27LipFilm(which === 'tutorial') } catch (_) {}
  if (which === 'tutorial') return
  if (window.__t27LipPosted) return
  window.__t27LipPosted = 1
  const id = (window.T27_WIDGET && window.T27_WIDGET.ID) || ''
  const base = id ? '/media/owner-lipsync/' + id + '/' : ''
  const msg = { type: 'course-avatar-lipsync', lesson: id, tab: 'welcome', src: '', srcRu: '', srcEn: '', poster: '/ghashtag-avatar.jpg', reduced: prefersReducedMotion() }
  const send = () => { try { parent.postMessage(msg, location.origin) } catch (_) {} }
  const usable = (url) => fetch(url, { method: 'HEAD' }).then((res) => {
    const ct = res.headers.get('content-type') || ''
    return res.ok && ct.indexOf('text/html') < 0
  }).catch(() => false)
  if (msg.reduced || !base) { send(); return }
  const chain = [base + 'welcome.mp4', base + 'welcome.webm', base + which + '.mp4', base + which + '.webm']
  const next = (i) => {
    if (i >= chain.length) { send(); return }
    usable(chain[i]).then((ok) => {
      if (!ok) { next(i + 1); return }
      msg.src = chain[i]
      msg.srcRu = chain[i]
      msg.srcEn = chain[i]
      send()
    })
  }
  next(0)
}

// Clicks hit this iframe. Unlock the parent face in the same turn.
function armParentVoice() {
  if (window.__t27ParentVoice) return
  window.__t27ParentVoice = 1
  const kick = () => { try { if (parent && parent.t27LipUnlock) parent.t27LipUnlock() } catch (_) {} }
  addEventListener('pointerdown', kick, true)
  addEventListener('keydown', kick, true)
}
armParentVoice()

function applyRu(W0) {
  if (!window.T27_WIDGET_RU) return W0
  let ru = /[?&]lang=ru\b/.test(location.search)
  if (!ru) {
    try { ru = /\/ru(?:\/|$)/.test(parent.location.pathname) } catch (_) { /* cross-origin */ }
  }
  if (ru) {
    Object.assign(W0, window.T27_WIDGET_RU)
    document.documentElement.lang = 'ru'
  }
  return W0
}

function applySlate() {
  if (document.documentElement.classList.contains('sb-theme-slate')) return
  const themeCss = document.createElement('link')
  themeCss.rel = 'stylesheet'
  themeCss.href = new URL('./theme.css', import.meta.url).href
  document.head.appendChild(themeCss)
  document.documentElement.classList.add('sb-theme-slate')
}

function ensureCss() {
  if (document.querySelector('link[data-lesson-shell]')) return
  const css = document.createElement('link')
  css.rel = 'stylesheet'
  css.dataset.lessonShell = '1'
  // Generated from specs/theme/lesson_shell.t27 (SSOT for Spec-tab host chrome).
  // Bust cache with the same stamp the import map put on this module (if any).
  const base = new URL('./lesson-shell.css', import.meta.url)
  try {
    const v = new URL(import.meta.url).searchParams.get('v')
    if (v) base.searchParams.set('v', v)
  } catch (_) { /* keep plain href */ }
  css.href = base.href
  document.head.appendChild(css)
}

/** Candidates under t27/files/ for the play/embed player. */
export function playSpecCandidates(W) {
  const out = []
  const push = (p) => {
    if (!p) return
    let s = String(p).replace(/^\/+/, '')
    if (s.startsWith('t27/files/')) s = s.slice('t27/files/'.length)
    if (s.startsWith('/t27/files/')) s = s.slice('/t27/files/'.length)
    if (!SPEC_PATH_RE.test(s)) return
    if (!out.includes(s)) out.push(s)
  }

  push(W.SAY_PLAY_SPEC)
  if (W.SAY_LESSON_SPEC_URL) {
    const m = String(W.SAY_LESSON_SPEC_URL).match(/\/t27\/files\/(specs\/.+\.t27)$/)
    if (m) push(m[1])
    else push(String(W.SAY_LESSON_SPEC_URL).replace(/^\//, ''))
  }

  for (const src of W.DATA_SOURCES || []) {
    const s = String(src)
    let m = s.match(/public\/t27\/files\/(specs\/[A-Za-z0-9_\-/.]+\.t27)/)
    if (m) push(m[1])
    m = s.match(/gHashTag\/t27 specs\/([A-Za-z0-9_\-/.]+\.t27)/)
    if (m) push('specs/' + m[1])
    m = s.match(/\bspecs\/([A-Za-z0-9_\-/.]+\.t27)/)
    if (m) push('specs/' + m[1])
  }

  // Vibecoding static pages: "Rules: t27 spec vibecoding/foo.t27"
  if (W.ID && String(W.ID).startsWith('vc-')) {
    const stem = String(W.ID).replace(/^vc-/, '').replace(/-/g, '_')
    push(`specs/vibecoding/${stem}.t27`)
  }

  // Lesson widget play copies published for FPGA / custom tools.
  if (W.ID) push(`specs/lesson_widgets/${W.ID}.t27`)

  return out
}

export function playEmbedSrc(path) {
  const q = new URLSearchParams()
  q.set('spec', path)
  // Cmp/compile: SOURCE/LEXER/PARSER + icicle + backends + load animation (player FIRST_TAB).
  // Do not force tab=code -- that is the wrong Spec surface (owner 2026-12-09).
  q.set('tab', 'compile')
  // SPEC_EMBED_AUTOPLAY in specs/theme/lesson_shell.t27. player.t27 AUTOPLAY_PARAMS.
  // The compile timeline (stages, syntax tree, backend bars) runs without Play.
  q.set('autoplay', '1')
  return '/play/embed.html?' + q.toString()
}

/** Restart the compile timeline already on screen. First open uses ?autoplay=1. */
function kickSpecPlay(frame) {
  if (!frame || prefersReducedMotion()) return
  let doc
  try { doc = frame.contentDocument } catch (_) { return }
  if (!doc) return
  const tab = doc.querySelector('#tabs button[data-tab="compile"]')
  if (tab && tab.getAttribute('aria-selected') !== 'true') tab.click()
  const again = doc.querySelector('[data-k="again"]')
  if (again) again.click()
}

async function firstPublished(cands) {
  for (const c of cands) {
    try {
      // Prefer HEAD; some static hosts answer GET only -- fall back once.
      let r = await fetch('/t27/files/' + c, { method: 'HEAD' })
      if (r.ok) return c
      if (r.status === 404 || r.status === 405 || r.status === 501) {
        r = await fetch('/t27/files/' + c, { method: 'GET', headers: { Range: 'bytes=0-0' } })
        if (r.ok || r.status === 206) return c
      }
    } catch (_) { /* keep trying */ }
  }
  return cands[0] || null
}

const TRIPTYCH_PARTS = ['A', 'B', 'C']
const DEFAULT_PART_FILES = ['./panel-a.svg', './panel-b.svg', './panel-c.svg']

/** Size the constructor board to the pane so A+B+C fit with no scroll (phi CSS uses --board-*). */
function fitTriptychBoard(fig) {
  if (!fig) return
  const panel = fig.parentElement
  if (!panel) return
  const apply = () => {
    const r = panel.getBoundingClientRect()
    const w = Math.max(1, Math.floor(r.width))
    const h = Math.max(1, Math.floor(r.height))
    fig.style.setProperty('--board-w', w + 'px')
    fig.style.setProperty('--board-h', h + 'px')
    const portraitMin = 1.25
    let mode = 'desk'
  // tv.svg triptych is always three abreast on one shelf — phone column breaks Y alignment.
  if (fig.classList.contains('ig-triptych--tv')) mode = 'desk'
  else if (w <= 640 && h / w >= portraitMin) mode = 'phone'
    fig.dataset.tripMode = mode
    const tv = fig.querySelector('svg.nn-tv')
    if (tv) tv.setAttribute('viewBox', mode === 'phone' ? '0 0 900 1900' : '0 0 1600 900')
  }
  apply()
  if (fig.dataset.fitBound === '1') return
  fig.dataset.fitBound = '1'
  try {
    const ro = new ResizeObserver(apply)
    ro.observe(panel)
    if (typeof window !== 'undefined') window.addEventListener('resize', apply)
  } catch (_) {
    if (typeof window !== 'undefined') window.addEventListener('resize', apply)
  }
}

function triptychPartHrefs(W, plateHref) {
  const custom = W && W.SAY_TRIPTYCH_PARTS
  if (Array.isArray(custom) && custom.length >= 3) {
    return [String(custom[0]), String(custom[1]), String(custom[2])]
  }
  if (plateHref && /\.(jpe?g|png|webp|svg)(\?|#|$)/i.test(String(plateHref))) {
    return DEFAULT_PART_FILES.slice()
  }
  return DEFAULT_PART_FILES.slice()
}

function applyPlateFallback(cell, plateHref, index) {
  if (!plateHref) return
  cell.style.backgroundImage = 'url("' + String(plateHref).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '")'
  cell.style.backgroundPosition = (index * 50) + '% 50%'
  cell.style.backgroundSize = '300% 100%'
  cell.style.backgroundRepeat = 'no-repeat'
}

function mountPartIntoCell(cell, href, label, plateHref, index) {
  const img = document.createElement('img')
  img.className = 'ig-triptych-part'
  img.src = href
  img.alt = label
  img.width = 400
  img.height = 400
  img.addEventListener('error', () => { img.remove(); applyPlateFallback(cell, plateHref, index) }, { once: true })
  cell.append(img)
}

function mountCubeParts(fig, partHrefs, alt, dark, plateHref) {
  if (dark) fig.classList.add('ig-triptych--dark')
  fig.classList.add('ig-triptych--parts')
  const cubes = document.createElement('div')
  cubes.className = 'ig-triptych-cubes'
  cubes.setAttribute('role', 'group')
  cubes.setAttribute('aria-label', alt || 'Triptych')
  for (let i = 0; i < 3; i++) {
    const cell = document.createElement('div')
    cell.className = 'ig-triptych-cube'
    cell.dataset.part = TRIPTYCH_PARTS[i]
    const label = (alt ? alt + ' -- ' : '') + TRIPTYCH_PARTS[i]
    mountPartIntoCell(cell, partHrefs[i], label, plateHref, i)
    cubes.append(cell)
  }
  fig.append(cubes)
  fitTriptychBoard(fig)
  return cubes
}

function mountRasterTriptych(fig, href, alt, dark, W) {
  fig.classList.add('ig-triptych--raster')
  if (dark) fig.classList.add('ig-triptych--dark')
  const img = document.createElement('img')
  img.className = 'ig-triptych-plate'
  img.src = href
  img.alt = alt
  img.loading = 'eager'
  img.decoding = 'async'
  img.width = 1280
  img.height = 720
  fig.append(img)
  mountCubeParts(fig, triptychPartHrefs(W || {}, href), alt, dark, href)
  return img
}

function svgFallbackHref(href, explicit) {
  if (explicit) return String(explicit)
  const s = String(href || '')
  if (/\.svg(\?|#|$)/i.test(s)) return ''
  return s.replace(/\.(jpe?g|png|webp)(\?[^#]*)?(#.*)?$/i, '.svg$2$3')
}

function fetchMountSvg(fig, svgHref, alt, motion, W) {
  return fetch(svgHref)
    .then((r) => {
      if (!r.ok) throw new Error('triptych svg ' + r.status)
      return r.text()
    })
    .then((txt) => {
      const doc = new DOMParser().parseFromString(txt, 'image/svg+xml')
      const svg = doc.documentElement
      if (!svg || svg.tagName.toLowerCase() !== 'svg' || svg.querySelector('parsererror')) {
        throw new Error('triptych svg parse')
      }
      const adopted = document.importNode(svg, true)
      fig.textContent = ''
      fig.classList.remove('ig-triptych--raster', 'ig-triptych--dark')
      mountSvgTriptych(fig, adopted, alt, motion, W)
    })
}

function mountSvgTriptych(fig, svg, alt, motion, W) {
  const parts = triptychPartHrefs(W || {}, './triptych.svg')
  fig.classList.add('ig-triptych--svg')
  if (motion) fig.classList.add('ig-triptych--motion')
  svg.classList.add('ig-triptych-plate', 'ig-triptych-svg')
  svg.setAttribute('role', 'img')
  if (alt) svg.setAttribute('aria-label', alt)
  svg.removeAttribute('width')
  svg.removeAttribute('height')
  fig.append(svg)
  mountCubeParts(fig, parts, alt, false, null)
}

function bootDust(fig, svgUrl) {
  const run = () => { if (window.T27Dust && fig) window.T27Dust.mount(fig) }
  if (window.T27Dust) { run(); return }
  if (document.querySelector('script[data-t27-dust]')) {
    document.querySelector('script[data-t27-dust]').addEventListener('load', run, { once: true })
    return
  }
  const s = document.createElement('script')
  s.dataset.t27Dust = '1'
  s.src = new URL('dust.bundle.js?v=pgl15', new URL(svgUrl, location.href)).href
  s.onload = run
  document.head.appendChild(s)
}

function mountTvCanvas(fig, href, alt, onFail) {
  let url = String(href)
  if (url.indexOf('v=axis7') < 0) url += (url.indexOf('?') < 0 ? '?' : '&') + 'v=axis7'
  fig.classList.add('ig-triptych--tv')
  fetch(url).then(r => r.ok ? r.text() : Promise.reject()).then(txt => {
    const svg = new DOMParser().parseFromString(txt, 'image/svg+xml').documentElement
    if (!svg || svg.localName !== 'svg' || svg.querySelector('parsererror')) throw 0
    const node = document.importNode(svg, true)
    node.classList.add('nn-tv')
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches && node.pauseAnimations) node.pauseAnimations()
    } catch (_) {}
    node.setAttribute('role', 'img')
    node.setAttribute('preserveAspectRatio', 'xMidYMid meet')
    if (alt) node.setAttribute('aria-label', alt)
    node.removeAttribute('width'); node.removeAttribute('height')
    node.classList.add('nn-tv--shelf')
    node.setAttribute('viewBox', '0 0 1600 900')
    fig.dataset.tripMode = 'desk'
    fig.append(node); fitTriptychBoard(fig)
    let reduceDust = false
    try { reduceDust = window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch (_) {}
    if (!reduceDust) bootDust(fig, url)
  }).catch(() => { fig.classList.remove('ig-triptych--tv'); if (onFail) onFail() })
}

function mountTriptych(panel, W, reduce) {
  const src = W.SAY_TRIPTYCH_SRC
  if (!src || !panel) return
  panel.textContent = ''
  const fig = document.createElement('figure')
  fig.className = 'ig-triptych'
  const href = String(src)
  const alt = String(W.SAY_TRIPTYCH_ALT || '')
  const dark = Boolean(W.K_TRIPTYCH_DARK || W.SAY_TRIPTYCH_DARK)
  const svgHref = svgFallbackHref(href, W.SAY_TRIPTYCH_SVG)
  panel.append(fig)
  const motion = !reduce
  if (motion) fig.classList.add('ig-triptych--motion')
  if (W.ID === 'nn-relu' || W.SAY_TRIPTYCH_TV) {
    if (dark) fig.classList.add('ig-triptych--dark')
    mountTvCanvas(fig, W.SAY_TRIPTYCH_TV || './tv.svg', alt, () => mountRasterTriptych(fig, href, alt, dark, W), W.ID === 'nn-relu' && motion)
    return
  }
  const parts = triptychPartHrefs(W, href)
  if (parts && parts.length >= 3) {
    if (dark) fig.classList.add('ig-triptych--dark')
    // Keep plate in DOM for a11y / legacy, but parts paint.
    if (/\.svg(\?|#|$)/i.test(href)) {
      fetchMountSvg(fig, href, alt, motion, W).catch(() => {
        fig.textContent = ''
        mountCubeParts(fig, parts, alt, dark, null)
      })
      return
    }
    mountRasterTriptych(fig, href, alt, dark, W)
    return
  }
  if (/\.svg(\?|#|$)/i.test(href)) {
    fetchMountSvg(fig, href, alt, motion, W).catch(() => {
      fig.textContent = ''
      mountRasterTriptych(fig, href, alt, dark, W)
    })
    return
  }
  if (reduce && svgHref) {
    fetchMountSvg(fig, svgHref, alt, false, W).catch(() => {
      fig.textContent = ''
      mountRasterTriptych(fig, href, alt, dark, W)
    })
    return
  }
  const img = mountRasterTriptych(fig, href, alt, dark, W)
  if (svgHref) {
    img.addEventListener('error', () => {
      fetchMountSvg(fig, svgHref, alt, motion, W).catch(() => { /* keep broken img */ })
    }, { once: true })
  }
}

/**
 * Rewire #widget into Triptych / Lesson / Spec tabs (Triptych only when SAY_TRIPTYCH_SRC).
 * Tools that call getElementById('widget') write into the Lesson panel.
 * Returns { lessonRoot, host }.
 */
const SHARE_VARIANTS = ['plate', 'numbers', 'takeaway']
const SHARE_SIZES = [[1080, 1350], [1080, 1080], [1080, 1920], [1200, 630]]
// Intent prefixes are SHARE_NET_* in specs/theme/lesson_shell.t27.
const SHARE_NETS = [
  ['x', 'Post to X', 'https://x.com/intent/post'],
  ['tg', 'Post to Telegram', 'https://t.me/share/url'],
  ['li', 'Post to LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/'],
  ['fb', 'Post to Facebook', 'https://www.facebook.com/sharer/sharer.php'],
]

function xmlText(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function wrapLines(text, max) {
  const words = String(text || '').split(/\s+/).filter(Boolean)
  const out = []
  let cur = ''
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w
    if (next.length > max && cur) { out.push(cur); cur = w }
    else cur = next
  }
  if (cur) out.push(cur)
  return out.slice(0, 4)
}

function shareSvg(variant, w, h, model) {
  const pad = Math.round(Math.min(w, h) * 0.055)
  const og = w === 1200 && h === 630
  const titleSize = og ? 30 : (variant === 'takeaway' ? Math.round(w * 0.046) : Math.round(w * 0.058))
  const valueSize = og ? (variant === 'numbers' ? 34 : 24) : (variant === 'numbers' ? Math.round(w * 0.052) : Math.round(w * 0.04))
  const takeSize = og ? (variant === 'takeaway' ? 26 : 20) : (variant === 'takeaway' ? Math.round(w * 0.046) : Math.round(w * 0.034))
  const boxX = og ? Math.round((w - 630) / 2) : pad
  const boxW = og ? 630 - pad : w - pad * 2
  const titleY = og ? 36 : pad
  const titleLines = wrapLines(model.title, og ? 28 : 24)
  const titleBlock = titleLines.map((line, i) =>
    `<text x="${boxX + Math.round(boxW / 2)}" y="${titleY + titleSize + i * Math.round(titleSize * 1.15)}" fill="#fbfbfb" font-size="${titleSize}" font-family="Inter,system-ui,sans-serif" font-weight="600" text-anchor="middle">${xmlText(line)}</text>`
  ).join('')
  const labsY = titleY + titleSize + titleLines.length * Math.round(titleSize * 1.15) + 18
  const col = Math.floor(boxW / 3)
  const labs = model.labels.slice(0, 3).map((lb, i) => {
    const x = boxX + i * col
    return `<text x="${x}" y="${labsY}" fill="#b3b3b3" font-size="${Math.max(18, Math.round(valueSize * 0.55))}" font-family="Inter,system-ui,sans-serif" font-weight="600">${xmlText(lb.k)}</text>`
      + `<text x="${x}" y="${labsY + valueSize + 8}" fill="#fbfbfb" font-size="${valueSize}" font-family="Inter,system-ui,sans-serif" font-weight="600">${xmlText(lb.v)}</text>`
  }).join('')
  const chartY = labsY + valueSize + 36
  const chartH = Math.max(120, (og ? 300 : h - chartY - takeSize * 3 - pad))
  const chart = model.chart
    ? model.chart.replace(/^<svg\b/, `<svg x="${boxX}" y="${chartY}" width="${boxW}" height="${chartH}"`)
    : ''
  const takeY = Math.min(h - pad - takeSize, chartY + chartH + takeSize)
  const takeLines = wrapLines(model.take, og ? 42 : 36).slice(0, 2)
  const take = takeLines.map((line, i) =>
    `<text x="${boxX}" y="${takeY + i * Math.round(takeSize * 1.2)}" fill="#fbfbfb" font-size="${takeSize}" font-family="Inter,system-ui,sans-serif">${xmlText(line)}</text>`
  ).join('')
  const markY = h - Math.round(pad * 0.45)
  return `<?xml version="1.0" encoding="UTF-8"?>`
    + `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`
    + `<rect width="${w}" height="${h}" fill="#000"/>`
    + titleBlock + labs + chart + take
    + `<text x="${boxX}" y="${markY}" fill="#b3b3b3" font-size="${og ? 16 : 22}" font-family="Inter,system-ui,sans-serif">${xmlText(model.mark)}</text>`
    + `</svg>`
}

function finishLessonIntro(svg) {
  if (!svg || svg.classList.contains('ls-drawn')) return
  svg.classList.remove('ls-intro')
  svg.classList.add('ls-drawn')
  svg.querySelectorAll('.ls-cursor,.ls-slope').forEach((n) => n.removeAttribute('pathLength'))
}

function shareModel(scene) {
  const svg = scene.querySelector('svg')
  let chart = ''
  if (svg) {
    finishLessonIntro(svg)
    const clone = svg.cloneNode(true)
    clone.classList.remove('ls-intro')
    clone.classList.add('ls-drawn')
    clone.querySelectorAll('.ls-slope,.ls-cursor').forEach((n) => n.removeAttribute('pathLength'))
    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style')
    style.textContent = '.dk-plotbg{fill:#020403;stroke:#333}.dk-grid{stroke:rgba(173,201,192,.35);stroke-width:1}.dk-tick,.dk-axis-label{fill:#ddd;font:18px Inter,system-ui,sans-serif;opacity:1}.ls-axis,.ls-curve,.ls-slope,.ls-cursor,.ls-grid,.ls-dot{animation:none;stroke-dashoffset:0}.nn-cursor{stroke:#fff;stroke-width:1.5;stroke-dasharray:4 4;opacity:.7}.ls-dot-halo{opacity:.25}'
    clone.insertBefore(style, clone.firstChild)
    clone.setAttribute('preserveAspectRatio', 'xMidYMid meet')
    chart = clone.outerHTML
  }
  return {
    title: scene.querySelector('.nn-ask')?.textContent || '',
    labels: [...scene.querySelectorAll('.ls-share-label')].slice(0, 3).map((n) => ({
      k: n.querySelector('.ls-k')?.textContent || '',
      v: n.querySelector('.ls-share-value')?.textContent || '',
    })),
    chart,
    take: scene.querySelector('.ls-takeaway')?.textContent || '',
    mark: scene.querySelector('.ls-mark')?.textContent || 't27.ai/widgets/nn-relu',
  }
}

function rasterShare(svg, w, h, mime, quality) {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      const ctx = c.getContext('2d')
      ctx.fillStyle = '#000'
      ctx.fillRect(0, 0, w, h)
      ctx.drawImage(img, 0, 0, w, h)
      URL.revokeObjectURL(url)
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('encode'))), mime, quality)
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('svg')) }
    img.src = url
  })
}

async function renderShareBlob(scene, variant, w, h, mime) {
  const prev = scene.dataset.variant
  scene.dataset.variant = variant
  const model = shareModel(scene)
  scene.dataset.variant = prev
  let q = mime === 'image/jpeg' ? 0.82 : undefined
  let blob = await rasterShare(shareSvg(variant, w, h, model), w, h, mime, q)
  if (mime === 'image/jpeg') {
    while (blob.size > 600 * 1024 && q > 0.4) {
      q -= 0.08
      blob = await rasterShare(shareSvg(variant, w, h, model), w, h, mime, q)
    }
  }
  return blob
}

function saveBlob(blob, name) {
  const a = document.createElement('a')
  const url = URL.createObjectURL(blob)
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

function sharePageUrl() {
  let href = location.href
  try {
    if (window.parent && window.parent !== window) href = window.parent.location.href
  } catch (_) { /* cross-origin iframe keeps its own address */ }
  return href.split('#')[0]
}

function shareIsLocal(href) {
  try {
    const host = new URL(href).hostname
    return host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host === '[::1]'
  } catch (_) { return true }
}

function shareOgImage() {
  const meta = document.querySelector('meta[property="og:image"]')
  const content = meta ? (meta.getAttribute('content') || '') : ''
  return /^https:\/\//.test(content) && !shareIsLocal(content) ? content : ''
}

function shareIntent(kind, prefix, title, page, og) {
  const text = og ? title + ' ' + og : title
  const e = encodeURIComponent
  if (kind === 'x') return prefix + '?text=' + e(text) + '&url=' + e(page)
  if (kind === 'tg') return prefix + '?url=' + e(page) + '&text=' + e(text)
  if (kind === 'li') return prefix + '?url=' + e(page)
  return prefix + '?u=' + e(page)
}

async function nativeShare(scene, title, page) {
  const payload = { title, text: title, url: page }
  if (typeof navigator.canShare === 'function') {
    try {
      const v = scene.dataset.variant || 'plate'
      const blob = await renderShareBlob(scene, v, 1080, 1350, 'image/png')
      const file = new File([blob], 'lesson-1080x1350.png', { type: 'image/png' })
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ title, text: title, files: [file] })
        return
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return
    }
  }
  await navigator.share(payload)
}

async function saveShareFiles(scene) {
  const v = scene.dataset.variant || 'plate'
  for (const [w, h] of SHARE_SIZES) {
    const png = await renderShareBlob(scene, v, w, h, 'image/png')
    saveBlob(png, `nn-relu-${v}-${w}x${h}.png`)
    if (w === 1200) {
      const jpg = await renderShareBlob(scene, v, w, h, 'image/jpeg')
      saveBlob(jpg, `nn-relu-${v}-${w}x${h}.jpg`)
    }
  }
}

function armRunline(el, text) {
  if (!el || el.querySelector('.ls-track')) return
  const line = (text || el.textContent || '').trim()
  if (!line) return
  el.classList.add('ls-runline')
  const track = document.createElement('span')
  track.className = 'ls-track'
  const bit = line + '   ·   '
  for (let i = 0; i < 2; i++) {
    const s = document.createElement('span')
    s.textContent = bit
    track.append(s)
  }
  el.textContent = ''
  el.append(track)
}

function kineticTitle(el) {
  if (!el || el.dataset.lsKinetic === '1') return
  const words = (el.textContent || '').trim().split(/\s+/).filter(Boolean)
  if (!words.length) return
  el.dataset.lsKinetic = '1'
  el.classList.add('ls-display')
  if (words.length < 2) return
  const mid = Math.ceil(words.length / 2)
  el.replaceChildren()
  for (const part of [words.slice(0, mid), words.slice(mid)]) {
    if (!part.length) continue
    const row = document.createElement('span')
    row.className = 'ls-line'
    row.textContent = part.join(' ')
    el.append(row)
  }
}

function replayTitle(root) {
  if (!root || prefersReducedMotion()) return
  for (const row of root.querySelectorAll('.ls-line, .ls-display')) {
    row.style.animation = 'none'
    void row.offsetWidth
    row.style.animation = ''
  }
}

function mountShareFrame(lesson, card, W) {
  if (!W || W.ID !== 'nn-relu' || lesson.querySelector('.ls-scene')) return
  const scene = document.createElement('div')
  scene.className = 'ls-scene'
  scene.dataset.variant = 'plate'
  const ask = card.querySelector('.nn-ask')
  if (ask) {
    kineticTitle(ask)
    scene.appendChild(ask)
  }
  const labels = document.createElement('div')
  labels.className = 'ls-share-labels'
  const chart = document.createElement('div')
  chart.className = 'ls-chart'
  const svg = card.querySelector('svg')
  if (svg) {
    svg.classList.add('nn-dust', 'dk-svg')
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet')
    svg.style.width = '100%'
    svg.style.height = '100%'
    chart.appendChild(svg)
  }
  const take = document.createElement('p')
  take.className = 'ls-takeaway'
  take.textContent = W.SAY_TAKEAWAY || 'A slope of 0 stops learning. The leaky slope is the fix.'
  const mark = document.createElement('p')
  mark.className = 'ls-mark'
  mark.textContent = 't27.ai/widgets/nn-relu'
  scene.append(labels, chart, take, mark)
  const stage = document.createElement('div')
  stage.className = 'ls-stage'
  stage.append(scene)
  const bar = document.createElement('div')
  bar.className = 'ls-share-bar'
  const setVariant = (name) => {
    scene.dataset.variant = name
    for (const b of bar.querySelectorAll('[data-variant]')) {
      b.setAttribute('aria-pressed', String(b.dataset.variant === name))
    }
  }
  for (const name of SHARE_VARIANTS) {
    const b = document.createElement('button')
    b.type = 'button'
    b.dataset.variant = name
    b.textContent = name
    b.setAttribute('aria-pressed', String(name === 'plate'))
    b.addEventListener('click', () => setVariant(name))
    bar.append(b)
  }
  const pop = document.createElement('div')
  pop.className = 'ls-share-pop'
  const share = document.createElement('button')
  share.type = 'button'
  share.className = 'ls-share-open'
  share.textContent = 'Share'
  share.setAttribute('aria-haspopup', 'menu')
  share.setAttribute('aria-expanded', 'false')
  const menu = document.createElement('div')
  menu.className = 'ls-share-menu'
  menu.id = 'ls-share-menu'
  menu.hidden = true
  menu.setAttribute('role', 'menu')
  share.setAttribute('aria-controls', menu.id)
  const note = document.createElement('p')
  note.className = 'ls-share-note'
  note.hidden = true
  menu.append(note)
  const pageBundle = () => {
    const page = sharePageUrl()
    const local = shareIsLocal(page)
    const title = (scene.querySelector('.nn-ask')?.textContent || 'Lesson').trim()
    const og = local ? '' : shareOgImage()
    return { page, local, title, og }
  }
  const paintMenu = () => {
    const { page, local, title, og } = pageBundle()
    note.hidden = !local
    note.textContent = local
      ? 'Local preview. Networks cannot load this page. Copy the link or save the picture.'
      : ''
    for (const el of menu.querySelectorAll('[data-base]')) {
      const base = el.dataset.base
      const localPost = local && (el.dataset.net || el.dataset.act === 'native')
      el.textContent = localPost ? base + ' (local link)' : base
      if (el.dataset.net) el.href = shareIntent(el.dataset.net, el.dataset.prefix, title, page, og)
    }
  }
  const closeMenu = () => {
    menu.hidden = true
    share.setAttribute('aria-expanded', 'false')
  }
  const openMenu = () => {
    paintMenu()
    menu.hidden = false
    share.setAttribute('aria-expanded', 'true')
  }
  for (const [kind, label, prefix] of SHARE_NETS) {
    const a = document.createElement('a')
    a.setAttribute('role', 'menuitem')
    a.dataset.net = kind
    a.dataset.prefix = prefix
    a.dataset.base = label
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    a.href = prefix
    a.addEventListener('click', () => closeMenu())
    menu.append(a)
  }
  if (typeof navigator.share === 'function') {
    const native = document.createElement('button')
    native.type = 'button'
    native.setAttribute('role', 'menuitem')
    native.dataset.act = 'native'
    native.dataset.base = 'Share…'
    native.addEventListener('click', async () => {
      const { page, title } = pageBundle()
      closeMenu()
      try { await nativeShare(scene, title, page) }
      catch (err) { if (!err || err.name !== 'AbortError') native.textContent = 'Share failed' }
    })
    menu.append(native)
  }
  const copy = document.createElement('button')
  copy.type = 'button'
  copy.setAttribute('role', 'menuitem')
  copy.dataset.act = 'copy-link'
  copy.dataset.base = 'Copy link'
  copy.addEventListener('click', async () => {
    const { page } = pageBundle()
    try {
      await navigator.clipboard.writeText(page)
      copy.textContent = 'Copied'
    } catch (_) {
      copy.textContent = 'Copy failed'
    }
    setTimeout(() => { copy.textContent = copy.dataset.base }, 1600)
  })
  const save = document.createElement('button')
  save.type = 'button'
  save.className = 'ls-share-save'
  save.setAttribute('role', 'menuitem')
  save.dataset.act = 'save-png-jpg'
  save.dataset.base = 'Save PNG/JPG'
  save.addEventListener('click', async () => {
    save.textContent = 'Saving…'
    try {
      await saveShareFiles(scene)
      save.textContent = 'Saved'
    } catch (_) {
      save.textContent = 'Save failed'
    }
    setTimeout(() => { save.textContent = save.dataset.base; closeMenu() }, 900)
  })
  menu.append(copy, save)
  share.addEventListener('click', (ev) => {
    ev.stopPropagation()
    if (menu.hidden) openMenu()
    else closeMenu()
  })
  document.addEventListener('click', (ev) => {
    if (!pop.contains(ev.target)) closeMenu()
  })
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') closeMenu()
  })
  pop.append(share, menu)
  bar.append(pop)
  lesson.append(stage, bar)
  const sync = () => {
    const tiles = [...card.querySelectorAll('.dk-tile')].slice(0, 3)
    labels.replaceChildren(...tiles.map((t) => {
      const d = document.createElement('div')
      d.className = 'ls-share-label'
      const k = document.createElement('span')
      k.className = 'ls-k'
      k.textContent = t.querySelector('.dk-tile-label')?.textContent || ''
      const val = document.createElement('span')
      val.className = 'ls-share-value'
      val.textContent = t.querySelector('.dk-tile-value')?.textContent || ''
      d.append(k, val)
      return d
    }))
  }
  sync()
  const mo = new MutationObserver(sync)
  mo.observe(card, { childList: true, subtree: true, characterData: true })
  window.__t27ShareRender = (variant, w, h, mime) => renderShareBlob(scene, variant, w, h, mime || 'image/png')
  // Cosmic dust on the lesson chart — same grain language as Triptych.
  let reduceDust = false
  try { reduceDust = window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch (_) {}
  if (!reduceDust && chart.querySelector('svg')) bootDust(stage, './tv.svg')
}

function armLessonChartMotion(lesson) {
  // LESSON_INTRO_MS in specs/theme/lesson_shell.t27. One 12s clock, then hold.
  const arm = () => {
    const svg = lesson.querySelector('svg.dk-svg')
    if (!svg || svg.dataset.lsIntro) return !!svg?.dataset.lsIntro
    if (!svg.querySelector('.ls-curve,.ls-axis')) return false
    svg.dataset.lsIntro = '1'
    if (prefersReducedMotion()) { svg.classList.add('ls-drawn'); return true }
    const begin = () => {
      if (svg.classList.contains('ls-intro') || svg.classList.contains('ls-drawn')) return
      svg.classList.add('ls-intro')
      svg.querySelectorAll('.ls-cursor,.ls-slope').forEach((n) => n.setAttribute('pathLength', '1'))
      let timer = 0
      const stop = () => { clearTimeout(timer); finishLessonIntro(svg) }
      timer = setTimeout(stop, 12000)
      svg.addEventListener('pointerdown', stop, { capture: true, once: true })
      lesson.addEventListener('pointerdown', (ev) => {
        if (ev.target.closest('.dk-preset,.dk-range,.dk-controls')) stop()
      }, { capture: true, once: true })
      lesson.addEventListener('input', stop, { capture: true, once: true })
    }
    lesson._t27LessonBegin = begin
    if (!lesson.hidden) begin()
    return true
  }
  if (!arm()) {
    const mo = new MutationObserver(() => { if (arm()) mo.disconnect() })
    mo.observe(lesson, { childList: true, subtree: true })
  }
}

function armShareFrame(lesson, card, W) {
  if (!W || W.ID !== 'nn-relu') return
  const go = () => {
    if (lesson.querySelector('.ls-scene')) return true
    if (!card.querySelector('svg') || !card.querySelector('.nn-ask')) return false
    mountShareFrame(lesson, card, W)
    return true
  }
  if (go()) return
  const mo = new MutationObserver(() => { if (go()) mo.disconnect() })
  mo.observe(card, { childList: true, subtree: true })
}

function tutorialFilms(W) {
  const land = W && W.SAY_TUTORIAL_VIDEO_16X9
  const port = W && W.SAY_TUTORIAL_VIDEO_9X16
  if (!land || !port) return null
  return { land: String(land), port: String(port) }
}

function tutorialPoster(W, aspect) {
  if (!W) return ''
  const key = aspect === '9x16' ? 'K_TUTORIAL_POSTER_9X16' : 'K_TUTORIAL_POSTER_16X9'
  const say = aspect === '9x16' ? 'SAY_TUTORIAL_POSTER_9X16' : 'SAY_TUTORIAL_POSTER_16X9'
  return String(W[key] || W[say] || '')
}

function viewportTutorialAspect() {
  const w = window.innerWidth || 1280
  const h = window.innerHeight || 720
  if (w <= 640 && h / Math.max(w, 1) >= 1.25) return '9x16'
  if (h > w) return '9x16'
  return '16x9'
}

function mp4Twin(url) {
  return String(url).replace(/\.webm(?=$|\?)/, '.mp4')
}

export function installLessonShell(Wraw) {
  applySlate()
  ensureCss()
  const W = applyRu(Object.assign({}, Wraw || window.T27_WIDGET || {}))
  if (window.T27_WIDGET) Object.assign(window.T27_WIDGET, W)

  let host = document.getElementById('widget')
  if (!host) return { lessonRoot: null, host: null }
  if (host.dataset.lessonShell === '1') {
    return { lessonRoot: host, host: host.closest('.ls') || host }
  }

  let isRu = document.documentElement.lang === 'ru'
  if (!isRu) {
    try { isRu = /\/ru(?:\/|$)/.test(parent.location.pathname) } catch (_) { /* cross-origin */ }
    if (!isRu) isRu = /[?&]lang=ru\b/.test(location.search)
    if (isRu) document.documentElement.lang = 'ru'
  }
  const hasTrip = Boolean(W.SAY_TRIPTYCH_SRC)
  const films = tutorialFilms(W)
  const hasFilm = Boolean(films)
  const reduce = prefersReducedMotion()
  const labTrip = W.SAY_TAB_TRIPTYCH || (isRu ? 'Триптих' : 'Triptych')
  const labLesson = W.SAY_TAB_LESSON || (isRu ? 'Урок' : 'Lesson')
  const labSpec = W.SAY_TAB_SPEC || (isRu ? 'Спека' : 'Spec')
  // One-word tab: EN Clip, RU Клип (owner 2026-12-10). Map legacy
  // Film / Tutorial / Урок-фильм overlays onto that word.
  const labTutorial = (() => {
    const raw = W.SAY_TAB_TUTORIAL
    const legacy = !raw || raw === 'Film' || raw === 'Tutorial' || raw === 'Clip'
      || raw === 'Фильм' || raw === 'Урок-фильм' || raw === 'Клип'
    if (isRu) return legacy ? 'Клип' : raw
    return legacy ? 'Clip' : raw
  })()
  // Spec path/title live INSIDE the play embed widget -- no outer breadcrumb
  // (owner 2026-12-09: "butter on butter"; tabs already name the surface).
  const caption = W.SAY_SPEC_CAPTION || (isRu ? 'Спека' : 'Spec')
  const lessonCaption = W.SAY_LESSON_CAPTION || (isRu ? 'Урок · виджет' : 'Lesson · widget')
  const cands = playSpecCandidates(W)
  const order = hasTrip ? ['triptych', 'lesson', 'spec'] : ['lesson', 'spec']
  if (hasFilm) order.push('tutorial')
  const initial = hasTrip ? 'triptych' : 'lesson'

  const wrap = document.createElement('div')
  wrap.className = 'ls'
  wrap.dataset.lessonShell = '1'
  if (reduce) wrap.dataset.lsReduce = '1'

  const tablist = document.createElement('div')
  tablist.className = 'ls-tabs'
  tablist.setAttribute('role', 'tablist')
  tablist.setAttribute('aria-label', isRu
    ? (hasFilm ? 'Триптих, урок, спека и клип' : 'Триптих, урок и спека')
    : (hasFilm ? 'Triptych, lesson, spec and clip' : 'Triptych, lesson and spec'))

  const mkTab = (id, label, selected) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'ls-tab'
    b.id = 'ls-tab-' + id
    b.setAttribute('role', 'tab')
    b.setAttribute('aria-controls', 'ls-panel-' + id)
    b.setAttribute('aria-selected', String(selected))
    b.tabIndex = selected ? 0 : -1
    b.textContent = label
    return b
  }

  const tTrip = hasTrip ? mkTab('triptych', labTrip, initial === 'triptych') : null
  const tLesson = mkTab('lesson', labLesson, initial === 'lesson')
  const tSpec = mkTab('spec', labSpec, false)
  const tFilm = hasFilm ? mkTab('tutorial', labTutorial, false) : null

  const trip = hasTrip ? document.createElement('div') : null
  if (trip) {
    trip.className = 'ls-panel ls-triptych'
    trip.id = 'ls-panel-triptych'
    trip.setAttribute('role', 'tabpanel')
    trip.setAttribute('aria-labelledby', 'ls-tab-triptych')
    trip.hidden = initial !== 'triptych'
  }

  const lesson = document.createElement('div')
  lesson.className = 'ls-panel ls-lesson'
  lesson.id = 'ls-panel-lesson'
  lesson.setAttribute('role', 'tabpanel')
  lesson.setAttribute('aria-labelledby', 'ls-tab-lesson')
  lesson.hidden = true

  // Preserve main landmark / class. Kits mount into #widget = .ls-lesson-card
  // (Spec-card family from lesson_shell.t27 CSS_LESSON_CARD).
  const mainClass = host.className
  const parent = host.parentNode
  const next = host.nextSibling
  wrap.className = (mainClass ? mainClass + ' ' : '') + 'ls'
  if (host.id === 'widget') host.removeAttribute('id')
  const lessonHead = document.createElement('p')
  lessonHead.className = 'ls-lesson-head'
  const lessonFile = (W.ID || 'widget') + (W.SAY_PLAY_SPEC ? ' · ' + String(W.SAY_PLAY_SPEC).split('/').pop() : '')
  lessonHead.title = lessonCaption + ' · ' + lessonFile
  armRunline(lessonHead, (isRu ? 'Урок' : 'Lesson') + '  ·  ' + String(W.ID || 'lesson').replace(/-/g, ' '))
  const lessonCard = document.createElement('div')
  lessonCard.className = 'ls-lesson-card t27-widget-main'
  lessonCard.id = 'widget'
  lessonCard.dataset.lessonShell = '1'
  while (host.firstChild) lessonCard.appendChild(host.firstChild)
  lesson.append(lessonHead, lessonCard)
  const dressTitles = () => { lessonCard.querySelectorAll('.nn-ask').forEach(kineticTitle) }
  dressTitles()
  new MutationObserver(dressTitles).observe(lessonCard, { childList: true, subtree: true })
  lesson.className = 'ls-panel ls-lesson'
  lesson.hidden = initial !== 'lesson'

  const spec = document.createElement('div')
  spec.className = 'ls-panel ls-spec'
  spec.id = 'ls-panel-spec'
  spec.setAttribute('role', 'tabpanel')
  spec.setAttribute('aria-labelledby', 'ls-tab-spec')
  spec.hidden = true

  const body = document.createElement('div')
  body.className = 'ls-spec-body'
  spec.append(body)

  let mounted = false
  let tripMounted = false
  let playPath = cands[0] || null

  const ensureTriptych = () => {
    if (!trip || tripMounted) return
    tripMounted = true
    mountTriptych(trip, W, reduce)
  }

  function paintSpecType(frame) {
    try {
      const doc = frame.contentDocument
      if (!doc || !doc.head || doc.getElementById('ls-type')) return
      const link = doc.createElement('link')
      link.rel = 'stylesheet'
      link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap'
      const style = doc.createElement('style')
      style.id = 'ls-type'
      style.textContent = 'html,body,header,nav,footer,button,.cmp,.stages,.viz,.bars,.ctl,.tests{font-family:Inter,system-ui,sans-serif!important;letter-spacing:-0.2px;background-color:#000}body{background:#000!important}'
      doc.head.append(link, style)
    } catch (_) { /* a foreign frame keeps its own type */ }
  }

  const mountPlay = async () => {
    if (mounted) return
    mounted = true
    body.textContent = ''
    const loading = document.createElement('p')
    loading.className = 'ls-spec-err'
    loading.textContent = isRu ? 'Загрузка спеки…' : 'Loading spec…'
    body.append(loading)
    playPath = await firstPublished(cands)
    body.textContent = ''
    if (!playPath) {
      const err = document.createElement('p')
      err.className = 'ls-spec-err'
      err.textContent = isRu ? 'Путь к спеке урока не задан.' : 'No lesson play spec path.'
      body.append(err)
      return
    }
    const frame = document.createElement('iframe')
    frame.className = 'ls-play'
    frame.title = caption + (playPath ? ' · ' + playPath.split('/').pop() : '')
    frame.loading = 'eager'
    frame.setAttribute('allow', 'clipboard-write')
    frame.addEventListener('load', () => {
      frame.dataset.lsReady = '1'
      paintSpecType(frame)
    })
    frame.src = playEmbedSrc(playPath)
    body.append(frame)
  }

  let film = null
  let pinnedAspect = null
  let currentAspect = ''
  if (hasFilm) {
    film = document.createElement('div')
    film.className = 'ls-panel ls-tutorial'
    film.id = 'ls-panel-tutorial'
    film.setAttribute('role', 'tabpanel')
    film.setAttribute('aria-labelledby', 'ls-tab-tutorial')
    film.hidden = true
    const bar = document.createElement('div')
    bar.className = 'ls-tutorial-bar'
    bar.setAttribute('role', 'group')
    bar.setAttribute('aria-label', isRu ? 'Формат кадра' : 'Frame aspect')
    const stage = document.createElement('div')
    stage.className = 'ls-tutorial-stage'
    const video = document.createElement('video')
    video.className = 'ls-tutorial-video'
    video.controls = true
    video.playsInline = true
    video.setAttribute('playsinline', '')
    video.preload = 'metadata'
    video.setAttribute('aria-label', labTutorial)
    stage.append(video)
    const mkAspect = (aspect, label) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.dataset.aspect = aspect
      b.textContent = label
      b.setAttribute('aria-pressed', 'false')
      b.addEventListener('click', () => {
        pinnedAspect = aspect
        loadTutorial(aspect, !reduce)
      })
      return b
    }
    const run = document.createElement('p')
    run.className = 'ls-tutorial-run'
    run.textContent = (isRu ? 'Клип' : 'Clip') + '  ·  ' + String(W.SAY_ASK || labTutorial)
    bar.append(run, mkAspect('16x9', '16:9'), mkAspect('9x16', '9:16'))
    film.append(bar, stage)
  }

  function loadTutorial(aspect, autoplay) {
    if (!film || !films) return
    const video = film.querySelector('video')
    const poster = tutorialPoster(W, aspect)
    if (poster) video.poster = poster
    for (const b of film.querySelectorAll('[data-aspect]')) {
      b.setAttribute('aria-pressed', String(b.dataset.aspect === aspect))
    }
    const primary = aspect === '9x16' ? films.port : films.land
    // h264 mp4 is the picture. The vp9 twin has hit PIPELINE_ERROR_DECODE in
    // Chrome, which left a black frame and hid the burned-in face-cam.
    // Never drop the face with visibility:hidden. The PIP is pixels in this file.
    const playSrc = mp4Twin(primary)
    if (currentAspect !== aspect || video.currentSrc.indexOf(playSrc) < 0) {
      currentAspect = aspect
      video.pause()
      video.removeAttribute('src')
      video.replaceChildren()
      video.src = playSrc
      video.load()
    }
    video.dataset.aspect = aspect
    if (!autoplay || reduce) {
      video.pause()
      return
    }
    const start = () => {
      try { video.currentTime = 0 } catch (_) { /* metadata still loading */ }
      const gen = (video.__t27AudGen = (video.__t27AudGen || 0) + 1)
      video.volume = 1
      video.muted = false
      const p = video.play()
      if (p && p.catch) p.catch((err) => {
        if (video.__t27AudGen !== gen) return
        if (err && err.name && err.name !== 'NotAllowedError') return
        video.muted = true
        const q = video.play()
        if (q && q.catch) q.catch(() => {})
      })
    }
    // play() in the click turn. loadeddata alone drops the gesture and then mutes.
    try { if (parent && parent.t27LipQuiet) parent.t27LipQuiet() } catch (_) {}
    start()
    if (video.readyState < 2) video.addEventListener('loadeddata', () => { if (video.paused) start() }, { once: true })
  }

  function pauseTutorial() {
    const video = film && film.querySelector('video')
    if (video && !video.paused) video.pause()
  }

  const tabBtn = (id) => (
    id === 'triptych' ? tTrip : id === 'lesson' ? tLesson : id === 'spec' ? tSpec : tFilm
  )

  function select(which) {
    for (const id of order) {
      const on = id === which
      const btn = tabBtn(id)
      if (btn) {
        btn.setAttribute('aria-selected', String(on))
        btn.tabIndex = on ? 0 : -1
      }
    }
    if (trip) trip.hidden = which !== 'triptych'
    lesson.hidden = which !== 'lesson'
    spec.hidden = which !== 'spec'
    if (film) film.hidden = which !== 'tutorial'
    if (which === 'tutorial') {
      loadTutorial(pinnedAspect || viewportTutorialAspect(), !reduce)
      const kickWords = (n) => {
        const run = film && film.querySelector('.pgl-clip')
        if (!run) return
        if (window.T27Dust && window.T27Dust.words) window.T27Dust.words(run)
        else if (n < 24) setTimeout(() => kickWords(n + 1), 150)
      }
      requestAnimationFrame(() => kickWords(0))
    }
    else pauseTutorial()
    if (which === 'spec') {
      mountPlay()
      const frame = body.querySelector('iframe.ls-play')
      // First load autoplays from the query. A return visit restarts in place.
      if (frame && frame.dataset.lsReady === '1') kickSpecPlay(frame)
    }
    if (which === 'triptych') ensureTriptych()
    if (which === 'lesson') {
      lesson.querySelectorAll('.nn-ask').forEach(kineticTitle)
      const chartSvg = lesson.querySelector('.ls-chart svg, svg.dk-svg, svg.nn-dust')
      if (chartSvg && !prefersReducedMotion()) {
        chartSvg.classList.add('nn-dust')
        bootDust(lesson, './tv.svg')
      }
      if (lesson._t27LessonBegin) lesson._t27LessonBegin()
      replayTitle(lesson)
    }
    postOwnerLipsync(which)
  }

  if (tTrip) tTrip.addEventListener('click', () => select('triptych'))
  tLesson.addEventListener('click', () => select('lesson'))
  tSpec.addEventListener('click', () => select('spec'))
  if (tFilm) tFilm.addEventListener('click', () => select('tutorial'))
  tablist.addEventListener('keydown', (ev) => {
    if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft' && ev.key !== 'Home' && ev.key !== 'End') return
    ev.preventDefault()
    const current = order.find((id) => {
      const btn = tabBtn(id)
      return btn && btn.getAttribute('aria-selected') === 'true'
    }) || order[0]
    const i = Math.max(0, order.indexOf(current))
    let nextTab = order[i]
    if (ev.key === 'Home') nextTab = order[0]
    else if (ev.key === 'End') nextTab = order[order.length - 1]
    else if (ev.key === 'ArrowRight') nextTab = order[Math.min(order.length - 1, i + 1)]
    else nextTab = order[Math.max(0, i - 1)]
    select(nextTab)
    tabBtn(nextTab)?.focus()
  })

  if (tTrip) tablist.append(tTrip)
  tablist.append(tLesson, tSpec)
  if (tFilm) tablist.append(tFilm)
  wrap.append(tablist)
  if (trip) wrap.append(trip)
  wrap.append(lesson, spec)
  if (film) wrap.append(film)

  if (host.parentNode === parent) {
    parent.replaceChild(wrap, host)
  } else if (next) {
    parent.insertBefore(wrap, next)
  } else {
    parent.appendChild(wrap)
  }

  // First paint: Triptych (or Lesson); Spec mounts when its tab is selected.
  select(initial)
  armShareFrame(lesson, lessonCard, W)
  armLessonChartMotion(lesson)

  return { lessonRoot: lessonCard, host: wrap }
}

/** For static HTML lessons (vibecoding): wrap an existing <main> and keep its content. */
export function wrapStaticLesson(Wraw) {
  const main = document.querySelector('main') || document.getElementById('widget')
  if (!main) return null
  if (!main.id) main.id = 'widget'
  // Pull a vibecoding path from the footer when W lacks DATA_SOURCES.
  const W = Object.assign({}, Wraw || window.T27_WIDGET || {})
  if (!W.ID) {
    const m = location.pathname.match(/\/widgets\/([^/]+)\//)
    if (m) W.ID = m[1]
  }
  if (!W.DATA_SOURCES) {
    const foot = document.querySelector('footer')
    const text = foot ? foot.textContent : ''
    const m = text.match(/t27 spec\s+([a-z0-9_./-]+\.t27)/i)
    if (m) W.DATA_SOURCES = ['specs/' + m[1].replace(/^specs\//, '')]
  }
  window.T27_WIDGET = Object.assign(window.T27_WIDGET || {}, W)
  return installLessonShell(W)
}

// Auto-install when this module is imported by a kit or tool.
if (typeof document !== 'undefined' && document.getElementById('widget')) {
  installLessonShell(window.T27_WIDGET || {})
}


