/**
 * Inject frozen course-chat CSS into UI Kit stories (reuse-first).
 * Law: apps/website/specs/chat/course-chat.t27 → courseChat.gen.ts
 * Do not invent a second chat skin.
 */

import {
  CHAT_CSS,
  CHAT_CSS_GLASS,
  CHAT_HOST_INSET_PX,
  CHAT_HOST_RADIUS_PX,
  CHAT_SEND_BG,
  CHAT_SEND_MARK,
  CHAT_AVATAR,
  CHAT_TITLE,
  CHAT_HINT,
  CHAT_PLACEHOLDER,
  CHAT_SEND,
  CHAT_MSG_MAX,
} from './courseChat.gen'

export const KIT_CHAT = {
  insetPx: CHAT_HOST_INSET_PX,
  radiusPx: CHAT_HOST_RADIUS_PX,
  sendBg: CHAT_SEND_BG,
  sendMark: CHAT_SEND_MARK,
  avatar: CHAT_AVATAR,
  title: CHAT_TITLE,
  hint: CHAT_HINT,
  placeholder: CHAT_PLACEHOLDER,
  send: CHAT_SEND,
  msgMax: CHAT_MSG_MAX,
  law: 'apps/website/specs/chat/course-chat.t27',
  composer: 'apps/website/src/components/CourseChatComposer.tsx',
} as const

/** Kit-scoped host so .cc layout (fixed) becomes a story card. */
const KIT_CHAT_HOST_CSS = `
.kit-chat-host{position:relative;width:100%;max-width:340px;min-height:420px;border-radius:${CHAT_HOST_RADIUS_PX}px;overflow:hidden}
.kit-chat-host .cc{position:relative!important;inset:auto!important;top:auto!important;right:auto!important;bottom:auto!important;left:auto!important;width:100%!important;height:100%!important;min-height:420px;z-index:1;border-radius:${CHAT_HOST_RADIUS_PX}px}
.kit-chat-host .cc-x,.kit-chat-host .cc-open{display:none!important}
.kit-chat-story{width:100%;max-width:360px}
`

export function ensureCourseChatCss() {
  if (typeof document === 'undefined') return
  if (document.getElementById('kit-course-chat-css')) return
  const s = document.createElement('style')
  s.id = 'kit-course-chat-css'
  s.textContent = `${CHAT_CSS}\n${CHAT_CSS_GLASS}\n${KIT_CHAT_HOST_CSS}`
  document.head.appendChild(s)
}
