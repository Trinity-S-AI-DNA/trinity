/**
 * THE ENGRAVING OF ONE PASSPORT. Real passports carry fine woven lines nobody
 * can redraw by hand; ours are drawn from the number, so two passports never
 * share a pattern and one passport always has the same. Pure: the screen draws
 * the paths as SVG and the picture draws them on a canvas.
 */

/** xmur3 into mulberry32: small, well mixed, the same in every browser. */
function draws(seed: string): () => number {
  let h = 1779033703 ^ seed.length
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const path = (points: Array<[number, number]>, close: boolean) =>
  `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}${close ? 'Z' : ''}`

/** Closed curves around 0,0 inside a circle of radius 100. The middle is open. */
export function rosette(number: string): string[] {
  const next = draws(number)
  // Threes all the way: the petals come in 9, 12, 15 or 18, the weave in 3 or 6.
  const petals = 9 + 3 * Math.floor(next() * 4)
  const weave = 3 + 3 * Math.floor(next() * 2)
  const depth = 0.045 + next() * 0.03
  const turn = next() * Math.PI
  const count = 13
  return Array.from({ length: count }, (_, k) => {
    const t = k / (count - 1)
    const base = 63 + 27 * t
    return path(
      Array.from({ length: 360 }, (_, i) => {
        const a = (i / 360) * Math.PI * 2
        const r =
          base *
          (1 +
            depth * Math.cos(petals * a + turn + t * Math.PI * 2) +
            0.018 * Math.cos(weave * a - turn * 2 + t * Math.PI))
        return [r * Math.cos(a), r * Math.sin(a)] as [number, number]
      }),
      true
    )
  })
}

/** Five waves that cross each other: the seam between the card and its code lines. */
export function braid(number: string, width: number, height: number): string[] {
  const next = draws(`${number}~`)
  const waves = 9 + 3 * Math.floor(next() * 4)
  const lean = next() * Math.PI
  return Array.from({ length: 5 }, (_, k) =>
    path(
      Array.from({ length: 241 }, (_, i) => {
        const x = i / 240
        const swell = 0.55 + 0.45 * Math.cos(x * Math.PI * 6 + lean)
        const y = Math.sin(x * waves * Math.PI * 2 + (k * Math.PI * 2) / 5)
        return [x * width, height / 2 + (y * swell * height) / 2] as [
          number,
          number,
        ]
      }),
      false
    )
  )
}
