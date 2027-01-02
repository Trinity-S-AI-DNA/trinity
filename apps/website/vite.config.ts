import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react-swc'
import fs from 'fs'
import path from 'path'
// Read at config time, so the tag is the hash of the file this build is about
// to copy. Shared with qa/spec-catalog-contract.mjs, which hands the same
// value to the same driver under node -- see that module for why the compiler
// needs a content-addressed URL at all.
import { t27WasmTag } from './scripts/t27-wasm-tag.ts'
import { bootShell, escapeHtml } from './scripts/boot-shell.ts'

/**
 * Write the first screen into index.html at build time: scripts/boot-shell.ts
 * holds the words and the links, and says why they are what they are.
 */
function prerenderHero(): Plugin {
  return {
    name: 'prerender-hero',
    transformIndexHtml(html) {
      const marker = /<div id="boot">[\s\S]*?<!-- \/boot -->/
      if (!marker.test(html)) throw new Error('prerender-hero: #boot block not found in index.html')
      return html.replace(marker, bootShell())
    },
  }
}

/**
 * Emit dist/rss.xml from the same posts.ts the page renders.
 *
 * Generated rather than hand-kept, because a feed that drifts from the site is
 * worse than no feed: it is a second source of truth that nobody looks at until
 * it is wrong. The publisher rsyncs the whole dist tree to the apex, so this
 * lands at https://t27.ai/rss.xml with no change on that side.
 *
 * The posts module is loaded by transpiling it with esbuild rather than by
 * pattern-matching the file, so the feed cannot disagree with what the site
 * shows — if the schema changes, this breaks loudly instead of quietly
 * emitting nonsense.
 */
/**
 * Dev-only mock for the course chat backend. The real backend is offline
 * everywhere reachable from this checkout, so in `pnpm dev` the same-origin
 * /api/course/chat route is served by Vite itself: a probe answers {"ok":true}
 * and a message streams NDJSON deltas followed by {"ok":true}. Never active in
 * production builds (configureServer only runs in dev, and the plugin is gated
 * on mode === 'development').
 */
function courseChatMock(): Plugin {
  const ANSWERS: Record<string, string> = {
    't27-basics': 'That course starts with the Trinity alphabet: 27 registers, one per letter. Ask about a specific register or lesson.',
    'ai-numbers': 'AI numbers here are the GoldenFloat family — φ-based fixed point, not IEEE doubles. Which lesson are you on?',
    'queen-and-hive': 'The Queen orchestrates 26 agents over graph_v2.json; the hive is the runner pool. Ask about a phase or an agent.',
    'vibecoding': 'Vibecoding is spec-first: write the .t27, generate, then test. What are you trying to build?',
  }
  const defaultAnswer = 'That is a good question about this lesson. The assistant is running locally in dev mode; point VITE_CHAT_API_BASE at a real backend for production answers.'
  const answerFor = (course: string, lesson: string): string => {
    const key = Object.keys(ANSWERS).find((k) => course.toLowerCase().includes(k.toLowerCase()))
    const base = key ? ANSWERS[key] : defaultAnswer
    const lessonPart = lesson ? ` (lesson "${lesson}")` : ''
    return base + lessonPart
  }
  return {
    name: 'course-chat-mock',
    configureServer(server) {
      if (server.config.mode !== 'development') return
      server.middlewares.use((req, res, next) => {
        if (req.url !== '/api/course/chat' || req.method !== 'POST') return next()
        let body = ''
        req.on('data', (c: string) => { body += c })
        req.on('end', () => {
          res.writeHead(200, { 'content-type': 'application/x-ndjson', 'cache-control': 'no-cache' })
          const send = (o: Record<string, unknown>) => res.write(JSON.stringify(o) + '\n')
          try {
            const payload = JSON.parse(body || '{}')
            if (payload.probe === true) { send({ ok: true, answer: 'pong' }); res.end(); return }
            const course = String(payload.course ?? '')
            const lesson = String(payload.lesson ?? '')
            const message = String(payload.message ?? '')
            const words = answerFor(course, lesson).split(' ')
            // Echo the reader's own line back as context, so the answer is visibly tied to it.
            const ctxLine = message ? [`You asked: "${message}".`] : []
            let i = 0
            const tick = () => {
              if (i < ctxLine.length) { send({ delta: ctxLine[i] + ' ' }); i++; return setTimeout(tick, 30) }
              if (i < words.length + ctxLine.length) { send({ delta: words[i - ctxLine.length] + ' ' }); i++; return setTimeout(tick, 30) }
              send({ ok: true }); res.end()
            }
            tick()
          } catch {
            res.writeHead(400, { 'content-type': 'application/json' })
            res.end(JSON.stringify({ ok: false, reason: 'bad_request' }))
          }
        })
      })
    },
  }
}

