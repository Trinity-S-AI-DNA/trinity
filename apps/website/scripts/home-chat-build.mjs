#!/usr/bin/env node
// home-chat-build.mjs -- the main page of the site: public/widgets/t27-chat/ from vendor/t27-chat (dist/home) and from
// what the site itself says. It writes
//   facts.LANG.json   every lesson, article chapter and result the agent may quote, each with its place in the HUD
//   plates.json       the drawings of the lessons, by course/lesson
//   deck.html         the player of a presentation: the lessons' own page with the deck read from the link
// and copies index.html and home.js of the module as they are.
// Run:  node scripts/home-chat-build.mjs [--check]     CHAT=/path/to/t27-chat overrides vendor/t27-chat
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { REPO_ROOT } from './agents-from-specs.mjs'

const SITE = join(REPO_ROOT, 'apps/website'), CHAT = resolve(process.env.CHAT ?? join(SITE, 'vendor/t27-chat')), OUT = join(SITE, 'public/widgets/t27-chat')
const fail = (why) => { console.error(`home-chat-build: ${why}`); process.exit(1) }
const read = (p) => readFileSync(join(SITE, 'public/widgets', p), 'utf8')
const dataOf = (page) => { const m = page.match(/<script>window\.T27_LESSONS=(\{.*\})<\/script>/) ?? fail('a player holds no lessons'); return [m[0], JSON.parse(m[1])] }
const player = read('dust-lesson/index.html'), [slot, L] = dataOf(player), [, A] = dataOf(read('dust-about/index.html')), [, R] = dataOf(read('dust-read/index.html'))

// ---- the drawings; each page draws the lessons' own, so a chapter's drawing is found by its strokes
const plates = Object.fromEntries(L.courses.flatMap((c) => c.ids.map((id, i) => [`${c.id}/${id}`, c.plates[i]])))
for (const [i, id] of A.courses[0].ids.entries()) plates[`trinity/${id}`] = A.courses[0].plates[i]
const MARK = L.mark.match(/ d="([^"]{40})/)[1]
const byStroke = new Map(Object.entries(plates).map(([k, p]) => [p[0], k]))

// ---- the facts. A few chapters get words a reader would use and the text does not.
const EXTRA = {
  ru: { about: 't27 trinity проект что такое', weak: 'слабые стороны ограничения недостатки риски проекта', strong: 'сильные стороны достижения преимущества результаты проекта' }, // cyrillic-ok
  en: { about: 't27 trinity project what is', weak: 'weak sides limits drawbacks risks of the project', strong: 'strong sides achievements advantages results of the project' },
}
const factsOf = (lang) => {
  const rows = (D, kind) => D.courses.flatMap((c) => c.ids.map((id, i) => {
    const p = byStroke.get(c.plates[i][0]) ?? fail(`${c.id}/${id} wears an unknown drawing`), weak = c.id === 'proof' && /withdrawn|device|primitive|entries|estimat/.test(id) || id === 'not-yet'
    const x = kind === 'about' ? EXTRA[lang].about : c.id === 'proof' || weak ? (weak ? EXTRA[lang].weak : EXTRA[lang].strong) : c.name[lang]
    return { id, view: c.id, kind: kind ?? (c.id.startsWith('a-') ? 'article' : 'result'), t: c.title[lang][i], g: c.goal[lang][i], i: c.text[lang][i], ...(kind !== 'lesson' && c.task[lang][i] && kind !== 'about' ? { o: c.task[lang][i] } : {}), ...(x ? { x } : {}), p: c.plates[i][0].includes(MARK) ? '' : p }
  }))
  return [...rows(A, 'about'), ...rows(R), ...rows(L, 'lesson')]
}

