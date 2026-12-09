// lesson-shell.js -- Triptych / Lesson / Spec tabs for every course widget (kits + custom tools).
// COMPONENT boundary: HUD (landing_ru) only mounts the widget iframe; this module owns
// tab chrome and play/embed. SSOT: specs/theme/lesson_shell.t27 (+ lesson-shell.css).
// When SAY_TRIPTYCH_SRC is set: tabs are Triptych | Lesson | Spec (Triptych first).
// TRIPTYCH: SVG beat choreography (NEGATIVE -> THRESHOLD -> POSITIVE -> assemble) via CSS.
// SAY_TRIPTYCH_WASM hooks the future TVF player (#14267); absent = SVG. Reduce = static SVG.
// Spec tab mounts /play/embed.html. Words: SAY_TAB_* / SAY_SPEC_CAPTION / SAY_PLAY_SPEC.
// Path also derived from DATA_SOURCES when those fields are absent.
// phi^2 + 1/phi^2 = 3 | TRINITY

const SPEC_PATH_RE = /^specs\/[A-Za-z0-9_\-/.]+\.t27$/

function prefersReducedMotion() {
  try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) }
  catch (_) { return false }
}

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
  return '/play/embed.html?' + q.toString()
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
    // Horizontal row of squares by default (desk). Stack only on tall narrow portrait.
    // Square / landscape / tablet panes stay horizontal (owner 2026-12-09).
    const portraitMin = 1.25
    let mode = 'desk'
    if (w <= 640 && h / w >= portraitMin) mode = 'phone'
    fig.dataset.tripMode = mode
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
  // Prefer square panel SVGs beside the plate (panel-a/b/c.svg).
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
  // Square parts are authored with light ink (#e8e4d8) for dark HUD; paper theme
  // inverts via .ig-triptych--dark rules. Use <img> (reliable vs inline parse).
  const img = document.createElement('img')
  img.className = 'ig-triptych-part'
  img.src = href
  img.alt = label
  img.loading = 'eager'
  img.decoding = 'async'
  img.width = 400
  img.height = 400
  img.addEventListener('error', () => {
    img.remove()
    applyPlateFallback(cell, plateHref, index)
  }, { once: true })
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
  // Plate stays sr-only; square parts paint. Sprite fallback if parts 404.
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
  // Prefer dedicated square parts when present; SVG plate becomes sr-only.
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
  // Beat choreography still targets #panel-* on the sr-only plate when motion is on.
  if (motion && fig.classList.contains('ig-triptych--motion')) {
    // Parts are the visible bricks; plate motion is decorative/sr-only.
  }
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
  // Square constructor parts first (panel-a/b/c.svg). Reduce keeps parts, no motion.
  const motion = !reduce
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
  const reduce = prefersReducedMotion()
  const labTrip = W.SAY_TAB_TRIPTYCH || (isRu ? 'Триптих' : 'Triptych')
  const labLesson = W.SAY_TAB_LESSON || (isRu ? 'Урок' : 'Lesson')
  const labSpec = W.SAY_TAB_SPEC || (isRu ? 'Спека' : 'Spec')
  const caption = W.SAY_SPEC_CAPTION || (isRu ? 'Спека · семь бэкендов' : 'Spec · seven backends')
  const lessonCaption = W.SAY_LESSON_CAPTION || (isRu ? 'Урок · виджет' : 'Lesson · widget')
  const cands = playSpecCandidates(W)
  // Tab strip: Triptych | Lesson | Spec. Default = Triptych when present, else Lesson.
  const order = hasTrip ? ['triptych', 'lesson', 'spec'] : ['lesson', 'spec']
  const initial = hasTrip ? 'triptych' : 'lesson'

  const wrap = document.createElement('div')
  wrap.className = 'ls'
  wrap.dataset.lessonShell = '1'
  if (reduce) wrap.dataset.lsReduce = '1'

  const tablist = document.createElement('div')
  tablist.className = 'ls-tabs'
  tablist.setAttribute('role', 'tablist')
  tablist.setAttribute('aria-label', isRu ? 'Триптих, урок и спека' : 'Triptych, lesson and spec')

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
  lessonHead.textContent = lessonCaption + ' · ' + lessonFile
  const lessonCard = document.createElement('div')
  lessonCard.className = 'ls-lesson-card t27-widget-main'
  lessonCard.id = 'widget'
  lessonCard.dataset.lessonShell = '1'
  while (host.firstChild) lessonCard.appendChild(host.firstChild)
  lesson.append(lessonHead, lessonCard)
  lesson.className = 'ls-panel ls-lesson'
  lesson.hidden = initial !== 'lesson'

  const spec = document.createElement('div')
  spec.className = 'ls-panel ls-spec'
  spec.id = 'ls-panel-spec'
  spec.setAttribute('role', 'tabpanel')
  spec.setAttribute('aria-labelledby', 'ls-tab-spec')
  spec.hidden = true

  const head = document.createElement('p')
  head.className = 'ls-spec-head'
  head.textContent = caption
  const body = document.createElement('div')
  body.className = 'ls-spec-body'
  spec.append(head, body)

  let mounted = false
  let tripMounted = false
  let playPath = cands[0] || null

  const ensureTriptych = () => {
    if (!trip || tripMounted) return
    tripMounted = true
    mountTriptych(trip, W, reduce)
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
    head.textContent = caption + (playPath ? ' · ' + playPath.split('/').pop() : '')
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
    frame.title = caption
    frame.loading = 'eager'
    frame.setAttribute('allow', 'clipboard-write')
    frame.src = playEmbedSrc(playPath)
    body.append(frame)
  }

  const tabBtn = (id) => (id === 'triptych' ? tTrip : id === 'lesson' ? tLesson : tSpec)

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
    if (which === 'spec') mountPlay()
    if (which === 'triptych') ensureTriptych()
  }

  if (tTrip) tTrip.addEventListener('click', () => select('triptych'))
  tLesson.addEventListener('click', () => select('lesson'))
  tSpec.addEventListener('click', () => select('spec'))
  tablist.addEventListener('keydown', (ev) => {
    if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft' && ev.key !== 'Home' && ev.key !== 'End') return
    ev.preventDefault()
    const i = order.indexOf(
      tTrip && tTrip.getAttribute('aria-selected') === 'true' ? 'triptych'
        : tLesson.getAttribute('aria-selected') === 'true' ? 'lesson' : 'spec'
    )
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
  wrap.append(tablist)
  if (trip) wrap.append(trip)
  wrap.append(lesson, spec)

  if (host.parentNode === parent) {
    parent.replaceChild(wrap, host)
  } else if (next) {
    parent.insertBefore(wrap, next)
  } else {
    parent.appendChild(wrap)
  }

  // First paint: Triptych (or Lesson); Spec mounts when its tab is selected.
  select(initial)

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