function rssFeed(): Plugin {
  return {
    name: 'rss-feed',
    apply: 'build',
    async closeBundle() {
      const esbuild = await import('esbuild')
      const entry = path.resolve(__dirname, 'src/data/blog/posts.ts')
      const out = path.resolve(__dirname, 'node_modules/.rss-posts.mjs')

      await esbuild.build({
        entryPoints: [entry],
        outfile: out,
        bundle: true,
        format: 'esm',
        platform: 'node',
        logLevel: 'silent',
      })

      const mod = await import(`${out}?t=${Date.now()}`)
      const posts = (mod.publishedPosts?.() ?? []) as Array<{
        slug: string
        title: string
        summary: string
        date: string
        tags: string[]
      }>
      if (!posts.length) throw new Error('rss-feed: publishedPosts() returned nothing')

      const site = 'https://t27.ai'
      const rfc822 = (d: string) => new Date(`${d}T12:00:00Z`).toUTCString()
      const sorted = [...posts].sort((a, b) => (a.date < b.date ? 1 : -1))

      const items = sorted
        .map((p) => {
          const link = `${site}/#/blog/${p.slug}`
          return `    <item>
      <title>${escapeHtml(p.title)}</title>
      <link>${escapeHtml(link)}</link>
      <guid isPermaLink="false">${escapeHtml(p.slug)}</guid>
      <pubDate>${rfc822(p.date)}</pubDate>
      <description>${escapeHtml(p.summary)}</description>
${(p.tags ?? []).map((t) => `      <category>${escapeHtml(t)}</category>`).join('\n')}
    </item>`
        })
        .join('\n')

      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Trinity — measured results</title>
    <link>${site}/#/blog</link>
    <atom:link href="${site}/rss.xml" rel="self" type="application/rss+xml" />
    <description>Measured results and the methods behind them. Every post names what is not proven.</description>
    <language>en</language>
    <lastBuildDate>${rfc822(sorted[0].date)}</lastBuildDate>
${items}
  </channel>
</rss>
`
      const dist = path.resolve(__dirname, 'dist')
      fs.mkdirSync(dist, { recursive: true })
      fs.writeFileSync(path.join(dist, 'rss.xml'), xml, 'utf-8')
      fs.rmSync(out, { force: true })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(() => ({
  // Relative base so the built SPA works wherever it is served from: the apex
  // (t27.ai/) and the project-pages subpath (t27.ai/trinity/) alike. With '/'
  // the subpath deploy asked for /assets/... at the apex root, got 404s, and
  // the page rendered blank. Safe here because routing is HashRouter.
  base: './',
  plugins: [react(), prerenderHero(), rssFeed(), courseChatMock()],
  // Textually replaced, so `t27/t27_compiler.wasm?v=${__T27_WASM_TAG__}` in the
  // bundle is a literal. Deliberately NOT given a fallback: a context that
  // evaluates this identifier without defining it throws a ReferenceError,
  // which is louder than quietly serving the unversioned URL this exists to
  // replace. The node-side gate sets it on globalThis for the same reason.
  define: { __T27_WASM_TAG__: JSON.stringify(t27WasmTag()) },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      // Kit Particle Text — reuse vendor particlesGL (THREE from node_modules). Epic #14158.
      'kit-particles-gl': path.resolve(__dirname, 'public/widgets/nn-relu/vendor/particlesGL.js'),
    },
    // t27-chat is a submodule with its own node_modules (react included).
    // Without dedupe the chat components would bind to a SECOND React copy in
    // the same bundle — two renderers, broken hooks. One React, always.
    dedupe: ['react', 'react-dom', 'react/jsx-runtime', 'react-dom/client'],
  },
  build: {
    rollupOptions: {
      output: {
        // Split the big vendors apart. Previously only `three` was named, so
        // React ended up in a chunk called "three" while react-router (347 kB
        // of source) and framer-motion (425 kB) sat in the entry chunk — any
        // app edit then re-downloaded all of it.
        //
        // Matched by module id, not by package name: framer-motion v12 splits
        // its runtime across motion-dom and motion-utils, which a name list
        // silently misses. Order matters — react-router before react.
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('/react-router')) return 'router'
          if (/\/(framer-motion|motion-dom|motion-utils)\//.test(id)) return 'motion'
          if (/\/(three|@react-three)\//.test(id)) return 'three'
          if (/\/(react|react-dom|scheduler)\//.test(id)) return 'react'
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: ['.gitpod.dev', '.gitpod.io', 'localhost'],
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
}))
