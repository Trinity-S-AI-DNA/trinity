// infographic.js -- shared renderer for t27 basics lesson widgets (public/widgets/basics-*/).
//
// Each widget's tool.js is a single import of this file. Every word and every cell comes from the
// widget's spec, specs/widgets/<id>.t27, handed to the page as window.T27_WIDGET.
//
// Pedagogy (optional; keep on every basics-* lesson):
//   SAY_LABEL_OUTCOME + SAY_OUTCOME   -> outcome-first lede
//   SAY_LABEL_DO + SAY_DO             -> what you will do
//   SAY_LABEL_CHECK + SAY_CHECK       -> success criteria
//   SAY_LABEL_NEXT + SAY_NEXT         -> one-step next hint
//
// Inner tabs (Lesson / Spec):
//   SAY_TAB_LESSON / SAY_TAB_SPEC     -> tab labels (defaults: Lesson / Spec)
//   SAY_PLAY_SPEC                     -> path under t27/files/ for /play/embed.html?spec=
//   SAY_LESSON_SPEC_URL               -> /t27/files/... form; Spec tab derives play path from it
//   Spec tab mounts the real play/embed player (source + seven backends), never a source dump.
//
// Studio mode (course-quality):
//   SAY_STUDIO_LABEL                  -> enables interactive stage (chips + code + detail cards)
//   SAY_SPEC_LINES (optional)         -> annotated source shown in the code pane
//   K_PART_LINE0 / K_PART_LINE1       -> inclusive line ranges per table row (0-based)
//   K_PART_OK (optional)              -> 1 = compiles / 0 = error, one flag per table row
//   SAY_OK / SAY_BAD (optional)       -> short verdict badges
//   SAY_FLOW_*                        -> clickable flow chips under the studio
//
// Table-only fallback (lessons not yet rolled):
//   SAY_TABLE_* + optional SAY_FLOW_* -> static table + SVG flow (legacy)
//
// Russian: the page inlines T27_WIDGET_RU. Prefer ?lang=ru; if missing, adopt parent /ru/ path
// (HUD embeds omit the query today). This file holds no words of its own beyond EN tab defaults.
// phi^2 + 1/phi^2 = 3 | TRINITY

const W0 = window.T27_WIDGET || {}
if (window.T27_WIDGET_RU) {
  let ru = /[?&]lang=ru\b/.test(location.search)
  if (!ru) {
    try { ru = /\/ru(?:\/|$)/.test(parent.location.pathname) } catch (_) { /* cross-origin */ }
  }
  if (ru) {
    Object.assign(W0, window.T27_WIDGET_RU)
    document.documentElement.lang = 'ru'
  }
}
const W = window.T27_WIDGET || W0
const root = document.getElementById('widget')
const SVG = 'http://www.w3.org/2000/svg'
const isRu = document.documentElement.lang === 'ru'

// Site B&W slate template (themes.t27 -> theme.css). Tokens already match in widget.css.
{
  const themeCss = document.createElement('link')
  themeCss.rel = 'stylesheet'
  themeCss.href = new URL('./theme.css', import.meta.url).href
  document.head.appendChild(themeCss)
  document.documentElement.classList.add('sb-theme-slate')
}

const css = document.createElement('link')
css.rel = 'stylesheet'
{
  const stamp = new URL(import.meta.url).search || '?'
  css.href = new URL('./infographic.css', import.meta.url).href + stamp + (stamp.includes('?') ? '&' : '?') + 'cap=7'
}
document.head.appendChild(css)
// Spec-tab host chrome (iframe height, touch tabs, mobile fill): specs/theme/lesson_shell.t27
{
  const shell = document.createElement('link')
  shell.rel = 'stylesheet'
  shell.href = new URL('./lesson-shell.css', import.meta.url).href
  document.head.appendChild(shell)
}

const el = (tag, text, cls) => {
  const n = document.createElement(tag)
  if (cls) n.className = cls
  if (text != null) n.textContent = String(text)
  return n
}

const cols = () => Number(W.K_TABLE_COLS) || 1
const rows = () => {
  const c = cols()
  const cells = W.SAY_TABLE_CELLS || []
  const out = []
  for (let i = 0; i < cells.length; i += c) out.push(cells.slice(i, i + c))
  return out
}

