// The agent that reads the real chat, in context (owner, 2026-12-10).
//
// ADDITIVE ONLY: the course-chat avatar, send disc and composer are FROZEN
// (owner law 2026-12-09); this strip mounts below the composer and touches
// nothing above it. It renders the kitAgent molecules (kitAgent = the .t27
// registry, WASM-integrated), so the chat shows which agent is on the page
// and in which permission mode — the same surfaces the UI Kit demos.
import { AgPermMode, AgRunningNow, AgStatusLine, ensureAgentKitCss } from '../lib/kitAgent'
import { useEffect, useState } from 'react'

export default function ChatAgentStrip({ context }: { context?: string | null }) {
  const [mode, setMode] = useState<'manual' | 'acceptEdits' | 'plan' | 'auto'>('manual')
  useEffect(() => { ensureAgentKitCss() }, [])
  const where = context ? `kit-curator on ${context}` : 'kit-curator on this page'
  return (
    <div
      data-testid="chat-agent-strip"
      aria-label="Agent context"
      style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '6px 14px 10px', borderTop: '1px solid rgba(255,255,255,0.08)', fontFamily: 'Outfit, system-ui, sans-serif' }}
    >
      <AgStatusLine action={where} elapsed="live" />
      <AgRunningNow count={1} label="1 agent" />
      <AgPermMode mode={mode} onChange={setMode} />
    </div>
  )
}
