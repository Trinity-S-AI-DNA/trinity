/**
 * Kit star-dust tokens — host mirror of specs/t27f/vf_theme.t27 + design_system_law.t27.
 * Epic #14158. No second accent language. Forbidden: #00FF88, #FFD700 as product chrome.
 * Law SSOT stays in .t27; this file is thin host glue only.
 */

export const KIT = {
  bg: '#000000',
  ink: '#FFFFFF',
  muted: '#888888',
  metal: '#F8F8F8',
  metalDark: '#C8C8C8',
  dust: '#B0B0B0',
  border: 'rgba(255,255,255,0.08)',
  cardBorder: '#333333',
  surface: '#0A0A0A',
  surfaceInput: '#1A1A1A',
  glassBg: '#000000d1',
  glassBlurPx: 18,
  sendPx: 36,
  hostInsetPx: 16,
  hostRadiusPx: 16,
  tabHPx: 36,
  beamDurationS: 3.2,
  forbidGreen: '#00FF88',
  forbidGold: '#FFD700',
  font: "Outfit, system-ui, sans-serif",
  mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
} as const

/** CSS custom properties for :root / theme hosts (star-dust). */
export const KIT_CSS_VARS = {
  '--bg': KIT.bg,
  '--accent': KIT.metal,
  '--accent-dark': KIT.metalDark,
  '--text': KIT.ink,
  '--muted': KIT.muted,
  '--border': KIT.border,
  '--golden': KIT.dust,
  '--kit-metal': KIT.metal,
  '--kit-dust': KIT.dust,
} as const

/** Particle Text defaults — ui_kit_catalog.t27 PT_* (Wensity canvas-text parity, denser). */
export const PT = {
  text: 'Heading 1',
  fontSize: 64,
  particleSize: 1.6,
  density: 1,
  drift: 0,
  scatter: 48,
  loadDuration: 1,
  morphDuration: 1.4,
  magnetic: 0.35,
  magneticRadius: 100,
  color: KIT.metal,
  as: 'h1' as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'span',
} as const

export type PtKnobs = {
  text: string
  fontSize: number
  particleSize: number
  density: number
  drift: number
  scatter: number
  loadDuration: number
  morphDuration: number
  magnetic: number
  magneticRadius: number
  color: string
  as: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'span'
  replayKey: number
}
