#!/usr/bin/env node
// deploy-verify.mjs -- the 2026-12-18 deploy guard.
//
// The outage: the deploy copied only index-*.js into public/, the chat route
// is code-split, its lazy chunks 404'd and the framed chat crashed to a blank
// box. This script fails the deploy when public/ is not a faithful copy of
// the build output:
//   1. every file in dist/ exists in public/ with the same size
//   2. every asset referenced by public/index.html (and by every embed HTML
//      in public/) exists on disk
//   3. no stale index-*.js/html mismatch: public/index.html's script src
//      must be the dist/index.html's script src (hash parity)
//
// Usage: node scripts/deploy-verify.mjs [--dir dist] [--public public]
import { existsSync, readdirSync, statSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const args = process.argv.slice(2)
const argOf = (flag, dflt) => {
  const i = args.indexOf(flag)
  return i >= 0 && args[i + 1] ? args[i + 1] : dflt
}

const DIST = resolve(argOf('--dir', 'dist'))
const PUBLIC = resolve(argOf('--public', 'public'))

const fail = (msg) => { console.error(`deploy-verify: FAIL ${msg}`); process.exitCode = 1 }
const ok = (msg) => console.log(`deploy-verify: ok   ${msg}`)

if (!existsSync(DIST)) fail(`dist/ not found at ${DIST}`)
if (!existsSync(PUBLIC)) fail(`public/ not found at ${PUBLIC}`)

// 1) dist -> public parity (size-level, enough to catch a partial copy)
if (existsSync(DIST)) {
  const walk = (dir, base = '') => {
    const out = []
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const rel = base ? `${base}/${e.name}` : e.name
      if (e.isDirectory()) out.push(...walk(join(dir, e.name), rel))
      else out.push(rel)
    }
    return out
  }
  const distFiles = walk(DIST)
  let missing = 0
  for (const rel of distFiles) {
    const inPublic = join(PUBLIC, rel)
    if (!existsSync(inPublic)) { fail(`missing in public/: ${rel}`); missing++; continue }
    if (statSync(inPublic).size !== statSync(join(DIST, rel)).size) {
      fail(`size mismatch: ${rel} (dist ${statSync(join(DIST, rel)).size} vs public ${statSync(inPublic).size})`)
      missing++
    }
  }
  if (!missing) ok(`all ${distFiles.length} dist files present in public/ with matching sizes`)
}

// 2) referenced assets exist (index.html + every embed html in public/)
const htmls = []
const scan = (dir, base = '') => {
  if (!existsSync(dir)) return
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${e.name}` : e.name
    if (e.isDirectory()) scan(join(dir, e.name), rel)
    else if (e.name.endsWith('.html')) htmls.push(rel)
  }
}
scan(PUBLIC)
let refs = 0
for (const rel of htmls) {
  const html = readFileSync(join(PUBLIC, rel), 'utf8')
  const dir = rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : ''
  for (const m of html.matchAll(/(?:src|href)="(\.?\/[^"]+\.(?:js|css))"/g)) {
    const url = m[1].replace(/^\.?\//, '')
    refs++
    if (!existsSync(join(PUBLIC, dir, url))) fail(`${rel} references missing asset: ${url}`)
  }
}
if (refs && !process.exitCode) ok(`all ${refs} referenced assets exist across ${htmls.length} html files`)

// 3) entry hash parity: what index.html loads must be what dist built
if (existsSync(join(DIST, 'index.html')) && existsSync(join(PUBLIC, 'index.html'))) {
  const entry = (html) => (html.match(/src="\.?\/?(?:assets\/)?(index-[A-Za-z0-9_-]+\.js)"/) || [])[1]
  const d = entry(readFileSync(join(DIST, 'index.html'), 'utf8'))
  const p = entry(readFileSync(join(PUBLIC, 'index.html'), 'utf8'))
  if (d && p && d !== p) fail(`index.html entry mismatch: dist ${d} vs public ${p}`)
  else if (d && p) ok(`index.html entry parity: ${d}`)
}

if (!process.exitCode) console.log('deploy-verify: PASS')
else console.error('deploy-verify: FAILED — do not deploy')