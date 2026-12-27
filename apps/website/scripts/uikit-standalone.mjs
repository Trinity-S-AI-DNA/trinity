#!/usr/bin/env node
// uikit-standalone.mjs -- the whole UI Kit as one folder: the story catalogue, the
// agents' guide, the particle factory and the spec viewer with its compiler. The folder
// is what https://t27.ai/uikit/ serves; it reads nothing outside itself, so publishing it
// adds files and changes no other page.
//
// Run:  node scripts/uikit-standalone.mjs OUT_DIR
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { REPO_ROOT } from './agents-from-specs.mjs'

const esbuild = createRequire(import.meta.url)(process.env.ESBUILD ?? 'esbuild')
const SITE = join(REPO_ROOT, 'apps/website')
const OUT = resolve(process.argv[2] ?? join(SITE, 'dist-uikit'))
if (OUT === '/' || SITE.startsWith(OUT)) { console.error(`refusing to write to ${OUT}`); process.exit(1) }
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true })
const swap = (text, from, to) => { if (!text.includes(from)) throw new Error(`nothing to replace: ${from}`); return text.replaceAll(from, to) }

// The viewer asks for specs by path; the ones the stories name travel with the page.
const SPECS = ['specs/t27f/ui_kit_agents_guide.t27', 'specs/t27f/ui_kit_story_template.t27', 'specs/t27f/ui_kit_agent.t27', 'specs/t27f/app/kit-controls.t27', 'specs/t27f/app/kit-dust.t27']
const CORPUS = ['specs/t27f/ui_kit.t27', 'specs/t27f/vf_storybook.t27', 'specs/uikit/stories.t27']
const copy = (from, to) => { mkdirSync(dirname(join(OUT, to)), { recursive: true }); cpSync(from, join(OUT, to), { recursive: true }) }
for (const s of SPECS) copy(join(REPO_ROOT, s), `t27/files/${s}`)
for (const s of CORPUS) copy(join(SITE, 'public/t27/files', s), `t27/files/${s}`)
copy(join(SITE, 'public/t27/t27_compiler.wasm'), 't27/t27_compiler.wasm')
for (const f of ['embed.html', 'embed.js', 'site.js', 'rtl.js', 'shell.js', 't27run.js', 'player.t27']) copy(join(SITE, 'public/play', f), `play/${f}`)
for (const f of ['fonts', 'favicon.svg', 'ghashtag-avatar.jpg']) copy(join(SITE, 'public', f), f)
copy(join(SITE, 'public/uikit'), '.')   // agents.t27, template.t27, studio/, netlist/
copy(join(SITE, 'src/index.css'), 'site.css')

const built = await esbuild.build({
  stdin: { resolveDir: join(SITE, 'src'), loader: 'tsx', contents: `import { createRoot } from 'react-dom/client'
import UIKit from './pages/UIKit'
if (!/story=/.test(location.hash)) try { history.replaceState(null, '', '#/uikit?story=agents-guide') } catch { /* a sandbox may refuse */ }
createRoot(document.getElementById('root')!).render(<UIKit />)` },
  bundle: true, write: false, format: 'esm', jsx: 'automatic', legalComments: 'eof', target: 'es2022', minifySyntax: true,
  nodePaths: process.env.NODE_PATH?.split(':') ?? [],
  define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env.BASE_URL': '""' },
})
let js = built.outputFiles[0].text
for (const [from, to] of [
  // The chat page is not in this folder; it is the site's own, one level up.
  ['widgets/t27-chat/index.html', '/widgets/t27-chat/index.html'],
  ['https://t27.ai/uikit/netlist/', 'netlist/'], ['"uikit/"', '""'],
]) js = swap(js, from, to)
writeFileSync(join(OUT, 'uikit.js'), js)
writeFileSync(join(OUT, 'index.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>T27 UI Kit</title>
<meta name="claude:search" content="T27 UI Kit: the full live story catalogue of the T27 design system, a guide for agents written in .t27, and the particle factory that builds words, logos and pictures from star particles. Black, white and silver, t27 and paper themes, a spec viewer with the t27 compiler.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="The whole T27 UI Kit on one page: components, a guide for agents in .t27, and the particle factory.">
<link rel="canonical" href="https://t27.ai/uikit/"><link rel="icon" href="favicon.svg"><link rel="stylesheet" href="site.css"><style>
@font-face{font-family:Outfit;src:url(fonts/outfit-latin.woff2) format('woff2');font-weight:100 900;font-display:swap}
@font-face{font-family:'JetBrains Mono';src:url(fonts/jetbrains-mono-latin.woff2) format('woff2');font-weight:100 800;font-display:swap}
@font-face{font-family:'JetBrains Mono';src:url(fonts/jetbrains-mono-cyrillic.woff2) format('woff2');font-weight:100 800;font-display:swap;unicode-range:U+0400-052F}
body{padding:0}</style><script>
// On t27.ai the Kit lives inside the HUD: its address alone opens there. A link to one story, or ?solo, stays here.
if (self === top && location.host === 't27.ai' && !/story=/.test(location.hash) && !/[?&]solo/.test(location.search)) location.replace((/[?&]lang=ru/.test(location.search) || /^ru/.test(navigator.language) ? '/ru/' : '/en/') + '#v-uikit')
</script></head><body><div id="root"></div><noscript>The Kit draws its components live and needs JavaScript. The guide for agents is plain text: <a href="agents.t27">agents.t27</a></noscript><script type="module" src="uikit.js"></script></body></html>
`)
console.log(`uikit-standalone: ${OUT}, uikit.js ${(js.length / 1024).toFixed(0)} KB`)
