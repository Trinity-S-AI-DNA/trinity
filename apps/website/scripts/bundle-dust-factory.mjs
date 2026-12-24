// Bundle dust theme factory (all registered themes + one particlesGL).
// Law: specs/theme/dust_theme_factory.t27
// Out: public/widgets/dust/dust.bundle.js (shared) + copy to nn-relu.
//
//   node scripts/bundle-dust-factory.mjs
import * as esbuild from 'esbuild'
import { copyFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SITE = dirname(dirname(fileURLToPath(import.meta.url)))
const entry = join(SITE, 'public/widgets/nn-relu/dust.js')
const outShared = join(SITE, 'public/widgets/dust/dust.bundle.js')
const outLegacy = join(SITE, 'public/widgets/nn-relu/dust.bundle.js')
const distShared = join(SITE, 'dist/widgets/dust/dust.bundle.js')
const distLegacy = join(SITE, 'dist/widgets/nn-relu/dust.bundle.js')

mkdirSync(dirname(outShared), { recursive: true })

await esbuild.build({
  absWorkingDir: SITE,
  entryPoints: [entry],
  bundle: true,
  format: 'iife',
  globalName: 'T27DustMod',
  outfile: outShared,
  minify: false,
  legalComments: 'none',
  logLevel: 'info',
  footer: {
    js: 'window.T27Dust={mount:T27DustMod.mount,flush:T27DustMod.flush,morphTo:T27DustMod.morphTo,morphScene:T27DustMod.morphScene,words:T27DustMod.words};',
  },
})

copyFileSync(outShared, outLegacy)
mkdirSync(dirname(distShared), { recursive: true })
mkdirSync(dirname(distLegacy), { recursive: true })
copyFileSync(outShared, distShared)
copyFileSync(outShared, distLegacy)

const dustPublic = join(SITE, 'public/widgets/dust')
const dustDist = join(SITE, 'dist/widgets/dust')
mkdirSync(dustDist, { recursive: true })
for (const name of ['factory.js', 'README.md']) {
  const src = join(dustPublic, name)
  if (existsSync(src)) copyFileSync(src, join(dustDist, name))
}
const themes = join(dustPublic, 'themes')
const themesDist = join(dustDist, 'themes')
if (existsSync(themes)) {
  mkdirSync(themesDist, { recursive: true })
  for (const f of readdirSync(themes)) {
    if (f.endsWith('.js')) copyFileSync(join(themes, f), join(themesDist, f))
  }
}

console.log('wrote', outShared)
console.log('synced', distShared)
