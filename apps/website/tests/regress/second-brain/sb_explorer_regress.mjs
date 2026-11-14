#!/usr/bin/env node
// /tmp/sb_explorer_regress.mjs -- regression harness for the second-brain explorer wiring
// (task A). Node + DOM shim, fetch -> spec-index.json (fixture or the real generated file).
// Exit 1 on any FAIL.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'

const SITE = '/Users/playra/trinity/apps/website'
const TOOL = join(SITE, 'public/widgets/second-brain/tool.js')
const FLOW = JSON.parse(readFileSync(join(SITE, 'public/widgets/second-brain/flow.json'), 'utf8'))

const canvas = { getContext: () => ({ font: '', measureText: (t) => ({ width: t.length * 6.5, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 3 }) }) }
const makeEl = (tag) => {
  const e = { tag, children: [], attrs: {}, listeners: {}, className: '', textContent: '', value: '', placeholder: '',
    appendChild(k) { e.children.push(k); return k }, append(...ks) { e.children.push(...ks) },
    prepend(...ks) { e.children.unshift(...ks) }, replaceChildren(...ks) { e.children = [...ks] },
    setAttribute(k, v) { e.attrs[k] = String(v) },
    addEventListener(t, f) { (e.listeners[t] ??= []).push(f) },
    click(ev = {}) { for (const f of e.listeners.click ?? []) f({ preventDefault() {}, ...ev }) },
    fire(t, ev = {}) { for (const f of e.listeners[t] ?? []) f({ preventDefault() {}, ...ev }) }
  }
  e.classList = { add() {}, remove() {}, toggle() {}, contains: () => false }
  return e
}
const root = makeEl('div')
globalThis.document = { createElement: (tag) => (tag === 'canvas' ? canvas : makeEl(tag)),
  createElementNS: (_ns, tag) => makeEl(tag), head: makeEl('head'),
  documentElement: makeEl('html'), getElementById: (id) => (id === 'widget' ? root : null) }
globalThis.window = { T27_WIDGET: { TITLE: 't', SAY_NOTE: 'n' } }
globalThis.getComputedStyle = () => ({ getPropertyValue: () => '' })
globalThis.Response = class { constructor(body) { this.body = body } get ok() { return true } async text() { return String(this.body) } }

let serveIdx = null
globalThis.fetch = async (u) => {
  const path = String(u).split('/').pop()
  if (path === 'spec-index.json') {
    if (!serveIdx) return { ok: false, status: 404, text: async () => 'not found' }
    return new Response(JSON.stringify(serveIdx))
  }
  if (path === 'flow.json') return new Response(JSON.stringify(FLOW))
  return { ok: false, status: 404, text: async () => 'not found' }
}

const specRec = (id, { fns = [], calls = 0 } = {}) => ({
  id, module: id.replaceAll('/', '_'), sha256: 'f'.repeat(64),
  counts: { consts: 0, fns: fns.length, tests: 1, uses: 0, calls, unresolved: 0 },
  consts: [], fns: fns.map((f) => (typeof f === 'string' ? { name: f, line: 1 } : f)), tests: [{ line: 1 }], uses: [],
})
const baseIdx = (specs, edges, { unresolved = [], artifacts = [] } = {}) => ({
  provenance: {}, counts: { specs: specs.length, edges: edges.length, unresolved: unresolved.length, inter_spec_edges: 0, intra_spec_calls: 0, use_decls_in_corpus: 0 },
  specs, edges, unresolved, artifacts, problems: [],
})

async function loadTool(idx) {
  serveIdx = idx
  root.children = []
  const url = pathToFileURL(TOOL).href + '?run=' + Math.random().toString(36).slice(2)
  await import(url)
  await new Promise((r) => setTimeout(r, 20))
  const viewport = root.children.find((c) => c.className === 'sb2-viewport')
  const inner = viewport?.children[0]?.children[0]
  const meta = root.children.filter((c) => c.className === 'sb2-meta')
  const status = viewport?.children[1]
  const search = (function find(node, out = []) { for (const c of node.children) { if (c.tag === 'input') out.push(c); find(c, out) } return out })(root)[0]
  const btn = (label) => (function find(node, out = []) { for (const c of node.children) { if (c.tag === 'button' && c.textContent === label) out.push(c); find(c, out) } return out })(root)[0]
  const inspector = root.children.find((c) => c.className === 'sb2-inspector')
  const snap = () => {
    const viewport = root.children.find((c) => c.className === 'sb2-viewport')
    const inner = viewport?.children[0]?.children[0]
    return { nodes: inner ? inner.children.filter((c) => c.tag === 'g') : [],
      lines: inner ? inner.children.filter((c) => c.tag === 'line') : [],
      title: inner?.children[0]?.textContent ?? '', }
  }
  const drawn = snap()
  return { root, inner, meta, status, search, btn, inspector, snap, drawn }
}

