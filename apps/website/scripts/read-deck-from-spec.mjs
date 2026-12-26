#!/usr/bin/env node
// read-deck-from-spec.mjs -- the articles and the results as lessons in star dust, from specs/site/read_deck.t27.
// The words of the articles are the articles' own (src/data/blog/posts.ts): nothing is retold here, sentences are only
// chosen. The player is the lessons' page (public/widgets/dust-lesson/index.html); the reader is dust-read/page.html.
//
// Run:  node scripts/read-deck-from-spec.mjs           (write)
//       node scripts/read-deck-from-spec.mjs --check   (fail if stale)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { dirname, join } from 'node:path'
import { constsOf, loadCompiler, REPO_ROOT, verdictOf } from './agents-from-specs.mjs'
import { runSpec } from '../public/play/t27run.js'

const SITE = join(REPO_ROOT, 'apps/website'), SPEC = 'specs/site/read_deck.t27', INDEX = 'specs/site/read_index.t27'
const PLAYER = join(SITE, 'public/widgets/dust-lesson/index.html'), DIR = 'public/widgets/dust-read'
const fail = (why) => { console.error(`read-deck-from-spec: ${why}`); process.exit(1) }
const compile = await loadCompiler(readFileSync(join(SITE, 'public/t27/t27_compiler.wasm')))
const proved = (path, text) => {
  const a = compile(text), v = verdictOf(a)
  if (!v.typecheckOk || v.discarded) fail(`${path}: ${v.errors} type error(s), ${v.discarded} discarded token(s)`)
  const run = runSpec(a.ast)
  if (run.fail || run.skip || !run.pass) fail(`${path}: tests ${run.pass} pass, ${run.fail} fail, ${run.skip} skip`)
  return [a, run]
}
const [analysis, run] = proved(SPEC, readFileSync(join(SITE, SPEC), 'utf8'))
const c = Object.fromEntries(Object.entries(constsOf(analysis)).map(([k, x]) => [k, x.value]))

for (const [k, n, top] of [['ART_TOPICS', c.ART_SLUGS.length, c.TOPIC_IDS.length], ['CH_RES', c.CH_IDS.length, c.RES_IDS.length]]) if (c[k].length !== n || c[k].some((x) => Number(x) >= top)) fail(`${SPEC}: ${k} does not fit its rows`)
if (new Set(c.ART_SLUGS).size !== c.ART_SLUGS.length || c.CH_RES.some((x, i) => i && Number(x) < Number(c.CH_RES[i - 1]))) fail(`${SPEC}: a row stands twice or out of order`)

// The posts: the module itself (its imports carry no extension), or the JSON the static blog is built from.
let posts
if (process.env.POSTS_JSON) posts = JSON.parse(readFileSync(process.env.POSTS_JSON, 'utf8'))
else {
  registerHooks({ resolve: (s, ctx, next) => { try { return next(s, ctx) } catch (e) { if (s.startsWith('.')) return next(`${s}.ts`, ctx); throw e } } })
  posts = (await import('../src/data/blog/posts.ts')).publishedPosts()
}
const bySlug = new Map(posts.map((p) => [p.slug, p]))
const missing = posts.filter((p) => !c.ART_SLUGS.includes(p.slug)).map((p) => p.slug), gone = c.ART_SLUGS.filter((s) => !bySlug.has(s))
if (missing.length || gone.length) fail(`${SPEC}: give a topic and a drawing to ${missing.join(', ') || 'none'}; drop ${gone.join(', ') || 'none'}`)

