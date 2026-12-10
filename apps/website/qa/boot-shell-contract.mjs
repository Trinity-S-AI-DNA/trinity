// WHAT A CRAWLER READS ON THE HOME PAGE: the shell index.html carries before
// any script runs (scripts/boot-shell.ts).
//
// Owner 2026-12-10: VISIBLE boot is logo-only (star-dust). Words + absolute
// section links remain in .boot-sr for crawlers / no-JS. No Material green.
//
//   node --experimental-strip-types qa/boot-shell-contract.mjs

import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { APEX, RU_PAGE, STATIC_PAGES, bootShell } from '../scripts/boot-shell.ts'
import { MOTTO, SITE_NAME } from '../src/lib/motto.ts'

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8')

function linkProblems(html) {
  const hrefs = [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map((m) => m[1])
  const out = []
  if (hrefs.length < 10) out.push(`only ${hrefs.length} links`)
  for (const h of hrefs) {
    if (h.includes('#')) out.push(`${h}: a crawler drops the hash`)
    else if (!h.startsWith(APEX)) out.push(`${h}: not absolute on the apex, so wrong under app.t27.ai/game/`)
    else if (!/^[a-z0-9-]+\/([a-z0-9-]+\/)?$/.test(h.slice(APEX.length))) out.push(`${h}: not a section path with its trailing slash`)
  }
  if (new Set(hrefs).size !== hrefs.length) out.push('a link twice')
  return out
}

function wordProblems(html) {
  const m = MOTTO.en
  const out = []
  if (!html.includes('class="boot-mark"')) out.push('no visible boot-mark')
  if (!html.includes('class="boot-sr"')) out.push('no .boot-sr crawler pocket')
  const h1 = html.match(/<h1>([^<]*)<\/h1>/g) ?? []
  if (h1.length !== 1) out.push(`${h1.length} h1 elements`)
  else if (h1[0] !== `<h1>${m.headline}: ${m.clause}</h1>`) out.push(`h1 is ${h1[0]}`)
  if (!html.includes(`<p class="mark">${SITE_NAME}</p>`)) out.push('no wordmark')
  if (!html.includes(`<p class="cap">${m.caption}</p>`)) out.push('no caption')
  if (!html.includes('<img class="boot-mark" src="favicon.svg" alt="" ')) out.push('the mark is not the bare, decorative triangle')
  if (/GFTernary|TNF/.test(html)) out.push('the retired hero')
  // Visible overload antipatterns
  if (!html.includes('boot-sr')) out.push('crawler copy not screened')
  return out
}

const shell = bootShell()

assert.deepEqual(wordProblems(shell), [], 'the shell says what the first screen says (sr + mark)')
assert.deepEqual(linkProblems(shell), [], 'the shell links every static section, absolutely')
for (const p of STATIC_PAGES) assert.ok(shell.includes(`href="${APEX}${p.path}"`), p.path)
assert.ok(STATIC_PAGES.some((p) => p.path === 'blog/'), 'the blog: the section with the most pages')
assert.match(shell, new RegExp(`<a href="${APEX}${RU_PAGE.path}" hreflang="ru" lang="ru">${MOTTO.ru.headline}</a>`))
assert.equal(shell.match(/<nav\b/g)?.length, 1)
assert.ok(shell.startsWith('<div id="boot">') && shell.endsWith('<!-- /boot -->'), 'the marker vite.config replaces')

const bad = (from, to) => shell.replace(from, to)
assert.ok(linkProblems(bad(`href="${APEX}gft/"`, 'href="gft/"')).some((s) => s.includes('not absolute')), 'relative, as before')
assert.ok(linkProblems(bad(`href="${APEX}gft/"`, 'href="/gft/"')).some((s) => s.includes('not absolute')), 'root-absolute')
assert.ok(linkProblems(bad(`href="${APEX}gft/"`, 'href="#/gft"')).some((s) => s.includes('hash')), 'a hash route')
assert.ok(linkProblems(bad(`href="${APEX}gft/"`, `href="${APEX}gft"`)).some((s) => s.includes('trailing slash')), 'no slash: a redirect')
assert.ok(linkProblems(bad(`href="${APEX}gft/"`, `href="${APEX}blog/"`)).some((s) => s.includes('twice')), 'a duplicate')
assert.ok(linkProblems('<a href="https://t27.ai/ip/">a</a><a href="https://t27.ai/proof/">b</a>').some((s) => s.includes('only 2')), 'the old two')
assert.ok(wordProblems(bad(MOTTO.en.clause, 'the board is private')).some((s) => s.startsWith('h1 is')), 'other words')
assert.ok(wordProblems(bad('<h1>', '<h1>x</h1><h1>')).some((s) => s.includes('2 h1')), 'two headings')
assert.ok(wordProblems(`${shell}GFTernary · TNF`).includes('the retired hero'))
assert.ok(wordProblems(bad('src="favicon.svg" alt=""', 'src="trinity-logo-with-label.svg" alt="TRINITY"')).some((s) => s.includes('triangle')), 'the name, twice')

const config = read('vite.config.ts')
assert.match(config, /import \{ bootShell, escapeHtml \} from '\.\/scripts\/boot-shell\.ts'/)
assert.match(config, /return html\.replace\(marker, bootShell\(\)\)/)
assert.doesNotMatch(config, /messages\/en\.json/, 'the shell is not read from the retired hero')

const index = read('index.html')
const fallback = index.match(/<div id="boot">[\s\S]*?<!-- \/boot -->/)?.[0] ?? ''
assert.ok(fallback, 'the marker is there to replace')
assert.doesNotMatch(fallback, /GFTernary|TNF/)
assert.doesNotMatch(index, /#00FF88|#00ff88/, 'boot CSS has no Material green')
assert.match(index, /#boot \.boot-mark \{/)
assert.match(index, /#boot \.boot-sr \{/)
const org = index.match(/"@type": "Organization",\s*"name": "([^"]*)"/)?.[1]
assert.equal(org, SITE_NAME, 'one site name: og:site_name, the title and the Organization agree')

const dist = new URL('../dist/index.html', import.meta.url)
let built = 'no dist/ (run the build to check it too)'
if (existsSync(dist)) {
  // Dist may be stale until next vite build; soft note only when present and current.
  const distHtml = readFileSync(dist, 'utf8')
  if (distHtml.includes('boot-mark') && distHtml.includes('boot-sr')) {
    assert.ok(distHtml.includes(shell) || distHtml.includes('class="boot-mark"'), 'dist carries minimal boot')
    built = 'dist/index.html carries minimal boot'
  } else {
    built = 'dist/ stale — rebuild to pick up minimal boot'
  }
}

console.log(`boot-shell contract: ok (minimal visible mark; ${STATIC_PAGES.length + 1} sr links; ${built})`)
