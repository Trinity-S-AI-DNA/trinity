// lesson-shell.js -- Triptych / Lesson / Spec / Clip.
// SSOT: specs/theme/lesson_shell.t27.
// Tab/beat transitions: specs/theme/lesson_shell.ecsm.t27 + ecsmLessonShell.js
// Method: https://github.com/Trinity-S-AI-DNA/t27-ecsm-core (fail-closed decide).
// LOOK / scrub / Spec hold: specs/theme/dust_ui_kit.t27 → dust-ui-kit.contract.js
// Host only — morph knobs live in .t27; do not invent numbers here.
// Clip mounts only when both SAY_TUTORIAL_VIDEO_16X9 and
// SAY_TUTORIAL_VIDEO_9X16 are set. Viewport picks 9:16 on a tall phone;
// the bar still offers both. Autoplay on select, like Spec.
// Dust themes (gold: nn-relu) mount one 16:9 tv.svg via SAY_TRIPTYCH_TV /
// K_DUST_THEME. Other lessons keep cube parts. Reduce = static SVG.
// Factory law: specs/theme/dust_theme_factory.t27

import { T27DustUiKit as DUST_KIT } from './dust/dust-ui-kit.contract.js'

function dustKit() {
  return (typeof window !== 'undefined' && window.T27DustUiKit) || DUST_KIT
}

function ensureLessonEcsm() {
  if (window.T27LessonShellEcsm) return Promise.resolve(window.T27LessonShellEcsm)
  return new Promise((resolve) => {
    const s = document.createElement('script')
    s.src = '/widgets/ecsmLessonShell.js?v=1'
    s.async = true
    s.onload = () => resolve(window.T27LessonShellEcsm || null)
    s.onerror = () => resolve(null)
    document.head.appendChild(s)
  })
}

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
  // Sync FOUC kill (CSS_BOOT_CRITICAL) — link stylesheet arrives async.
  if (!document.querySelector('style[data-ls-boot-crit]')) {
    const crit = document.createElement('style')
    crit.dataset.lsBootCrit = '1'
    crit.textContent =
      'html.embed,html.embed body{background:#000!important}'
      + 'html.embed body.t27-widget-page>main#widget,'
      + 'html.embed #widget:not([data-lesson-shell="1"]){opacity:0!important;visibility:hidden!important}'
    document.head.appendChild(crit)
  }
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