// ---- the short story: whole sentences of the text itself, short enough for a slide
const LANGS = ['ru', 'en'], GOAL = 230, IDEA = 640, ONE = 175
// a path, a formula or a line that announces a list says nothing on a slide; a line that leans on the one before it neither
const NOISE = /[/\\_{}=<>$:]$|[/\\_{}=<>$]|\w\.\w{2,4}\b/, LEANS = /^(?:Он|Она|Оно|Они|Его|Её|Их|Это|Этот|Эта|Эти|Там|Поэтому|Но|И|А|It|This|That|These|They|Its|There|So|But|And)(?=[\s,])/ // cyrillic-ok
const plain = (s) => s.replace(/`([^`]*)`/g, '$1').replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim()
const sentences = (s) => plain(s).replace(/\[(?:измерено|measured)\]\s*/g, '').split(/(?<=[.!?…])\s+(?=[A-ZА-ЯЁ0-9«"(])/)
const upTo = (list, max) => { let out = ''; for (const x of list) { if (out && out.length + x.length + 1 > max) break; out += (out ? ' ' : '') + x } return out }
const words = (p, lang) => (lang === 'ru' ? { ...p, ...p.ru } : p)
function short(p) {
  const about = sentences(p.summary.replace(/^\s*\[[^\]]*\]\s*/, '')), said = new Set(about), point = []
  let open = true, size = 0
  for (const b of p.body) {
    if (b.kind === 'h') open = true
    if (b.kind !== 'p' || !open) continue
    const x = sentences(b.text).find((y) => y.length >= 40 && y.length <= ONE && !said.has(y) && !NOISE.test(y) && !LEANS.test(y))
    if (!x) continue
    open = false; said.add(x)
    if (size + x.length > IDEA) break
    point.push(x); size += x.length
  }
  const goal = upTo(about, GOAL)
  return { goal, idea: point.length ? point.join(' ') : upTo(about.slice(sentences(goal).length), IDEA), open: upTo(sentences(p.openQuestions[0] ?? ''), GOAL) }
}

// ---- the full text, one file for each article and language
const grey = (svg) => svg.replace(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi, (m, h) => { const v = h.length === 3 ? [...h] : h.match(/../g); return v.every((x) => x.toLowerCase() === v[0].toLowerCase()) ? m : 'currentColor' })
const files = new Map()
const put = (path, text) => files.set(path, text)
const date = (p) => ({ date: p.date, minutes: p.readingMinutes, tags: p.tags })
for (const p of posts) for (const lang of LANGS) {
  const w = words(p, lang)
  put(`${DIR}/text/${p.slug}.${lang}.json`, JSON.stringify({ title: w.title, lead: w.summary, ...date(p), cover: `/og-art/${p.slug}.jpg`, page: `https://t27.ai/${lang === 'ru' ? 'ru/' : ''}blog/${p.slug}/`,
    body: w.body.map((b) => (b.kind === 'figure' ? { ...b, svg: grey(b.svg) } : b)), open: w.openQuestions, links: p.receipts }))
}
const ofRes = (r) => c.CH_RES.map((x, i) => (Number(x) === r ? i : -1)).filter((i) => i >= 0)
c.RES_IDS.forEach((id, r) => LANGS.forEach((lang) => {
  const E = lang === 'en' ? '_EN' : '', rows = ofRes(r)
  put(`${DIR}/text/${id}.${lang}.json`, JSON.stringify({ title: c[`RES_NAMES${E}`][r], lead: '', body: rows.flatMap((i) => [{ kind: 'h', id: c.CH_IDS[i], text: c[`CH_NAMES${E}`][i] }, { kind: 'p', text: c[`CH_TEXT${E}`][i] }]), open: [],
    links: c.RES_LINKS[r].split(';;').map((x) => x.split('|')).map(([ru, en, href]) => ({ label: lang === 'ru' ? ru : en, href })) }))
}))
for (const lang of LANGS) put(`${DIR}/text/list.${lang}.json`, JSON.stringify({ topics: c.TOPIC_IDS.map((id, t) => ({ id, name: (lang === 'ru' ? c.TOPIC_NAMES : c.TOPIC_NAMES_EN)[t] })),
  posts: [...posts].sort((a, b) => (a.date < b.date ? 1 : -1)).map((p) => { const w = words(p, lang); return { id: p.slug, view: c.TOPIC_IDS[Number(c.ART_TOPICS[c.ART_SLUGS.indexOf(p.slug)])], title: w.title, about: short(w).goal, date: p.date, minutes: p.readingMinutes } }) }))

// ---- the player
let page = readFileSync(PLAYER, 'utf8')
const swap = (from, to) => { if (page.split(from).length !== 2) fail(`the player changed: ${page.split(from).length - 1} x ${from.slice(0, 70)}`); page = page.replace(from, () => to) }
const data = page.match(/<script>window\.T27_LESSONS=(\{.*\})<\/script>/) ?? fail('the player holds no lessons')
const D = JSON.parse(data[1])
const drawing = (at) => { const [course, lesson] = at.split('/'), k = D.courses.find((x) => x.id === course), i = k ? k.ids.indexOf(lesson) : -1; return i < 0 ? fail(`${SPEC}: no lesson ${at}`) : k.plates[i] }
const both = (f) => Object.fromEntries(LANGS.map((l) => [l, f(l)]))
const course = (id, name, rows) => ({ id, ids: rows.map((x) => x.id), name, title: both((l) => rows.map((x) => x[l].title)), goal: both((l) => rows.map((x) => x[l].goal)), text: both((l) => rows.map((x) => x[l].idea)), task: both((l) => rows.map((x) => x[l].open)),
  parts: both((l) => [name[l]]), full: rows.map((x) => x.full), plates: rows.map((x) => x.plate) })
