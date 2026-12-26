#!/usr/bin/env node
// about-deck-from-spec.mjs -- "What Trinity is" as a lesson in star dust, from specs/site/about_deck.t27.
// The player is the lessons' own page (public/widgets/dust-lesson/index.html): its engine, its styles and its scroll stay
// as they are; only the data and the few lines below that count 324 lessons change. Run it again when the player changes.
//
// Run:  node scripts/about-deck-from-spec.mjs           (write)
//       node scripts/about-deck-from-spec.mjs --check   (fail if stale)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { constsOf, loadCompiler, REPO_ROOT, verdictOf } from './agents-from-specs.mjs'
import { runSpec } from '../public/play/t27run.js'

const SITE = join(REPO_ROOT, 'apps/website'), SPEC = 'specs/site/about_deck.t27'
const PLAYER = join(SITE, 'public/widgets/dust-lesson/index.html'), OUT = join(SITE, 'public/widgets/dust-about/index.html')
const fail = (why) => { console.error(`about-deck-from-spec: ${why}`); process.exit(1) }

const analysis = (await loadCompiler(readFileSync(join(SITE, 'public/t27/t27_compiler.wasm'))))(readFileSync(join(SITE, SPEC), 'utf8'))
const v = verdictOf(analysis)
if (!v.typecheckOk || v.discarded) fail(`${SPEC}: ${v.errors} type error(s), ${v.discarded} discarded token(s)`)
const run = runSpec(analysis.ast)
if (run.fail || run.skip || !run.pass) fail(`${SPEC}: tests ${run.pass} pass, ${run.fail} fail, ${run.skip} skip`)
const c = Object.fromEntries(Object.entries(constsOf(analysis)).map(([k, x]) => [k, x.value]))
const N = Number(c.DECK_COUNT)
for (const [k, x] of Object.entries(c)) if (Array.isArray(x) && /_(IDS|NAMES|GOAL|IDEA|TRY|GREY|WHITE|BOX)(_EN)?$/.test(k)) {
  if (x.length !== N) fail(`${k} has ${x.length} rows, not ${N}`)
}
// The rules of the spec's own header: a thought is short and holds no formula, path or hash.
for (const k of ['GOAL', 'IDEA', 'TRY']) for (const x of [...c['DECK_' + k], ...c['DECK_' + k + '_EN']]) {
  if (x.length > 150) fail(`a thought of ${x.length} letters is too long: ${x}`)
  if (/[=^_⌈⌉₀-₉[\]]|\/|\b[0-9a-f]{7,}\b/.test(x)) fail(`a formula, a path or a hash: ${x}`)
}

let page = readFileSync(PLAYER, 'utf8')
const swap = (from, to) => { if (page.split(from).length !== 2) fail(`the player changed: ${page.split(from).length - 1} x ${from.slice(0, 70)}`); page = page.replace(from, () => to) }
const data = page.match(/<script>window\.T27_LESSONS=(\{.*\})<\/script>/) ?? fail('the player holds no lessons')
const D = JSON.parse(data[1])

const pen = (tone, d) => (d ? `<g fill="none" stroke="var(--${tone})" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></g>` : '')
const plate = (i) => (c.DECK_BOX[i] === 'mark' ? [D.mark, '', [0, 0, D.deck.MARK_BOX, D.deck.MARK_BOX], []]
  : [pen('dust', c.DECK_GREY[i]) + pen('accent', c.DECK_WHITE[i]), '', c.DECK_BOX[i].split(' ').map(Number),
    c.DECK_IDS[i] === 'one-spec' ? c.DECK_TARGETS.map((text, k) => ({ text, x: 1190, y: 100 + k * 120, size: 60, room: 400, inside: true })) : []])
const both = (k) => ({ en: c[`DECK_${k}_EN`], ru: c[`DECK_${k}`] })
D.courses = [{ id: 'trinity', ids: c.DECK_IDS, name: { en: c.DECK_NAMES_EN[0], ru: c.DECK_NAMES[0] }, title: both('NAMES'), goal: both('GOAL'), text: both('IDEA'), task: both('TRY'),
  parts: { en: c.DECK_NAMES_EN, ru: c.DECK_NAMES }, specs: c.DECK_IDS.map(() => ''), plates: c.DECK_IDS.map((_, i) => plate(i)) }]
D.site = { ...D.site, widgets: [] }
for (const [lang, kicks, end] of [['ru', c.DECK_KICKS, c.DECK_END[0]], ['en', c.DECK_KICKS_EN, c.DECK_END[1]]]) {
  Object.assign(D.words[lang].kick, { goal: kicks[0], idea: kicks[1], try: kicks[2], next: kicks[3] }); D.words[lang].end = end
}
page = page.replace(data[0], () => `<script>window.T27_LESSONS=${JSON.stringify(D).replaceAll('<', '\\u003c')}</script>`)

swap('Made by lessons/build.mjs: do not edit.', `Made by scripts/about-deck-from-spec.mjs from ${SPEC} and the lesson player: do not edit.`)
swap('<title>T27 lessons in star particles</title>', `<title>${c.DECK_NAMES_EN[0]}</title>`)
swap('content="324 lessons of t27.ai, each one drawn by the same field of particles."', `content="${c.DECK_GOAL_EN[0]}"`)
page = page.replaceAll('url("fonts/', 'url("../dust-lesson/fonts/')
swap('</style>\n</head>', '.embed #views{display:none}@media(max-width:480px){.embed #act{justify-content:space-between;left:var(--space-3);right:var(--space-3)}.embed #act .k-row{display:flex}}\n</style>\n</head>')
// always inside the HUD's dress; the chapters go round their own count, and the last one leads to the courses
swap("inside = Boolean(site) && new URLSearchParams(location.search).get('embed') === '1'", 'inside = true')
swap('const course = D.courses[c], next = law.lesson_by(c * K.PER_COURSE + n, 1), after = D.courses[Math.floor(next / K.PER_COURSE)].title[lang][next % K.PER_COURSE]', 'const course = D.courses[c], after = course.title[lang][n + 1]')
swap("const list = [['cover', course.plates[n][1]],", "const list = [['cover', course.title[lang][n]],")
swap(", ['spec', course.specs[n]], ['next', after]]", ", ...(after ? [['next', after]] : [])]")
swap('const by = (step) => go(law.lesson_by(c * K.PER_COURSE + n, step))', `const by = (step) => {
  if (n + step < D.courses[0].ids.length) return go(Math.max(0, n + step))
  try { parent.location.hash = 'v-t27-basics' } catch (e) { /* a foreign frame keeps its own menu */ }
}`)
swap("  drawKnobs(); mark(true)\n}", "  $('#prev').disabled = !n; $('#next').textContent = n + 1 < course.ids.length ? t().next : t().end\n  drawKnobs(); mark(true)\n}")

if (process.argv[2] === '--check') {
  let now = ''
  try { now = readFileSync(OUT, 'utf8') } catch { /* missing is stale */ }
  if (now !== page) fail('public/widgets/dust-about/index.html is stale; run node scripts/about-deck-from-spec.mjs')
  console.log('up to date')
} else { mkdirSync(dirname(OUT), { recursive: true }); writeFileSync(OUT, page); console.log(`${SPEC}: ${run.pass} tests pass; wrote dust-about, ${(page.length / 1024).toFixed(0)} KB, ${N} chapters`) }