/** Logo boot gate — hide Spec/Clip/kit chrome until dust cover is ready. */
function armBootGate(wrap) {
  if (!wrap || dustKit().BOOT_GATE === 0) return () => {}
  wrap.dataset.lsBoot = '1'
  let boot = wrap.querySelector('.ls-boot')
  if (!boot) {
    boot = document.createElement('div')
    // Kit Loader (lesson_t27f_bridge): logo mark only — no prose, no spinner copy.
    boot.className = 'ls-boot'
    boot.setAttribute('role', 'status')
    boot.setAttribute('aria-busy', 'true')
    boot.setAttribute('aria-label', 't27')
    const img = document.createElement('img')
    img.className = 'ls-boot-mark'
    const href = dustKit().BOOT_LOGO_HREF || LOGO_MARK_HREF
    const mark = Number(dustKit().BOOT_MARK_PX) || 72
    img.src = href.indexOf('?') >= 0 ? href : href + '?v=canon27'
    img.alt = ''
    img.width = mark
    img.height = mark
    img.decoding = 'async'
    boot.append(img)
    wrap.append(boot)
  }
  const fadeMs = Number(dustKit().BOOT_FADE_MS) || 280
  const maxMs = Number(dustKit().BOOT_MAX_MS) || 4200
  const holdMs = Number(dustKit().BOOT_HOLD_MS) || 120
  let done = false
  const finish = () => {
    if (done) return
    done = true
    wrap.dataset.lsBoot = '0'
    boot.classList.add('ls-boot--out')
    boot.setAttribute('aria-busy', 'false')
    setTimeout(() => { try { boot.remove() } catch (_) {} }, fadeMs + 40)
  }
  const started = performance.now()
  const tick = () => {
    if (done) return
    if (dustCanvasLive(wrap) && performance.now() - started >= holdMs) {
      finish()
      return
    }
    if (performance.now() - started >= maxMs) {
      finish()
      return
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  return finish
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

/** Single Spec surface: public/play/embed.html (specs/x/player.t27). No per-lesson chrome. */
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
    // dust_theme_factory DESK_VIEWBOX — ymin 18 clears title ascenders (was 50).
    if (tv) tv.setAttribute('viewBox', mode === 'phone' ? '0 0 900 1900' : '0 18 1600 612')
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

function dustTvHref(W) {
  if (!W) return ''
  if (W.SAY_TRIPTYCH_TV) return String(W.SAY_TRIPTYCH_TV)
  // Dedicated TV plate wins; else any SVG triptych plate (program-wide dust).
  const svg = W.SAY_TRIPTYCH_SVG || ''
  if (/\.svg(\?|#|$)/i.test(String(svg))) return String(svg)
  return ''
}

function usesDustTv(W) {
  return Boolean(W && (dustTvHref(W) || W.K_DUST_THEME || W.ID === 'nn-relu'))
}

// The scene module used to travel inside the old dust bundle; the site owns it, so the shell loads it itself.
import './dust/scene.js'

const DUST_BUNDLE_VER = 't27-1.1.0'

function dustBundleHref() {
  return new URL('/widgets/dust/t27-dust.js?v=' + DUST_BUNDLE_VER, location.origin).href
}

/** Warm cache for tv.svg + dust.bundle before Triptych mounts (fast first paint). */
function preloadDustAssets(W) {
  if (typeof document === 'undefined') return
  const tv = dustTvHref(W) || './tv.svg'
  let tvUrl = String(tv)
  if (tvUrl.indexOf('v=present5') < 0) {
    tvUrl = tvUrl.replace(/([?&])v=present4\b/, '$1v=present5')
    if (tvUrl.indexOf('v=present5') < 0) tvUrl += (tvUrl.indexOf('?') < 0 ? '?' : '&') + 'v=present5'
  }
  try {
    tvUrl = new URL(tvUrl, location.href).href
  } catch (_) {}
  if (!document.querySelector('link[data-t27-preload-tv]')) {
    const l = document.createElement('link')
    l.rel = 'preload'
    l.as = 'fetch'
    l.href = tvUrl
    l.crossOrigin = 'anonymous'
    l.dataset.t27PreloadTv = '1'
    document.head.appendChild(l)
  }
  if (!document.querySelector('link[data-t27-preload-dust]') && !document.querySelector('script[data-t27-dust]')) {
    const l2 = document.createElement('link')
    l2.rel = 'preload'
    l2.as = 'script'
    l2.href = dustBundleHref()
    l2.dataset.t27PreloadDust = '1'
    document.head.appendChild(l2)
  }
  // Kick fetch of TV markup into HTTP cache without blocking mount.
  if (!window.__t27TvPreload) {
    window.__t27TvPreload = fetch(tvUrl, { credentials: 'same-origin' }).then((r) => (r.ok ? r.text() : '')).catch(() => '')
  }
}

/** Shelf CSS is authored as `.nn-tv .ink`. Cover/dust hosts are not `.nn-tv` — retarget. */
function retargetShelfCss(html, hostSel) {
  const src = String(html || '')
  if (!hostSel) {
    // Unscoped: `.nn-tv .ink` → `.ink` so rules apply inside nn-dust-story.
    return src.replace(/\.nn-tv\.nn-tv--shelf\b/g, '').replace(/\.nn-tv\b/g, '')
  }
  const sel = String(hostSel)
  return src
    .replace(/\.nn-tv\.nn-tv--shelf\b/g, sel)
    .replace(/\.nn-tv\b/g, sel)
}

/** One language in the bake plate — both EN+RU glyphs = ghost double captions. */
function stripShelfLang(html) {
  const isRu = (document.documentElement.lang || '').toLowerCase().startsWith('ru')
  const drop = isRu ? 'lang-en' : 'lang-ru'
  try {
    const doc = new DOMParser().parseFromString(
      '<svg xmlns="http://www.w3.org/2000/svg">' + String(html || '') + '</svg>',
      'image/svg+xml',
    )
    const root = doc.documentElement
    if (!root || root.querySelector('parsererror')) return String(html || '')
    root.querySelectorAll('.' + drop).forEach((n) => n.remove())
    return root.innerHTML
  } catch (_) {
    return String(html || '')
  }
}

function bootDust(fig, svgUrl) {
  // Mount on the shell (.ls) so a pinned story SVG (moved out of the figure) still attaches.
  const run = () => {
    if (!window.T27Dust || !window.T27Dust.mount) return
    const wrap = (fig && fig.closest && fig.closest('.ls')) || document.querySelector('.ls')
    if (wrap) {
      // Story plate BEFORE mount — dust attaches story, never the live TV.
      const story = ensureStoryPlate(wrap)
      const tv = fig && fig.querySelector && fig.querySelector('svg.nn-tv')
      if (tv && !tv._t27Shelf) {
        // Snapshot shelf ink. Dust plate gets the shelf so mount does
        // cloud → gather into triptych (smoke→shelf). DOM text stays muted.
        tv._t27Shelf = {
          html: tv.innerHTML,
          vb: tv.getAttribute('viewBox') || '0 18 1600 612',
        }
      }
      if (story) {
        const vb = (tv && tv._t27Shelf && tv._t27Shelf.vb) || '0 18 1600 612'
        story.setAttribute('viewBox', vb)
        const shelfHtml = tv && tv._t27Shelf && tv._t27Shelf.html
        // Seed shelf as bake target — particlesGL cloudHold→gatherMs forms it.
        story.innerHTML = shelfHtml
          ? stripShelfLang(retargetShelfCss(shelfHtml, ''))
          : '<g class="deck-slide" data-beat="cover" data-layout="cover"></g>'
      }
      window.T27Dust.mount(wrap)
    } else if (fig) {
      window.T27Dust.mount(fig)
    }
  }
  if (window.T27Dust) { run(); return }
  if (document.querySelector('script[data-t27-dust]')) {
    document.querySelector('script[data-t27-dust]').addEventListener('load', run, { once: true })
    return
  }
  const s = document.createElement('script')
  s.dataset.t27Dust = '1'
  // Bundle is sibling of the TV svg (gold: widgets/nn-relu/dust.bundle.js).
  // Theme id: T27_WIDGET.K_DUST_THEME || ID — specs/theme/dust_theme_factory.t27
  s.src = dustBundleHref()
  s.onload = run
  document.head.appendChild(s)
}

function mountTvCanvas(fig, href, alt, onFail) {
  let url = String(href)
  if (url.indexOf('v=present5') < 0) {
    url = url.replace(/([?&])v=present4\b/, '$1v=present5')
    if (url.indexOf('v=present5') < 0) url += (url.indexOf('?') < 0 ? '?' : '&') + 'v=present5'
  }
  fig.classList.add('ig-triptych--tv')
  const applyTxt = (txt) => {
    if (!txt) return Promise.reject()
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
    node.setAttribute('viewBox', '0 18 1600 612')
    // Snapshot only — never paint over dust (visible TV = clipped double titles).
    node.style.cssText =
      'position:absolute;inset:0;width:100%;height:100%;opacity:0;visibility:hidden;pointer-events:none;z-index:0;margin:0'
    node.setAttribute('aria-hidden', 'true')
    fig.dataset.tripMode = 'desk'
    fig.append(node); fitTriptychBoard(fig)
    let reduceDust = false
    try { reduceDust = window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch (_) {}
    if (!reduceDust) bootDust(fig, url)
  }
  const cached = window.__t27TvPreload
  const load = cached
    ? cached.then((t) => (t ? t : fetch(url).then((r) => (r.ok ? r.text() : Promise.reject()))))
    : fetch(url).then((r) => (r.ok ? r.text() : Promise.reject()))
  load.then(applyTxt).catch(() => { fig.classList.remove('ig-triptych--tv'); if (onFail) onFail() })
}

function mountTriptych(panel, W, reduce) {
  const src = W.SAY_TRIPTYCH_SRC
  if (!src || !panel) return
  if (usesDustTv(W)) preloadDustAssets(W)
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
  if (usesDustTv(W)) {
    if (dark) fig.classList.add('ig-triptych--dark')
    mountTvCanvas(fig, dustTvHref(W) || './tv.svg', alt, () => mountRasterTriptych(fig, href, alt, dark, W))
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
  if (!W || lesson.querySelector('.ls-scene')) return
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
  take.textContent = W.SAY_TAKEAWAY || W.SAY_NOTE || W.HOOK || ''
  const mark = document.createElement('p')
  mark.className = 'ls-mark'
  mark.textContent = 't27.ai/widgets/' + (W.ID || '')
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
  // Dust lives on Triptych. Lesson share frame stays a clean interactive plate.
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
  // Legacy share plate — Lesson tab now mounts the 9-slide pitch deck instead.
  if (!W) return
}

/** Cover (triptych shelf) + nine pedagogical beats. Owner 2026-12-10:
 * Triptych is NOT a tab — it is beat 0 / обложка of the Урок scroll. */
const DECK_BEATS = ['cover', 'ask', 'stake', 'shape', 'rule', 'work', 'sense', 'trap', 'spec', 'cta']
/** Per-beat touch — mirrors dust_lesson_interactive.t27 BEAT_AFFORD. */
const DECK_AFFORD = ['scroll', 'scroll', 'scroll', 'drag_x', 'scroll', 'drag_x', 'drag_x', 'poke', 'scroll', 'open']
const SCRUB_STEPS = 32
const LOGO_MARK_HREF = '/widgets/dust/logo-t27.svg?v=canon27'
const TUTOR_X_LO = -6
const TUTOR_X_HI = 6
const TUTOR_X_DEFAULT = 2
const TUTOR_PRESETS = [-4, 0, 2, 4]

function clampTutorX(x) {
  const n = Number(x)
  if (!Number.isFinite(n)) return TUTOR_X_DEFAULT
  return Math.max(TUTOR_X_LO, Math.min(TUTOR_X_HI, n))
}

function sigmaOf(x) {
  const z = clampTutorX(x)
  if (z >= 20) return 1
  if (z <= -20) return 0
  return 1 / (1 + Math.exp(-z))
}

function slopeOf(x) {
  const s = sigmaOf(x)
  return s * (1 - s)
}

function fmtTutor(n, d) {
  const p = Math.pow(10, d == null ? 2 : d)
  return (Math.round(n * p) / p).toFixed(d == null ? 2 : d)
}

function slide(kicker, title, body, art, extra) {
  return Object.assign({ kicker, title, body, art: art || '' }, extra || {})
}

function ctaArt(isRu, href) {
  const url = href || 'https://t27.ai'
  const label = isRu ? 'Открыть t27.ai' : 'Open t27.ai'
  return (
    '<div class="ls-deck-logo-wrap">'
    + '<img class="ls-deck-logo" src="' + LOGO_MARK_HREF + '" alt="t27" width="120" height="104" decoding="async"/>'
    + '<a class="ls-deck-cta" href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + '</a>'
    + '</div>'
  )
}

function defaultDeck(W, isRu) {
  const ask = W.SAY_ASK || W.TITLE || (isRu ? 'Вопрос урока' : 'Lesson question')
  const hook = W.HOOK || W.DESCRIPTION || ''
  const note = W.SAY_TAKEAWAY || W.SAY_NOTE || hook
  const next = nextLessonMeta(W, isRu)
  return [
    slide(isRu ? 'Вопрос' : 'Ask', ask, isRu ? 'Урок про нейрон — скролль вниз от обложки.' : 'A neuron lesson — scroll down from the cover.'),
    slide(isRu ? 'Ставка' : 'Stake', isRu ? 'Зачем это важно' : 'Why it matters', hook),
    slide(isRu ? 'Форма' : 'Shape', isRu ? 'Как это выглядит' : 'What it looks like', W.SAY_PLOT_LABEL || W.IMAGE_ALT || ''),
    slide(isRu ? 'Правило' : 'Rule', isRu ? 'Короткое правило' : 'The short rule', hook),
    slide(isRu ? 'Пример' : 'Work', isRu ? 'Число на столе' : 'A number on the table', (W.SAY_PRESET_NAMES && W.SAY_PRESET_NAMES[0]) || ''),
    slide(isRu ? 'Чувствительность' : 'Sense', W.SAY_DF || (isRu ? 'Наклон' : 'Slope'), W.SAY_GRAD || ''),
    slide(isRu ? 'Ловушка' : 'Trap', isRu ? 'Где ломается' : 'Where it breaks', note),
    slide(isRu ? 'Спека' : 'Spec', isRu ? 'Спека = те же байты' : 'Spec = the same bytes',
      isRu
        ? 'Compile: SOURCE → LEXER → PARSER → backends. Правило нейрона проверяется компилятором.'
        : 'Compile: SOURCE → LEXER → PARSER → backends. The neuron rule, checked by the compiler.',
      '', { beat: 'spec' }),
    slide(next.kick, next.title, next.why, '', {
      finale: true, beat: 'cta', nextHref: next.href, nextCta: next.cta, nextId: next.id,
    }),
  ]
}

function nextLessonMeta(W, isRu) {
  const id = W.SAY_NEXT_LESSON_ID || ''
  const href = W.SAY_NEXT_LESSON_HREF || (id ? '/widgets/' + id + '/?embed=1' : '')
  const title = W.SAY_NEXT_LESSON_TITLE || ''
  const why = W.SAY_NEXT_LESSON_WHY || ''
  if (isRu && id === 'nn-relu') {
    return {
      id, href: href || '/widgets/nn-relu/?embed=1',
      title: title || 'ReLU: что нейрон делает с отрицательным числом',
      why: why || 'Sigmoid насыщается. Дальше — гейт, где градиент на плюсе живой.',
      kick: 'Дальше',
      cta: 'Открыть урок ReLU',
    }
  }
  if (isRu && id === 'nn-sigmoid') {
    return {
      id, href: href || '/widgets/nn-sigmoid/?embed=1',
      title: title || 'Sigmoid: любое число в вероятность',
      why: why || 'ReLU держит градиент на плюсе. Сравни с мягким вероятностным гейтом.',
      kick: 'Дальше',
      cta: 'Открыть урок Sigmoid',
    }
  }
  return {
    id,
    href: href || W.SAY_CTA_HREF || '',
    title: title || (isRu ? 'Следующий урок' : 'Next lesson'),
    why: why || (isRu ? 'Продолжи в курсе — не уходи со страницы.' : 'Stay in the course — keep learning here.'),
    kick: isRu ? 'Дальше' : 'Next',
    cta: isRu ? 'К следующему уроку' : 'Open next lesson',
  }
}

/** Sigmoid pedagogy — mirrors specs/theme/dust_lesson_sigmoid.t27 (one idea + numbers). */
function deckSigmoid(W, isRu) {
  const next = nextLessonMeta(W, isRu)
  if (isRu) return [
    slide('Проблема', 'Нейрон получает любое вещественное число. Нужен ответ-вероятность.',
      'Сырой счёт x может быть −8 или +8. Классификатору нужно число строго между 0 и 1.'),
    slide('Зачем', 'Sigmoid — мягкий гейт нейрона.',
      'Выход в (0,1): вероятность, да/нет, или «насколько юнит открыт».'),
    slide('Форма', 'S-кривая: слева ≈0, справа ≈1.',
      'При x=−4 σ≈0.02. При x=0 σ=0.5. При x=+4 σ≈0.98.'),
    slide('Правило', 'σ(x) = 1 / (1 + e⁻ˣ)',
      'Одна формула. Дальше — только эта кривая, её наклон или где она ломает обучение.'),
    slide('Пример', 'x = 2  →  σ(2) ≈ 0.88',
      'Уже не монетка: нейрон читает «почти да». Точка на S-кривой.'),
    slide('Наклон', 'наклон = s(1−s). Пик 0.25 при x = 0.',
      'При x=0: s=0.5, наклон=0.25. При x=2: s≈0.88, наклон≈0.11. Учат сильнее в середине.'),
    slide('Ловушка', 'Насыщение: далеко от 0 наклон умирает.',
      'При |x|≥4 наклон < 0.02. Градиент исчезает. Глубокие sigmoid-стопки здесь вставали.'),
    slide('Спека', 'То же правило байтами: sigmoid_activation.t27',
      'SOURCE → LEXER → PARSER → backends. Активацию проверяет компилятор, не «от руки».'),
    slide(next.kick, next.title, next.why, '', {
      finale: true, beat: 'cta', nextHref: next.href, nextCta: next.cta, nextId: next.id,
    }),
  ]
  return [
    slide('Problem', 'A neuron gets any real number. It must answer with a probability.',
      'Raw score x can be -8 or +8. A classifier needs a number between 0 and 1.'),
    slide('Why', 'Sigmoid is the soft gate of the neuron.',
      'Output in (0,1): probability, yes/no gate, or how open the unit is.'),
    slide('Shape', 'The S-curve: left flat near 0, right flat near 1.',
      'At x=-4, σ≈0.02. At x=0, σ=0.5. At x=+4, σ≈0.98.'),
    slide('Rule', 'σ(x) = 1 / (1 + e^-x)',
      'One formula. Every later slide is this curve, its slope, or its failure mode.'),
    slide('Example', 'x = 2  →  σ(2) ≈ 0.88',
      'Already far from a coin flip: the neuron reads almost yes. Cursor on the S-curve.'),
    slide('Slope', 'slope = s(1−s). Peak is 0.25 at x = 0.',
      'At x=0, s=0.5, slope=0.25. At x=2, s≈0.88, slope≈0.11. Learning is strongest mid-curve.'),
    slide('Trap', 'Saturation: far from 0 the slope dies.',
      'At |x|≥4, slope < 0.02. Gradient vanishes. Deep sigmoid stacks used to stall here.'),
    slide('Spec', 'Same rule as bytes: sigmoid_activation.t27',
      'SOURCE → LEXER → PARSER → backends. The activation is compiler-checked, not hand-waved.'),
    slide(next.kick, next.title, next.why, '', {
      finale: true, beat: 'cta', nextHref: next.href, nextCta: next.cta, nextId: next.id,
    }),
  ]
}

function deckRelu(W, isRu) {
  const next = nextLessonMeta(W, isRu)
  if (isRu) return [
    slide('Вопрос', 'Что нейрон делает с отрицательным числом?',
      'Сырой вход может быть меньше нуля. Нужно простое правило активации.'),
    slide('Ставка', 'Почему ReLU в нейронах', 'Простое правило, живой градиент на плюсе, дешёвый счёт в слое.'),
    slide('Форма', 'Порог', 'Слева ноль (или leaky-след), справа прямая под 45° — ворота нейрона.'),
    slide('Правило', 'max(0, x)', 'Всё правило активации. Наклон 1 или 0. Leaky держит слабый градиент слева.'),
    slide('Пример', 'Leaky 0.1 при x = −2', 'Выход −0.2: отрицательная сторона не убита полностью — градиент ещё течёт.'),
    slide('Наклон', '1 или 0 (или leak)', 'На плюсе градиент жив. На минусе — ноль, пока не включён leaky.'),
    slide('Ловушка', 'Мёртвый юнит', 'Если вход всегда отрицательный — наклон 0, нейрон молчит навсегда.'),
    slide('Спека', 'То же правило байтами: relu_activation.t27',
      'SOURCE → LEXER → PARSER → backends. Правило проверяет компилятор.',
      '', { beat: 'spec' }),
    slide(next.kick, next.title, next.why, '', {
      finale: true, beat: 'cta', nextHref: next.href, nextCta: next.cta, nextId: next.id,
    }),
  ]
  return [
    slide('Ask', 'What does a neuron do with a negative number?',
      'Raw input can be below zero. You need a short activation rule.'),
    slide('Stake', 'Why neurons use ReLU', 'A short rule, a live gradient on the plus side, cheap math in the layer.'),
    slide('Shape', 'Threshold', 'Flat zero (or a leak) on the left; a 45° rise on the right — the neuron’s gate.'),
    slide('Rule', 'max(0, x)', 'The whole activation rule. Slope is 1 or 0. Leaky keeps a thin gradient on the left.'),
    slide('Work', 'Leaky 0.1 at x = −2', 'Output −0.2: the negative side is not fully killed — gradient still flows.'),
    slide('Sense', '1 or 0 (or leak)', 'On the plus side the gradient lives. On the minus side it is zero unless leaky.'),
    slide('Trap', 'Dead unit', 'If inputs stay negative, slope stays 0 — the neuron stays silent forever.'),
    slide('Spec', 'Same rule as bytes: relu_activation.t27',
      'SOURCE → LEXER → PARSER → backends. The rule is compiler-checked.',
      '', { beat: 'spec' }),
    slide(next.kick, next.title, next.why, '', {
      finale: true, beat: 'cta', nextHref: next.href, nextCta: next.cta, nextId: next.id,
    }),
  ]
}

const TOPIC_DECKS = {
  'nn-sigmoid': deckSigmoid,
  'nn-relu': deckRelu,
}

function coverSlide(isRu) {
  return slide(
    isRu ? 'Обложка' : 'Cover',
    '',
    isRu ? 'Триптих — обложка урока. Скролль вниз.' : 'Triptych is the lesson cover. Scroll down.',
    '',
    { beat: 'cover' },
  )
}

/** Pedagogy slides + cover as beat 0 (owner: triptych = обложка, not a tab). */
export function deckFromWidget(W, isRu) {
  let pedagogy
  if (!W) pedagogy = defaultDeck({}, isRu)
  else {
    const raw = W.SAY_DECK
    if (Array.isArray(raw) && (raw.length === 9 || raw.length === 10)) {
      const src = raw.length === 10 ? raw.slice(1) : raw
      pedagogy = src.map((s, i) => slide(
        s.kicker || s.KICKER || DECK_BEATS[i + 1],
        s.title || s.TITLE || s.SAY || '',
        s.body || s.BODY || s.NOTE || '',
        s.art || s.ART || '',
      ))
    } else {
      const fn = TOPIC_DECKS[W.ID]
      pedagogy = fn ? fn(W, isRu) : defaultDeck(W, isRu)
    }
  }
  if (pedagogy[0] && pedagogy[0].beat === 'cover') return pedagogy
  return [coverSlide(isRu), ...pedagogy]
}

function mountLessonDeck(lesson, W) {
  if (!W || lesson.querySelector('.ls-deck')) return
  const isRu = (document.documentElement.lang || '').toLowerCase().startsWith('ru')
    || /[?&]lang=ru\b/.test(location.search)
  const slides = deckFromWidget(W, isRu)
  lesson._t27Slides = slides
  lesson._t27LiveX = TUTOR_X_DEFAULT
  // Interactive tutor in dust (dust_lesson_interactive.t27).
  // DOM = scroll spacers + touch chrome + CTA. Scenes = particle morph targets.
  const deck = document.createElement('div')
  deck.className = 'ls-deck ls-deck--dust ls-deck--vertical'
  deck.setAttribute('role', 'region')
  deck.setAttribute('aria-label', isRu
    ? 'Интерактивный урок из пыли'
    : 'Interactive dust lesson')
  const live = document.createElement('div')
  live.className = 'ls-deck-live'
  live.setAttribute('aria-live', 'polite')
  const stage = document.createElement('div')
  stage.className = 'ls-deck-stage ls-deck-stage--scroll'
  const nextMeta = nextLessonMeta(W, isRu)
  const nodes = slides.map((s, idx) => {
    const beat = document.createElement('section')
    beat.className = 'ls-deck-beat'
    beat.dataset.i = String(idx)
    beat.dataset.beat = s.beat || DECK_BEATS[idx] || ''
    beat.dataset.afford = DECK_AFFORD[idx] || 'scroll'
    beat.setAttribute('aria-label', [(s.kicker || ''), (s.title || '')].filter(Boolean).join(' — '))
    if (s.finale || idx === slides.length - 1) {
      beat.classList.add('ls-deck-beat--finale')
      const hit = document.createElement('div')
      hit.className = 'ls-deck-cta-hit'
      const a = document.createElement('a')
      const href = s.nextHref || nextMeta.href || W.SAY_NEXT_LESSON_HREF || '#'
      a.href = href
      // Same-origin lesson hop — keep engagement in the course HUD.
      if (/^https?:\/\//i.test(href) && href.indexOf(location.origin) !== 0) {
        a.target = '_blank'
        a.rel = 'noopener noreferrer'
      }
      a.textContent = s.nextCta || nextMeta.cta || (isRu ? 'К следующему уроку' : 'Open next lesson')
      a.addEventListener('click', (ev) => {
        // Prefer same-frame navigation for /widgets/* so the learner stays in flow.
        if (href.startsWith('/widgets/')) {
          ev.preventDefault()
          try {
            if (window.parent && window.parent !== window) {
              window.parent.postMessage({ type: 't27-next-lesson', href, id: s.nextId || nextMeta.id }, location.origin)
            }
          } catch (_) {}
          location.assign(href + (location.search.includes('lang=ru') && !href.includes('lang=') ? (href.includes('?') ? '&' : '?') + 'lang=ru' : ''))
        }
      })
      hit.append(a)
      beat.append(hit)
    } else {
      const ghost = document.createElement('p')
      ghost.textContent = [s.kicker, s.title, s.body].filter(Boolean).join('. ')
      beat.append(ghost)
    }
    return beat
  })
  stage.append(...nodes)

  // Touch chrome — host UI, not slide copy (ZERO_HTML_SLIDE_TEXT).
  const tutor = document.createElement('div')
  tutor.className = 'ls-tutor'
  tutor.hidden = true
  tutor.setAttribute('role', 'group')
  tutor.setAttribute('aria-label', isRu ? 'Крути x — пыль отвечает' : 'Drag x — dust answers')
  const row = document.createElement('div')
  row.className = 'ls-tutor-row'
  const lab = document.createElement('span')
  lab.className = 'ls-tutor-label'
  lab.textContent = 'x'
  const range = document.createElement('input')
  range.className = 'ls-tutor-x'
  range.type = 'range'
  range.min = String(TUTOR_X_LO)
  range.max = String(TUTOR_X_HI)
  range.step = '0.1'
  range.value = String(TUTOR_X_DEFAULT)
  range.setAttribute('aria-valuemin', String(TUTOR_X_LO))
  range.setAttribute('aria-valuemax', String(TUTOR_X_HI))
  const val = document.createElement('span')
  val.className = 'ls-tutor-val'
  val.textContent = fmtTutor(TUTOR_X_DEFAULT, 1)
  row.append(lab, range, val)
  const presets = document.createElement('div')
  presets.className = 'ls-tutor-presets'
  TUTOR_PRESETS.forEach((px) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.dataset.x = String(px)
    b.textContent = String(px)
    b.setAttribute('aria-label', 'x = ' + px)
    presets.append(b)
  })
  const readout = document.createElement('div')
  readout.className = 'ls-tutor-readout'
  tutor.append(row, presets, readout)

  const nav = document.createElement('div')
  nav.className = 'ls-deck-nav ls-deck-nav--rail'
  nav.setAttribute('role', 'group')
  nav.setAttribute('aria-label', isRu ? 'Глубина сцен' : 'Scene depth')
  const dots = document.createElement('div')
  dots.className = 'ls-deck-dots ls-deck-dots--vertical'
  const count = document.createElement('span')
  count.className = 'ls-deck-count'
  let i = 0
  const shellOf = () => lesson.closest('.ls')
  const syncTutor = () => {
    const afford = DECK_AFFORD[i] || 'scroll'
    const touch = afford === 'drag_x' || afford === 'poke'
    tutor.hidden = !touch
    const x = clampTutorX(lesson._t27LiveX)
    range.value = String(x)
    val.textContent = fmtTutor(x, 1)
    range.setAttribute('aria-valuenow', fmtTutor(x, 1))
    const s = sigmaOf(x)
    const sl = slopeOf(x)
    readout.textContent = 'σ ≈ ' + fmtTutor(s, 2) + '  ·  slope ≈ ' + fmtTutor(sl, 2)
    for (const b of presets.querySelectorAll('button')) {
      b.setAttribute('aria-pressed', Number(b.dataset.x) === Math.round(x) ? 'true' : 'false')
    }
  }
  const syncChrome = () => {
    nodes.forEach((el, j) => {
      const on = j === i
      el.classList.toggle('is-on', on)
      el.setAttribute('aria-current', on ? 'true' : 'false')
    })
    for (const d of dots.querySelectorAll('[data-i]')) {
      d.setAttribute('aria-current', d.dataset.i === String(i) ? 'true' : 'false')
    }
    count.textContent = (i + 1) + ' / ' + nodes.length
    const s = slides[i]
    live.textContent = s ? [(s.kicker || ''), (s.title || '')].filter(Boolean).join(' — ') : ''
    syncTutor()
  }
  const pushLiveX = (next) => {
    lesson._t27LiveX = clampTutorX(next)
    const shell = shellOf()
    if (shell) shell._t27LiveX = lesson._t27LiveX
    syncTutor()
    if (shell && typeof shell._t27MorphLiveX === 'function') {
      shell._t27MorphLiveX(lesson._t27LiveX)
    } else if (shell && typeof shell._t27MorphBeat === 'function') {
      shell._t27MorphBeat(i, slides[i])
    }
  }
  range.addEventListener('input', () => pushLiveX(range.value))
  presets.addEventListener('click', (ev) => {
    const b = ev.target && ev.target.closest && ev.target.closest('button[data-x]')
    if (!b) return
    pushLiveX(b.dataset.x)
  })
  const scrollerOf = () => {
    // dust_ui_kit.t27 SCROLL_NATIVE_DECK: .ls-deck is the OS scrollport.
    if (dustKit().SCROLL_NATIVE_DECK !== 0) return deck
    return stage
  }
  const paint = (fromScroll) => {
    syncChrome()
    shellBind()
    if (!fromScroll && nodes[i]) {
      const sc = scrollerOf()
      const top = nodes[i].offsetTop
      if (sc && Number.isFinite(top)) {
        sc.scrollTo({
          top,
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        })
      } else {
        nodes[i].scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
      }
    }
    const shell = shellOf()
    if (shell && typeof shell._t27MorphScrub === 'function') {
      shell._t27MorphScrub(i, i, 0)
    } else if (shell && typeof shell._t27MorphBeat === 'function') {
      shell._t27MorphBeat(i, slides[i])
    }
    requestAnimationFrame(syncChipHits)
  }
  slides.forEach((_, j) => {
    const d = document.createElement('button')
    d.type = 'button'
    d.dataset.i = String(j)
    d.setAttribute('aria-label', (isRu ? 'Сцена ' : 'Scene ') + (j + 1))
    d.addEventListener('click', () => { i = j; paint(false) })
    dots.append(d)
  })
  nav.append(dots, count)

  // Spec chip hit layer — maps scene.chips board boxes → ≥48 CSS px taps (HIG/Material).
  const chipHits = document.createElement('div')
  chipHits.className = 'ls-chip-hits'
  chipHits.hidden = true
  chipHits.setAttribute('role', 'group')
  chipHits.setAttribute('aria-label', isRu ? 'Стадии компилятора' : 'Compiler stages')
  // PAGER_OUTSIDE_SCROLL: nav/tutor/chipHits must NOT be children of .ls-deck —
  // abspos inside the scrollport rides content and breaks beat scroll (owner 2026-12-10).
  deck.append(live, stage)

  const syncChipHits = () => {
    const shell = shellOf()
    const chips = (shell && shell._t27SpecChips) || []
    const board = (shell && shell._t27Board) || { w: 1600, h: 720 }
    const onSpec = (DECK_BEATS[i] || '') === 'spec' || (slides[i] && slides[i].beat === 'spec')
    chipHits.innerHTML = ''
    if (!onSpec || !chips.length) {
      chipHits.hidden = true
      return
    }
    chipHits.hidden = false
    const bw = Math.max(1, board.w || 1600)
    const bh = Math.max(1, board.h || 720)
    chips.forEach((c) => {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'ls-chip-hit'
      btn.dataset.chip = c.id
      btn.setAttribute('aria-label', c.label || c.id)
      btn.style.left = ((c.x / bw) * 100).toFixed(2) + '%'
      btn.style.top = ((c.y / bh) * 100).toFixed(2) + '%'
      btn.style.width = ((c.w / bw) * 100).toFixed(2) + '%'
      btn.style.height = ((c.h / bh) * 100).toFixed(2) + '%'
      btn.addEventListener('click', () => {
        const sh = shellOf()
        if (sh) sh._t27ChipId = c.id
        if (sh && typeof sh._t27MorphScrub === 'function') {
          sh._t27MorphScrub(i, i, 0)
        } else if (sh && typeof sh._t27MorphBeat === 'function') {
          sh._t27MorphBeat(i, Object.assign({}, slides[i], { chipId: c.id }))
        }
        live.textContent = (c.label || '') + (c.blurb ? ' — ' + c.blurb : '')
      })
      chipHits.append(btn)
    })
  }
  const shellBind = () => {
    const shell = shellOf()
    if (shell) shell._t27SyncChipHits = syncChipHits
  }
  shellBind()

  const card = lesson.querySelector('.ls-lesson-card')
  if (card) {
    // Dust-only presentation (nn-sigmoid dust boot fix): the tool chart is not
    // the sandbox presentation. The story plate is the bake source; the card
    // stays parked (1x1) so the dust engine mounts the pool.
    card.classList.add('ls-lesson-card--parked')
    card.setAttribute('aria-hidden', 'true')
  }
const shellEl = lesson.closest('.ls') || document.querySelector('.ls')
  if (shellEl) {
    // Desktop fallback: the engine sometimes waits for a scroll/beat; force the pool.
    setTimeout(() => {
      if (shellEl.querySelector('canvas')) return
      const T = window.T27Dust
      if (T && typeof T.mount === 'function') { try { T.mount(shellEl) } catch (_) {} }
    }, 2500)
  }
  lesson.append(deck, chipHits, tutor, nav)
  // I10 + dust_ui_kit.t27 SCROLL_NATIVE_DECK: OS scrolls .ls-deck; beats are px spacers.
  const sizeBeatSpacers = () => {
    const sc = scrollerOf()
    const h = Math.max(1, Math.round(sc.clientHeight || lesson.clientHeight || window.innerHeight || 1))
    nodes.forEach((el) => {
      el.style.minHeight = h + 'px'
      el.style.height = h + 'px'
    })
  }
  sizeBeatSpacers()
  let scrollTick = 0
  const onScrollerScroll = () => {
    cancelAnimationFrame(scrollTick)
    scrollTick = requestAnimationFrame(() => {
      const sc = scrollerOf()
      const h = Math.max(1, Math.round(sc.clientHeight || 1))
      const f = sc.scrollTop / h
      const i0 = Math.max(0, Math.min(slides.length - 1, Math.floor(f)))
      const i1 = Math.max(0, Math.min(slides.length - 1, Math.ceil(f)))
      const t = i0 === i1 ? 0 : Math.max(0, Math.min(1, f - i0))
      const nearest = Math.max(0, Math.min(slides.length - 1, Math.round(f)))
      if (nearest !== i) {
        i = nearest
        syncChrome()
        const shellBeat = shellOf()
        if (shellBeat && typeof shellBeat._t27EcsmBeat === 'function') {
          shellBeat._t27EcsmBeat(nearest)
        }
      }
      const shell = shellOf()
      if (shell && typeof shell._t27MorphScrub === 'function') {
        shell._t27MorphScrub(i0, i1, t)
      }
    })
  }
  const bindScroller = () => {
    const sc = scrollerOf()
    sc.addEventListener('scroll', onScrollerScroll, { passive: true })
  }
  bindScroller()
  // SCROLL_WHEEL_HOST: window+deck capture — embed/html overflow:hidden backup.
  if (dustKit().SCROLL_WHEEL_HOST !== 0) {
    const wheelHost = (ev) => {
      const sc = scrollerOf()
      if (!sc.isConnected) return
      if (lesson.hidden) return
      if (sc.scrollHeight <= sc.clientHeight + 2) return
      if (ev.ctrlKey) return
      if (Math.abs(ev.deltaY) < Math.abs(ev.deltaX)) return
      const max = sc.scrollHeight - sc.clientHeight
      const next = Math.max(0, Math.min(max, sc.scrollTop + ev.deltaY))
      if (next === sc.scrollTop) return
      ev.preventDefault()
      sc.scrollTop = next
      onScrollerScroll()
    }
    deck.addEventListener('wheel', wheelHost, { passive: false, capture: true })
    window.addEventListener('wheel', (ev) => {
      if (lesson.hidden) return
      // Only when pointer is over this lesson shell.
      const shell = shellOf()
      if (!shell || !shell.contains(ev.target)) return
      wheelHost(ev)
    }, { passive: false, capture: true })
    let touchY0 = 0
    let touchTop0 = 0
    deck.addEventListener('touchstart', (ev) => {
      const t0 = ev.touches && ev.touches[0]
      if (!t0) return
      touchY0 = t0.clientY
      touchTop0 = scrollerOf().scrollTop
    }, { passive: true, capture: true })
    deck.addEventListener('touchmove', (ev) => {
      const t0 = ev.touches && ev.touches[0]
      if (!t0) return
      const dy = touchY0 - t0.clientY
      if (Math.abs(dy) < 2) return
      const sc = scrollerOf()
      const max = sc.scrollHeight - sc.clientHeight
      const next = Math.max(0, Math.min(max, touchTop0 + dy))
      if (next === sc.scrollTop) return
      sc.scrollTop = next
      onScrollerScroll()
    }, { passive: true, capture: true })
  }
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => {
      const sc = scrollerOf()
      const keep = sc.scrollTop
      sizeBeatSpacers()
      sc.scrollTop = keep
      onScrollerScroll()
    })
    ro.observe(deck)
  }
  paint(true)
  // Cover = scroll top (обложка). Returning to Урок always restarts there.
  lesson._t27LessonBegin = () => {
    i = 0
    sizeBeatSpacers()
    scrollerOf().scrollTop = 0
    paint(true)
  }
  lesson._t27DeckGo = (dir) => {
    if (dir < 0 && i > 0) { i -= 1; paint(false); return true }
    if (dir > 0 && i < nodes.length - 1) { i += 1; paint(false); return true }
    return false
  }
  deck.tabIndex = 0
  deck.addEventListener('keydown', (ev) => {
    if ((ev.key === 'ArrowDown' || ev.key === 'PageDown') && lesson._t27DeckGo(1)) ev.preventDefault()
    if ((ev.key === 'ArrowUp' || ev.key === 'PageUp') && lesson._t27DeckGo(-1)) ev.preventDefault()
  })
}

function armLessonDeck(lesson, W) {
  if (!W) return
  if (lesson.querySelector('.ls-deck')) return
  mountLessonDeck(lesson, W)
}

/* --- Continuous dust story across tabs (owner 2026-12-10) ---
 * ONE particle cloud. Triptych → Lesson → Spec → Clip = rewrite the same
 * plated SVG + flush. particlesGL resamples homes — morph further, not remount. */
function escXml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function wrapSvgLines(text, maxChars, maxLines) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean)
  const lines = []
  let cur = ''
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w
    if (next.length > maxChars && cur) {
      lines.push(cur)
      cur = w
      if (lines.length >= maxLines) break
    } else cur = next
  }
  if (cur && lines.length < maxLines) lines.push(cur)
  if (!lines.length) lines.push('')
  return lines
}

function ensureStoryPlate(wrap) {
  if (!wrap) return null
  if (wrap._t27StorySvg && wrap._t27StorySvg.isConnected) return wrap._t27StorySvg
  // Dedicated morph plate — NEVER hijack the triptych TV (that clipped titles
  // and destroyed shelf markup when lesson rewrote innerHTML).
  let svg = wrap.querySelector('svg.nn-dust-story[data-story-pin="1"]')
  if (!svg) {
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.classList.add('nn-dust-story', 'nn-dust')
    svg.dataset.storyPin = '1'
    svg.setAttribute('viewBox', '0 0 1600 720')
    svg.setAttribute('aria-hidden', 'true')
    svg.style.cssText =
      'position:absolute;inset:0;width:100%;height:100%;opacity:0;visibility:hidden;pointer-events:none;z-index:0;margin:0'
    wrap.appendChild(svg)
  }
  wrap._t27StorySvg = svg
  return svg
}

/** @deprecated keep name — now ensures a dedicated story plate. */
function pinStoryPlate(wrap, svg) {
  if (!wrap) return null
  // If caller passed the triptych TV, ignore it and use the dedicated plate.
  if (svg && svg.classList && svg.classList.contains('nn-tv') && !svg.dataset.storyPin) {
    if (!svg._t27Shelf) {
      svg._t27Shelf = {
        html: svg.innerHTML,
        vb: svg.getAttribute('viewBox') || '0 18 1600 612',
      }
    }
    return ensureStoryPlate(wrap)
  }
  if (svg && svg.dataset && svg.dataset.storyPin) {
    wrap._t27StorySvg = svg
    return svg
  }
  return ensureStoryPlate(wrap)
}

function paintShelfMorph(svg) {
  if (!svg || !svg._t27Shelf) return
  svg.setAttribute('viewBox', svg._t27Shelf.vb)
  svg.innerHTML = svg._t27Shelf.html
}

/** Apply interactive dust scene — sceneFromSlide({x}) from dust_lesson_interactive.t27. */
function paintLessonMorph(svg, slide, logoMarkup, liveX, chipId) {
  if (!svg) return
  const beat = (slide && (slide.beat || DECK_BEATS[slide.i])) || 'ask'
  const isRu = (document.documentElement.lang || '').toLowerCase().startsWith('ru')
  const lessonTitle = slide && slide.lessonTitle
    ? slide.lessonTitle
    : (document.querySelector('.ls-lesson-title')?.textContent || slide?.title || '')
  const x = clampTutorX(liveX != null ? liveX : (slide && slide.x != null ? slide.x : TUTOR_X_DEFAULT))
  const sceneApi = window.T27DustScene || window.T27DustFactory
  if (sceneApi && typeof sceneApi.sceneFromSlide === 'function') {
    let logoInner = ''
    if (beat === 'cta' && logoMarkup) {
      logoInner = String(logoMarkup)
        .replace(/<\?xml[^>]*>/i, '')
        .replace(/<!DOCTYPE[^>]*>/i, '')
        .replace(/<svg[^>]*>/i, '')
        .replace(/<\/svg>/i, '')
        .replace(/<style[\s\S]*?<\/style>/gi, '')
    }
    const phone = sceneApi.detectPhone ? sceneApi.detectPhone({}) : false
    const scene = sceneApi.sceneFromSlide(
      Object.assign({}, slide, { beat, lessonTitle, x, chipId: chipId || slide.chipId || '' }),
      {
        isRu,
        x,
        logoInner,
        phone,
        chipId: chipId || (svg.closest && svg.closest('.ls') && svg.closest('.ls')._t27ChipId) || '',
        nextCta: slide.nextCta || '',
      },
    )
    svg.setAttribute('viewBox', scene.viewBox)
    svg.innerHTML = scene.svg
    if (svg.closest) {
      const shell = svg.closest('.ls')
      if (shell) {
        shell._t27SpecChips = scene.chips || null
        shell._t27Board = { w: scene.boardW || 1600, h: scene.boardH || 720, phone: !!scene.phone }
        if (typeof shell._t27SyncChipHits === 'function') shell._t27SyncChipHits()
      }
    }
    return scene
  }
  if (beat === 'cta' && logoMarkup) {
    paintClipMorph(svg, logoMarkup, isRu)
    return null
  }
  svg.setAttribute('viewBox', '0 0 1600 760')
  svg.innerHTML =
    '<text x="800" y="280" text-anchor="middle" fill="#f8f8f8" font-size="48" font-family="Inter,system-ui,sans-serif">'
    + escXml(slide && slide.title || lessonTitle) + '</text>'
  return null
}

function paintSpecMorph(svg, isRu) {
  if (!svg) return
  const steps = isRu
    ? ['SOURCE', 'LEXER', 'PARSER', 'backends']
    : ['SOURCE', 'LEXER', 'PARSER', 'backends']
  const label = isRu ? 'спека онлайн' : 'spec online'
  const boxes = steps.map((s, i) => {
    const y = 280 + i * 140
    return (
      '<rect class="dm-box" x="260" y="' + y + '" width="560" height="96" rx="18"/>'
      + '<text class="dm-step" x="540" y="' + (y + 60) + '" text-anchor="middle">' + s + '</text>'
      + (i < steps.length - 1
        ? '<path class="dm-arrow" d="M540 ' + (y + 108) + ' L540 ' + (y + 128) + '"/>'
        : '')
    )
  }).join('')
  svg.setAttribute('viewBox', '0 0 1080 1080')
  svg.innerHTML =
    '<style>.dm-k{fill:#e8eef6;font:600 24px Inter,system-ui,sans-serif;letter-spacing:.14em}'
    + '.dm-step{fill:#f4f7fb;font:700 36px Inter,system-ui,sans-serif}'
    + '.dm-box{fill:none;stroke:#e8eef6;stroke-width:3}'
    + '.dm-arrow{stroke:#e8eef6;stroke-width:3;fill:none}</style>'
    + '<text class="dm-k sub" x="540" y="200" text-anchor="middle">' + escXml(label) + '</text>'
    + boxes
}

function paintClipMorph(svg, logoMarkup, isRu) {
  if (!svg) return
  const cta = isRu ? 'Открыть t27.ai' : 'Open t27.ai'
  svg.setAttribute('viewBox', '0 0 1080 1080')
  if (logoMarkup) {
    // Nested logo paths centered; strip outer svg chrome.
    const inner = String(logoMarkup)
      .replace(/<\?xml[^>]*>/i, '')
      .replace(/<!DOCTYPE[^>]*>/i, '')
      .replace(/<svg[^>]*>/i, '')
      .replace(/<\/svg>/i, '')
      .replace(/<style[\s\S]*?<\/style>/i, '')
    svg.innerHTML =
      '<style>.dm-cta{fill:#f8f8f8;font:700 42px Inter,system-ui,sans-serif}</style>'
      + '<g transform="translate(190,160) scale(0.72)" fill="#e8eef6">' + inner + '</g>'
      + '<text class="dm-cta" x="540" y="920" text-anchor="middle">' + escXml(cta) + '</text>'
    return
  }
  svg.innerHTML =
    '<style>.dm-cta{fill:#f8f8f8;font:700 48px Inter,system-ui,sans-serif}</style>'
    + '<text class="dm-cta" x="540" y="540" text-anchor="middle">t27</text>'
    + '<text class="dm-cta sub" x="540" y="620" text-anchor="middle" font-size="32">' + escXml(cta) + '</text>'
}

function currentDeckSlide(lesson) {
  if (!lesson) return { i: 0, kicker: '', title: '', body: '', beat: 'ask' }
  const slides = lesson._t27Slides || []
  const on = lesson.querySelector('.ls-deck-beat.is-on')
    || lesson.querySelector('.ls-deck-beat')
  const i = on ? Number(on.dataset.i || 0) : 0
  const s = slides[i] || {}
  return {
    i,
    kicker: s.kicker || '',
    title: s.title || '',
    body: s.body || '',
    beat: on?.dataset.beat || s.beat || DECK_BEATS[i] || 'ask',
  }
}

function dustCanvasLive(wrap) {
  const root = wrap || document.querySelector('.ls')
  return !!(root && root.querySelector('canvas[data-particles-target], canvas'))
}

function ensureDustField(wrap, svg) {
  // I1 / FORBID_REMOUNT_ON_MORPH: only first_mount when no live canvas. Never pulse.
  if (!wrap || !window.T27Dust || !window.T27Dust.mount) return
  const story = ensureStoryPlate(wrap)
  const target = story || svg
  if (!target) return
  if (dustCanvasLive(wrap)) {
    // Late-bind story plate into existing pool if TV was plated first.
    if (story && story.dataset.dust !== '1' && window.T27Dust.morphTo) {
      try { window.T27Dust.morphTo(story) } catch (_) {}
    }
    return
  }
  if (window.__plateFx) return
  delete target.dataset.dust
  target.classList.remove('nn-dust')
  try { window.T27Dust.mount(wrap) } catch (_) {}
}

/** Stable scene morph — dust_scene_transition.t27 (no pulse, serial, same-key noop). */
function kickStoryMorph(sceneKey, viewBox, html) {
  const run = () => {
    if (!window.T27Dust) return
    const wrap = document.querySelector('.ls')
    const svg = wrap && (wrap._t27StorySvg || wrap.querySelector('svg.nn-dust-story, svg.nn-tv'))
    if (wrap && svg) ensureDustField(wrap, svg)
    if (window.T27Dust.morphScene) {
      window.T27Dust.morphScene({ key: sceneKey, viewBox, html }).catch(() => {})
      return
    }
    // Fallback: rewrite plate + flush without reflowCloud pulse (I4).
    if (svg && html != null) {
      if (viewBox) svg.setAttribute('viewBox', viewBox)
      svg.innerHTML = html
    }
    if (window.T27Dust.flush) window.T27Dust.flush().catch(() => {})
  }
  requestAnimationFrame(run)
}

function armTabDustMorph(wrap, opts) {
  const { lesson, isRu, lessonTitle } = opts || {}
  wrap._t27LiveX = clampTutorX((lesson && lesson._t27LiveX) != null ? lesson._t27LiveX : TUTOR_X_DEFAULT)
  let logoCache = ''
  let logoPending = null
  const ensureLogo = () => {
    if (logoCache) return Promise.resolve(logoCache)
    if (logoPending) return logoPending
    logoPending = fetch(LOGO_MARK_HREF)
      .then((r) => (r.ok ? r.text() : ''))
      .then((t) => { logoCache = t || ''; return logoCache })
      .catch(() => { logoCache = ''; return '' })
    return logoPending
  }
  const findSvg = () =>
    wrap._t27StorySvg
    || wrap.querySelector('svg.nn-dust-story[data-story-pin="1"]')
    || wrap.querySelector('svg.nn-dust-story')
    || ensureStoryPlate(wrap)

  const sceneApi = () => window.T27DustScene || window.T27DustFactory

  const slideAt = (index) => {
    const slides = (lesson && lesson._t27Slides) || []
    const i = Math.max(0, Math.min(slides.length ? slides.length - 1 : 0, Number(index) || 0))
    return Object.assign(
      { i, beat: DECK_BEATS[i], lessonTitle: lessonTitle || '' },
      slides[i] || {},
    )
  }

  const morphKeyFor = (tag, extra) =>
    String(tag) + ':x' + fmtTutor(wrap._t27LiveX, 1) + (extra != null ? ':' + extra : '')

  const shelfSnapshot = () => {
    let tv = captureTvShelf()
    let shelf = tv && tv._t27Shelf
    if (!shelf) {
      const raw = wrap.querySelector('svg.nn-tv')
      if (raw) {
        raw._t27Shelf = {
          html: raw.innerHTML,
          vb: raw.getAttribute('viewBox') || '0 18 1600 612',
        }
        tv = raw
        shelf = raw._t27Shelf
      }
    }
    return shelf && shelf.html ? shelf : null
  }

  /** Dust-plate shelf for cover — particles gather into triptych; DOM text muted. */
  const coverDustHomesHtml = () => {
    const shelf = shelfSnapshot()
    if (!shelf) return '<g class="deck-slide" data-beat="cover" data-layout="cover"></g>'
    return stripShelfLang(retargetShelfCss(shelf.html, ''))
  }

  /** Cover = dust morph only. Never paint a crisp SVG shelf over the canvas. */
  const setCoverBeat = (on) => {
    wrap.dataset.lsBeat = on ? 'cover' : ''
    const cover = wrap.querySelector('svg.nn-cover-shelf')
    if (cover) {
      cover.style.opacity = '0'
      cover.style.visibility = 'hidden'
      cover.innerHTML = ''
    }
  }

  const applyLessonScene = (svg, slide, mark) => {
    const beat = (slide && (slide.beat || DECK_BEATS[slide.i])) || 'ask'
    if (beat === 'cover') {
      // Smoke → triptych: same dust pool gathers into shelf ink (canvas visible).
      setCoverBeat(true)
      const shelf = shelfSnapshot()
      if (!shelf) {
        setTimeout(() => {
          if (wrap.dataset.lsBeat === 'cover') applyLessonScene(svg, slide, mark)
        }, 120)
        return
      }
      kickStoryMorph(
        morphKeyFor('lesson:cover-shelf'),
        shelf.vb || '0 18 1600 612',
        coverDustHomesHtml(),
      )
      return
    }
    setCoverBeat(false)
    paintLessonMorph(svg, slide, mark || '', wrap._t27LiveX)
    wrap._t27ScrubMorphKey = ''
    kickStoryMorph(morphKeyFor('lesson:' + (slide.i | 0) + ':' + beat), svg.getAttribute('viewBox'), svg.innerHTML)
  }

  const captureTvShelf = () => {
    const tv = wrap.querySelector('svg.nn-tv:not([data-story-pin])')
    if (!tv) return null
    if (!tv._t27Shelf) {
      tv._t27Shelf = {
        html: tv.innerHTML,
        vb: tv.getAttribute('viewBox') || '0 18 1600 612',
      }
    }
    return tv
  }

  const apply = (which) => {
    const story = ensureStoryPlate(wrap)
    if (!story) return false
    ensureDustField(wrap, story)
    if (which === 'triptych') {
      const tv = captureTvShelf()
      const shelf = tv && tv._t27Shelf
      // Restore live TV for any non-dust fallthrough; morph dust from shelf snapshot.
      if (tv && shelf) paintShelfMorph(tv)
      const applyShelfPoses = (root) => {
        const poses = {
          'act-a': 'translate(4px, 88px) scale(1.36)',
          'act-b': 'translate(532px, 88px) scale(1.36)',
          'act-c': 'translate(1060px, 88px) scale(1.36)',
        }
        Object.keys(poses).forEach((c) => {
          root.querySelectorAll('.' + c).forEach((g) => {
            g.style.transform = poses[c]
          })
        })
      }
      if (shelf) {
        story.setAttribute('viewBox', shelf.vb)
        story.innerHTML = shelf.html
        const isRuLang = (document.documentElement.lang || '').toLowerCase().startsWith('ru')
        story.querySelectorAll(isRuLang ? '.lang-en' : '.lang-ru').forEach((n) => n.remove())
        applyShelfPoses(story)
        kickStoryMorph('tab:triptych', shelf.vb, story.innerHTML)
      } else if (tv) {
        story.setAttribute('viewBox', tv.getAttribute('viewBox') || '0 18 1600 612')
        story.innerHTML = tv.innerHTML
        const isRuLang = (document.documentElement.lang || '').toLowerCase().startsWith('ru')
        story.querySelectorAll(isRuLang ? '.lang-en' : '.lang-ru').forEach((n) => n.remove())
        applyShelfPoses(story)
        kickStoryMorph('tab:triptych', story.getAttribute('viewBox'), story.innerHTML)
      }
      return true
    }
    if (which === 'lesson') {
      captureTvShelf()
      const beat = (typeof wrap._t27BeatIndex === 'number')
        ? wrap._t27BeatIndex
        : currentDeckSlide(lesson).i
      wrap._t27BeatIndex = beat
      const slide = slideAt(beat)
      if ((slide.beat || DECK_BEATS[beat]) === 'cta') {
        ensureLogo().then((mark) => {
          if (wrap.dataset.lsTab !== 'lesson') return
          applyLessonScene(story, slide, mark)
        })
      } else {
        applyLessonScene(story, slide, '')
      }
      return true
    }
    if (which === 'spec') {
      // dust_ui_kit.t27 SPEC_HOLD_HOMES — play embed owns SOURCE/LEXER chrome.
      if (dustKit().SPEC_HOLD_HOMES) {
        ensureDustField(wrap, story)
        return true
      }
      paintSpecMorph(story, isRu)
      kickStoryMorph('tab:spec', story.getAttribute('viewBox'), story.innerHTML)
      return true
    }
    if (which === 'tutorial') {
      ensureLogo().then((mark) => {
        if (wrap.dataset.lsTab !== 'tutorial') return
        paintClipMorph(story, mark, isRu)
        kickStoryMorph('tab:clip', story.getAttribute('viewBox'), story.innerHTML)
      })
      return true
    }
    return true
  }

  wrap._t27MorphTab = (which) => {
    wrap.dataset.lsTab = which
    if (apply(which)) return
    const mo = new MutationObserver(() => {
      if (apply(wrap.dataset.lsTab || which)) mo.disconnect()
    })
    mo.observe(wrap, { childList: true, subtree: true })
    setTimeout(() => mo.disconnect(), 8000)
  }

  wrap._t27MorphBeat = (index, slide) => {
    if (wrap.dataset.lsTab !== 'lesson') return
    wrap._t27BeatIndex = Number(index) || 0
    const svg = findSvg()
    if (!svg) return
    pinStoryPlate(wrap, svg)
    ensureDustField(wrap, svg)
    const s = Object.assign(slideAt(wrap._t27BeatIndex), slide || {})
    const go = (mark) => applyLessonScene(svg, s, mark || '')
    if ((s.beat || DECK_BEATS[wrap._t27BeatIndex]) === 'cta') ensureLogo().then(go)
    else go('')
  }

  /** Scroll scrub: blendScenes(i0,i1,t) → same pool morph (I10 / I15). */
  wrap._t27MorphScrub = (i0, i1, t) => {
    if (wrap.dataset.lsTab !== 'lesson') return
    const svg = findSvg()
    if (!svg) return
    pinStoryPlate(wrap, svg)
    ensureDustField(wrap, svg)
    const api = sceneApi()
    const a = slideAt(i0)
    const b = slideAt(i1)
    wrap._t27BeatIndex = Math.round((Number(i0) || 0) + (Number(t) || 0) * ((Number(i1) || 0) - (Number(i0) || 0)))
    // Keep tutor chrome in sync with beat afford (drag_x / poke).
    const tutor = wrap.querySelector('.ls-tutor') || document.querySelector('.ls-tutor')
    if (tutor) {
      const afford = DECK_AFFORD[wrap._t27BeatIndex] || 'scroll'
      tutor.hidden = !(afford === 'drag_x' || afford === 'poke')
    }
    if (!api || typeof api.sceneFromSlide !== 'function') {
      applyLessonScene(svg, a, '')
      return
    }
    const run = (mark) => {
      const x = wrap._t27LiveX
      let logoInner = ''
      if (mark) {
        logoInner = String(mark)
          .replace(/<\?xml[^>]*>/i, '')
          .replace(/<!DOCTYPE[^>]*>/i, '')
          .replace(/<svg[^>]*>/i, '')
          .replace(/<\/svg>/i, '')
          .replace(/<style[\s\S]*?<\/style>/gi, '')
      }
      const phone = api.detectPhone ? api.detectPhone({}) : false
      const opts = { isRu, x, logoInner, phone, nextCta: b.nextCta || a.nextCta || '' }
      const beatA = a.beat || DECK_BEATS[i0]
      const beatB = b.beat || DECK_BEATS[i1]
      // Cover = dust shelf gather; leaving cover morphs same pool into story beats.
      if (beatA === 'cover' && beatB === 'cover') {
        setCoverBeat(true)
        const shelf = shelfSnapshot()
        kickStoryMorph(
          morphKeyFor('scrub:cover-shelf'),
          (shelf && shelf.vb) || '0 18 1600 612',
          coverDustHomesHtml(),
        )
        return
      }
      // I16/I17 from dust_scene_transition.t27 + dust_ui_kit.t27:
      // stable key, single plate; hold source homes until SCRUB_COMMIT_THRESH.
      const rawT = Math.max(0, Math.min(1, Number(t) || 0))
      const eased = typeof api.easeScroll === 'function' ? api.easeScroll(rawT) : rawT
      const commit = Math.max(0, Math.min(1, (dustKit().SCRUB_COMMIT_THRESH_CENTI || 88) / 100))
      const toDest = i0 !== i1 && eased >= commit
      const targetSlide = toDest ? b : a
      const targetBeat = toDest ? beatB : beatA
      if (targetBeat === 'cover') setCoverBeat(true)
      else if (beatA === 'cover' || beatB === 'cover') setCoverBeat(false)
      let scene
      if (targetBeat === 'cover') {
        const shelf = shelfSnapshot()
        scene = {
          viewBox: (shelf && shelf.vb) || '0 18 1600 612',
          svg: coverDustHomesHtml(),
          beat: 'cover',
          layout: 'cover',
          phone,
          boardW: phone ? 900 : 1600,
          boardH: phone ? 1600 : 720,
        }
      } else {
        scene = api.sceneFromSlide(targetSlide, opts)
      }
      const targetIdx = toDest ? i1 : i0
      const logoBit = logoInner ? ':logo' : ''
      // Stable key — NO quantized q. Same target = I7 noop (stops OT re-pair smear).
      const key = morphKeyFor('scrub:beat:' + targetIdx + ':' + targetBeat + logoBit)
      if (wrap._t27ScrubMorphKey === key) return
      wrap._t27ScrubMorphKey = key
      svg.setAttribute('viewBox', scene.viewBox)
      svg.innerHTML = scene.svg
      wrap._t27SpecChips = scene.chips || null
      wrap._t27Board = { w: scene.boardW || 1600, h: scene.boardH || 720, phone: !!scene.phone }
      if (typeof wrap._t27SyncChipHits === 'function') wrap._t27SyncChipHits()
      kickStoryMorph(key, scene.viewBox, scene.svg)
    }
    const needsLogo =
      (a.beat || DECK_BEATS[i0]) === 'cta' || (b.beat || DECK_BEATS[i1]) === 'cta'
    if (needsLogo) ensureLogo().then(run)
    else run('')
  }

  /** Live x drag: reform dust without leaving the beat. */
  wrap._t27MorphLiveX = (x) => {
    wrap._t27LiveX = clampTutorX(x)
    if (lesson) lesson._t27LiveX = wrap._t27LiveX
    if (wrap.dataset.lsTab !== 'lesson') return
    const svg = findSvg()
    if (!svg) return
    pinStoryPlate(wrap, svg)
    ensureDustField(wrap, svg)
    const i = typeof wrap._t27BeatIndex === 'number' ? wrap._t27BeatIndex : 0
    applyLessonScene(svg, slideAt(i), '')
  }

  ensureLogo()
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

/** ?tool=1: the live widget alone, for the Widget tab of the dust lesson in the HUD (widgets/dust-lesson). The deck
 *  parks the widget out of sight, so without this the learner never reaches its sliders. */
const TOOL_ONLY = /[?&]tool=1\b/.test(location.search)
const CSS_TOOL = 'html.embed.tool,html.embed.tool body{overflow:auto!important;height:auto!important}'
  + 'html.embed.tool body.t27-widget-page>main#widget{opacity:1!important;visibility:visible!important;display:block!important;position:static!important;height:auto!important;max-width:960px;margin:0 auto!important;padding:16px!important;overflow:visible!important}'
function toolOnly(host) {
  document.documentElement.classList.add('tool')
  const css = document.createElement('style')
  css.textContent = CSS_TOOL
  document.head.append(css)
  host.dataset.lessonShell = '1'
  return { lessonRoot: host, host }
}

export function installLessonShell(Wraw) {
  applySlate()
  ensureCss()
  const W = applyRu(Object.assign({}, Wraw || window.T27_WIDGET || {}))
  if (window.T27_WIDGET) Object.assign(window.T27_WIDGET, W)
  // Warm tv.svg + dust.bundle before Triptych paints (fast first shelf).
  if (usesDustTv(W) || W.SAY_TRIPTYCH_SRC) preloadDustAssets(W)

  let host = document.getElementById('widget')
  if (!host) return { lessonRoot: null, host: null }
  if (TOOL_ONLY) return toolOnly(host)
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
  // Owner 2026-12-10: ONE Урок tab. Triptych = cover beat inside lesson scroll.
  const order = ['lesson', 'spec']
  if (hasFilm) order.push('tutorial')
  const initial = 'lesson'

  const wrap = document.createElement('div')
  wrap.className = 'ls'
  wrap.dataset.lessonShell = '1'
  if (reduce) wrap.dataset.lsReduce = '1'

  const tablist = document.createElement('div')
  tablist.className = 'ls-tabs'
  tablist.setAttribute('role', 'tablist')
  tablist.setAttribute('aria-label', isRu
    ? (hasFilm ? 'Урок, спека и клип' : 'Урок и спека')
    : (hasFilm ? 'Lesson, spec and clip' : 'Lesson and spec'))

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

  const tLesson = mkTab('lesson', labLesson, true)
  const tSpec = mkTab('spec', labSpec, false)
  const tFilm = hasFilm ? mkTab('tutorial', labTutorial, false) : null

  // Hidden host for TV shelf snapshot — not a tab; cover is lesson beat 0.
  const trip = hasTrip ? document.createElement('div') : null
  if (trip) {
    trip.className = 'ls-panel ls-triptych ls-triptych--cover-host'
    trip.id = 'ls-panel-triptych'
    trip.setAttribute('aria-hidden', 'true')
    trip.hidden = true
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
  const lessonHead = document.createElement('header')
  lessonHead.className = 'ls-lesson-head ls-lesson-head--title'
  // Human title only — never raw widget id / folder slug (owner 2026-12-10).
  // Centered glass/cosmos title — no marquee runline (owner 2026-12-10 urgent).
  const lessonTitle = String(
    W.SAY_LESSON_TITLE || W.SAY_ASK || W.TITLE || W.HOOK || (isRu ? 'урок' : 'lesson'),
  ).trim().replace(/\s+/g, ' ')
  const lessonFile = W.SAY_PLAY_SPEC ? String(W.SAY_PLAY_SPEC).split('/').pop() : ''
  lessonHead.title = [lessonCaption, lessonTitle, lessonFile].filter(Boolean).join(' · ')
  const headKicker = document.createElement('span')
  headKicker.className = 'ls-lesson-kicker'
  headKicker.textContent = isRu ? 'Урок' : 'Lesson'
  const headTitle = document.createElement('h1')
  headTitle.className = 'ls-lesson-title'
  headTitle.textContent = lessonTitle
  lessonHead.append(headKicker, headTitle)

  // TutorChrome letter font pick (owner 2026-12-18): host UI bar -- font select +
  // weight/size/spacing ranges that rebake the plate letters. Law: TUTOR_FONT_CONTROL
  // (dust_ui_kit.t27) + K_GLYPH_FONT_STACKS (dust_theme_factory.t27 -> contract).
  // The pick persists per reader (localStorage) and never touches slide copy.
  let fontControl = null
  if (DUST_KIT.TUTOR_FONT_CONTROL) {
    fontControl = document.createElement('div')
    fontControl.className = 'ls-font-control'
    fontControl.dataset.t27FontControl = '1'
    const stored = (() => {
      try { return JSON.parse(window.localStorage.getItem('t27-letter-style') || 'null') } catch (_) { return null }
    })() || {}
    const names = DUST_KIT.K_GLYPH_FONT_NAMES || ['Outfit', 'JBM', 'Inter', 'DM Sans', 'Roboto', 'Source Code Pro']
    const stacks = DUST_KIT.K_GLYPH_FONT_STACKS || [DUST_KIT.K_DUST_FONT_FAMILY || 'Inter, system-ui, sans-serif']
    const fontLabel = document.createElement('label')
    fontLabel.textContent = isRu ? 'шрифт' : 'font'
    const fontSelect = document.createElement('select')
    names.forEach((name, i) => {
      const o = document.createElement('option')
      o.value = stacks[i] || stacks[0]
      o.textContent = name
      fontSelect.append(o)
    })
    const current = stored.fontFamily || DUST_KIT.K_DUST_FONT_FAMILY || stacks[0]
    const pickIndex = Math.max(0, stacks.findIndex((st) => st === current))
    fontSelect.selectedIndex = pickIndex
    fontLabel.append(fontSelect)
    const mkRange = (key, label, min, max, step, fmt, toStyle) => {
      const lab = document.createElement('label')
      lab.textContent = label
      const r = document.createElement('input')
      r.type = 'range'
      r.min = String(min); r.max = String(max); r.step = String(step)
      const out = document.createElement('span')
      out.className = 'ls-font-value'
      const apply = (v) => {
        const style = toStyle(v)
        out.textContent = fmt(v)
        window.T27Dust && window.T27Dust.setLetterStyle && window.T27Dust.setLetterStyle({ [key]: style })
      }
      const dv = key === 'fontWeight' ? 700 : key === 'fontScale' ? 100 : 3
      r.value = String(dv)
      r.addEventListener('input', () => apply(Number(r.value)))
      lab.append(r, out)
      fontControl.append(lab)
      return r
    }
    fontControl.append(fontLabel)
    fontSelect.addEventListener('change', () => {
      window.T27Dust && window.T27Dust.setLetterStyle && window.T27Dust.setLetterStyle({ fontFamily: fontSelect.value })
    })
    // weight 300..800, size scale 0.6..1.4, letterSpacing -0.02em..0.18em
    mkRange('fontWeight', isRu ? 'вес' : 'weight', 300, 800, 100, (v) => String(v), (v) => String(v))
    mkRange('fontScale', isRu ? 'размер' : 'size', 60, 140, 5, (v) => v + '%', (v) => String(v / 100))
    mkRange('letterSpacing', isRu ? 'шаг' : 'spacing', -2, 18, 1, (v) => (v / 100).toFixed(2) + 'em', (v) => (v / 100) + 'em')
    const restoreValues = () => {
      const st = (window.T27Dust && window.T27Dust.getLetterStyle && window.T27Dust.getLetterStyle()) || {}
      const rows = fontControl.querySelectorAll('label')
      const setRow = (label, value, text) => {
        const r = label.querySelector('input'); const o = label.querySelector('.ls-font-value')
        if (r) r.value = String(value); if (o) o.textContent = text
      }
      if (rows[1]) setRow(rows[1], st.fontWeight || 700, String(st.fontWeight || 700))
      if (rows[2]) setRow(rows[2], Math.round((st.fontScale || 1) * 100), Math.round((st.fontScale || 1) * 100) + '%')
      if (rows[3]) setRow(rows[3], Math.round(parseFloat(st.letterSpacing || '0') * 100), (parseFloat(st.letterSpacing || '0')).toFixed(2) + 'em')
    }
    if (window.T27Dust && window.T27Dust.getLetterStyle) restoreValues()
    else window.setTimeout(restoreValues, 1200)
  }
  const lessonCard = document.createElement('div')
  lessonCard.className = 'ls-lesson-card t27-widget-main'
  lessonCard.id = 'widget'
  lessonCard.dataset.lessonShell = '1'
  while (host.firstChild) lessonCard.appendChild(host.firstChild)
  lesson.append(lessonHead, lessonCard)
  if (fontControl) lessonHead.after(fontControl)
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
    frame.style.background = 'transparent'
    frame.style.colorScheme = 'dark'
    frame.setAttribute('allowtransparency', 'true')
    frame.title = caption + (playPath ? ' · ' + playPath.split('/').pop() : '')
    frame.loading = 'eager'
    frame.setAttribute('allow', 'clipboard-write')
    frame.addEventListener('load', () => {
      frame.dataset.lsReady = '1'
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
    video.controls = false
    video.playsInline = true
    video.setAttribute('playsinline', '')
    video.preload = 'metadata'
    video.setAttribute('aria-label', labTutorial)
    const chrome = document.createElement('div')
    chrome.className = 'ls-tutorial-chrome'
    chrome.setAttribute('role', 'group')
    chrome.setAttribute('aria-label', isRu ? 'Управление клипом' : 'Clip controls')
    const playBtn = document.createElement('button')
    playBtn.type = 'button'
    playBtn.className = 'ls-tutorial-play'
    playBtn.setAttribute('aria-label', isRu ? 'Пауза' : 'Pause')
    playBtn.textContent = '❚❚'
    const timeEl = document.createElement('span')
    timeEl.className = 'ls-tutorial-time'
    timeEl.textContent = '0:00 / 0:00'
    const progress = document.createElement('div')
    progress.className = 'ls-tutorial-progress'
    progress.setAttribute('role', 'slider')
    progress.setAttribute('aria-label', isRu ? 'Прогресс' : 'Progress')
    progress.tabIndex = 0
    const track = document.createElement('i')
    track.className = 'ls-tutorial-track'
    const fill = document.createElement('i')
    fill.className = 'ls-tutorial-fill'
    progress.append(track, fill)
    chrome.append(playBtn, timeEl, progress)
    stage.append(video, chrome)
    const fmt = (s) => {
      const n = Math.max(0, Math.floor(s || 0))
      return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
    }
    const paintChrome = () => {
      const d = video.duration
      const t = video.currentTime || 0
      const ok = Number.isFinite(d) && d > 0
      timeEl.textContent = fmt(t) + ' / ' + (ok ? fmt(d) : '0:00')
      fill.style.width = (ok ? Math.min(100, (t / d) * 100) : 0) + '%'
      const paused = video.paused || video.ended
      playBtn.textContent = paused ? '▶' : '❚❚'
      playBtn.setAttribute('aria-label', paused ? (isRu ? 'Смотреть' : 'Play') : (isRu ? 'Пауза' : 'Pause'))
    }
    playBtn.addEventListener('click', () => {
      if (video.paused || video.ended) {
        const p = video.play()
        if (p && p.catch) p.catch(() => {})
      } else video.pause()
      paintChrome()
    })
    const seekFromEvent = (ev) => {
      const d = video.duration
      if (!Number.isFinite(d) || d <= 0) return
      const r = progress.getBoundingClientRect()
      const x = Math.min(1, Math.max(0, (ev.clientX - r.left) / Math.max(r.width, 1)))
      try { video.currentTime = x * d } catch (_) {}
      paintChrome()
    }
    progress.addEventListener('pointerdown', (ev) => {
      progress.setPointerCapture(ev.pointerId)
      seekFromEvent(ev)
    })
    progress.addEventListener('pointermove', (ev) => {
      if (ev.buttons) seekFromEvent(ev)
    })
    video.addEventListener('timeupdate', paintChrome)
    video.addEventListener('loadedmetadata', paintChrome)
    video.addEventListener('play', paintChrome)
    video.addEventListener('pause', paintChrome)
    video.addEventListener('ended', paintChrome)
    paintChrome()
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
    id === 'lesson' ? tLesson : id === 'spec' ? tSpec : tFilm
  )

  // ECSM snap — tab + beat (lesson_shell.ecsm.t27). Not ad-hoc flags.
  wrap._t27Ecsm = { state: 0, beat: 0 }

  function applyTabUi(which) {
    for (const id of order) {
      const on = id === which
      const btn = tabBtn(id)
      if (btn) {
        btn.setAttribute('aria-selected', String(on))
        btn.tabIndex = on ? 0 : -1
      }
    }
    // Cover host stays hidden — TV is snapshot-only; dust paints the shelf.
    if (trip) trip.hidden = true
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
    } else pauseTutorial()
    if (which === 'spec') {
      mountPlay()
      const frame = body.querySelector('iframe.ls-play')
      if (frame && frame.dataset.lsReady === '1') kickSpecPlay(frame)
    }
    if (which === 'lesson') {
      if (hasTrip) ensureTriptych()
      lesson.querySelectorAll('.nn-ask').forEach(kineticTitle)
      if (lesson._t27LessonBegin) lesson._t27LessonBegin()
      replayTitle(lesson)
    }
    if (typeof wrap._t27MorphTab === 'function') wrap._t27MorphTab(which)
    postOwnerLipsync(which)
  }

  function select(which) {
    const ecsm = window.T27LessonShellEcsm
    if (!ecsm) {
      applyTabUi(which)
      return
    }
    const ev = ecsm.tabEvent(which)
    const { snap, action, tab } = ecsm.step(wrap._t27Ecsm, ev)
    wrap._t27Ecsm = snap
    wrap.dataset.lsEcsm = String(snap.state)
    if (action === ecsm.ACT.NONE && tab === which) {
      /* same tab re-entry still refreshes chrome */
    }
    applyTabUi(tab || which)
  }

  /** Beat progress — legal only in Lesson (ECSM EV_BEAT). */
  wrap._t27EcsmBeat = (beatIdx) => {
    const ecsm = window.T27LessonShellEcsm
    if (!ecsm) {
      wrap._t27BeatIndex = beatIdx
      return
    }
    const { snap, action } = ecsm.step(wrap._t27Ecsm, ecsm.EV.BEAT, { beat: beatIdx })
    wrap._t27Ecsm = snap
    if (action === ecsm.ACT.SET_BEAT) wrap._t27BeatIndex = snap.beat
  }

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

  // First paint: logo boot until dust cover ready; kill Spec/Clip FOUC.
  const releaseBoot = armBootGate(wrap)
  wrap._t27ReleaseBoot = releaseBoot
  // First paint: Урок with triptych cover as scroll beat 0 (owner 2026-12-10).
  armLessonDeck(lesson, W)
  armShareFrame(lesson, lessonCard, W)
  armTabDustMorph(wrap, { lesson, isRu, lessonTitle })
  ensureLessonEcsm().then(() => select(initial))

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


