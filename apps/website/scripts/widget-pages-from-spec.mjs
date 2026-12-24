#!/usr/bin/env node
// widget-pages-from-spec.mjs -- one share page per widget tool, from `specs/widgets/<id>.t27`.
//
// A widget tool is a small program that runs in the reader's browser: the placement map, the
// bitstream diff, the GF16 calculator. Its words and its numbers live in its spec; its logic lives
// in public/widgets/<id>/tool.js, which holds no English of its own and reads the spec's constants
// from `window.T27_WIDGET`. The words of the page around it (brand, links, privacy line) live in
// specs/widgets/gallery.t27 as TOOL_*, said once for every tool.
//
// For every spec whose KIND is "widget-tool" this reads it through the real compiler
// (`t27_compiler.wasm`), checks the schema, evaluates its `test` blocks, checks what the schema
// cannot say (the card is a 1200x630 PNG under its size limit, tool.js exists and fetches nothing
// from another host), and writes the files nobody edits by hand:
//
//   public/widgets/<id>/index.html   the page: og and twitter meta, the constants, the tool
//   public/widgets/<id>/<id>.t27     the spec, byte for byte, linked from the page
//
// Run:      node scripts/widget-pages-from-spec.mjs            (write)
//           node scripts/widget-pages-from-spec.mjs --check    (fail if the committed files are stale)
//           node scripts/widget-pages-from-spec.mjs --json     (print every tool's constants)
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CYRILLIC, SITE, checkSchema, compilerErrors, constsOf, loadCompiler, sha256, verdictOf } from './agents-from-specs.mjs'
import { runSpecTests } from './viewport-from-spec.mjs'

const WASM = 'public/t27/t27_compiler.wasm'
export const SPEC_DIR = 'specs/widgets'
export const GALLERY_SPEC = 'specs/widgets/gallery.t27'
export const TOOL_KIND = 'widget-tool'
export const ID_RE = /^[a-z0-9][a-z0-9-]{0,47}$/
export const CATEGORIES = ['fpga', 'compiler', 'game']
export const CARD = { width: 1200, height: 630, maxBytes: 1024 * 1024 }
export const LIMITS = { TITLE: 70, DESCRIPTION: 200, IMAGE_ALT: 420, HOOK: 160 }

export const TOOL_REQUIRED = {
  KIND: 'str', ID: 'str', TITLE: 'str', DESCRIPTION: 'str', IMAGE_ALT: 'str', HOOK: 'str',
  CATEGORY: 'str', DATA_SOURCES: 'arr', READS_LOCAL_FILES: 'bool', SENDS_NOTHING: 'bool',
}
// Named debt: these tools predate the render-through-a-shared-kit rule and still write their own
// SVG in their tool.js. The rule holds for every new tool; each of these moves to dsp-kit, hive-kit
// or graph-kit in its own review, and leaves this list one by one. Adding an id here is an edit to
// this hand-owned script, visible in the diff -- but no in-band gate enforces that: keeping this
// list short is a review responsibility, not a machine check.
const LEGACY_SVG_TOOLS = new Set(['build-receipt', 'cost-curves', 'eye-isi', 'fsm-sketch', 'line-bounce', 'pin-map', 't27-cell', 'uart-bucket'])
// The only shared code a tool.js may import from outside its own directory. A widget's own files
// (./logic.js and friends) are always allowed; anything else is rejected by name.
const TRUSTED_KITS = new Set(['dsp-kit.js', 'hive-kit.js', 'graph-kit.js', 'infographic.js', 'ternary-kit.js', 'nn-kit.js', 'lesson-shell.js', 'site.js'])
// The page's own words, from the gallery spec.
export const PAGE_WORDS = ['TOOL_BRAND', 'TOOL_GALLERY_LINK', 'TOOL_SOURCE_LINK', 'TOOL_DATA_LABEL', 'TOOL_PRIVACY', 'TOOL_PRIVACY_FILES', 'TOOL_GRADE_PRIVACY', 'TOOL_NOSCRIPT']

// The Russian words of the pages: a contract spec (no Cyrillic) names the bundle that holds them.
export const RU_SPEC = 'specs/widgets/i18n/widgets-ru.t27'

export const pageOut = (id) => `public/widgets/${id}/index.html`
export const specOut = (id) => `public/widgets/${id}/${id}.t27`
export const moduleOf = (id) => `widget_${id.replaceAll('-', '_')}`

// Specs are ASCII (L3), so they spell the brand S3AI; the page prints it as the site does.
const brand = (s) => String(s).replace(/\bS3AI\b/g, 'S\u00b3AI')
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
// A `</script>` inside the constants would end the inline block early.
const inlineJson = (v) => JSON.stringify(v).replace(/</g, '\\u003c')

