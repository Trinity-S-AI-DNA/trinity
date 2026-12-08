// lesson-shell.js -- Lesson / Spec tabs for every course widget (kits + custom tools).
// COMPONENT boundary: HUD (landing_ru) only mounts the widget iframe; this module owns
// Lesson|Spec chrome and play/embed. SSOT: specs/theme/lesson_shell.t27 (+ lesson-shell.css).
// Spec tab mounts /play/embed.html for the lesson's published .t27 (seven backends).
// Words: SAY_TAB_LESSON / SAY_TAB_SPEC / SAY_SPEC_CAPTION / SAY_PLAY_SPEC / SAY_LESSON_SPEC_URL.
// Path also derived from DATA_SOURCES when those fields are absent.
// phi^2 + 1/phi^2 = 3 | TRINITY

const SPEC_PATH_RE = /^specs\/[A-Za-z0-9_\-/.]+\.t27$/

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
  css.href = new URL('./lesson-shell.css', import.meta.url).href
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
  q.set('tab', 'code')
  return '/play/embed.html?' + q.toString()
}

async function firstPublished(cands) {
  for (const c of cands) {
    try {
      const r = await fetch('/t27/files/' + c, { method: 'HEAD' })
      if (r.ok) return c
    } catch (_) { /* keep trying */ }
  }
  return cands[0] || null
}

/**
 * Rewire #widget into Lesson / Spec tabs. Tools that call getElementById('widget')
 * (or import root from a kit) write into the Lesson panel.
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

  const isRu = document.documentElement.lang === 'ru'
  const labLesson = W.SAY_TAB_LESSON || (isRu ? 'Урок' : 'Lesson')
  const labSpec = W.SAY_TAB_SPEC || (isRu ? 'Спека' : 'Spec')
  const caption = W.SAY_SPEC_CAPTION || (isRu ? 'Спека · семь бэкендов' : 'Spec · seven backends')
  const cands = playSpecCandidates(W)

  const wrap = document.createElement('div')
  wrap.className = 'ls'
  wrap.dataset.lessonShell = '1'

  const tablist = document.createElement('div')
  tablist.className = 'ls-tabs'
  tablist.setAttribute('role', 'tablist')
  tablist.setAttribute('aria-label', isRu ? 'Урок и спека' : 'Lesson and spec')

  const tLesson = document.createElement('button')
  tLesson.type = 'button'
  tLesson.className = 'ls-tab'
  tLesson.id = 'ls-tab-lesson'
  tLesson.setAttribute('role', 'tab')
  tLesson.setAttribute('aria-controls', 'ls-panel-lesson')
  tLesson.setAttribute('aria-selected', 'true')
  tLesson.textContent = labLesson

  const tSpec = document.createElement('button')
  tSpec.type = 'button'
  tSpec.className = 'ls-tab'
  tSpec.id = 'ls-tab-spec'
  tSpec.setAttribute('role', 'tab')
  tSpec.setAttribute('aria-controls', 'ls-panel-spec')
  tSpec.setAttribute('aria-selected', 'false')
  tSpec.tabIndex = -1
  tSpec.textContent = labSpec

  const lesson = document.createElement('div')
  lesson.className = 'ls-panel ls-lesson'
  lesson.id = 'ls-panel-lesson'
  lesson.setAttribute('role', 'tabpanel')
  lesson.setAttribute('aria-labelledby', 'ls-tab-lesson')

  // Preserve main landmark / class; move id=widget onto the lesson panel for tools.
  const mainClass = host.className
  const parent = host.parentNode
  const next = host.nextSibling
  wrap.className = (mainClass ? mainClass + ' ' : '') + 'ls'
  if (host.id === 'widget') host.removeAttribute('id')
  // Move existing children (rare) into lesson, then put id=widget on lesson.
  while (host.firstChild) lesson.appendChild(host.firstChild)
  lesson.id = 'widget'
  lesson.dataset.lessonShell = '1'
  lesson.className = 'ls-panel ls-lesson t27-widget-main'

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
  let playPath = cands[0] || null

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
    frame.loading = 'lazy'
    frame.setAttribute('allow', 'clipboard-write')
    frame.src = playEmbedSrc(playPath)
    body.append(frame)
  }

  function select(which) {
    const onLesson = which === 'lesson'
    tLesson.setAttribute('aria-selected', String(onLesson))
    tSpec.setAttribute('aria-selected', String(!onLesson))
    tLesson.tabIndex = onLesson ? 0 : -1
    tSpec.tabIndex = onLesson ? -1 : 0
    lesson.hidden = !onLesson
    spec.hidden = onLesson
    if (!onLesson) mountPlay()
  }

  tLesson.addEventListener('click', () => select('lesson'))
  tSpec.addEventListener('click', () => select('spec'))
  tablist.addEventListener('keydown', (ev) => {
    if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft' && ev.key !== 'Home' && ev.key !== 'End') return
    ev.preventDefault()
    const nextTab = (ev.key === 'ArrowRight' || ev.key === 'End') ? 'spec' : 'lesson'
    select(nextTab)
    ;(nextTab === 'lesson' ? tLesson : tSpec).focus()
  })

  tablist.append(tLesson, tSpec)
  wrap.append(tablist, lesson, spec)

  // Replace original host with wrap (host may already be the main#widget).
  if (host.parentNode === parent) {
    parent.replaceChild(wrap, host)
  } else if (next) {
    parent.insertBefore(wrap, next)
  } else {
    parent.appendChild(wrap)
  }

  return { lessonRoot: lesson, host: wrap }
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