// ---- the player of a deck
let page = player
const swap = (from, to) => { if (page.split(from).length !== 2) fail(`the player changed: ${page.split(from).length - 1} x ${from.slice(0, 80)}`); page = page.replace(from, () => to) }
const D = { ...L, courses: [], site: { widgets: [''], spec: '', tab: '', tool: '' }, deck: { ...L.deck, PER_COURSE: 1000, PER_MODULE: 1000 } }
page = page.replace(slot, () => `<script>window.T27_LESSONS=${JSON.stringify(D).replaceAll('<', '\\u003c')}</script>`)
page = page.replaceAll('url("fonts/', 'url("../dust-lesson/fonts/')
swap('Made by lessons/build.mjs: do not edit.', 'Made by scripts/home-chat-build.mjs from the lesson player: do not edit.')
swap('<title>T27 lessons in star particles</title>', '<title>Presentation from star particles · T27</title><meta property="og:title" content="A presentation from star particles"><meta property="og:description" content="Made on t27.ai by the agent of the T27 UI Kit."><meta property="og:image" content="https://t27.ai/og-image.png">')
swap('content="324 lessons of t27.ai, each one drawn by the same field of particles."', 'content="A presentation made on t27.ai: every slide is drawn by the same field of particles."')
swap('</style>\n</head>', `#stage header{display:none!important}.embed #stage{padding-top:var(--space-5)}.framed #act,.framed #dots{display:none!important}.framed #stage{padding:0!important}@media(max-width:480px){.embed #act{justify-content:space-between;left:var(--space-3);right:var(--space-3)}.embed #act .k-row{display:flex}}
#pages{display:none}@media print{html,body{background:#000!important;-webkit-print-color-adjust:exact;print-color-adjust:exact;height:auto!important;overflow:visible!important}#hub{display:none!important}#pages{display:block}#pages svg{display:block;background:#000;break-after:page;break-inside:avoid}#pages svg:last-child{break-after:auto}}
</style>
</head>`)
swap("const D = window.T27_LESSONS, K = D.deck,", `const read_ = async () => {
  const code = location.hash.slice(1).split('~')[0], raw = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (x) => x.charCodeAt(0))
  const [lang, , rows] = JSON.parse(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text())
  const all = await (await fetch('plates.json')).json(), text = (x) => String(x).slice(0, 400)
  if (!Array.isArray(rows) || !rows.length || rows.length > 40) throw new Error('not a deck')
  return { lang: lang === 'ru' ? 'ru' : 'en', rows: rows.map(([h, t, p]) => ({ h: text(h), t: text(t), plate: drawn_(p) || (Object.hasOwn(all, p) ? all[p] : drawn_('~M48 54Q36 44 36 30A24 24 0 0 1 84 30Q84 44 72 54Z|M50 62h20M54 70h12|M60 54V38M52 32l8 6l8-6')) })) }
}
const deck_ = await read_().catch(() => null)
if (!deck_) { document.body.innerHTML = '<p style="font:500 20px/1.5 Outfit,system-ui,sans-serif;color:#ececec;text-align:center;margin:42vh 24px">' + 'The link is not complete. Ask for it again.' + '</p>'; throw new Error('no deck in the link') }
const D = window.T27_LESSONS, K = D.deck,`)
swap("const store = {", `{ const one = (x) => ({ en: [x], ru: [x] }), r = deck_.rows; D.courses = [{ id: 'deck', ids: ['deck'], name: { en: r[0].t, ru: r[0].t }, title: one(r[0].t), goal: one(''), text: one(''), task: one(''), parts: one(''), specs: [''], plates: [r[0].plate] }] }
const store = {`)
swap("inside = Boolean(site) && new URLSearchParams(location.search).get('embed') === '1'", 'inside = true')
swap("  const [course, lesson, tongue, at] = location.hash.slice(1).split('/')", "  const [course, lesson, tongue, at] = ['deck', 'deck', deck_.lang, location.hash.split('~')[1]]")
swap("try { history.replaceState(null, '', '#' + [D.courses[c].id, D.courses[c].ids[n], lang, ...(i ? [i + 1] : [])].join('/')) } catch (e) { /* a sandbox may refuse */ }", "if (parent !== window) parent.postMessage({ type: 't27-deck:at', i }, '*'); $('#prev').disabled = !i; $('#next').disabled = i === slides.length - 1")
const outline = page.slice(page.indexOf('function outline() {'), page.indexOf('let unit = 1'))
swap(outline, "const outline = () => deck_.rows.map((x, i) => [i ? 'slide' : 'cover', x.t, x])\n")
swap('return slides.map(([kind, text]) => {', 'return middle(slides.map(([kind, text, row]) => {')
swap("pose: { scale: small.k / cover.k, from: cover.from, to: small.from } }\n  })\n}", "pose: { scale: small.k / cover.k, from: cover.from, to: small.from } }\n  }))\n}")
swap("const kick = line(t().kick[kind],", "const kick = line(row.h,")
swap("if (kind === 'spec') {", "if (kind === 'slide') { const s = head(row.plate); return { viewBox, figure: s.figure, letters: s.names + letters } }\n    if (kind === 'spec') {")
swap('const by = (step) => go(law.lesson_by(c * K.PER_COURSE + n, step))', 'const by = (step) => glide(Math.min(slides.length - 1, Math.max(0, Math.round(where()) + step)))')
swap("read(); look(K.EV_ANOTHER_LESSON)\n", `if (parent !== window) document.documentElement.classList.add('framed')
addEventListener('message', (e) => { if (e.source === parent && e.data && e.data.type === 't27-deck:go') glide(Math.min(slides.length - 1, Math.max(0, Number(e.data.i) || 0))) })
read(); look(K.EV_ANOTHER_LESSON)
`)
swap("addEventListener('hashchange', () => { read(); label(); go(c * K.PER_COURSE + n, slide) })", "addEventListener('hashchange', () => location.reload())")
// a short first half stays with its word: no line ends in "AI-"
swap('(?<=[/_-])(?=.)', '(?<=[/_]|[A-Za-zА-Яа-яЁё]{4}-)(?=.)') // cyrillic-ok
// ?size=WxH: the frame is laid out for that size and drawn in exactly so many pixels. ?film takes a video or pictures.
swap("const dpr = () => Math.min(devicePixelRatio || 1, L.DPR_MAX)", "const exact = window.T27_FILM, dpr = () => exact ? exact[0] / Math.max(1, canvas.clientWidth) : Math.min(devicePixelRatio || 1, L.DPR_MAX)")
swap("const wide = Math.max(1, Math.round(canvas.clientWidth * dpr())), high =", "const wide = exact ? exact[0] : Math.max(1, Math.round(canvas.clientWidth * dpr())), high = exact ? exact[1] :")
swap("  const handle = {\n", `  const handle = {
    film(on) { handle.hold = on; if (on) w.set_knob(L.SLOT_REDUCED, 0) },
    frame(ms, show) { w.step(ms, 0, 0, 0); if (show) view.paint() },
`)
swap("    raf = requestAnimationFrame(tick)\n    if (!started", "    raf = requestAnimationFrame(tick)\n    if (handle.hold) { last = 0; return }\n    if (!started")
swap("<script>\n// SPDX-License-Identifier: Apache-2.0\n// Made by host/build.mjs", "<script>{ const q = new URLSearchParams(location.search), m = /^(\\d{3,4})x(\\d{3,4})$/.exec(q.get('size') || ''); window.T27_SIZE = m ? [Number(m[1]), Number(m[2])] : null; if (q.has('film')) window.T27_FILM = window.T27_SIZE }</script>\n<script>\n// SPDX-License-Identifier: Apache-2.0\n// Made by host/build.mjs")
swap("// ---- the side of the page\n", `${readFileSync(join(SITE, 'scripts/home-deck-film.js'), 'utf8')}
// ---- the side of the page
`)
// A page of the PDF is laid out for its own size, whatever window it is printed from.
swap("window.__lessonsReady = true", `const pages = () => {
  const [pw, ph] = window.T27_SIZE || [1920, 1080], q = 720 / Math.min(pw, ph), pages_ = { left: 0, top: 0, right: pw * q, bottom: ph * q, width: pw * q, height: ph * q }
  let box = $('#pages'); if (!box) { box = document.createElement('div'); box.id = 'pages'; document.body.append(box) }
  const seen = plate.getAttribute('viewBox'), u = unit; plate.getBoundingClientRect = () => pages_
  const list = build(); delete plate.getBoundingClientRect; plate.setAttribute('viewBox', seen); unit = u
  box.innerHTML = '<style>@page{size:' + pw + 'px ' + ph + 'px;margin:0}#pages svg{width:' + pw + 'px;height:' + ph + 'px}</style>' + list.map((s) => '<svg class="dk-svg" xmlns="http://www.w3.org/2000/svg" viewBox="' + s.viewBox + '" preserveAspectRatio="xMidYMid meet">' + (s.figure || '') + s.letters + '</svg>').join('')
}
addEventListener('beforeprint', pages)
const asked = new URLSearchParams(location.search)
if (asked.has('print')) { pages(); setTimeout(() => print(), 400) }
if (asked.has('film') && parent !== window) {
  const post = (x) => parent.postMessage({ type: 't27-deck:film', ...x }, location.origin === 'null' ? '*' : location.origin)
  film(asked.get('film'), window.T27_SIZE || [1920, 1080], (p) => post({ p })).then((files) => post({ files }), (x) => post({ error: String(x.message || x) }))
}
window.__lessonsReady = true`)

// No logo on a slide (owner 2026-12-26): the one drawing that is the mark of the project stays out.
for (const [k, x] of Object.entries(plates)) if (x[0].includes(MARK)) delete plates[k]
const files = new Map([['deck.html', page], ['plates.json', JSON.stringify(plates)], ...['ru', 'en'].map((l) => [`facts.${l}.json`, JSON.stringify(factsOf(l))])])
for (const f of ['index.html', 'home.js']) { const p = join(CHAT, 'dist/home', f); files.set(f, existsSync(p) ? readFileSync(p, 'utf8') : fail(`${p} is missing; run npm run build:home in t27-chat`)) }
const stale = [...files].filter(([f, t]) => !existsSync(join(OUT, f)) || readFileSync(join(OUT, f), 'utf8') !== t).map(([f]) => f)
if (process.argv.includes('--check')) { if (stale.length) fail(`stale: ${stale.join(', ')}`); console.log('up to date') }
else { mkdirSync(OUT, { recursive: true }); for (const f of stale) writeFileSync(join(OUT, f), files.get(f)); console.log(`home-chat-build: ${[...files].map(([f, t]) => `${f} ${(t.length / 1024).toFixed(0)} KB`).join(', ')}`) }
