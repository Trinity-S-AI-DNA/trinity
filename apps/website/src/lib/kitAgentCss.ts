import { ensureLessonMetalCss } from './kitMetal'

/** One stylesheet for the agent slice: shimmer text + the Kit reduced-motion freeze. */
export function ensureAgentKitCss() {
  ensureLessonMetalCss()
  if (typeof document === 'undefined') return
  if (document.getElementById('kit-agent-css')) return
  const s = document.createElement('style')
  s.id = 'kit-agent-css'
  s.textContent = `
  .agent-shimmer{
    background:linear-gradient(90deg,var(--base) 30%,var(--shine) 50%,var(--base) 70%) 200% 0/250% 100% no-repeat;
    -webkit-background-clip:text;background-clip:text;color:transparent;
    animation:agent-shimmer var(--dur,2.8s) linear infinite;
  }
  @keyframes agent-shimmer{to{background-position:-50% 0}}
  .agent-zen{animation:agent-zen .32s ease both}
  @keyframes agent-zen{from{opacity:0;transform:translateY(2px)}to{opacity:1;transform:none}}
  .agent-dot-breathe{animation:agent-breathe 2.6s ease-in-out infinite}
  @keyframes agent-breathe{0%,100%{opacity:1}50%{opacity:.55}}
  @media (prefers-reduced-motion:reduce){
    .agent-shimmer{animation:none;background-position:50% 0;color:var(--base)}
    .agent-zen{animation:none}
    .agent-dot-breathe{animation:none}
  }
  `
  document.head.appendChild(s)
}