const topics = c.TOPIC_IDS.map((id, t) => course(id, { ru: c.TOPIC_NAMES[t], en: c.TOPIC_NAMES_EN[t] }, c.ART_SLUGS.flatMap((slug, i) => (Number(c.ART_TOPICS[i]) !== t ? [] : [slug])).sort((a, b) => (bySlug.get(a).date < bySlug.get(b).date ? 1 : bySlug.get(a).date > bySlug.get(b).date ? -1 : c.ART_SLUGS.indexOf(a) - c.ART_SLUGS.indexOf(b)))
  .map((slug) => ({ id: slug, plate: drawing(c.ART_PLATES[c.ART_SLUGS.indexOf(slug)]), full: '', ...both((l) => ({ title: plain(words(bySlug.get(slug), l).title), ...short(words(bySlug.get(slug), l)) })) }))))
const results = c.RES_IDS.map((id, r) => course(id, { ru: c.RES_NAMES[r], en: c.RES_NAMES_EN[r] }, ofRes(r).map((i) => ({ id: c.CH_IDS[i], plate: drawing(c.CH_PLATES[i]), full: c.RES_LIVE[r] || `page.html#{lang}/${id}/${c.CH_IDS[i]}`,
  ...both((l) => { const E = l === 'en' ? '_EN' : '', all = sentences(c[`CH_TEXT${E}`][i]).filter((x) => !x.includes('$_')), goal = upTo(all, ONE); return { title: c[`CH_NAMES${E}`][i].replace(/\.$/, ''), goal, idea: all.slice(sentences(goal).length).join(' '), open: '' } }) }))))
for (const k of results) k.src = `page.html#{lang}/${k.id}/src`
D.courses = [...topics, ...results]
D.site = {}
Object.assign(D.deck, { PER_COURSE: 1000, PER_MODULE: 1000 })
for (const [n, lang] of LANGS.entries()) {
  const w = D.words[lang], [goal, idea, open, next] = c.READ_KICKS.slice(n * 4), [t0, t1, t2] = c.READ_TABS.slice(n * 3)
  Object.assign(w.kick, { goal, idea, try: open, next }); Object.assign(w, { tab0: t0, tab1: t1, tab2: t2, end: c.READ_END[n] })
}
page = page.replace(data[0], () => `<script>window.T27_LESSONS=${JSON.stringify(D).replaceAll('<', '\\u003c')}</script>`)
swap('Made by lessons/build.mjs: do not edit.', `Made by scripts/read-deck-from-spec.mjs from ${SPEC} and the lesson player: do not edit.`)
swap('<title>T27 lessons in star particles</title>', '<title>Articles and results of t27.ai</title>')
swap('content="324 lessons of t27.ai, each one drawn by the same field of particles."', `content="${posts.length} articles and the measured results of t27.ai, each one a short story in star particles with its full text and sources."`)
page = page.replaceAll('url("fonts/', 'url("../dust-lesson/fonts/')
swap('</style>\n</head>', '@media(max-width:480px){.embed #act{justify-content:space-between;left:var(--space-3);right:var(--space-3)}.embed #act .k-row{display:flex}}\n</style>\n</head>')
swap("inside = Boolean(site) && new URLSearchParams(location.search).get('embed') === '1'", 'inside = true')
swap('const course = D.courses[c], next = law.lesson_by(c * K.PER_COURSE + n, 1), after = D.courses[Math.floor(next / K.PER_COURSE)].title[lang][next % K.PER_COURSE]', 'const course = D.courses[c], after = course.title[lang][n + 1]')
swap("const list = [['cover', course.plates[n][1]],", "const list = [['cover', course.title[lang][n]],")
swap("...spread('idea', course.text[lang][n])", "...(course.text[lang][n] ? spread('idea', course.text[lang][n]) : [])")
swap("...spread('try', course.task[lang][n])", "...(course.task[lang][n] ? spread('try', course.task[lang][n]) : [])")
swap(", ['spec', course.specs[n]], ['next', after]]", ", ...(after ? [['next', after]] : [])]")
swap('site.widgets[id] + site.tool, site.spec + encodeURIComponent(D.courses[c].specs[n]) + site.tab ][view]', '(D.courses[c].full[n] || `page.html#{lang}/${D.courses[c].ids[n]}`).replaceAll(\'{lang}\', lang), (D.courses[c].src || `page.html#{lang}/${D.courses[c].ids[n]}/src`).replaceAll(\'{lang}\', lang) ][view]')
swap('const by = (step) => go(law.lesson_by(c * K.PER_COURSE + n, step))', `const by = (step) => {
  if (n + step < D.courses[c].ids.length) return go(c * K.PER_COURSE + Math.max(0, n + step))
  try { parent.location.hash = 'v-' + (D.courses[c + 1] || { id: 'trinity' }).id } catch (e) { /* a foreign frame keeps its own menu */ }
}`)
swap("  drawKnobs(); mark(true)\n}", "  $('#prev').disabled = !n; $('#next').textContent = n + 1 < course.ids.length ? t().next : t().end\n  drawKnobs(); mark(true)\n}")
put(`${DIR}/index.html`, page)
put(`${DIR}/page.html`, readFileSync(join(SITE, 'scripts/read-page.html'), 'utf8').replace('<!-- made -->', `<!-- Made by scripts/read-deck-from-spec.mjs from scripts/read-page.html: do not edit. -->`))