function labeled(labelKey, bodyKey, cls) {
  const body = W[bodyKey]
  if (!body) return null
  const block = el('section', null, cls)
  const label = W[labelKey]
  if (label) block.append(el('p', label, 'ig-label'))
  block.append(el('p', body, 'ig-body'))
  return block
}

function table() {
  const c = cols()
  const head = W.SAY_TABLE_HEAD || []
  const cells = W.SAY_TABLE_CELLS || []
  const t = el('table', null, 'ig-table')
  const thead = el('thead')
  const hr = el('tr')
  for (const h of head) { const th = el('th', h); th.scope = 'col'; hr.append(th) }
  thead.append(hr)
  const body = el('tbody')
  for (let i = 0; i < cells.length; i += c) {
    const tr = el('tr')
    cells.slice(i, i + c).forEach((cell, j) => {
      const td = el(j === 0 ? 'th' : 'td', cell)
      if (j === 0) td.scope = 'row'
      if (head[j]) td.dataset.label = head[j]
      tr.append(td)
    })
    body.append(tr)
  }
  t.append(thead, body)
  const wrap = el('div', null, 'ig-table-wrap')
  if (W.SAY_TABLE_CAPTION) wrap.append(el('p', W.SAY_TABLE_CAPTION, 'ig-caption'))
  wrap.append(t)
  return wrap
}

function flow() {
  const steps = W.SAY_FLOW_STEPS || []
  if (!steps.length) return null
  const fig = el('figure', null, 'ig-flow')
  const boxH = 44, gap = 26, w = 340
  const h = steps.length * boxH + (steps.length - 1) * gap + 4
  const svg = document.createElementNS(SVG, 'svg')
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
  svg.setAttribute('role', 'img')
  const title = document.createElementNS(SVG, 'title')
  title.textContent = [W.SAY_FLOW_TITLE, ...steps].filter(Boolean).join(': ')
  svg.append(title)
  steps.forEach((s, i) => {
    const y = 2 + i * (boxH + gap)
    const r = document.createElementNS(SVG, 'rect')
    Object.entries({ x: 2, y, width: w - 4, height: boxH, rx: 6, class: 'ig-box' }).forEach(([k, v]) => r.setAttribute(k, v))
    const t = document.createElementNS(SVG, 'text')
    Object.entries({ x: w / 2, y: y + boxH / 2, class: 'ig-step', 'text-anchor': 'middle', 'dominant-baseline': 'central' }).forEach(([k, v]) => t.setAttribute(k, v))
    t.textContent = s
    svg.append(r, t)
    if (i < steps.length - 1) {
      const a = document.createElementNS(SVG, 'path')
      const y0 = y + boxH + 3, y1 = y + boxH + gap - 3
      a.setAttribute('d', `M ${w / 2} ${y0} L ${w / 2} ${y1} M ${w / 2 - 6} ${y1 - 7} L ${w / 2} ${y1} L ${w / 2 + 6} ${y1 - 7}`)
      a.setAttribute('class', 'ig-arrow')
      svg.append(a)
    }
  })
  fig.append(svg)
  if (W.SAY_FLOW_TITLE) fig.append(el('figcaption', W.SAY_FLOW_TITLE))
  return fig
}

function fitSteps(svg) {
  for (const t of svg.querySelectorAll('text')) {
    let size = 15
    t.style.fontSize = size + 'px'
    while (size > 8 && t.getComputedTextLength() > 320) { size -= 1; t.style.fontSize = size + 'px' }
  }
}

function partOk(i) {
  const flags = W.K_PART_OK
  if (Array.isArray(flags) && flags.length > i) return Number(flags[i]) !== 0
  const row = rows()[i] || []
  const verdict = String(row[2] || row[1] || '')
  return !/error|parse error|unexpected/i.test(verdict)
}

