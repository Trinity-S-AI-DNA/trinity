// Bundle particles-gl 1.0.6 for the static lesson widget.
// The preview server (:8934) serves dist/ and does not resolve node_modules.
// three is already a website dependency; this file inlines the copy
// particles-gl imports. GLTFLoader is stubbed: the lesson uses SVG and text,
// not 3D models.
//
// Licence: particles-gl is dual-licence (NaughtyDuk). Personal and academic
// use is free. A commercial site (t27.ai) needs a NaughtyDuk licence:
// https://particlesgl.naughtyduk.com
//
//   node scripts/bundle-particles-gl.mjs
// writes public/widgets/particles-gl.js and copies it to dist/widgets/.
import * as esbuild from 'esbuild'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SITE = dirname(dirname(fileURLToPath(import.meta.url)))
const out = join(SITE, 'public/widgets/particles-gl.js')

const stub = {
  name: 'stub-gltf',
  setup(build) {
    build.onResolve({ filter: /GLTFLoader\.js$/ }, (args) => ({
      path: args.path,
      namespace: 'stub-gltf',
    }))
    build.onLoad({ filter: /.*/, namespace: 'stub-gltf' }, () => ({
      contents: 'export class GLTFLoader { load(_u, _ok, _p, bad) { if (bad) bad(new Error("models unused")); } }',
      loader: 'js',
    }))
  },
}

await esbuild.build({
  absWorkingDir: SITE,
  entryPoints: ['node_modules/particles-gl/particlesGL.js'],
  bundle: true,
  format: 'esm',
  outfile: out,
  minify: true,
  legalComments: 'none',
  plugins: [stub],
  logLevel: 'info',
})

const banner = `/* particles-gl@1.0.6 https://particlesgl.naughtyduk.com
   Dual licence: free for personal use. Commercial use on t27.ai needs a NaughtyDuk licence.
   Bundled with the site three. Grain stays about 1.3px (lesson-shell dustWorldSize). */
`
writeFileSync(out, banner + readFileSync(out, 'utf8'))
const dist = join(SITE, 'dist/widgets/particles-gl.js')
mkdirSync(dirname(dist), { recursive: true })
copyFileSync(out, dist)
console.log('wrote', out)
