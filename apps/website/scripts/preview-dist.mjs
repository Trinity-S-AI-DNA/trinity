#!/usr/bin/env node
// One preview: emit lesson-shell from the spec into public and dist, then serve dist.
//   node scripts/preview-dist.mjs
// Health: curl -s http://127.0.0.1:8934/health
import { spawn } from 'node:child_process'
import { copyFileSync, createReadStream, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const SITE = dirname(dirname(fileURLToPath(import.meta.url)))
const ROOT = join(SITE, 'dist')
const PORT = 8934
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.webm': 'video/webm', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.wasm': 'application/wasm' }

// The Spec tab's player (public/play/embed.js) fetches /t27/t27_compiler.wasm.
// Preview serves dist. A shell-only emit does not copy that file, so a fresh
// dist answers HTTP 404 and the player stops.
function syncCompilerWasm() {
  const src = join(SITE, 'public/t27/t27_compiler.wasm')
  const dst = join(ROOT, 't27/t27_compiler.wasm')
  if (!existsSync(src)) {
    console.error('preview: public/t27/t27_compiler.wasm is missing')
    return
  }
  const srcSize = statSync(src).size
  const stale = !existsSync(dst) || statSync(dst).size !== srcSize
  if (!stale) return
  mkdirSync(dirname(dst), { recursive: true })
  copyFileSync(src, dst)
  console.log(`preview: copied t27_compiler.wasm (${srcSize} bytes) public -> dist`)
}

function emit() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['scripts/widget-pages-from-spec.mjs', '--shell-only'], { cwd: SITE, stdio: 'inherit' })
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('emit exit ' + code))))
  })
}

function start() {
  const server = createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1')
    if (url.pathname === '/health') {
      const stampPath = join(ROOT, 'BUILD.json')
      const body = existsSync(stampPath) ? readFileSync(stampPath) : Buffer.from('{"hash":""}\n')
      let hash = ''
      try { hash = JSON.parse(String(body)).hash || '' } catch { /* keep empty */ }
      res.writeHead(200, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        'x-build-hash': hash,
      })
      res.end(body)
      return
    }
    let rel = decodeURIComponent(url.pathname)
    if (rel.endsWith('/')) rel += 'index.html'
    const file = normalize(join(ROOT, rel))
    if (!file.startsWith(ROOT) || !existsSync(file) || statSync(file).isDirectory()) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
      res.end('not found')
      return
    }
    res.writeHead(200, {
      'content-type': TYPES[extname(file)] || 'application/octet-stream',
      'cache-control': 'no-store',
    })
    createReadStream(file).pipe(res)
  })
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`preview http://127.0.0.1:${PORT}/  root ${ROOT}`)
    console.log(`health  http://127.0.0.1:${PORT}/health`)
  })
}

await emit()
syncCompilerWasm()
start()