function studio() {
  if (!W.SAY_STUDIO_LABEL) return null
  const parts = rows()
  if (!parts.length) return null
  const head = W.SAY_TABLE_HEAD || []
  const lines = Array.isArray(W.SAY_SPEC_LINES) ? W.SAY_SPEC_LINES.map(String) : null
  const line0 = Array.isArray(W.K_PART_LINE0) ? W.K_PART_LINE0.map(Number) : null
  const line1 = Array.isArray(W.K_PART_LINE1) ? W.K_PART_LINE1.map(Number) : null
  const stage = el('section', null, 'ig-studio')
  const bar = el('div', null, 'ig-bar')
  bar.setAttribute('role', 'group')
  bar.setAttribute('aria-label', W.SAY_STUDIO_LABEL)
  bar.append(el('span', W.SAY_STUDIO_LABEL, 'ig-bar-label'))
  const status = el('p', null, 'ig-status')
  status.setAttribute('role', 'status')
  const code = el('pre', null, 'ig-code')
  code.setAttribute('aria-live', 'polite')
  const detail = el('div', null, 'ig-detail')
  const flowChips = el('div', null, 'ig-flow-chips')
  if (W.SAY_FLOW_TITLE) flowChips.append(el('span', W.SAY_FLOW_TITLE, 'ig-bar-label'))
  const flowSteps = W.SAY_FLOW_STEPS || []
  let sel = 0
  let flowSel = -1

  const buttons = parts.map((row, i) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 't27-btn'
    b.textContent = row[0] || `Part ${i + 1}`
    b.addEventListener('click', () => { sel = i; render() })
    bar.append(b)
    return b
  })

  const flowBtns = flowSteps.map((step, i) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 't27-btn'
    b.textContent = step
    b.addEventListener('click', () => { flowSel = i; renderFlow() })
    flowChips.append(b)
    return b
  })

  function renderFlow() {
    flowBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === flowSel)))
  }

  function render() {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === sel)))
    const row = parts[sel] || []
    const ok = partOk(sel)
    const badge = ok ? (W.SAY_OK || 'OK') : (W.SAY_BAD || 'Error')
    status.textContent = ''
    status.className = 'ig-status ' + (ok ? 'is-ok' : 'is-bad')
    const pill = el('span', badge, 'ig-pill')
    status.append(pill)
    if (row[2]) status.append(document.createTextNode(' ' + row[2]))

    code.textContent = ''
    if (lines && lines.length) {
      const a = line0 && line0.length > sel ? line0[sel] : -1
      const b = line1 && line1.length > sel ? line1[sel] : -1
      lines.forEach((line, li) => {
        const span = el('span', line.length ? line : ' ', 'ig-line')
        if (a >= 0 && b >= 0 && li >= a && li <= b) span.classList.add('is-on')
        code.append(span)
        code.append(document.createTextNode('\n'))
      })
    } else {
      code.append(el('span', row[1] || row[0] || '', 'ig-line is-on'))
    }

    detail.textContent = ''
    const cards = [
      [head[0] || 'Part', row[0] || ''],
      [head[1] || 'Looks like', row[1] || ''],
      [head[2] || 'Detail', row[2] || ''],
    ]
    for (const [lab, val] of cards) {
      if (!val) continue
      const card = el('div', null, 'ig-card')
      card.append(el('p', lab, 'ig-card-lab'))
      card.append(el('p', val, 'ig-card-val'))
      detail.append(card)
    }
  }

  stage.append(bar, status, code, detail)
  if (flowBtns.length) {
    renderFlow()
    stage.append(flowChips)
  }
  render()
  return stage
}

function lessonPanel() {
  const panel = el('div', null, 'ig-panel')
  panel.id = 'ig-panel-lesson'
  panel.setAttribute('role', 'tabpanel')
  panel.setAttribute('aria-labelledby', 'ig-tab-lesson')
  const outcome = labeled('SAY_LABEL_OUTCOME', 'SAY_OUTCOME', 'ig-outcome')
  if (outcome) panel.append(outcome)
  const doBlock = labeled('SAY_LABEL_DO', 'SAY_DO', 'ig-do')
  if (doBlock) panel.append(doBlock)

  const studioEl = studio()
  if (studioEl) {
    panel.append(studioEl)
  } else {
    panel.append(table())
    const f = flow()
    if (f) {
      panel.append(f)
      requestAnimationFrame(() => fitSteps(f.querySelector('svg')))
    }
  }

  const check = labeled('SAY_LABEL_CHECK', 'SAY_CHECK', 'ig-check')
  if (check) panel.append(check)
  const next = labeled('SAY_LABEL_NEXT', 'SAY_NEXT', 'ig-next')
  if (next) panel.append(next)
  if (W.SAY_NOTE) panel.append(el('p', W.SAY_NOTE, 'ig-note'))
  return panel
}