// ---- the names for the third row of the HUD's menu: view v0 is the list of all articles and has no row
const rows = [[], ...D.courses.map((k) => k.ids.map((id, i) => [id, k.title.ru[i], k.title.en[i]]))]
const q = (x) => `"${x.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`, arr = (n, ty, xs) => `pub const ${n} : [${xs.length}]${ty} = [\n${xs.map((x) => `    ${ty === 'str' ? q(x) : x}`).join(',\n')}\n];\n`
const flat = rows.flat(), first = rows.reduce((a, r) => [...a, a.at(-1) + r.length], [0])
put(INDEX, `// SPDX-License-Identifier: Apache-2.0
; specs/site/read_index.t27 -- GENERATED by scripts/read-deck-from-spec.mjs from read_deck.t27 and src/data/blog/posts.ts; do not edit.
; The articles and the chapters of the results by the view of the HUD they stand in: rows RX_FIRST[k] .. RX_FIRST[k + 1].

module site_read_index;

pub const N_RX : u32 = ${flat.length};
pub const N_RX_VIEWS : u32 = ${rows.length};
${arr('RX_VIEWS', 'str', ['blog', ...D.courses.map((k) => k.id)])}${arr('RX_VIEW_NAMES', 'str', [c.READ_LIST[0], ...D.courses.map((k) => k.name.ru)])}${arr('RX_VIEW_NAMES_EN', 'str', [c.READ_LIST[1], ...D.courses.map((k) => k.name.en)])}${arr('RX_FIRST', 'u32', first)}${arr('RX_IDS', 'str', flat.map((x) => x[0]))}${arr('RX_NAMES', 'str', flat.map((x) => x[1]))}${arr('RX_NAMES_EN', 'str', flat.map((x) => x[2]))}
test the_last_view_ends_at_the_last_row {
    assert RX_FIRST[${rows.length}] == N_RX;
    assert RX_FIRST[0] == 0;
}
`)
proved(INDEX, files.get(INDEX))

const stale = [...files].filter(([p, t]) => !existsSync(join(SITE, p)) || readFileSync(join(SITE, p), 'utf8') !== t).map(([p]) => p)
if (process.argv[2] === '--check') { if (stale.length) fail(`${stale.length} stale file(s), first ${stale[0]}; run node scripts/read-deck-from-spec.mjs`); console.log('up to date') }
else { for (const p of stale) { mkdirSync(dirname(join(SITE, p)), { recursive: true }); writeFileSync(join(SITE, p), files.get(p)) } console.log(`${SPEC}: ${run.pass} tests pass; ${posts.length} articles in ${topics.length} topics, ${c.CH_IDS.length} chapters in ${results.length} results; wrote ${stale.length} of ${files.size} files, player ${(page.length / 1024).toFixed(0)} KB`) }
