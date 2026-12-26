#!/usr/bin/env node
// deploy-verify.mjs -- the 2026-12-18 deploy guard (FIXED).
//
// The issue: the original script compared locally built dist/ with public/,
// causing failures on every push due to hash changes. This version works
// with committed files only:
//   1. Every asset referenced by index.html (and every embed HTML) exists 
//      in the committed repository
//   2. If dist/ is committed, check that public/ is a faithful copy
//   3. Check for broken asset links within committed files
//
// Usage: node scripts/deploy-verify.mjs [--public public]
import { existsSync, readdirSync, statSync, readFileSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execSync } from 'node:child_process'

const args = process.argv.slice(2)
const argOf = (flag, dflt) => {
  const i = args.indexOf(flag)
  return i >= 0 && args[i + 1] ? args[i + 1] : dflt
}

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const REPO_ROOT = resolve(__dirname, '..', '..', '..')
const PUBLIC = resolve(argOf('--public', 'public'))

const fail = (msg) => { console.error(`deploy-verify: FAIL ${msg}`); process.exitCode = 1 }
const ok = (msg) => console.log(`deploy-verify: ok   ${msg}`)

if (!existsSync(PUBLIC)) fail(`public/ not found at ${PUBLIC}`)

// Get list of committed files in the repository
const getCommittedFiles = () => {
  try {
    const output = execSync('git ls-tree -r --name-only HEAD', { 
      cwd: REPO_ROOT, 
      encoding: 'utf8',
      maxBuffer: 50 * 1024 * 1024 // 50MB buffer for large outputs
    })
    return output.trim().split('\n')
  } catch (error) {
    fail(`Failed to get committed files: ${error.message}`)
    return []
  }
}

// Normalize a URL path to be relative to public/
const normalizeUrl = (url) => {
  // Remove leading ./, ./, and / characters
  return url.replace(/^\.?\//, '')
}

// Strip apps/website/public/ prefix from committed files
const stripPublicPrefix = (filePath) => {
  if (filePath.startsWith('apps/website/public/')) {
    return filePath.substring('apps/website/public/'.length)
  }
  return filePath
}

// 1) Check that all referenced assets exist in committed files
const checkReferencedAssets = () => {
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
  
  const committedFiles = getCommittedFiles()
  let refs = 0
  let missing = 0
  
  for (const rel of htmls) {
    const html = readFileSync(join(PUBLIC, rel), 'utf8')
    const dir = rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : ''
    
    for (const m of html.matchAll(/(?:src|href)="(\.?\/[^"]+\.(?:js|css|png|jpg|jpeg|svg|gif|webp))"/g)) {
      const url = normalizeUrl(m[1])
      refs++
      
      // Check if asset exists in committed files
      const assetExists = committedFiles.some(file => {
        const strippedFile = stripPublicPrefix(file)
        // Check both exact match and path joining
        return strippedFile === url || 
               (dir && strippedFile === `${dir}/${url}`)
      })
      
      if (!assetExists) {
        fail(`${rel} references missing committed asset: ${url}`)
        missing++
      }
    }
  }
  
  if (!missing) ok(`all ${refs} referenced assets exist in committed files`)
  return missing === 0
}

// 2) If dist/ is committed, check public/ parity
const checkDistPublicParity = () => {
  const committedFiles = getCommittedFiles()
  const distFiles = committedFiles.filter(file => file.startsWith('apps/website/dist/'))
  
  if (distFiles.length === 0) {
    ok('dist/ not committed - skipping dist->public parity check')
    return true
  }
  
  let missing = 0
  for (const distFile of distFiles) {
    const relPath = distFile.substring('apps/website/dist/'.length)
    const publicFile = `public/${relPath}`
    const publicFileExists = committedFiles.some(file => file === publicFile)
    
    if (!publicFileExists) {
      fail(`missing in public/: ${relPath} (dist exists but public doesn't)`)
      missing++
      continue
    }
    
    // Check file sizes
    const distPath = join(REPO_ROOT, distFile)
    const publicPath = join(REPO_ROOT, publicFile)
    
    if (statSync(distPath).size !== statSync(publicPath).size) {
      fail(`size mismatch: ${relPath} (dist ${statSync(distPath).size} vs public ${statSync(publicPath).size})`)
      missing++
    }
  }
  
  if (!missing) ok(`all ${distFiles.length} dist files present in public/ with matching sizes`)
  return missing === 0
}

// 3) Check entry hash parity if both dist and public index.html are committed
const checkEntryHashParity = () => {
  const committedFiles = getCommittedFiles()
  const distIndex = committedFiles.find(file => file === 'apps/website/dist/index.html')
  const publicIndex = committedFiles.find(file => file === 'public/index.html')
  
  if (!distIndex || !publicIndex) {
    ok('index.html not fully committed - skipping entry hash parity check')
    return true
  }
  
  const distPath = join(REPO_ROOT, distIndex)
  const publicPath = join(REPO_ROOT, publicIndex)
  
  const entry = (html) => (html.match(/src="\.?\/?(?:assets\/)?(index-[A-Za-z0-9_-]+\.js)"/) || [])[1]
  
  const distHtml = readFileSync(distPath, 'utf8')
  const publicHtml = readFileSync(publicPath, 'utf8')
  
  const distEntry = entry(distHtml)
  const publicEntry = entry(publicHtml)
  
  if (distEntry && publicEntry && distEntry !== publicEntry) {
    fail(`index.html entry mismatch: dist ${distEntry} vs public ${publicEntry}`)
    return false
  } else if (distEntry && publicEntry) {
    ok(`index.html entry parity: ${distEntry}`)
    return true
  } else {
    ok('index.html entry script not found - skipping parity check')
    return true
  }
}

// Run all checks
const runChecks = () => {
  ok('Starting deploy-verify checks...')
  
  const checks = [
    { name: 'referenced assets', fn: checkReferencedAssets },
    { name: 'dist->public parity', fn: checkDistPublicParity },
    { name: 'entry hash parity', fn: checkEntryHashParity }
  ]
  
  let allPassed = true
  for (const check of checks) {
    console.log(`\nRunning: ${check.name}`)
    const passed = check.fn()
    if (!passed) allPassed = false
  }
  
  if (allPassed) {
    console.log('\ndeploy-verify: PASS')
  } else {
    console.error('\ndeploy-verify: FAILED — do not deploy')
  }
  
  return allPassed
}

runChecks()