/** Path under t27/files/ for the play/embed player (seven backends). */
function playSpecPath() {
  if (W.SAY_PLAY_SPEC) return String(W.SAY_PLAY_SPEC).replace(/^\/+/, '')
  const u = W.SAY_LESSON_SPEC_URL ? String(W.SAY_LESSON_SPEC_URL) : ''
  const m = u.match(/\/t27\/files\/(specs\/.+\.t27)$/)
  if (m) return m[1]
  if (/^specs\/.+\.t27$/.test(u)) return u
  return null
}

function playEmbedSrc(path) {
  const q = new URLSearchParams()
  q.set('spec', path)
  // Code tab: emitted backends (TS/Zig/C/Verilog/...). Source pane stays visible beside it.
  q.set('tab', 'code')
  return '/play/embed.html?' + q.toString()
}

function specPanel() {
  const panel = el('div', null, 'ig-panel')
  panel.id = 'ig-panel-spec'
  panel.setAttribute('role', 'tabpanel')
  panel.setAttribute('aria-labelledby', 'ig-tab-spec')
  panel.hidden = true
  const path = playSpecPath()
  const label = W.SAY_SPEC_CAPTION || (isRu ? 'Спека · семь бэкендов' : 'Spec · seven backends')
  const head = el('p', label + (path ? ' · ' + path.split('/').pop() : ''), 'ig-spec-head')
  panel.append(head)
  const body = el('div', null, 'ig-spec-body')
  panel.append(body)

  if (!path) {
    body.append(el('p', isRu ? 'Путь к спеке урока не задан.' : 'No lesson play spec path.', 'ig-spec-err'))
    return panel
  }

  // Lazy mount: load the real play/embed player only when Spec is opened.
  let mounted = false
  panel._mountPlay = () => {
    if (mounted) return
    mounted = true
    body.textContent = ''
    const frame = document.createElement('iframe')
    frame.className = 'ig-play'
    frame.title = label
    frame.loading = 'lazy'
    frame.setAttribute('allow', 'clipboard-write')
    frame.src = playEmbedSrc(path)
    body.append(frame)
  }
  return panel
}

function tabsShell(lesson, spec) {
  const wrap = el('div', null, 'ig')
  const tablist = el('div', null, 'ig-tabs')
  tablist.setAttribute('role', 'tablist')
  tablist.setAttribute('aria-label', isRu ? 'Урок и спека' : 'Lesson and spec')

  const labLesson = W.SAY_TAB_LESSON || (isRu ? 'Урок' : 'Lesson')
  const labSpec = W.SAY_TAB_SPEC || (isRu ? 'Спека' : 'Spec')

  const tLesson = document.createElement('button')
  tLesson.type = 'button'
  tLesson.className = 'ig-tab'
  tLesson.id = 'ig-tab-lesson'
  tLesson.setAttribute('role', 'tab')
  tLesson.setAttribute('aria-controls', 'ig-panel-lesson')
  tLesson.setAttribute('aria-selected', 'true')
  tLesson.textContent = labLesson

  const tSpec = document.createElement('button')
  tSpec.type = 'button'
  tSpec.className = 'ig-tab'
  tSpec.id = 'ig-tab-spec'
  tSpec.setAttribute('role', 'tab')
  tSpec.setAttribute('aria-controls', 'ig-panel-spec')
  tSpec.setAttribute('aria-selected', 'false')
  tSpec.tabIndex = -1
  tSpec.textContent = labSpec

  function select(which) {
    const onLesson = which === 'lesson'
    tLesson.setAttribute('aria-selected', String(onLesson))
    tSpec.setAttribute('aria-selected', String(!onLesson))
    tLesson.tabIndex = onLesson ? 0 : -1
    tSpec.tabIndex = onLesson ? -1 : 0
    lesson.hidden = !onLesson
    spec.hidden = onLesson
    if (!onLesson && typeof spec._mountPlay === 'function') spec._mountPlay()
  }

  tLesson.addEventListener('click', () => select('lesson'))
  tSpec.addEventListener('click', () => select('spec'))
  tablist.addEventListener('keydown', (ev) => {
    if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft' && ev.key !== 'Home' && ev.key !== 'End') return
    ev.preventDefault()
    const next = (ev.key === 'ArrowRight' || ev.key === 'End') ? 'spec' : 'lesson'
    select(next)
    ;(next === 'lesson' ? tLesson : tSpec).focus()
  })

  tablist.append(tLesson, tSpec)
  wrap.append(tablist, lesson, spec)
  return wrap
}

root.textContent = ''
root.append(tabsShell(lessonPanel(), specPanel()))
