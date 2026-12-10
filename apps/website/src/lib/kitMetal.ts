/**
 * Lesson metal → UI Kit (reuse-first, epic #14158).
 *
 * SSOT (do not invent a second metal stack / do not require npm metal-fx first):
 *   - apps/website/specs/theme/lesson_shell.t27  CSS_LIBDEV  (.ls-tab selected = mfxBeam)
 *   - apps/website/specs/chat/course-chat.t27    CHAT_SEND_* (36px Metal disc + 27-petal)
 *   - apps/website/specs/theme/lesson_t27f_bridge.t27  TOKEN_METAL #f8f8f8
 *   - public/widgets/lesson-shell.css           emitted beam
 *
 * Kit stories that MUST show this live: hud-buttons, button-tab-pill, chat-send, chat-composer, text-md-doc.
 * Optional later: npm `metal-fx` (MIT) wrap — same look, not a parallel language.
 */

export const KIT_METAL = {
  token: '#f8f8f8',
  tokenDim: '#c8d0da',
  tokenDark: '#a8b0ba',
  bg: '#000000',
  sendPx: 36,
  tabHPx: 36,
  beamDurationS: 3.2,
  lawShell: 'apps/website/specs/theme/lesson_shell.t27',
  lawChat: 'apps/website/specs/chat/course-chat.t27',
  lawBridge: 'apps/website/specs/theme/lesson_t27f_bridge.t27',
  hostCss: 'apps/website/public/widgets/lesson-shell.css',
} as const

/** SVG gradient stops for the 27-petal mark — same silver language as mfxBeam / TOKEN_METAL. */
export const KIT_METAL_MARK_STOPS = [
  { offset: '0%', color: '#2a2a2a' },
  { offset: '18%', color: '#a8b0ba' },
  { offset: '32%', color: '#f8f8f8' },
  { offset: '48%', color: '#c8d0da' },
  { offset: '62%', color: '#e8eef6' },
  { offset: '78%', color: '#2a2a2a' },
  { offset: '88%', color: '#d5deea' },
  { offset: '100%', color: '#f8f8f8' },
] as const

/** Exact conic stops from lesson_shell CSS_LIBDEV / .ls-tab[aria-selected=true]. */
export const MFX_CONIC =
  'conic-gradient(from var(--ba),#2a2a2a 0deg,#a8b0ba 48deg,#f8f8f8 78deg,#c8d0da 112deg,#e8eef6 146deg,#2a2a2a 210deg,#d5deea 300deg,#2a2a2a 360deg)'

export const MFX_BEAM_CSS = `@property --ba{syntax:'<angle>';inherits:false;initial-value:0deg}
@keyframes mfxBeam{to{--ba:360deg}}
@keyframes kitMetalSheen{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}
.kit-metal-mark{display:block;overflow:visible}
.kit-metal-mark .kit-metal-sheen{transform-origin:544.547px 455.758px;animation:kitMetalSheen ${KIT_METAL.beamDurationS}s linear infinite}
@media (prefers-reduced-motion:reduce){.uikit-mfx,.kit-mfx{animation:none!important}.kit-metal-mark .kit-metal-sheen{animation:none!important}}`

export function ensureLessonMetalCss() {
  if (typeof document === 'undefined') return
  if (document.getElementById('kit-lesson-mfx')) return
  const s = document.createElement('style')
  s.id = 'kit-lesson-mfx'
  s.textContent = MFX_BEAM_CSS
  document.head.appendChild(s)
}

export const KIT_METAL_STORIES = [
  'hud-buttons',
  'button-metal',
  'button-tab-pill',
  'button-icon-disc',
  'chat-send',
  'chat-composer',
  'text-md-doc',
  'spec-viewer',
] as const