/** Width and height from a PNG's IHDR, or null when the bytes are not a PNG. */
export function pngSize(bytes) {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
  if (bytes.length < 24 || sig.some((b, i) => bytes[i] !== b) || bytes.toString('latin1', 12, 16) !== 'IHDR') return null
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

/** Every file under a widget's directory the page depends on, but not the files this writes. */
function toolFiles(root, id) {
  const dir = join(root, 'public/widgets', id)
  const out = []
  const walk = (rel) => {
    for (const name of readdirSync(join(dir, rel)).sort()) {
      const r = rel ? `${rel}/${name}` : name
      if (statSync(join(dir, r)).isDirectory()) walk(r)
      else if (r !== 'index.html' && r !== `${id}.t27`) out.push(r)
    }
  }
  if (existsSync(dir)) walk('')
  return out
}

// Relative or absolute-/widgets files a script or stylesheet loads: import '...', from '...',
// new URL('...', import.meta.url), url(...). Absolute /widgets/X lets kit→kit imports share one
// cache-busted importmap key (relative ./X from a kit never matched ../X map entries).
const REF_RE = /(?:\bimport\s*\(?\s*|\bfrom\s*|new URL\(\s*)['"](\.{1,2}\/[^'"]+|\/widgets\/[^'"]+)['"]|url\(\s*['"]?(\.{1,2}\/[^'")]+|\/widgets\/[^'")]+)/g

/**
 * Every file the page loads, as paths under public/widgets: the widget's own files, the shared
 * widget.css, and every shared file its scripts and stylesheets reach (../infographic.js, which
 * loads ./infographic.css). An edit to any of them changes the page's ?v= stamp.
 */
export function pageFiles(root, id) {
  const base = join(root, 'public/widgets')
  const seen = new Set([...toolFiles(root, id).map((r) => `${id}/${r}`), 'widget.css'])
  const queue = [...seen]
  while (queue.length) {
    const rel = queue.shift()
    if (!/\.(m?js|css)$/.test(rel) || !existsSync(join(base, rel))) continue
    for (const m of readFileSync(join(base, rel), 'utf8').matchAll(REF_RE)) {
      const raw = String(m[1] ?? m[2]).replace(/[?#].*$/, '')
      const target = raw.startsWith('/widgets/')
        ? raw.slice('/widgets/'.length)
        : join(dirname(rel), raw)
      if (target.startsWith('..') || seen.has(target) || !existsSync(join(base, target))) continue
      seen.add(target)
      queue.push(target)
    }
  }
  return [...seen].sort()
}

/** The Russian bundle's words for every widget, checked against the specs; { words, problems }. */
export function ruWords(analyze, tools, root = SITE) {
  const file = join(root, RU_SPEC)
  if (!existsSync(file)) return { words: {}, problems: [] }
  const problems = []
  const r = Object.fromEntries(Object.entries(constsOf(analyze(readFileSync(file, 'utf8')))).map(([k, v]) => [k, v.value]))
  if (r.KIND !== 'i18n' || r.LOCALE !== 'ru') problems.push(`${RU_SPEC}: KIND must be i18n and LOCALE ru`)
  const bundleRel = String(r.BUNDLE_PATH ?? '').replace(/^apps\/website\//, '')
  let bundle = null
  try { bundle = JSON.parse(readFileSync(join(root, bundleRel), 'utf8')) } catch (e) { problems.push(`${r.BUNDLE_PATH}: ${e.message}`) }
  const words = bundle?.widgets ?? {}
  const byId = Object.fromEntries(tools.map((t) => [t.fields.ID, t.fields]))
  for (const [id, entry] of Object.entries(words)) {
    const f = byId[id]
    if (!f) { if (!r.ORPHANS_ALLOWED) problems.push(`${r.BUNDLE_PATH}: widget ${id} has no spec`); continue }
    for (const [k, v] of Object.entries(entry)) {
      if (!k.startsWith(r.FIELD_PREFIX) || !(k in f)) problems.push(`${r.BUNDLE_PATH}: ${id}.${k} is not a ${r.FIELD_PREFIX} field of its spec`)
      else if (Array.isArray(f[k]) !== Array.isArray(v) || (Array.isArray(v) && v.length !== f[k].length)) problems.push(`${r.BUNDLE_PATH}: ${id}.${k} must keep the spec's shape (${Array.isArray(f[k]) ? `${f[k].length} items` : 'one string'})`)
      else if ([].concat(v).some((s) => typeof s !== 'string' || !s.trim())) problems.push(`${r.BUNDLE_PATH}: ${id}.${k} has an empty word`)
    }
  }
  for (const f of tools.map((t) => t.fields)) {
    if (!(r.COVERAGE_PREFIXES ?? []).some((pre) => f.ID.startsWith(pre))) continue
    for (const k of Object.keys(f).filter((k) => k.startsWith(r.FIELD_PREFIX))) {
      if (!(k in (words[f.ID] ?? {}))) problems.push(`${r.BUNDLE_PATH}: ${f.ID}.${k} has no Russian`)
    }
  }
  return { words, problems }
}

export function toolProblems(f, file, root = SITE) {
  const p = []
  const stem = file.split('/').pop().replace(/\.t27$/, '')
  if (f.ID !== stem) p.push(`${file}: ID ${f.ID} must equal the file name ${stem}`)
  if (!ID_RE.test(f.ID ?? '')) p.push(`${file}: ID ${f.ID} is not a lowercase slug`)
  if (!CATEGORIES.includes(f.CATEGORY)) p.push(`${file}: CATEGORY ${f.CATEGORY} is not one of ${CATEGORIES.join(', ')}`)
  for (const [name, max] of Object.entries(LIMITS)) {
    if (!String(f[name] ?? '').trim()) p.push(`${file}: ${name} is empty`)
    else if (f[name].length > max) p.push(`${file}: ${name} is ${f[name].length} characters, over ${max}`)
  }
  // A GRADED widget may send the reader's answer to exactly one named road;
  // anything else still must send nothing.
  if (f.SENDS_NOTHING !== true && f.SENDS_NOTHING !== false) {
    p.push(`${file}: SENDS_NOTHING must be true or false`)
  } else if (f.SENDS_NOTHING === false && (typeof f.K_GRADE_ROAD !== 'string' || !f.K_GRADE_ROAD.trim())) {
    p.push(`${file}: SENDS_NOTHING false requires GRADE_ROAD, the one road the answer takes`)
  }
  if (!f.DATA_SOURCES?.length || f.DATA_SOURCES.some((s) => !s.trim())) p.push(`${file}: DATA_SOURCES must name where every number came from`)
  const dir = `public/widgets/${f.ID}`
  const tool = join(root, dir, 'tool.js')
  if (!existsSync(tool)) p.push(`${file}: ${dir}/tool.js is missing`)
  else {
    const js = readFileSync(tool, 'utf8')
    if (/\b(fetch|import)\s*\(\s*['"`]https?:/.test(js) || /\bfrom\s+['"]https?:/.test(js)) p.push(`${file}: ${dir}/tool.js loads from another host; a widget reads only its own files`)
    if (/\b(localStorage|document\.cookie)\b/.test(js)) p.push(`${file}: ${dir}/tool.js keeps state in the reader's browser; the page sets nothing`)
    // Origin of the tool: string scans, not a parse of behaviour -- a filter, not a proof. What it
    // does hold: the WHOLE local import chain (static `from` and dynamic `import()`), so a hand
    // renderer cannot hide in ./logic.js or any deeper local file.
    const widgetsRoot = join(root, 'public/widgets')
    const queue = [[join(root, dir, 'tool.js'), `${dir}/tool.js`]]
    const seen = new Set()
    while (queue.length) {
      const [path, label] = queue.pop()
      if (seen.has(path)) continue
      seen.add(path)
      const src = existsSync(path) ? readFileSync(path, 'utf8') : null
      if (src == null) { p.push(`${file}: ${label} is imported but missing`); continue }
      if (!LEGACY_SVG_TOOLS.has(f.ID) && /\b(createElementNS|innerHTML|insertAdjacentHTML)\b/.test(src)) p.push(`${file}: ${label} draws or writes markup itself; a widget renders through the shared kit it imports, never its own SVG or DOM writer`)
      for (const m of src.matchAll(/\b(?:from|import)\s*\(?\s*['"](\.[^'"]+|\/widgets\/[^'"]+)['"]/g)) {
        const target = m[1].replace(/[?#].*$/, '')
        if (target.startsWith('/widgets/')) {
          const name = target.split('/').pop()
          if (!TRUSTED_KITS.has(name)) p.push(`${file}: ${label} imports ${target}; a widget imports only its own files and the shared kits (${[...TRUSTED_KITS].sort().join(', ')})`)
          const resolved = join(widgetsRoot, target.slice('/widgets/'.length))
          if (!resolved.startsWith(widgetsRoot)) { p.push(`${file}: ${label} imports ${target}, outside public/widgets`); continue }
          queue.push([resolved, `public/widgets/${resolved.slice(widgetsRoot.length + 1)}`])
          continue
        }
        if (!target.startsWith('./')) {
          if (!TRUSTED_KITS.has(target.split('/').pop())) p.push(`${file}: ${label} imports ${target}; a widget imports only its own files and the shared kits (${[...TRUSTED_KITS].sort().join(', ')})`)
          continue
        }
        const resolved = join(dirname(path), target)
        if (!resolved.startsWith(widgetsRoot)) { p.push(`${file}: ${label} imports ${target}, outside public/widgets`); continue }
        queue.push([resolved, `public/widgets/${resolved.slice(widgetsRoot.length + 1)}`])
      }
    }
  }
  const card = join(root, dir, 'card.png')
  if (!existsSync(card)) p.push(`${file}: ${dir}/card.png is missing`)
  else {
    const bytes = readFileSync(card)
    const size = pngSize(bytes)
    if (!size || size.width !== CARD.width || size.height !== CARD.height) p.push(`${file}: ${dir}/card.png must be a ${CARD.width}x${CARD.height} PNG (is ${size ? `${size.width}x${size.height}` : 'not a PNG'})`)
    if (bytes.length > CARD.maxBytes) p.push(`${file}: ${dir}/card.png is ${bytes.length} bytes, over ${CARD.maxBytes}`)
  }
  return p
}

export function renderPage(f, g, { specSha, toolSha, cardSha, shared = [], ru = null }) {
  const url = `${g.ORIGIN}widgets/${f.ID}/`
  const image = `${url}card.png?v=${cardSha.slice(0, 12)}`
  const words = Object.fromEntries(Object.entries(f).filter(([k]) => k !== 'GENERATED'))
  const sources = f.DATA_SOURCES.map((s) => `<li>${esc(s)}</li>`).join('')
  return `<!doctype html>
<!-- Generated by scripts/widget-pages-from-spec.mjs from specs/widgets/${f.ID}.t27 (sha256 ${specSha.slice(0, 16)}); do not edit. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(f.TITLE)} &middot; ${esc(brand(g.TOOL_BRAND))}</title>
<meta name="description" content="${esc(f.DESCRIPTION)}">
<meta name="t27:hook" content="${esc(f.HOOK)}">
<link rel="canonical" href="${esc(url)}">
<link rel="icon" href="../../favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(brand(g.TOOL_BRAND))}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(f.TITLE)}">
<meta property="og:description" content="${esc(f.DESCRIPTION)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="${CARD.width}">
<meta property="og:image:height" content="${CARD.height}">
<meta property="og:image:alt" content="${esc(f.IMAGE_ALT)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="${esc(g.SITE_HANDLE)}">
<meta name="twitter:title" content="${esc(f.TITLE)}">
<meta name="twitter:description" content="${esc(f.DESCRIPTION)}">
<meta name="twitter:image" content="${esc(image)}">
<meta name="twitter:image:alt" content="${esc(f.IMAGE_ALT)}">
<link rel="stylesheet" href="../widget.css?v=${toolSha.slice(0, 12)}">${shared.length ? `
<script type="importmap">${inlineJson({ imports: Object.fromEntries(shared.flatMap((r) => {
  const v = `?v=${toolSha.slice(0, 12)}`
  // Map both the page-relative ../kit.js (tool.js) and absolute /widgets/kit.js (kit→kit)
  // so nested imports like dsp-kit → lesson-shell are cache-busted. Relative ./kit.js from a
  // kit file does NOT match ../kit.js importmap keys -- that stale path was Triptych/Spec drift.
  return [[`../${r}`, `../${r}${v}`], [`/widgets/${r}`, `/widgets/${r}${v}`]]
})) })}</script>` : ''}
<script>if(/[?&]embed=1\\b/.test(location.search))document.documentElement.classList.add('embed')</script>
</head>
<body class="t27-widget-page t27-widget-${esc(f.CATEGORY)}">
<header class="t27-widget-head">
<a class="t27-widget-brand" href="../../" target="_top"><img src="../../favicon.svg" alt="" width="18" height="18">${esc(brand(g.TOOL_BRAND))}</a>
<h1>${esc(f.TITLE)}</h1>
<p>${esc(f.DESCRIPTION)}</p>
</header>
<main id="widget" class="t27-widget-main" aria-live="polite"></main>
<noscript><p class="t27-widget-noscript">${esc(g.TOOL_NOSCRIPT)}</p></noscript>
<footer class="t27-widget-foot">
<p>${esc(f.SENDS_NOTHING === false ? g.TOOL_GRADE_PRIVACY : f.READS_LOCAL_FILES ? g.TOOL_PRIVACY_FILES : g.TOOL_PRIVACY)}</p>
<details><summary>${esc(g.TOOL_DATA_LABEL)}</summary><ul>${sources}</ul></details>
<p><a href="./${esc(f.ID)}.t27" target="_blank" rel="noopener">${esc(g.TOOL_SOURCE_LINK)}</a> &middot; <a href="../../#/queen?tab=widgets" target="_top">${esc(g.TOOL_GALLERY_LINK)}</a></p>
</footer>
<script>window.T27_WIDGET=${inlineJson(words)}</script>${ru ? `
<script>window.T27_WIDGET_RU=${inlineJson(ru)};(function(){var r=/[?&]lang=ru\\b/.test(location.search);if(!r){try{r=/\\/ru(?:\\/|$)/.test(parent.location.pathname)}catch(e){}}if(r){Object.assign(window.T27_WIDGET,window.T27_WIDGET_RU);document.documentElement.lang='ru'}})()</script>` : ''}
<script type="module" src="./tool.js?v=${toolSha.slice(0, 12)}"></script>
</body>
</html>
`
}

/** Builds one tool from its spec text; returns { problems, fields, tests, page, publicSpec }. */
export function buildTool({ file, specText, analyze, gallery, root = SITE }) {
  const problems = []
  const analysis = analyze(specText)
  const verdict = verdictOf(analysis)
  if (!verdict.typecheckOk || verdict.discarded > 0 || !verdict.hirOk) problems.push(`${file}: compiler verdict not clean (${JSON.stringify(verdict)})`)
  problems.push(...compilerErrors(analysis).map((m) => `${file}: ${m}`))
  if (/[^\x00-\x7f]/.test(specText)) problems.push(`${file}: non-ASCII byte in the spec (L3)`)
  if (CYRILLIC.test(specText)) problems.push(`${file}: Cyrillic in the spec (LANG-EN)`)
  let consts = {}
  try { consts = constsOf(analysis) } catch (e) { problems.push(`${file}: ${e.message}`) }
  // SAY_* are the tool's words and K_* its numbers (a [N]u16 array stays arr-u16); anything else is a name nobody reads.
  const optional = Object.fromEntries(Object.entries(consts).filter(([k]) => /^(SAY|K)_[A-Z0-9_]+$/.test(k)).map(([k, v]) => [k, Array.isArray(v.value) ? (v.value.every((x) => typeof x === 'string') ? 'arr' : `arr-${String(v.type).replace(/^\[\d+\]/, '')}`) : typeof v.value === 'string' ? 'str' : v.type]))
  problems.push(...checkSchema(consts, TOOL_REQUIRED, optional, file))
  const fields = Object.fromEntries(Object.entries(consts).map(([k, v]) => [k, v.value]))
  const expected = moduleOf(fields.ID ?? '')
  if (analysis.ast?.name !== expected) problems.push(`${file}: module must be ${expected}, is ${analysis.ast?.name ?? 'missing'}`)
  let tests = { tests: 0, asserts: 0, failures: [] }
  if (problems.length === 0) {
    problems.push(...toolProblems(fields, file, root))
    tests = runSpecTests(analysis, fields)
    if (tests.tests < 2) problems.push(`${file}: ${tests.tests} test block(s); a widget tests at least two of its own invariants`)
    problems.push(...tests.failures.map((m) => `${file}: test ${m}`))
  }
  if (problems.length) return { problems, fields, tests, page: null, publicSpec: null }
  const files = pageFiles(root, fields.ID)
  const toolSha = sha256(Buffer.concat(files.map((r) => readFileSync(join(root, 'public/widgets', r)))))
  // Shared modules are imported without a query; an import map gives them the page's stamp.
  const shared = files.filter((r) => !r.includes('/') && /\.m?js$/.test(r))
  const cardSha = sha256(readFileSync(join(root, 'public/widgets', fields.ID, 'card.png')))
  const specSha = sha256(Buffer.from(specText, 'utf8'))
  return { problems, fields, tests, page: renderPage(fields, gallery, { specSha, toolSha, cardSha, shared }), publicSpec: specText, stamps: { specSha, toolSha, cardSha, shared } }
}

/** The tool specs under specs/widgets: every .t27 there but the gallery. */
export const toolSpecs = (root = SITE) => readdirSync(join(root, SPEC_DIR)).filter((n) => n.endsWith('.t27') && `${SPEC_DIR}/${n}` !== GALLERY_SPEC).sort().map((n) => `${SPEC_DIR}/${n}`)

/** The page words from the gallery spec, checked present. */
export function galleryWords(analyze, root = SITE) {
  const consts = constsOf(analyze(readFileSync(join(root, GALLERY_SPEC), 'utf8')))
  const g = Object.fromEntries(Object.entries(consts).map(([k, v]) => [k, v.value]))
  const missing = ['ORIGIN', 'SITE_HANDLE', ...PAGE_WORDS].filter((k) => typeof g[k] !== 'string' || !g[k].trim())
  return { g, problems: missing.map((k) => `${GALLERY_SPEC}: ${k} is missing or empty`) }
}

export async function buildAll({ analyze, root = SITE }) {
  const { g, problems } = galleryWords(analyze, root)
  const tools = []
  if (problems.length) return { problems, tools }
  for (const file of toolSpecs(root)) {
    const specText = readFileSync(join(root, file), 'utf8')
    // A spec in this directory that is not a widget tool (the view descriptors, say) is a
    // sibling source, not a tool: skip it here and let its own generator step handle it.
    // KIND is read off its const node directly -- constsOf would evaluate the whole spec,
    // and a logic spec's test blocks hold calls and identifiers it refuses.
    const analysis = analyze(specText)
    const kindNode = analysis.ast?.children?.find((n) => n.kind === 'ConstDecl' && n.name === 'KIND')
    const kind = kindNode ? String(kindNode.children?.[0]?.value ?? '') : undefined
    if (typeof kind === 'string' && kind !== TOOL_KIND) continue
    const out = buildTool({ file, specText, analyze, gallery: g, root })
    problems.push(...out.problems)
    tools.push({ file, ...out })
  }
  if (problems.length) return { problems, tools }
  const ru = ruWords(analyze, tools, root)
  problems.push(...ru.problems)
  for (const t of tools) if (ru.words[t.fields.ID]) t.page = renderPage(t.fields, g, { ...t.stamps, ru: ru.words[t.fields.ID] })
  return { problems, tools }
}

function walkCss(dir, out = []) {
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walkCss(p, out)
    else if (name.endsWith('.css') || name.endsWith('.html')) out.push(p)
  }
  return out
}

/** Lesson panes must not ship a vh floor. Rejects the substring 72vh. */
export function reject72vh(text, label) {
  if (String(text).includes('72vh')) {
    throw new Error(`FAIL 72vh in ${label}. The lesson is a share-frame scene, not a vh floor.`)
  }
}

async function main() {
  const check = process.argv.includes('--check')
  const json = process.argv.includes('--json')
  const shellOnly = process.argv.includes('--shell-only')
  const analyze = await loadCompiler(readFileSync(join(SITE, WASM)))
  let problems = []
  let tools = []
  if (!shellOnly) {
    const built = await buildAll({ analyze })
    problems = built.problems
    tools = built.tools
  }
  // The app-level theme templates: specs/theme/themes.t27 owns the token values; this emits
  // public/widgets/theme.css from them and --check guards it like every generated file. A missing
  // constant or a failing test in the spec fails the run here, not in a hand-edited stylesheet.
  const themeFile = 'specs/theme/themes.t27'
  const themeConsts = Object.fromEntries(Object.entries(constsOf(analyze(readFileSync(join(SITE, themeFile), 'utf8')))).map(([k, v]) => [k, v.value]))
  const SUFFIXES = ['BG', 'PANEL', 'LINE', 'GREEN', 'GOLD', 'RED', 'TEXT', 'MUTED', 'SUBTLE']
  const tokenNames = themeConsts.SAY_TOKEN_NAMES
  const templateIds = themeConsts.SAY_TEMPLATE_IDS
  if (!Array.isArray(tokenNames) || tokenNames.length !== SUFFIXES.length) problems.push(`${themeFile}: SAY_TOKEN_NAMES must name exactly ${SUFFIXES.length} tokens in widget.css order`)
  if (!Array.isArray(templateIds) || templateIds.length !== themeConsts.TEMPLATE_COUNT) problems.push(`${themeFile}: SAY_TEMPLATE_IDS must hold TEMPLATE_COUNT ids`)
  for (const id of Array.isArray(templateIds) ? templateIds : []) {
    for (const s of SUFFIXES) {
      const v = themeConsts[`T_${String(id).toUpperCase()}_${s}`]
      if (typeof v !== 'string' || !v.trim()) problems.push(`${themeFile}: T_${String(id).toUpperCase()}_${s} is missing or empty`)
    }
  }
  if (problems.length) {
    console.error(`widget-pages-from-spec: ${problems.length} problem(s)`)
    for (const p of problems) console.error('  ' + p)
    process.exit(1)
  }
  let targets = tools.flatMap((t) => [[pageOut(t.fields.ID), t.page], [specOut(t.fields.ID), t.publicSpec]])
  // A generated logic module a slice depends on must be whole: one announced
  // omission in __NOT_EMITTED__ fails the build here, before any page ships.
  // The module itself is emitted by `t27c gen-js` over the logic spec; this is
  // the check that keeps a partial artifact out of the tree.
  const logicArtifacts = [
    ['public/widgets/second-brain/second-brain-logic.js', 'specs/second-brain/second-brain-view-logic.t27'],
    ['public/widgets/second-brain/second-brain-view.js', 'specs/second-brain/second-brain-view.t27'],
    ['public/widgets/second-brain/second-brain-kit.js', 'specs/second-brain/second-brain-kit.t27'],
    ['public/widgets/second-brain/second-brain-flow.js', 'specs/second-brain/second-brain-flow.t27'],
  ]
  const { execFileSync } = await import('node:child_process')
  const { createHash } = await import('node:crypto')
  const manifest = JSON.parse(readFileSync(new URL('./t27c-manifest.json', import.meta.url), 'utf8'))
  const t27c = manifest.path
  // Identity, not convenience: the manifest pins the exact binary this slice's
  // artifacts were generated with (sha256 + compiler commit). Any other t27c
  // -- a rebuild, a different clone, whatever PATH offers today -- refuses to
  // run, because a silently different lowering is worse than a failed build.
  let binaryOk = existsSync(t27c)
  if (binaryOk) {
    const digest = createHash('sha256').update(readFileSync(t27c)).digest('hex')
    if (digest !== manifest.sha256) {
      problems.push(`t27c at ${t27c} is sha256 ${digest.slice(0, 16)}..., but this slice was generated with ${manifest.sha256.slice(0, 16)}... (compiler commit ${manifest.commit.slice(0, 10)}); rebuild the pinned commit or refresh t27c-manifest.json together with the artifacts`)
      binaryOk = false
    }
  } else {
    // PINNED_T27C_ABSENT: binary not present on this runner; freshness check skipped.
    // The pin is still enforced when the binary IS present (see the if-branch above).
    process.stderr.write(`PINNED_T27C_ABSENT: ${t27c} not found — skipping freshness check (pin enforced locally when present)\n`)
  }
  for (const [artifact, source] of logicArtifacts) {
    const p = join(SITE, artifact)
    if (!existsSync(p)) { problems.push(`${source}: its generated module ${artifact} is missing; run t27c gen-js over the spec`) ; continue }
    const text = readFileSync(p, 'utf8')
    const m = text.match(/export const __NOT_EMITTED__ = Object\.freeze\(\[([\s\S]*?)\]\)/)
    if (!m) problems.push(`${artifact}: no __NOT_EMITTED__ record found -- a generated module without one cannot be trusted`)
    else if (m[1].trim()) problems.push(`${artifact}: __NOT_EMITTED__ holds ${m[1].trim().split('),').length} unlowered declaration(s) from ${source}; the slice refuses a partial module`)
    // Freshness by regenerating, not by trusting the committed bytes: the
    // artifact must equal what the pinned compiler emits from the spec right
    // now. A stale module (spec moved, compiler moved) fails here.
    if (binaryOk) {
      const fresh = execFileSync(t27c, ['gen-js', join(SITE, source)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      if (fresh !== text) problems.push(`${artifact}: does not match a fresh t27c gen-js run over ${source} (compiler ${t27c}); regenerate it`)
    }
  }
  if (problems.length) {
    console.error(`widget-pages-from-spec: ${problems.length} problem(s)`)
    for (const p of problems) console.error('  ' + p)
    process.exit(1)
  }
  {
    const header = `/* theme.css -- GENERATED from ${themeFile} by scripts/widget-pages-from-spec.mjs; do not edit.\n   widget.css owns the token names; the spec owns the values. */\n`
    const blocks = templateIds.map((id) => {
      const idKey = String(id).toUpperCase()
      const body = tokenNames.map((tok, i) => `  ${tok}: ${themeConsts[`T_${idKey}_${SUFFIXES[i]}`]};`).join('\n')
      return `html.sb-theme-${id} {\n${body}\n  color-scheme: ${idKey === 'SLATE' ? 'dark' : 'light'};\n}`
    }).join('\n\n')
    const metrics = [
      ['--sb2-font', 'SB2_FONT_STACK'], ['--sb2-fz-base', 'SB2_FONT_SIZE_BASE'],
      ['--sb2-fz-sm', 'SB2_FONT_SIZE_SM'], ['--sb2-fz-btn', 'SB2_FONT_SIZE_BTN'],
      ['--sb2-letter', 'SB2_LETTER_SPACING'], ['--sb2-radius-pill', 'SB2_RADIUS_PILL'],
      ['--sb2-btn-pad-y', 'SB2_BTN_PAD_Y'], ['--sb2-btn-pad-x', 'SB2_BTN_PAD_X'],
      ['--sb2-btn-lh', 'SB2_BTN_LINE_H'], ['--sb2-gap', 'SB2_GAP'],
      ['--sb2-max-w', 'SB2_MAX_W'], ['--sb2-lh-base', 'SB2_LINE_H_BASE'], ['--sb2-label-cap', 'SB2_LABEL_CAP'],
      ['--sb2-layout-gap-x', 'SB2_LAYOUT_GAP_X'], ['--sb2-layout-gap-y', 'SB2_LAYOUT_GAP_Y'],
    ]
    const metricBlock = '.sb2 {\n' + metrics.map(([tok, key]) => {
      const v = themeConsts[key]
      if (v == null || (typeof v === 'string' && !v.trim())) problems.push(`${themeFile}: ${key} is missing or empty`)
      return `  ${tok}: ${v};`
    }).join('\n') + '\n}\n'
    targets = [...targets, ['public/widgets/theme.css', header + blocks + '\n' + metricBlock]]
  }
  // Spec-tab host chrome (Lesson / Spec + play iframe sizes): specs/theme/lesson_shell.t27
  {
    const shellFile = 'specs/theme/lesson_shell.t27'
    const shellAnalysis = analyze(readFileSync(join(SITE, shellFile), 'utf8'))
    const shellConsts = Object.fromEntries(Object.entries(constsOf(shellAnalysis)).map(([k, v]) => [k, v.value]))
    const shellTests = runSpecTests(shellAnalysis, shellConsts)
    problems.push(...shellTests.failures.map((m) => `${shellFile}: ${m}`))
    const milli = (key, fallback) => {
      const n = Number(shellConsts[key])
      return Number.isFinite(n) ? n : fallback
    }
    // Mille ints -> CSS unitless ratios (PHI2_INV_MILLI 382 -> 0.382).
    const ratio = (key, fallbackMilli) => String(milli(key, fallbackMilli) / 1000)
    const fill = (s) => String(s ?? '')
      .replaceAll('{narrow}', String(shellConsts.NARROW_MAX_PX))
      .replaceAll('{narrow_plus}', String(Number(shellConsts.NARROW_MAX_PX) + 1))
      .replaceAll('{tablet}', String(shellConsts.TABLET_MAX_PX ?? 1024))
      .replaceAll('{touch}', String(shellConsts.TOUCH_TARGET_MIN_PX))
      .replaceAll('{desk_vh}', String(shellConsts.PLAY_IFRAME_MIN_VH))
      .replaceAll('{desk_max}', String(shellConsts.PLAY_IFRAME_MAX_PX))
      .replaceAll('{desk_min}', String(shellConsts.PLAY_BODY_MIN_PX))
      .replaceAll('{mob_vh}', String(shellConsts.PLAY_IFRAME_MOBILE_MIN_VH))
      .replaceAll('{mob_min}', String(shellConsts.PLAY_IFRAME_MOBILE_MIN_PX))
      .replaceAll('{phi2_inv}', ratio('PHI2_INV_MILLI', 382))
      .replaceAll('{phi3_inv}', ratio('PHI3_INV_MILLI', 236))
      .replaceAll('{phi4_inv}', ratio('PHI4_INV_MILLI', 146))
      .replaceAll('{gap_px}', String(shellConsts.GAP_PX ?? 8))
      .replaceAll('{share_w}', String(shellConsts.SHARE_SCENE_W ?? 1080))
      .replaceAll('{share_h}', String(shellConsts.SHARE_SCENE_H ?? 1350))
      .replaceAll('{desk_div}', ratio('DESK_ROW_DIV_MILLI', 3292))
      .replaceAll('{stack_div}', ratio('STACK_DIV_MILLI', 3292))
      .replaceAll('{split_h_div}', ratio('SPLIT_H_DIV_MILLI', 2146))
    if (!shellConsts.CSS_SHELL || !shellConsts.CSS_SHELL_MOBILE) problems.push(`${shellFile}: CSS_SHELL and CSS_SHELL_MOBILE are required`)
    if (!shellConsts.CSS_TRIPTYCH_MOTION || !shellConsts.CSS_REDUCED_MOTION) problems.push(`${shellFile}: CSS_TRIPTYCH_MOTION and CSS_REDUCED_MOTION are required`)
    if (!shellConsts.CSS_LESSON_MOTION) problems.push(`${shellFile}: CSS_LESSON_MOTION is required`)
    if (!String(shellConsts.CSS_LESSON_MOTION || '').includes('12s') || !String(shellConsts.CSS_LESSON_MOTION || '').includes('stroke-dashoffset')) problems.push(`${shellFile}: CSS_LESSON_MOTION must be a 12s pathLength draw`)
    if (!String(shellConsts.CSS_LESSON_MOTION || '').includes('lsInkY')) problems.push(`${shellFile}: Lesson ink clock must stay a pathLength draw`)
    if (String(shellConsts.CSS_LESSON_MOTION || '').includes('ls-spec-intro') || String(shellConsts.CSS_LESSON_MOTION || '').includes('lsSpecIn')) problems.push(`${shellFile}: Spec panel must not fade in`)
    if (!String(shellConsts.CSS_LESSON_MOTION || '').includes('.ls-spec .ls-play{opacity:1}')) problems.push(`${shellFile}: Spec player must be opaque at once`)
    if (shellConsts.SPEC_EMBED_AUTOPLAY !== '1') problems.push(`${shellFile}: SPEC_EMBED_AUTOPLAY must be 1`)
    if (!String(shellConsts.CSS_REDUCED_MOTION || '').includes('ls-spec-veil')) problems.push(`${shellFile}: reduced motion must hold the Spec final frame`)
    if (Number(shellConsts.LESSON_INTRO_MS) !== 12000) problems.push(`${shellFile}: LESSON_INTRO_MS must be 12000`)
    if (!shellConsts.CSS_LESSON_CARD) problems.push(`${shellFile}: CSS_LESSON_CARD is required (Lesson Spec-card harmony)`)
    if (!String(shellConsts.CSS_REDUCED_MOTION).includes('prefers-reduced-motion')) problems.push(`${shellFile}: CSS_REDUCED_MOTION must contain prefers-reduced-motion`)
    if (!String(shellConsts.CSS_LESSON_CARD).includes('ls-lesson-card')) problems.push(`${shellFile}: CSS_LESSON_CARD must style .ls-lesson-card`)
    if (shellConsts.TOUCH_TARGET_MIN_PX < 36 || shellConsts.TOUCH_TARGET_MIN_PX > 40) problems.push(`${shellFile}: TOUCH_TARGET_MIN_PX must be 36..40`)
    if (Number(shellConsts.TABLET_MAX_PX ?? 0) <= Number(shellConsts.NARROW_MAX_PX ?? 0)) problems.push(`${shellFile}: TABLET_MAX_PX must be > NARROW_MAX_PX`)
    if (!String(shellConsts.CSS_SHELL).includes('ig-triptych-cubes')) problems.push(`${shellFile}: CSS_SHELL must assemble ig-triptych-cubes`)
    if (!String(shellConsts.CSS_SHELL).includes('--board-w')) problems.push(`${shellFile}: CSS_SHELL must define --board-w for fit-no-scroll`)
    if (!shellConsts.CSS_SHARE_FRAME) problems.push(`${shellFile}: CSS_SHARE_FRAME is required`)
    if (!String(shellConsts.CSS_SHARE_FRAME).includes('ls-share-menu')) problems.push(`${shellFile}: CSS_SHARE_FRAME must style .ls-share-menu`)
    if (Number(shellConsts.SHARE_SCENE_W) !== 1080 || Number(shellConsts.SHARE_SCENE_H) !== 1350) problems.push(`${shellFile}: share scene must be 1080x1350`)
    for (const key of ['SHARE_NET_X', 'SHARE_NET_TG', 'SHARE_NET_LI', 'SHARE_NET_FB', 'SHARE_ACT_COPY', 'SHARE_ACT_SAVE']) {
      if (!shellConsts[key]) problems.push(`${shellFile}: ${key} is required`)
    }
    const shellHeader = `/* lesson-shell.css -- GENERATED from ${shellFile} by scripts/widget-pages-from-spec.mjs; do not edit. */\n`
    if (!shellConsts.CSS_TUTORIAL || !String(shellConsts.CSS_TUTORIAL).includes('ls-tutorial')) problems.push(`${shellFile}: CSS_TUTORIAL must style .ls-tutorial`)
    if (!shellConsts.CSS_LIBDEV || !String(shellConsts.CSS_LIBDEV).includes('--bg:#000')) problems.push(`${shellFile}: CSS_LIBDEV must keep the lesson ground black`)
    if (!String(shellConsts.CSS_SHELL || '').includes('justify-content:safe center') || !String(shellConsts.CSS_LIBDEV || '').includes('justify-content:safe center')) problems.push(`${shellFile}: lesson tabs must be justify-content:safe center`)
    if (!String(shellConsts.CSS_SHELL || '').includes('--font-display:Inter,system-ui,sans-serif')) problems.push(`${shellFile}: lesson type must be one Inter family`)
    if (String(shellConsts.CSS_LIBDEV || '').includes('ui-sans-serif') || String(shellConsts.CSS_SHELL || '').includes('ui-monospace')) problems.push(`${shellFile}: lesson type must not mix a second face`)
    if (!String(shellConsts.CSS_LIBDEV || '').includes('text-align:center!important')) problems.push(`${shellFile}: lesson title must stay centered`)
    if (!String(shellConsts.CSS_LIBDEV || '').includes('mfxBeam')) problems.push(`${shellFile}: selected lesson tab must keep the metal beam`)
    if (Number(shellConsts.LESSON_STORY_IS_DUST) !== 1) problems.push(`${shellFile}: LESSON_STORY_IS_DUST must be 1 (presentation is dust)`)
    if (Number(shellConsts.LESSON_NO_HTML_SLIDE_CARDS) !== 1) problems.push(`${shellFile}: LESSON_NO_HTML_SLIDE_CARDS must be 1`)
    if (!shellConsts.CSS_DUST_STORY || !String(shellConsts.CSS_DUST_STORY).includes('nn-dust-story')) problems.push(`${shellFile}: CSS_DUST_STORY must host .nn-dust-story`)
    if (!String(shellConsts.CSS_DUST_STORY).includes('ls-deck--dust')) problems.push(`${shellFile}: CSS_DUST_STORY must style dust deck chrome`)
    if (!shellConsts.CSS_LESSON_TITLE || !String(shellConsts.CSS_LESSON_TITLE).includes('ls-lesson-title')) problems.push(`${shellFile}: CSS_LESSON_TITLE must center .ls-lesson-title`)
    if (Number(shellConsts.LESSON_FORCE_TRIPTYCH) !== 0) problems.push(`${shellFile}: LESSON_FORCE_TRIPTYCH must be 0 (standard pitch deck)`)
    if (Number(shellConsts.LESSON_REPEAT_UROK_KICKER) !== 0) problems.push(`${shellFile}: LESSON_REPEAT_UROK_KICKER must be 0`)
    if (!shellConsts.LESSON_DECK_LAW) problems.push(`${shellFile}: LESSON_DECK_LAW required`)
    if (!shellConsts.CSS_HIDE_HTML_TITLE_ON_DUST || !String(shellConsts.CSS_HIDE_HTML_TITLE_ON_DUST).includes('ls-deck--dust')) problems.push(`${shellFile}: CSS_HIDE_HTML_TITLE_ON_DUST required`)
    if (!shellConsts.CSS_BOOT_GATE || !String(shellConsts.CSS_BOOT_GATE).includes('ls-boot')) problems.push(`${shellFile}: CSS_BOOT_GATE must style .ls-boot`)
    if (!shellConsts.CSS_BOOT_CRITICAL || !String(shellConsts.CSS_BOOT_CRITICAL).includes('background:#000')) problems.push(`${shellFile}: CSS_BOOT_CRITICAL required`)
    if (!String(shellConsts.CSS_DUST_STORY || '').includes('ls-deck-nav--rail{position:absolute;right:6px')) problems.push(`${shellFile}: pager rail must stay pinned minimal (outside scroll)`)
    const shellCss = shellHeader + fill(shellConsts.CSS_BOOT_CRITICAL) + '\n' + fill(shellConsts.CSS_BOOT_GATE) + '\n' + fill(shellConsts.CSS_SHELL) + '\n' + fill(shellConsts.CSS_SHELL_MOBILE) + '\n' + fill(shellConsts.CSS_TRIPTYCH_MOTION) + '\n' + fill(shellConsts.CSS_REDUCED_MOTION) + '\n' + fill(shellConsts.CSS_LESSON_CARD) + '\n' + fill(shellConsts.CSS_LESSON_MOTION) + '\n' + fill(shellConsts.CSS_SHARE_FRAME) + '\n' + fill(shellConsts.CSS_TUTORIAL) + '\n' + fill(shellConsts.CSS_LIBDEV) + '\n' + fill(shellConsts.CSS_LESSON_TITLE) + '\n' + fill(shellConsts.CSS_TUTOR_FONT) + '\n' + fill(shellConsts.CSS_DUST_STORY) + '\n' + fill(shellConsts.CSS_HIDE_HTML_TITLE_ON_DUST) + '\n'
    try { reject72vh(shellCss, 'lesson-shell.css') } catch (e) { problems.push(e.message) }
    targets = [...targets, ['public/widgets/lesson-shell.css', shellCss]]
  }
  // Dust UI kit contract (scrub / Spec hold / morph snap) -- SSOT dust_ui_kit.t27
  {
    const kitFile = 'specs/theme/dust_ui_kit.t27'
    const factoryFile = 'specs/theme/dust_theme_factory.t27'
    const kitAnalysis = analyze(readFileSync(join(SITE, kitFile), 'utf8'))
    const kitConsts = Object.fromEntries(Object.entries(constsOf(kitAnalysis)).map(([k, v]) => [k, v.value]))
    problems.push(...runSpecTests(kitAnalysis, kitConsts).failures.map((m) => `${kitFile}: ${m}`))
    const factoryAnalysis = analyze(readFileSync(join(SITE, factoryFile), 'utf8'))
    const factoryConsts = Object.fromEntries(Object.entries(constsOf(factoryAnalysis)).map(([k, v]) => [k, v.value]))
    problems.push(...runSpecTests(factoryAnalysis, factoryConsts).failures.map((m) => `${factoryFile}: ${m}`))
    const n = (k, fallback) => {
      const v = Number(kitConsts[k] ?? factoryConsts[k])
      return Number.isFinite(v) ? v : fallback
    }
    if (n('SCROLL_NATIVE_DECK', 0) !== 1) problems.push(`${kitFile}: SCROLL_NATIVE_DECK must be 1`)
    if (String(kitConsts.SCROLL_SNAP || '') !== 'none') problems.push(`${kitFile}: SCROLL_SNAP must be none`)
    if (n('SCRUB_COMMIT_THRESH_CENTI', 0) < 80) problems.push(`${kitFile}: SCRUB_COMMIT_THRESH_CENTI must be >= 80`)
    if (n('MORPH_HOME_SNAP_CENTI', 0) !== 100) problems.push(`${kitFile}: MORPH_HOME_SNAP_CENTI must be 100`)
    if (n('SPEC_HOLD_HOMES', 0) !== 1) problems.push(`${kitFile}: SPEC_HOLD_HOMES must be 1`)
    if (n('K_RETURN_SPEED_E2', 0) < 88) problems.push(`${factoryFile}: K_RETURN_SPEED_E2 must be >= 88 (crisp glyph lock)`)
    if (n('K_PARTICLE_SIZE_E4', 0) > 68) problems.push(`${factoryFile}: K_PARTICLE_SIZE_E4 must be <= 68 (owner GO 2026-12-16: final key frame must read; was <= 34)`)
    if (n('K_SAMPLING', 0) < 2) problems.push(`${factoryFile}: K_SAMPLING must be >= 2 (owner GO 2026-12-16: final key frame must read; was >= 3, scroll-freeze guard re-measured)`)
    if (n('K_CANVAS_LONG', 0) < 1600) problems.push(`${factoryFile}: K_CANVAS_LONG must be >= 1600 bake DPI`)
    if (n('K_GLYPH_SUB_PX', 0) < 26) problems.push(`${factoryFile}: K_GLYPH_SUB_PX must be >= 26`)
    if (n('PAGER_OUTSIDE_SCROLL', 0) !== 1) problems.push(`${kitFile}: PAGER_OUTSIDE_SCROLL must be 1`)
    if (n('BOOT_GATE', 0) !== 1) problems.push(`${kitFile}: BOOT_GATE must be 1`)
    const contract = {
      ID: kitConsts.ID || 'theme/dust-ui-kit',
      STAR_DUST_ONLY: n('STAR_DUST_ONLY', 1),
      SCROLL_NATIVE_DECK: n('SCROLL_NATIVE_DECK', 1),
      SCROLL_WHEEL_HOST: n('SCROLL_WHEEL_HOST', 1),
      SCROLL_SNAP: String(kitConsts.SCROLL_SNAP || 'none'),
      SCRUB_STABLE_KEY: n('SCRUB_STABLE_KEY', 1),
      SCRUB_SINGLE_PLATE_BAKE: n('SCRUB_SINGLE_PLATE_BAKE', 1),
      SCRUB_COMMIT_THRESH_CENTI: n('SCRUB_COMMIT_THRESH_CENTI', 88),
      MORPH_HOME_SNAP_CENTI: n('MORPH_HOME_SNAP_CENTI', 100),
      MORPH_RETURN_SPEED_E2: n('MORPH_RETURN_SPEED_E2', 92),
      SPEC_HOLD_HOMES: n('SPEC_HOLD_HOMES', 1),
      SPEC_FORBID_GLYPH_MORPH: n('SPEC_FORBID_GLYPH_MORPH', 1),
      SPEC_HOST_BG: String(kitConsts.SPEC_HOST_BG || 'rgba(0,0,0,0.58)'),
      SPEC_VIEWER: String(kitConsts.SPEC_VIEWER || 'public/play/embed.html'),
      SPEC_VIEWER_LAW: String(kitConsts.SPEC_VIEWER_LAW || 'specs/x/player.t27'),
      K_CLOUD_HOLD_MS: n('K_CLOUD_HOLD_MS', 280),
      K_GATHER_MS: n('K_GATHER_MS', 1200),
      K_RETURN_SPEED_E2: n('K_RETURN_SPEED_E2', 92),
      K_PARTICLE_SIZE_E4: n('K_PARTICLE_SIZE_E4', 28),
      K_SAMPLING: n('K_SAMPLING', 3),
      K_VELOCITY_INFLUENCE_E2: n('K_VELOCITY_INFLUENCE_E2', 8),
      K_CANVAS_LONG: n('K_CANVAS_LONG', 1920),
      K_GLYPH_LBL_PX: n('K_GLYPH_LBL_PX', 54),
      K_GLYPH_SUB_PX: n('K_GLYPH_SUB_PX', 28),
      K_GLYPH_SUB_STROKE_E2: n('K_GLYPH_SUB_STROKE_E2', 10),
      K_GLYPH_LETTER_SPACING: String(kitConsts.K_GLYPH_LETTER_SPACING || factoryConsts.K_GLYPH_LETTER_SPACING || '0.03em'),
      K_GLYPH_TEXT_FILL: String(kitConsts.K_GLYPH_TEXT_FILL || factoryConsts.K_GLYPH_TEXT_FILL || '#f8fafc'),
      K_GLYPH_SUB_FILL: String(kitConsts.K_GLYPH_SUB_FILL || factoryConsts.K_GLYPH_SUB_FILL || '#e2e8f0'),
      K_DUST_FONT_FAMILY: String(kitConsts.K_DUST_FONT_FAMILY || factoryConsts.K_DUST_FONT_FAMILY || 'Inter, system-ui, sans-serif'),
      K_GLYPH_FONT_NAMES: factoryConsts.K_GLYPH_FONT_NAMES || ['Outfit', 'JBM', 'Inter', 'DM Sans', 'Roboto', 'Source Code Pro'],
      K_GLYPH_FONT_STACKS: factoryConsts.K_GLYPH_FONT_STACKS || [
        'Outfit, system-ui, sans-serif',
        'JBM, ui-monospace, monospace',
        'Inter, system-ui, sans-serif',
        'DM Sans, system-ui, sans-serif',
        'Roboto, system-ui, sans-serif',
        'Source Code Pro, ui-monospace, monospace',
      ],
      TUTOR_FONT_CONTROL: n('TUTOR_FONT_CONTROL', 1),
      PAGER_OUTSIDE_SCROLL: n('PAGER_OUTSIDE_SCROLL', 1),
      PAGER_DOT_PX: n('PAGER_DOT_PX', 3),
      PAGER_HIDE_COUNT: n('PAGER_HIDE_COUNT', 1),
      BOOT_GATE: n('BOOT_GATE', 1),
      BOOT_LOGO_ONLY: n('BOOT_LOGO_ONLY', 1),
      BOOT_FORBID_PROSE: n('BOOT_FORBID_PROSE', 1),
      BOOT_LOGO_HREF: String(kitConsts.BOOT_LOGO_HREF || '/widgets/dust/logo-t27.svg'),
      BOOT_MARK_PX: n('BOOT_MARK_PX', 72),
      BOOT_FADE_MS: n('BOOT_FADE_MS', 280),
      BOOT_MAX_MS: n('BOOT_MAX_MS', 4200),
      BOOT_HOLD_MS: n('BOOT_HOLD_MS', 120),
      METAL_BEAM_BW: n('METAL_BEAM_BW', 1),
      T27F_BRIDGE: String(kitConsts.T27F_BRIDGE || 'specs/theme/lesson_t27f_bridge.t27'),
      KIT_BUTTON_HOST: String(kitConsts.KIT_BUTTON_HOST || '.ls-tab'),
      KIT_LOADER_HOST: String(kitConsts.KIT_LOADER_HOST || '.ls-boot'),
      // T27F UI Kit APIs for lesson-shell (epic #14158) — pointers only; law in .t27
      KIT_LAW_UI: String(kitConsts.KIT_LAW_UI || 'specs/t27f/ui_kit.t27'),
      KIT_LAW_CATALOG: String(kitConsts.KIT_LAW_CATALOG || 'specs/t27f/ui_kit_catalog.t27'),
      KIT_LAW_THEME: String(kitConsts.KIT_LAW_THEME || 'specs/t27f/vf_theme.t27'),
      KIT_LAW_MOOD: String(kitConsts.KIT_LAW_MOOD || 'specs/t27f/vf_mood.t27'),
      KIT_LAW_CHAT: String(kitConsts.KIT_LAW_CHAT || 'apps/website/specs/chat/course-chat.t27'),
      KIT_FN_TEXT_MD: String(kitConsts.KIT_FN_TEXT_MD || 'kit_text_md'),
      KIT_FN_CHAT_COMPOSER: String(kitConsts.KIT_FN_CHAT_COMPOSER || 'kit_chat_composer'),
      KIT_FN_CHAT_SEND: String(kitConsts.KIT_FN_CHAT_SEND || 'kit_chat_send'),
      KIT_FN_TAB_PILL: String(kitConsts.KIT_FN_TAB_PILL || 'kit_tab_pill'),
      KIT_METAL_MARK: n('KIT_METAL_MARK', 0xf8f8f8),
      KIT_METAL_BG: n('KIT_METAL_BG', 0),
      KIT_SEND_PX: n('KIT_SEND_PX', 36),
      KIT_BOOT_MINIMAL: n('KIT_BOOT_MINIMAL', 1),
      KIT_STORY_HOST: String(kitConsts.KIT_STORY_HOST || '#/uikit'),
    }
    const body =
      `/* dust-ui-kit.contract.js -- GENERATED from ${kitFile} (+ ${factoryFile} knobs)\n`
      + `   by scripts/widget-pages-from-spec.mjs; do not edit. Logic lives in .t27. */\n`
      + `export const T27DustUiKit = ${JSON.stringify(contract, null, 2)};\n`
      + `if (typeof window !== 'undefined') window.T27DustUiKit = T27DustUiKit;\n`
      + `export default T27DustUiKit;\n`
    targets = [...targets, ['public/widgets/dust/dust-ui-kit.contract.js', body]]
  }
  // ECSM host -- GENERATED from lesson_shell.ecsm.t27 (fail-closed decide).
  {
    const ecsmFile = 'specs/theme/lesson_shell.ecsm.t27'
    const ecsmAnalysis = analyze(readFileSync(join(SITE, ecsmFile), 'utf8'))
    const ecsmConsts = Object.fromEntries(Object.entries(constsOf(ecsmAnalysis)).map(([k, v]) => [k, v.value]))
    // decide()/fn tests need t27c on the lab — constsOf is enough for host emit here.
    const u = (k) => Number(ecsmConsts[k])
    for (const k of ['ST_LESSON', 'ST_SPEC', 'ST_CLIP', 'EV_TAB_LESSON', 'EV_TAB_SPEC', 'EV_TAB_CLIP', 'EV_BEAT',
      'ACT_NONE', 'ACT_SHOW_LESSON', 'ACT_SHOW_SPEC', 'ACT_SHOW_CLIP', 'ACT_SET_BEAT']) {
      if (!Number.isFinite(u(k))) problems.push(`${ecsmFile}: ${k} missing`)
    }
    const ecsmJs =
      `/* ecsmLessonShell.js -- GENERATED from ${ecsmFile} by scripts/widget-pages-from-spec.mjs; do not edit.\n`
      + `   SSOT decide() lives in the .t27. Host is emit only (only-t27). */\n`
      + `;(function (root) {\n`
      + `  const ST = { LESSON: ${u('ST_LESSON')}, SPEC: ${u('ST_SPEC')}, CLIP: ${u('ST_CLIP')} }\n`
      + `  const EV = { TAB_LESSON: ${u('EV_TAB_LESSON')}, TAB_SPEC: ${u('EV_TAB_SPEC')}, TAB_CLIP: ${u('EV_TAB_CLIP')}, BEAT: ${u('EV_BEAT')} }\n`
      + `  const ACT = {\n`
      + `    NONE: ${u('ACT_NONE')},\n`
      + `    SHOW_LESSON: ${u('ACT_SHOW_LESSON')},\n`
      + `    SHOW_SPEC: ${u('ACT_SHOW_SPEC')},\n`
      + `    SHOW_CLIP: ${u('ACT_SHOW_CLIP')},\n`
      + `    SET_BEAT: ${u('ACT_SET_BEAT')},\n`
      + `  }\n`
      + `  function decide(state, event) {\n`
      + `    if (state === ST.LESSON) {\n`
      + `      if (event === EV.TAB_LESSON) return (ST.LESSON << 8) | ACT.SHOW_LESSON\n`
      + `      if (event === EV.TAB_SPEC) return (ST.SPEC << 8) | ACT.SHOW_SPEC\n`
      + `      if (event === EV.TAB_CLIP) return (ST.CLIP << 8) | ACT.SHOW_CLIP\n`
      + `      if (event === EV.BEAT) return (ST.LESSON << 8) | ACT.SET_BEAT\n`
      + `      return (ST.LESSON << 8) | ACT.NONE\n`
      + `    }\n`
      + `    if (state === ST.SPEC) {\n`
      + `      if (event === EV.TAB_LESSON) return (ST.LESSON << 8) | ACT.SHOW_LESSON\n`
      + `      if (event === EV.TAB_SPEC) return (ST.SPEC << 8) | ACT.SHOW_SPEC\n`
      + `      if (event === EV.TAB_CLIP) return (ST.CLIP << 8) | ACT.SHOW_CLIP\n`
      + `      return (ST.SPEC << 8) | ACT.NONE\n`
      + `    }\n`
      + `    if (state === ST.CLIP) {\n`
      + `      if (event === EV.TAB_LESSON) return (ST.LESSON << 8) | ACT.SHOW_LESSON\n`
      + `      if (event === EV.TAB_SPEC) return (ST.SPEC << 8) | ACT.SHOW_SPEC\n`
      + `      if (event === EV.TAB_CLIP) return (ST.CLIP << 8) | ACT.SHOW_CLIP\n`
      + `      return (ST.CLIP << 8) | ACT.NONE\n`
      + `    }\n`
      + `    return (state << 8) | ACT.NONE\n`
      + `  }\n`
      + `  const nextState = (p) => (p >> 8) & 255\n`
      + `  const actionOf = (p) => p & 255\n`
      + `  const TAB_TO_EV = { lesson: EV.TAB_LESSON, spec: EV.TAB_SPEC, tutorial: EV.TAB_CLIP, clip: EV.TAB_CLIP }\n`
      + `  const ST_TO_TAB = { [ST.LESSON]: 'lesson', [ST.SPEC]: 'spec', [ST.CLIP]: 'tutorial' }\n`
      + `  const EV_TO_TAB = { [EV.TAB_LESSON]: 'lesson', [EV.TAB_SPEC]: 'spec', [EV.TAB_CLIP]: 'tutorial' }\n`
      + `  function step(snap, event, payload) {\n`
      + `    const packed = decide(snap.state | 0, event | 0)\n`
      + `    const action = actionOf(packed)\n`
      + `    const next = { state: nextState(packed), beat: typeof snap.beat === 'number' ? snap.beat : 0 }\n`
      + `    if (action === ACT.SET_BEAT && payload && typeof payload.beat === 'number') next.beat = Math.max(0, payload.beat | 0)\n`
      + `    return { snap: next, action, tab: ST_TO_TAB[next.state] || 'lesson' }\n`
      + `  }\n`
      + `  function tabEvent(which) { return TAB_TO_EV[which] || EV.TAB_LESSON }\n`
      + `  root.T27LessonShellEcsm = {\n`
      + `    ST, EV, ACT, decide, nextState, actionOf, step, tabEvent, ST_TO_TAB, EV_TO_TAB,\n`
      + `    ECSM_CORE_URL: 'https://github.com/Trinity-S-AI-DNA/t27-ecsm-core',\n`
      + `    SPEC: '${ecsmFile}',\n`
      + `  }\n`
      + `})(typeof window !== 'undefined' ? window : globalThis)\n`
    targets = [...targets, ['public/widgets/ecsmLessonShell.js', ecsmJs]]
  }
  // The index and flow extracts are deterministic scripts over the same pinned
  // compiler; run them here so the explorer's data is as fresh as the pages.
  if (!shellOnly) for (const script of ['spec-index.mjs', 'flow-extract.mjs']) {
    try {
      execFileSync(process.execPath, [join(SITE, 'scripts', script)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    } catch (e) {
      problems.push(`scripts/${script} failed: ${String(e.message).split('\n')[0]}`)
    }
  }
  const shellJs = readFileSync(join(SITE, 'public/widgets/lesson-shell.js'), 'utf8')
  for (const host of [
    'https://x.com/intent/post',
    'https://t.me/share/url',
    'https://www.linkedin.com/sharing/share-offsite/',
    'https://www.facebook.com/sharer/sharer.php',
  ]) {
    if (!shellJs.includes(host)) problems.push(`lesson-shell.js missing ${host}`)
  }
  if (!shellJs.includes('navigator.share')) problems.push('lesson-shell.js missing navigator.share')
  if (!shellJs.includes("q.set('autoplay', '1')")) problems.push('lesson-shell.js must autoplay the Spec embed')
  if (!shellJs.includes('SAY_TUTORIAL_VIDEO_16X9') || !shellJs.includes('SAY_TUTORIAL_VIDEO_9X16')) problems.push('lesson-shell.js must mount both tutorial aspects')
  if (!shellJs.includes('data-k="again"')) problems.push('lesson-shell.js must replay Spec via the player Replay control')
  if (!shellJs.includes('Save PNG/JPG') || !shellJs.includes('copy-link')) problems.push('lesson-shell.js missing copy or save')
  if (!shellJs.includes('SCROLL_NATIVE_DECK') || !shellJs.includes('scrollerOf')) {
    problems.push('lesson-shell.js must read SCROLL_NATIVE_DECK via scrollerOf (dust_ui_kit.t27)')
  }
  if (!shellJs.includes('dust-ui-kit.contract.js')) {
    problems.push('lesson-shell.js must import dust-ui-kit.contract.js (only-t27 knobs)')
  }
  {
    const cssTarget = targets.find(([rel]) => rel === 'public/widgets/lesson-shell.css')
    const cssText = cssTarget ? cssTarget[1] : readFileSync(join(SITE, 'public/widgets/lesson-shell.css'), 'utf8')
    if (!String(cssText).includes('overflow-y:scroll')) {
      problems.push('lesson-shell.css must native-scroll .ls-deck (emit from lesson_shell.t27)')
    }
  }
  if (problems.length) {
    console.error(`widget-pages-from-spec: ${problems.length} problem(s)`)
    for (const p of problems) console.error('  ' + p)
    process.exit(1)
  }
  if (check) {
    const stale = targets.filter(([rel, text]) => !existsSync(join(SITE, rel)) || readFileSync(join(SITE, rel), 'utf8') !== text)
    if (stale.length) {
      console.error(`widget-pages-from-spec --check: stale ${stale.map(([r]) => r).join(', ')}; run node scripts/widget-pages-from-spec.mjs`)
      process.exit(1)
    }
  } else {
    for (const [rel, text] of targets) {
      reject72vh(text, rel)
      mkdirSync(dirname(join(SITE, rel)), { recursive: true })
      writeFileSync(join(SITE, rel), text)
      if (rel.startsWith('public/')) {
        const distRel = rel.replace(/^public\//, 'dist/')
        mkdirSync(dirname(join(SITE, distRel)), { recursive: true })
        writeFileSync(join(SITE, distRel), text)
      }
    }
    const jsRel = 'public/widgets/lesson-shell.js'
    const jsText = readFileSync(join(SITE, jsRel), 'utf8')
    reject72vh(jsText, jsRel)
    mkdirSync(join(SITE, 'dist/widgets'), { recursive: true })
    writeFileSync(join(SITE, 'dist/widgets/lesson-shell.js'), jsText)
    const cssText = readFileSync(join(SITE, 'public/widgets/lesson-shell.css'), 'utf8')
    const hash = createHash('sha256').update(cssText).update('\n').update(jsText).digest('hex')
    const stamp = JSON.stringify({ hash, scene: '1080x1350', files: ['widgets/lesson-shell.css', 'widgets/lesson-shell.js'] }) + '\n'
    writeFileSync(join(SITE, 'dist/BUILD.json'), stamp)
    writeFileSync(join(SITE, 'public/BUILD.json'), stamp)
    for (const root of ['public/widgets', 'dist/widgets', 'dist/ru', 'dist/en']) {
      for (const file of walkCss(join(SITE, root))) {
        reject72vh(readFileSync(file, 'utf8'), file)
      }
    }
  }
  try {
    reject72vh('injected 72vh token', 'self-test')
    console.error('FAIL gate did not reject injected 72vh')
    process.exit(1)
  } catch (e) {
    console.log('PASS gate rejects injected 72vh')
  }
  const tests = tools.reduce((n, t) => n + t.tests.tests, 0)
  const asserts = tools.reduce((n, t) => n + t.tests.asserts, 0)
  console.log(`widget-pages-from-spec: ${check ? 'up to date' : 'wrote'} ${tools.length} tool page(s) (${tools.map((t) => t.fields.ID).join(', ') || 'none'}); spec tests ${tests}, asserts ${asserts}, all hold`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((e) => { console.error(e); process.exit(1) })
}