let failures = 0
const check = (name, ok, detail) => { if (!ok) failures++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' -- ' + detail : ''}`) }

// fixture 1: A calls B across specs
{
  const a = specRec('x/a'), b = specRec('y/b')
  const idx = baseIdx([a, b], [{ type: 'calls', from: 'x/a#a1', to: 'y/b#b1', resolved: true, line: 3 }])
  const t = await loadTool(idx)
  check('f1: 2 nodes drawn', t.snap().title.includes('2 nodes, 1 edges'), t.snap().title)
  check('f1: 1 edge drawn, endpoints are real nodes', t.snap().lines.length === 1, `lines=${t.snap().lines.length}`)
  check('f1: meta inter-spec 1', t.meta.some((m) => m.textContent.includes('inter-spec 1')), t.meta.map((m) => m.textContent).join(' | '))
}

// fixture 2: unknown target
{
  const a = specRec('x/a', { fns: ['a1'], calls: 2 })
  const idx = baseIdx([a],
    [{ type: 'calls', from: 'x/a#a1', to: 'x/a#a1', resolved: true, line: 1 },
     { type: 'calls', from: 'x/a#a1', to: 'nonexistent#z', resolved: false, line: 2 }],
    { unresolved: [{ spec: 'x/a', at: 'line 2', name: 'z' }] })
  const t = await loadTool(idx)
  check('f2: no invented node (1 drawn)', t.snap().title.includes('1 nodes'), t.snap().title)
  check('f2: unresolved edge not drawn (0 lines)', t.snap().lines.length === 0, `lines=${t.snap().lines.length}`)
  check('f2: unresolved calls: 1 in meta', t.meta.some((m) => m.textContent.includes('unresolved calls: 1')), t.meta.map((m) => m.textContent).join(' | '))
  check('f2: self-loop hidden: 1', t.meta.some((m) => m.textContent.includes('hidden internal calls 1')), t.meta.map((m) => m.textContent).join(' | '))
}

// fixture 3: identical labels, different ids
{
  const a = specRec('x/dup', { fns: ['a1'], calls: 1 })
  const b = specRec('y/dup', { fns: ['b1'], calls: 1 })
  const idx = baseIdx([a, b],
    [{ type: 'calls', from: 'x/dup#a1', to: 'x/dup#a1', resolved: true, line: 1 },
     { type: 'calls', from: 'y/dup#b1', to: 'y/dup#b1', resolved: true, line: 1 }])
  const t = await loadTool(idx)
  const labels = t.snap().nodes.map((g) => g.attrs['aria-label'])
  check('f3: both specs drawn as distinct nodes', labels.includes('x/dup') && labels.includes('y/dup'), labels.join(', '))
  check('f3: self-loops counted per spec (2)', t.meta.some((m) => m.textContent.includes('hidden internal calls 2')), t.meta.map((m) => m.textContent).join(' | '))
  check('f3: 0 lines (self-loops not drawn at spec level)', t.snap().lines.length === 0, `lines=${t.snap().lines.length}`)
}

// fixture 4: search hides an endpoint
{
  const a = specRec('x/a'), b = specRec('y/b')
  const idx = baseIdx([a, b], [{ type: 'calls', from: 'x/a#a1', to: 'y/b#b1', resolved: true, line: 3 }])
  const t = await loadTool(idx)
  t.search.value = 'x/a'
  t.search.fire('input')
  check('f4: narrowed to 1 node, 0 edges drawn', t.snap().title.includes('1 nodes, 0 edges'), t.snap().title)
  check('f4: counters recount (inter-spec 0)', t.meta.some((m) => m.textContent.includes('inter-spec 0')), t.meta.map((m) => m.textContent).join(' | '))
  t.search.value = ''
  t.search.fire('input')
  check('f4: cleared -> edge restored', t.snap().title.includes('2 nodes, 1 edges'), t.snap().title)
}

// fixture 5: selection shows dependencies (expand)
{
  const a = specRec('x/a', { fns: [{ name: 'a1', line: 1 }, { name: 'a2', line: 2 }], calls: 1 })
  const idx = baseIdx([a], [{ type: 'calls', from: 'x/a#a1', to: 'x/a#a2', resolved: true, line: 2 }])
  const t = await loadTool(idx)
  const specNode = t.drawn.nodes.find((g) => g.attrs['aria-label'] === 'x/a')
  specNode.click()
  check('f5: inspector shows calls count', t.inspector.children.some((c) => c.textContent?.includes('calls 1')), t.inspector.children.map((c) => c.textContent).join(' | '))
  specNode.click() // second click: expand
  const labels = t.snap().nodes.map((g) => g.attrs['aria-label'])
  check('f5: expanded -> fn nodes x/a#a1, x/a#a2', labels.includes('x/a#a1') && labels.includes('x/a#a2'), labels.join(', '))
  check('f5: fn call edge drawn after expand', t.snap().lines.length === 1, `lines=${t.snap().lines.length}`)
  check('f5: self-loop counter drops to 0 when expanded', t.meta.some((m) => m.textContent.includes('hidden internal calls 0')), t.meta.map((m) => m.textContent).join(' | '))
  check('f5: meta names the expanded spec', t.meta.some((m) => m.textContent.includes('expanded: x/a')), t.meta.map((m) => m.textContent).join(' | '))
}

// fixture 6: provenance toggle (artifacts)
{
  const a = specRec('widgets/second-brain', { fns: [], calls: 0 })
  a.kind = 'widget-tool'; a.toolId = 'second-brain'
  const idx = baseIdx([a], [{ type: 'generated_from', from: 'widgets/second-brain', to: 'artifact:public/widgets/second-brain/index.html', resolved: true }], {
    artifacts: [{ id: 'artifact:public/widgets/second-brain/index.html', kind: 'artifact', generatedFrom: 'widgets/second-brain' }],
  })
  const t = await loadTool(idx)
  check('f6: OFF by default, counter names provenance edges: 1', t.meta.some((m) => m.textContent.includes("hidden provenance 1 (toggle 'artifacts')")), t.meta.map((m) => m.textContent).join(' | '))
  check('f6: no artifact node drawn while OFF', !t.snap().nodes.some((g) => String(g.attrs['aria-label']).startsWith('artifact:')), t.snap().nodes.map((g) => g.attrs['aria-label']).join(', '))
  t.btn('artifacts').click()
  check('f6: ON -> artifact node drawn', t.snap().nodes.some((g) => String(g.attrs['aria-label']).startsWith('artifact:')), t.snap().nodes.map((g) => g.attrs['aria-label']).join(', '))
  check('f6: ON -> generated_from edge drawn', t.snap().lines.length === 1, `lines=${t.snap().lines.length}`)
  check('f6: ON -> counter switches to drawn', t.meta.some((m) => m.textContent.includes('hidden provenance 0 (toggle')), t.meta.map((m) => m.textContent).join(' | '))
}

// real generated index smoke
{
  serveIdx = null
  const real = JSON.parse(readFileSync(join(SITE, 'public/widgets/second-brain/spec-index.json'), 'utf8'))
  const t = await loadTool(real)
  check('real: 0 inter-spec edges over the corpus', t.meta.some((m) => m.textContent.includes('inter-spec 0')), t.meta.map((m) => m.textContent).join(' | '))
  check('real: hidden internal calls 5', t.meta.some((m) => m.textContent.includes('hidden internal calls 5')), t.meta.map((m) => m.textContent).join(' | '))
  check('real: provenance edges counted (388 artifacts -> 388 edges)', t.meta.some((m) => m.textContent.includes('hidden provenance 388 (toggle \'artifacts\')')), t.meta.map((m) => m.textContent).join(' | '))
  check('real: every edge endpoint resolves to a drawn spec id', t.snap().nodes.length === real.specs.length, `drawn=${t.snap().nodes.length} specs=${real.specs.length}`)
}

console.log(failures ? `\n${failures} FAIL` : '\nALL PASS')
process.exit(failures ? 1 : 0)
