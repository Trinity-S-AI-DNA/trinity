/**
 * Load particlesGL for Kit Particle Text (reuse dust engine — no second particle stack).
 * Vendor: public/widgets/nn-relu/vendor/particlesGL.js (THREE from node_modules via Vite alias).
 */

type ParticlesGLFn = (opts: Record<string, unknown>) => {
  cleanup: () => void
  updateOptions: (o: Record<string, unknown>) => void
  reflowCloud: (o?: Record<string, unknown>) => void
  options: Record<string, unknown>
} | null

let cached: ParticlesGLFn | null = null
let loading: Promise<ParticlesGLFn> | null = null

export async function loadParticlesGL(): Promise<ParticlesGLFn> {
  if (cached) return cached
  if (loading) return loading
  loading = import('kit-particles-gl')
    .then((m) => {
      const fn = (m as { default: ParticlesGLFn }).default
      cached = fn
      return fn
    })
    .catch(async (err) => {
      // Fallback: dust.bundle does not export particlesGL on window; rethrow with hint.
      loading = null
      throw err instanceof Error ? err : new Error(String(err))
    })
  return loading
}
