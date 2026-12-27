/**
 * Kit Agent Behavior — atoms/molecules systematized from DeepSeek Harness (dsh),
 * local open source at /Users/playra/deepseek-harness (packages/client/ui-*),
 * plus the cross-agent patterns the owner reviewed (Hermes status line, Claude
 * Code permission modes / subagent attribution, assistant-ui terminal block).
 *
 * Owner law: Kit = SSOT. This file inherits dust tokens + metal beam
 * (kitTokens / kitMetal) — never a parallel Material look.
 *
 * LAYOUT LAW (owner review 2026-12-10): calm rows, no boxes. Rows separate by
 * a thin KIT.border hairline; no rounded chips — a tag is plain gray text;
 * motion marks life: AgentShimmer only on the states that are running NOW
 * (running tool call, "what the agent is doing now", pending approval).
 * Everything settled, waiting or failed stays static.
 *
 * TAXONOMY (atom vs molecule, source → kit id):
 *   ATOMS
 *     agent_state_dot   ← dsh ui-primitives/StateDot   (done|warning|ongoing|error|idle)
 *     agent_pill        ← dsh ui-primitives/Pill       (interactive ⇄ static)
 *     agent_tag         ← dsh ui-primitives/Tag        (plain gray text, no border)
 *     agent_glyph       ← dsh keyed toolviews wire names (bash/read/search/web/write/ask)
 *     agent_shimmer     ← Wensity text-shimmer law on KIT colors (active states only)
 *   MOLECULES
 *     agent_status      ← Hermes "what the agent is doing now" line + time
 *     agent_tool_call   ← dsh ui-tool ToolCallTree row (phase: preparing|start|result)
 *     agent_tool_tree   ← dsh ui-tool ToolCallTree (composed rows)
 *     agent_terminal    ← assistant-ui terminal block (command + exit code)
 *     agent_perm_mode   ← Claude Code permission modes (manual/acceptEdits/plan/auto)
 *     agent_approval    ← dsh ApprovalCard + Claude Code subagent attribution
 *     agent_plan        ← dsh PlanCard/PlanPreview (step checklist)
 *     agent_subagent    ← dsh SubagentsSection + HeaderLineage
 *     agent_session     ← dsh ui-session-status (read/unread/failed)
 *     agent_scene       ← ours: full composition (the "better" proof)
 *   BACKLOG
 *     agent_thinking    ← dsh client-ui-cot-translation
 *     agent_timeline    ← dsh ui-trajectory TrajectoryTimeline / Arc UI shared axis
 *     agent_questions   ← dsh ui-user-questions ask-question-row
 *     agent_grant       ← assistant-ui permission grant (capability with scope)
 *
 * Where ours is better (concrete, dsh compared from source):
 *   1. StateDot 'ongoing' rotates the shared mfxBeam ring — dsh runs a private
 *      1.5s clock per loader; ours is phase-aligned by construction.
 *   2. Colors only from KIT — no second palette can drift in.
 *   3. One shimmer law: text moves iff its state is running now, and pauses
 *      offscreen / in a hidden tab (dsh loaders spin unconditionally).
 */

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { KIT } from './kitTokens'
import { ensureLessonMetalCss, MFX_CONIC, KIT_METAL } from './kitMetal'
// The catalog is authored in .t27 and integrated through the real compiler:
// specs/t27f/ui_kit_agent.t27 -> WASM -> scripts/agent-kit-from-spec.mjs -> this gen.
import { AGENT_KIT_COMPONENTS, AGENT_KIT_LAWS, AGENT_KIT_SCHEMA_VERSION, type AgentKitComponent } from './kitAgent.gen'

/** The .t27 registry, as the WASM compiler read it. The host renders THIS, not its own list. */
export const KIT_AGENT_REGISTRY: readonly AgentKitComponent[] = AGENT_KIT_COMPONENTS
export const KIT_AGENT_LAWS: readonly string[] = AGENT_KIT_LAWS
export const KIT_AGENT_SCHEMA_VERSION: number = AGENT_KIT_SCHEMA_VERSION

// ── tokens (agent slice reads the same KIT law — no new colors) ─────────────
const HAIR = `1px solid ${KIT.border}`
const ROW: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '8px 0',
  borderBottom: HAIR,
  minHeight: 32,
}
/**
 * Compact row — the same calm row without the tall padding, for hosts that put
 * the agent kit inside a narrow column (the chat footer is ~320px wide). A full
 * ROW there wraps the status text onto three lines and pushes the log out of
 * the panel, so the compact form keeps the hairline but drops the padding.
 */
const ROW_COMPACT: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  padding: '2px 0',
  borderBottom: HAIR,
  minHeight: 0,
}
const MONO = KIT.mono

/** dsh StateDot semantic, Kit-colored: metal=ongoing, dust=done; warn/error keep their
 * semantic hues. done glows faintly, warning/error breathe (LAW_AGENT_BREATH),
 * idle is a hollow ring — a resting subject is drawn as an outline, not a gray blob. */
export const AGENT_STATE = {
  done: { color: KIT.dust, label: 'done' },
  warning: { color: '#C8A85A', label: 'attention' },
  ongoing: { color: KIT.metal, label: 'ongoing' },
  error: { color: '#C85A5A', label: 'error' },
  idle: { color: '#555555', label: 'idle' },
} as const
export type AgState = keyof typeof AGENT_STATE

const beamRing = (edge: number): CSSProperties => ({
  background: `linear-gradient(${KIT.bg},${KIT.bg}) padding-box, ${MFX_CONIC} border-box`,
  border: '2px solid transparent',
  borderRadius: '50%',
  animation: `mfxBeam ${KIT_METAL.beamDurationS}s linear infinite`,
  width: edge,
  height: edge,
})

// ── ATOMS ────────────────────────────────────────────────────────────────────

/** agent_state_dot — one tracked subject's state; every state has its own character:
 * done glows, warning/error breathe, ongoing is the shared metal beam, idle is hollow. */
export function AgStateDot({ state, edge = 8 }: { state: AgState; edge?: number }) {
  const s = AGENT_STATE[state]
  if (state === 'ongoing') return <span aria-hidden="true" style={{ display: 'inline-block', flex: 'none', ...beamRing(edge) }} />
  if (state === 'idle') {
    return (
      <span
        data-state={state}
        aria-hidden="true"
        style={{ display: 'inline-block', flex: 'none', width: edge, height: edge, borderRadius: '50%', border: `1.5px solid ${KIT.muted}`, background: 'transparent' }}
      />
    )
  }
  const breathe = state === 'warning' || state === 'error'
  return (
    <span
      data-state={state}
      aria-hidden="true"
      className={breathe ? 'agent-dot-breathe' : undefined}
      style={{
        display: 'inline-block', flex: 'none', width: edge, height: edge, borderRadius: '50%',
        background: s.color,
        boxShadow: state === 'done'
          ? `0 0 ${edge * 0.9}px ${KIT.dust}66, 0 0 ${edge * 0.35}px ${KIT.dust}99`
          : `0 0 ${edge * 0.8}px ${s.color}55`,
      }}
    />
  )
}

/** agent_pill — capsule chip; interactive when onClick is given (dsh Pill law). */
export function AgPill({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: ReactNode }) {
  const base: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    height: 24,
    padding: '0 10px',
    borderRadius: 999,
    fontSize: 12,
    lineHeight: 1,
    color: active ? KIT.metal : KIT.dust,
    cursor: onClick ? 'pointer' : 'default',
    ...(active
      ? { background: `linear-gradient(${KIT.bg},${KIT.bg}) padding-box, ${MFX_CONIC} border-box`, border: '1px solid transparent', animation: `mfxBeam ${KIT_METAL.beamDurationS}s linear infinite` }
      : { border: `1px solid ${KIT.cardBorder}`, background: 'transparent' }),
    fontFamily: 'inherit',
    whiteSpace: 'nowrap',
  }
  if (!onClick) return <span style={base}>{children}</span>
  return <button type="button" aria-pressed={active} onClick={onClick} style={{ ...base, font: 'inherit' }}>{children}</button>
}

/** agent_tag — a quiet tone chip: tinted field, hairline of the same hue, mono label.
 * Still law-abiding (no rounded pills, no heavy chrome) but it READS as designed. */
export function AgTag({ tone = 'neutral', children, dot }: { tone?: 'neutral' | 'metal' | 'warn' | 'error'; children: ReactNode; dot?: boolean }) {
  const hue = tone === 'metal' ? KIT.metal : tone === 'warn' ? AGENT_STATE.warning.color : tone === 'error' ? AGENT_STATE.error.color : KIT.dust
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      padding: '2px 8px', borderRadius: 6,
      background: `color-mix(in srgb, ${hue} 12%, transparent)`,
      border: `1px solid color-mix(in srgb, ${hue} 32%, transparent)`,
      fontFamily: MONO, fontSize: 11, lineHeight: '16px', color: tone === 'neutral' ? KIT.dust : hue,
      whiteSpace: 'nowrap',
    }}>
      {dot && <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: '50%', background: hue, flex: 'none' }} />}
      {children}
    </span>
  )
}

/** agent_glyph — wire-name keyed glyph per tool family (dsh keyed toolview dispatch). */
const GLYPHS: Record<string, string> = {
  bash: '▸', read: '⌕', search: '⌕', web: '◉', write: '✎', edit: '✎', ask: '?', todo: '☑', plan: '☐',
}
export function AgGlyph({ tool }: { tool: string }) {
  const g = GLYPHS[tool.toLowerCase()] ?? '·'
  return <span aria-hidden="true" style={{ fontFamily: MONO, color: KIT.dust, width: 14, textAlign: 'center', display: 'inline-block' }}>{g}</span>
}

// ── agent_shimmer ────────────────────────────────────────────────────────────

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

/** Live only while on screen and the tab is visible (Wensity law: no wasted motion). */
function useShimmerLive(ref: React.RefObject<HTMLElement | null>): boolean {
  const [live, setLive] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') { setLive(true); return }
    let onScreen = false
    const update = () => setLive(onScreen && !document.hidden)
    const io = new IntersectionObserver((entries) => { onScreen = entries[0]?.isIntersecting ?? false; update() })
    io.observe(el)
    document.addEventListener('visibilitychange', update)
    update()
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', update) }
  }, [ref])
  return live
}

/** agent_shimmer — the ONLY moving text in the group; base/shine come from KIT. */
export function AgShimmer({ text, duration = 2, style }: { text: string; duration?: number; style?: CSSProperties }) {
  const ref = useRef<HTMLSpanElement | null>(null)
  const live = useShimmerLive(ref)
  return (
    <span
      ref={ref}
      className="agent-shimmer"
      style={{
        ...style,
        ['--base' as string]: KIT.dust,
        ['--shine' as string]: KIT.metal,
        ['--dur' as string]: `${duration}s`,
        animationPlayState: live ? 'running' : 'paused',
      }}
    >
      {text}
    </span>
  )
}

// ── MOLECULES ────────────────────────────────────────────────────────────────

export type AgPhase = 'preparing' | 'start' | 'result'

/**
 * agent_tool_call — one call row across its three wire phases (dsh law).
 * Minimal row: one state dot + tool name + argument, counter gray at the right.
 * An active row (preparing / start) carries no dot — its tool NAME shimmers,
 * so the eye finds the live work without hunting for a spinner.
 */
export function AgToolCallRow({ phase, tool, summary, meta, children, defaultOpen }: {
  phase: AgPhase
  tool: string
  summary: string
  meta?: string
  children?: ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(!!defaultOpen)
  const active = phase !== 'result'
  return (
    <div style={{ ...ROW, alignItems: 'stretch', flexDirection: 'column', gap: 0 }} data-phase={phase} data-testid="agent-tool-call">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 32 }}>
        {!active && <AgStateDot state="done" />}
        <span style={{ fontFamily: MONO, fontSize: 12, color: active ? undefined : KIT.metal }}>
          {active ? <AgShimmer text={tool} /> : tool}
        </span>
        <span style={{ color: KIT.dust, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12.5 }}>{summary}</span>
        {meta && <span style={{ fontFamily: MONO, fontSize: 11, color: KIT.muted }}>{meta}</span>}
        {children && (
          <button
            type="button"
            onClick={() => setOpen(v => !v)}
            aria-expanded={open}
            style={{ background: 'none', border: 0, color: KIT.muted, fontSize: 10, cursor: 'pointer', padding: '0 2px', fontFamily: 'inherit' }}
            aria-label={open ? 'Collapse' : 'Expand'}
          >{open ? '▾' : '▸'}</button>
        )}
      </div>
      {children && open && (
        <div style={{ padding: '6px 0 4px 22px', color: KIT.muted, fontSize: 12, lineHeight: 1.55, fontFamily: MONO, whiteSpace: 'pre-wrap' }}>{children}</div>
      )}
    </div>
  )
}

/** agent_status — the one line saying what the agent is doing now (Hermes law). */
export function AgStatusLine({ action, elapsed, compact }: { action: string; elapsed?: string; compact?: boolean }) {
  return (
    <div style={compact ? { ...ROW_COMPACT, minWidth: 0 } : ROW} data-testid="agent-status">
      {compact ? (
        <AgShimmer text={action} style={{ flex: '1 1 auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} />
      ) : (
        <AgShimmer text={action} />
      )}
      {elapsed && <span style={{ marginLeft: 'auto', flex: 'none', fontFamily: MONO, fontSize: 11, color: KIT.muted }}>{elapsed}</span>}
    </div>
  )
}

/** agent_terminal — command + exit code, output under the disclosure (assistant-ui law). */
export function AgTerminalRow({ command, exit, output, duration }: { command: string; exit: number; output?: string; duration?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ ...ROW, alignItems: 'stretch', flexDirection: 'column', gap: 0 }} data-testid="agent-terminal">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 32 }}>
        <span aria-hidden="true" style={{ fontFamily: MONO, color: KIT.muted }}>▸</span>
        <span style={{ fontFamily: MONO, fontSize: 12, color: KIT.ink, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{command}</span>
        {duration && <span style={{ fontFamily: MONO, fontSize: 11, color: KIT.muted }}>{duration}</span>}
        <span style={{ fontFamily: MONO, fontSize: 11, color: exit === 0 ? KIT.muted : AGENT_STATE.error.color }}>exit {exit}</span>
        {output && (
          <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open} style={{ background: 'none', border: 0, color: KIT.muted, fontSize: 10, cursor: 'pointer', padding: '0 2px', fontFamily: 'inherit' }} aria-label={open ? 'Collapse output' : 'Expand output'}>{open ? '▾' : '▸'}</button>
        )}
      </div>
      {output && open && (
        <div style={{ padding: '6px 0 4px 22px', color: KIT.muted, fontSize: 12, lineHeight: 1.55, fontFamily: MONO, whiteSpace: 'pre-wrap' }}>{output}</div>
      )}
    </div>
  )
}

/** agent_perm_mode — Claude Code permission modes; active reads metal with an underline. */
const PERM_MODES = ['manual', 'acceptEdits', 'plan', 'auto'] as const
export type AgPermMode = (typeof PERM_MODES)[number]
export function AgPermMode({ mode, onChange, compact }: { mode: AgPermMode; onChange?: (m: AgPermMode) => void; compact?: boolean }) {
  const permRowStyle: CSSProperties = compact
    ? { ...ROW_COMPACT, maxWidth: 234, flexShrink: 0 }
    : { ...ROW, maxWidth: 338, flexShrink: 0 }
  return (
    <div style={permRowStyle} data-testid="agent-perm-mode" role="radiogroup" aria-label="Permission mode">
      {PERM_MODES.map((m, i) => (
        <span key={m} style={{ display: 'inline-flex', alignItems: 'center', gap: compact ? 4 : 8, flexShrink: 0 }}>
          {i > 0 && <span aria-hidden="true" style={{ color: KIT.muted, opacity: 0.4 }}>·</span>}
          <button
            type="button"
            role="radio"
            aria-checked={mode === m}
            onClick={onChange ? () => onChange(m) : undefined}
            style={{
              background: 'none', border: 0, padding: 0, cursor: onChange ? 'pointer' : 'default',
              fontFamily: MONO, fontSize: compact ? 11 : 12,
              color: mode === m ? KIT.metal : KIT.muted,
              borderBottom: mode === m ? `1px solid ${KIT.metal}` : '1px solid transparent',
              whiteSpace: 'nowrap',
            }}
          >{m}</button>
        </span>
      ))}
    </div>
  )
}

/** agent_approval — one decision, no box: dust vertical line, text actions. */
export function AgApprovalCard({ title, description, subject, warning, requester }: {
  title: string
  description?: string
  subject?: string
  warning?: string
  /** Which subagent asks (Claude Code attribution law); plain text, not a chip. */
  requester?: string
}) {
  const [verdict, setVerdict] = useState<'pending' | 'allowed' | 'rejected'>('pending')
  const txt: CSSProperties = { background: 'none', border: 0, padding: 0, cursor: 'pointer', fontSize: 12.5, fontFamily: 'inherit', color: KIT.dust }
  return (
    <div style={{ borderLeft: `2px solid ${KIT.dust}`, padding: '8px 0 8px 12px', margin: '8px 0', display: 'flex', flexDirection: 'column', gap: 6 }} data-testid="agent-approval">
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, fontSize: 13, fontWeight: 600, color: KIT.ink }}>
        {verdict === 'pending' ? <AgShimmer text={title} /> : title}
        {verdict !== 'pending' && (
          <span style={{ fontFamily: MONO, fontSize: 11, color: verdict === 'allowed' ? KIT.dust : AGENT_STATE.error.color, fontWeight: 400 }}>{verdict}</span>
        )}
      </div>
      {description && <div style={{ fontSize: 12.5, color: KIT.dust, lineHeight: 1.5 }}>{description}</div>}
      {subject && <code style={{ fontFamily: MONO, fontSize: 11.5, color: KIT.metal }}>{subject}</code>}
      {requester && <div style={{ fontFamily: MONO, fontSize: 11, color: KIT.muted }}>requested by {requester}</div>}
      {warning && <div style={{ fontSize: 11.5, color: AGENT_STATE.warning.color }}>{warning}</div>}
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <button type="button" style={{ ...txt, color: KIT.bg, background: KIT.metal, borderRadius: 999, padding: '3px 12px', opacity: verdict === 'pending' ? 1 : 0.55 }} onClick={() => setVerdict('allowed')}>Allow</button>
        <button type="button" style={txt} onClick={() => setVerdict('rejected')}>Reject</button>
        <button type="button" style={txt} onClick={() => setVerdict('allowed')}>Always allow</button>
      </div>
    </div>
  )
}

/** agent_plan — submitted plan checklist, separated by hairlines (dsh PlanCard law). */
export function AgPlanCard({ title, steps }: { title: string; steps: readonly { text: string; state: AgState }[] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }} data-testid="agent-plan">
      <div style={ROW}>
        <AgGlyph tool="plan" />
        <span style={{ fontSize: 12.5, fontWeight: 600, color: KIT.ink, flex: 1 }}>{title}</span>
        <AgTag>{steps.filter(s => s.state === 'done').length}/{steps.length}</AgTag>
      </div>
      {steps.map((s, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 0 5px 22px', fontSize: 12.5, color: s.state === 'done' ? KIT.muted : KIT.dust, borderBottom: HAIR, ...(s.state === 'done' ? { textDecoration: 'line-through' } : null) }}>
          <AgStateDot state={s.state} edge={7} />
          <span>{s.text}</span>
        </div>
      ))}
    </div>
  )
}

/** agent_subagent — lineage + progress on one hairline row (dsh SubagentsSection law). */
export function AgSubagentCard({ name, lineage, state, progress }: { name: string; lineage: string; state: AgState; progress?: string }) {
  return (
    <div style={ROW} data-testid="agent-subagent">
      <AgStateDot state={state} />
      <span style={{ fontSize: 12.5, color: KIT.ink, fontWeight: 600 }}>{name}</span>
      <span style={{ fontFamily: MONO, fontSize: 11, color: KIT.muted, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lineage}</span>
      {progress && <AgTag>{progress}</AgTag>}
    </div>
  )
}

/** agent_session — one session's read state row (dsh ui-session-status law). */
export function AgSessionRow({ title, state, unread }: { title: string; state: AgState; unread?: boolean }) {
  return (
    <div style={ROW} data-testid="agent-session">
      <AgStateDot state={state} />
      <span style={{ fontSize: 12.5, color: unread ? KIT.metal : KIT.dust, fontWeight: unread ? 600 : 400, flex: 1 }}>{title}</span>
      {unread && <AgTag tone="metal">unread</AgTag>}
    </div>
  )
}

// ── COMPOSITION ──────────────────────────────────────────────────────────────

/** agent_scene — atoms + molecules composed like a real turn: calm rows, one shimmer family. */
export function AgBehaviorScene() {
  const [mode, setMode] = useState<AgPermMode>('manual')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }} data-testid="agent-scene">
      <AgStatusLine action="Running t27c compile specs/uikit/stories.t27" elapsed="12s" />
      <AgToolCallRow phase="result" tool="read" summary="src/lib/kitTokens.ts" meta="74 lines">
        export const KIT = {'{'} bg: '#000000', metal: '#F8F8F8', dust: '#B0B0B0' {'}'}
      </AgToolCallRow>
      <AgToolCallRow phase="start" tool="bash" summary="t27c compile specs/t27f/ui_kit_agent.t27" meta="running" />
      <AgToolCallRow phase="preparing" tool="write" summary="specs/t27f/ui_kit_agent.t27" meta="awaiting args" />
      <AgTerminalRow command="t27c gen ts specs/t27f/ui_kit.t27" exit={0} duration="3.1s" output="wrote src/lib/courseChat.gen.ts (412 lines)" />
      <AgSubagentCard name="kit-curator" lineage="owner → kit-curator · 2 hops" state="ongoing" progress="3/7" />
      <AgPermMode mode={mode} onChange={setMode} />
      <AgPlanCard title="Plan · systematize agent kit" steps={[
        { text: 'inventory dsh ui-* packages', state: 'done' },
        { text: 'atoms: dot / pill / tag / glyph', state: 'done' },
        { text: 'molecules: call / approval / plan', state: 'ongoing' },
        { text: 'thinking trace + timeline', state: 'idle' },
      ]} />
      <AgApprovalCard
        title="Approval · write outside Kit"
        description="The agent asks to write beyond apps/website/src/lib/kitAgent.tsx."
        subject="write apps/website/specs/theme/lesson_shell.t27"
        warning="Host shell is FROZEN (owner law 2026-12-10)."
        requester="subagent kit-curator"
      />
    </div>
  )
}

// ══ WAVE 1 + WAVE 2 (owner one-shot order, 2026-12-10) ══════════════════════
// Patterns only — no affectUI Pro / Smithers source copied; every surface is
// written in KIT terms: hairline rows, no boxes, shimmer marks life.

/** Shared text-action button: quiet words, not buttons with borders. */
function AgAction({ children, onClick, primary }: { children: ReactNode; onClick?: () => void; primary?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        background: primary ? KIT.metal : 'none',
        color: primary ? KIT.bg : KIT.dust,
        border: 0, borderRadius: primary ? 999 : 0, padding: primary ? '2px 10px' : 0,
        fontSize: 12, fontFamily: 'inherit', cursor: onClick ? 'pointer' : 'default',
      }}
    >{children}</button>
  )
}

// ── WAVE 1 ───────────────────────────────────────────────────────────────────

/** agent_checkpoint — a return point before every turn: restore · fork · replay. */
export function AgCheckpoint({ label, time, current }: { label: string; time: string; current?: boolean }) {
  return (
    <div className="agent-zen" style={ROW} data-testid="agent-checkpoint">
      <AgStateDot state={current ? 'ongoing' : 'done'} />
      <span style={{ fontFamily: MONO, fontSize: 12, color: current ? KIT.metal : KIT.dust, flex: 1 }}>{label}</span>
      <AgTag>{time}</AgTag>
      <span style={{ display: 'inline-flex', gap: 10 }}>
        <AgAction>restore</AgAction><AgAction>fork</AgAction><AgAction>replay</AgAction>
      </span>
    </div>
  )
}

/** agent_rewind_graph — checkpoints as a chain; the abandoned branch reads gray. */
export function AgRewindGraph({ points, liveIndex }: { points: readonly string[]; liveIndex: number }) {
  return (
    <div className="agent-zen" style={{ ...ROW, flexDirection: 'column', alignItems: 'stretch', gap: 4 }} data-testid="agent-rewind-graph">
      {points.map((p, i) => (
        <div key={p} style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: i === 0 ? 0 : 18, opacity: i <= liveIndex ? 1 : 0.45 }}>
          <AgStateDot state={i === liveIndex ? 'ongoing' : 'done'} edge={7} />
          <span style={{ fontFamily: MONO, fontSize: 11.5, color: i === liveIndex ? KIT.metal : i < liveIndex ? KIT.dust : KIT.muted }}>{p}</span>
          {i < points.length - 1 && <span aria-hidden="true" style={{ color: KIT.border }}>│</span>}
        </div>
      ))}
    </div>
  )
}

/** agent_context_meter — window fill by source; percent ONLY when computable. */
export function AgContextMeter({ used, limit, compact }: { used: number; limit?: number; compact?: () => void }) {
  const pct = limit ? Math.min(100, Math.round((used / limit) * 100)) : null
  const frac = pct !== null ? pct / 100 : 0.42
  return (
    <div className="agent-zen" style={ROW} data-testid="agent-context-meter">
      <span style={{ fontSize: 12, color: KIT.dust, width: 74 }}>context</span>
      <span style={{ flex: 1, height: 3, background: 'rgba(255,255,255,0.08)', borderRadius: 2, overflow: 'hidden', display: 'block' }}>
        <span style={{ display: 'block', height: '100%', width: `${Math.max(3, frac * 100)}%`, background: KIT.dust }} />
      </span>
      <AgTag tone={pct !== null && pct > 80 ? 'warn' : 'neutral'}>{pct !== null ? `${pct}%` : `${used} tok`}</AgTag>
      {limit && <AgTag>of {limit}</AgTag>}
      <AgAction onClick={compact}>Compact</AgAction>
    </div>
  )
}

/** agent_diff_hunk — one hunk, Keep · Undo · Apply per block (ai-patterns law). */
export function AgDiffHunk({ file, lines }: { file: string; lines: readonly { kind: 'add' | 'del' | 'ctx'; text: string }[] }) {
  const [verdict, setVerdict] = useState<'open' | 'kept' | 'undone' | 'applied'>('open')
  return (
    <div className="agent-zen" style={{ ...ROW, flexDirection: 'column', alignItems: 'stretch', gap: 4 }} data-testid="agent-diff-hunk">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <AgGlyph tool="edit" />
        <span style={{ fontFamily: MONO, fontSize: 12, color: KIT.dust, flex: 1 }}>{file}</span>
        {verdict === 'open' ? (
          <span style={{ display: 'inline-flex', gap: 12 }}>
            <AgAction onClick={() => setVerdict('kept')}>Keep</AgAction>
            <AgAction onClick={() => setVerdict('undone')}>Undo</AgAction>
            <AgAction primary onClick={() => setVerdict('applied')}>Apply</AgAction>
          </span>
        ) : (
          <AgTag tone={verdict === 'applied' ? 'metal' : 'neutral'}>{verdict}</AgTag>
        )}
      </div>
      <div style={{ fontFamily: MONO, fontSize: 11.5, lineHeight: 1.6, padding: '2px 0 4px 22px' }}>
        {lines.map((l, i) => (
          <div key={i} style={{ color: l.kind === 'add' ? KIT.metal : l.kind === 'del' ? KIT.muted : KIT.dust, textDecoration: l.kind === 'del' ? 'line-through' : 'none', whiteSpace: 'pre-wrap' }}>
            {l.kind === 'add' ? '+' : l.kind === 'del' ? '−' : ' '}{l.text}
          </div>
        ))}
      </div>
    </div>
  )
}

/** agent_review_queue — approvals by risk; the riskiest reads first. */
export function AgReviewQueue({ items }: { items: readonly { title: string; risk: 'high' | 'med' | 'low' }[] }) {
  const order = { high: 0, med: 1, low: 2 } as const
  const sorted = [...items].sort((a, b) => order[a.risk] - order[b.risk])
  return (
    <div className="agent-zen" style={{ display: 'flex', flexDirection: 'column' }} data-testid="agent-review-queue">
      {sorted.map((it, i) => (
        <div key={it.title} style={{ ...ROW }}>
          {i === 0 ? <AgShimmer text={it.title} /> : <span style={{ fontSize: 12.5, color: KIT.dust, flex: 1 }}>{it.title}</span>}
          <AgTag tone={it.risk === 'high' ? 'error' : it.risk === 'med' ? 'warn' : 'neutral'}>{it.risk} risk</AgTag>
          {i === 0 && (
            <span style={{ display: 'inline-flex', gap: 10 }}>
              <AgAction primary>Approve</AgAction><AgAction>Edit</AgAction><AgAction>Reject</AgAction><AgAction>Skip</AgAction>
            </span>
          )}
        </div>
      ))}
    </div>
  )
}

/** agent_queue — messages typed while the agent generates wait in line. */
export function AgQueue({ items }: { items: readonly { text: string; state: 'queued' | 'sending' }[] }) {
  return (
    <div className="agent-zen" style={{ display: 'flex', flexDirection: 'column' }} data-testid="agent-queue">
      {items.map((it, i) => (
        <div key={i} style={ROW}>
          {it.state === 'sending' ? <AgShimmer text={it.text} /> : <span style={{ fontSize: 12.5, color: KIT.dust, flex: 1 }}>{it.text}</span>}
          <AgTag>{it.state}</AgTag>
        </div>
      ))}
    </div>
  )
}

/** agent_citation — a sentence with a marker; the quote opens under the claim. */
export function AgCitation({ text, source, quote }: { text: string; source: string; quote: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="agent-zen" style={{ ...ROW, flexDirection: 'column', alignItems: 'stretch', gap: 2 }} data-testid="agent-citation">
      <div style={{ display: 'flex', gap: 6, alignItems: 'baseline', minHeight: 32 }}>
        <span style={{ fontSize: 12.5, color: KIT.dust, lineHeight: 1.6, flex: 1 }}>
          {text}{' '}
          <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open}
            style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', fontFamily: MONO, fontSize: 11, color: KIT.metal }}>[{open ? '−' : '+'}]</button>
        </span>
      </div>
      {open && (
        <div style={{ borderLeft: `2px solid ${KIT.dust}`, padding: '2px 0 2px 10px', fontFamily: MONO, fontSize: 11.5, color: KIT.muted }}>
          {quote} — <span style={{ color: KIT.metal }}>{source}</span>
        </div>
      )}
    </div>
  )
}

/** agent_ledger — every change the agent made; each Undo-able or marked irreversible. */
export function AgLedger({ entries }: { entries: readonly { what: string; time: string; irreversible?: boolean }[] }) {
  const [undone, setUndone] = useState<ReadonlySet<number>>(new Set())
  return (
    <div className="agent-zen" style={{ display: 'flex', flexDirection: 'column' }} data-testid="agent-ledger">
      {entries.map((e, i) => (
        <div key={i} style={ROW}>
          <AgStateDot state={undone.has(i) ? 'idle' : 'done'} edge={7} />
          <span style={{ fontSize: 12.5, color: undone.has(i) ? KIT.muted : KIT.dust, flex: 1, ...(undone.has(i) ? { textDecoration: 'line-through' } : null) }}>{e.what}</span>
          <AgTag>{e.time}</AgTag>
          {e.irreversible
            ? <AgTag tone="warn">irreversible</AgTag>
            : <AgAction onClick={() => setUndone(s => new Set(s).add(i))}>Undo</AgAction>}
        </div>
      ))}
    </div>
  )
}

/** agent_permission_request — ONE right: who, why, what; scope once | hour | always, Revoke always visible. */
export function AgPermissionRequest({ who, why, what }: { who: string; why: string; what: string }) {
  const [scope, setScope] = useState<'once' | 'hour' | 'always' | null>(null)
  return (
    <div className="agent-zen" style={{ borderLeft: `2px solid ${KIT.dust}`, padding: '8px 0 8px 12px', margin: '8px 0', display: 'flex', flexDirection: 'column', gap: 6 }} data-testid="agent-permission-request">
      <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', fontSize: 13, fontWeight: 600, color: KIT.ink }}>
        {scope === null ? <AgShimmer text="Permission · write outside Kit" /> : 'Permission · write outside Kit'}
        {scope && <AgTag tone="metal">granted {scope}</AgTag>}
      </div>
      <div style={{ fontSize: 12.5, color: KIT.dust }}>{who} asks to {what} — {why}.</div>
      <code style={{ fontFamily: MONO, fontSize: 11.5, color: KIT.metal }}>{what}</code>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        {scope === null ? (
          <span style={{ display: 'inline-flex', gap: 12 }}>
            <AgAction primary onClick={() => setScope('once')}>Once</AgAction>
            <AgAction onClick={() => setScope('hour')}>For an hour</AgAction>
            <AgAction onClick={() => setScope('always')}>Always</AgAction>
          </span>
        ) : (
          <AgAction onClick={() => setScope(null)}>Revoke</AgAction>
        )}
      </div>
    </div>
  )
}

/** agent_run_controls — Stop · Resume · Retry · Steer · Queue, and the Chat/Act axis. */
export function AgRunControls({ mode: modeInit }: { mode?: 'chat' | 'act' }) {
  const [mode, setMode] = useState<'chat' | 'act'>(modeInit ?? 'chat')
  const [state, setState] = useState<'running' | 'stopped'>('running')
  return (
    <div className="agent-zen" style={ROW} data-testid="agent-run-controls">
      {state === 'running'
        ? <AgAction onClick={() => setState('stopped')}>Stop</AgAction>
        : <AgAction primary onClick={() => setState('running')}>Resume</AgAction>}
      <AgAction>Retry</AgAction>
      <AgAction>Steer</AgAction>
      <AgAction>Queue</AgAction>
      <span style={{ marginLeft: 'auto', display: 'inline-flex', gap: 10 }}>
        {(['chat', 'act'] as const).map(m => (
          <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m}
            style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', fontFamily: MONO, fontSize: 12, color: mode === m ? KIT.metal : KIT.muted, borderBottom: mode === m ? `1px solid ${KIT.metal}` : '1px solid transparent' }}>
            {m}
          </button>
        ))}
      </span>
    </div>
  )
}

/** agent_decision_card — the agent asks; options plus a line for your own answer. */
export function AgDecisionCard({ question, options }: { question: string; options: readonly string[] }) {
  const [answer, setAnswer] = useState<string | null>(null)
  const [custom, setCustom] = useState('')
  return (
    <div className="agent-zen" style={{ ...ROW, flexDirection: 'column', alignItems: 'stretch', gap: 6 }} data-testid="agent-decision">
      <div style={{ fontSize: 13, color: KIT.ink, fontWeight: 600 }}>{question}</div>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
        {options.map(o => (
          <AgAction key={o} primary={answer === o} onClick={() => setAnswer(o)}>{o}</AgAction>
        ))}
      </div>
      {answer
        ? <AgTag tone="metal">answered: {answer}</AgTag>
        : (
          <input
            value={custom}
            onChange={e => setCustom(e.target.value)}
            placeholder="or write your own…"
            aria-label="Own answer"
            style={{ background: 'transparent', border: 0, borderBottom: HAIR, color: KIT.ink, fontSize: 12.5, padding: '4px 0', outline: 'none', fontFamily: 'inherit' }}
          />
        )}
    </div>
  )
}

const THINKING_PHRASES = ['Thinking…', 'Reading the spec…', 'Planning the next step…', 'Checking the law…']
/** agent_thinking_loader — one shimmer line; the phrase changes, calmly. */
export function AgThinkingLoader({ ms }: { ms?: number }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const id = window.setInterval(() => setI(v => (v + 1) % THINKING_PHRASES.length), ms ?? 2600)
    return () => window.clearInterval(id)
  }, [ms])
  return (
    <div className="agent-zen" style={ROW} data-testid="agent-thinking-loader">
      <AgStateDot state="ongoing" edge={7} />
      <AgShimmer key={i} text={THINKING_PHRASES[i]} />
    </div>
  )
}

/** agent_activity_log — the run as a story: time + one quiet sentence. */
export function AgActivityLog({ events }: { events: readonly { time: string; text: string; live?: boolean }[] }) {
  return (
    <div className="agent-zen" style={{ display: 'flex', flexDirection: 'column' }} data-testid="agent-activity-log">
      {events.map((e, i) => (
        <div key={i} style={ROW}>
          <span style={{ fontFamily: MONO, fontSize: 11, color: KIT.muted, width: 52 }}>{e.time}</span>
          {e.live ? <AgShimmer text={e.text} /> : <span style={{ fontSize: 12.5, color: KIT.dust, flex: 1 }}>{e.text}</span>}
        </div>
      ))}
    </div>
  )
}

// ── WAVE 2 ───────────────────────────────────────────────────────────────────

/** agent_usage — tokens input / output / reasoning / cache; % only when computable. */
export function AgUsage({ input, output, reasoning, cache, limit }: { input: number; output: number; reasoning?: number; cache?: number; limit?: number }) {
  const total = input + output + (reasoning ?? 0)
  return (
    <div className="agent-zen" style={{ ...ROW, flexDirection: 'column', alignItems: 'stretch', gap: 4 }} data-testid="agent-usage">
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <AgTag>input {input.toLocaleString('en-US')}</AgTag>
        <AgTag>output {output.toLocaleString('en-US')}</AgTag>
        {reasoning !== undefined && <AgTag>reasoning {reasoning.toLocaleString('en-US')}</AgTag>}
        {cache !== undefined && <AgTag>cache {cache.toLocaleString('en-US')}</AgTag>}
        <AgTag tone="metal">total {total.toLocaleString('en-US')}</AgTag>
        {limit && <AgTag>{Math.round((total / limit) * 100)}% of {limit.toLocaleString('en-US')}</AgTag>}
      </div>
    </div>
  )
}

/** agent_context_compaction — slices fold into one quiet summary row. */
export function AgContextCompaction({ slices }: { slices: readonly { label: string; tokens: number }[] }) {
  const [folded, setFolded] = useState(false)
  const total = slices.reduce((a, s) => a + s.tokens, 0)
  return (
    <div className="agent-zen" style={{ ...ROW, flexDirection: 'column', alignItems: 'stretch', gap: 4 }} data-testid="agent-context-compaction">
      {folded ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <AgStateDot state="idle" edge={7} />
          <span style={{ fontSize: 12.5, color: KIT.muted, flex: 1 }}>{slices.length} compacted turns</span>
          <AgTag>{total.toLocaleString('en-US')} tok</AgTag>
          <AgAction onClick={() => setFolded(false)}>Unfold</AgAction>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', height: 4, gap: 1 }}>
            {slices.map((s, i) => (
              <span key={i} title={`${s.label} · ${s.tokens}`} style={{ flex: s.tokens, background: i % 2 ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.07)' }} />
            ))}
          </div>
          <div style={{ display: 'flex' }}>
            <AgAction onClick={() => setFolded(true)}>Compact</AgAction>
            <span style={{ marginLeft: 'auto' }}><AgTag>{slices.length} turns · {total.toLocaleString('en-US')} tok</AgTag></span>
          </div>
        </>
      )}
    </div>
  )
}

/** agent_trace_waterfall — time per step, slowest marked; cost on the right. */
export function AgTraceWaterfall({ steps }: { steps: readonly { name: string; ms: number; cost?: number }[] }) {
  const max = Math.max(...steps.map(s => s.ms))
  const slowest = steps.reduce((a, b) => (b.ms > a.ms ? b : a), steps[0])
  return (
    <div className="agent-zen" style={{ display: 'flex', flexDirection: 'column' }} data-testid="agent-trace-waterfall">
      {steps.map(s => (
        <div key={s.name} style={ROW}>
          <span style={{ fontSize: 12.5, color: KIT.dust, width: 190, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</span>
          <span style={{ flex: 1, display: 'block', height: 3, background: 'rgba(255,255,255,0.06)' }}>
            <span style={{ display: 'block', height: '100%', width: `${Math.max(2, (s.ms / max) * 100)}%`, background: s === slowest ? KIT.metal : 'rgba(255,255,255,0.28)' }} />
          </span>
          <AgTag>{s.ms} ms</AgTag>
          {s.cost !== undefined && <AgTag>${s.cost.toFixed(2)}</AgTag>}
          {s === slowest && <AgTag tone="warn">slowest</AgTag>}
        </div>
      ))}
    </div>
  )
}

/** agent_test_results — suites on rows; failures open their stack. */
export function AgTestResults({ suites }: { suites: readonly { name: string; pass: number; fail: number; stack?: string }[] }) {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <div className="agent-zen" style={{ display: 'flex', flexDirection: 'column' }} data-testid="agent-test-results">
      {suites.map(s => (
        <div key={s.name} style={{ ...ROW, flexDirection: 'column', alignItems: 'stretch', gap: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 32 }}>
            <AgStateDot state={s.fail ? 'error' : 'done'} />
            <span style={{ fontSize: 12.5, color: KIT.dust, flex: 1 }}>{s.name}</span>
            <AgTag>{s.pass} pass</AgTag>
            {s.fail > 0 && <AgTag tone="error">{s.fail} fail</AgTag>}
            {s.stack && <AgAction onClick={() => setOpen(o => (o === s.name ? null : s.name))}>{open === s.name ? 'hide' : 'stack'}</AgAction>}
          </div>
          {s.stack && open === s.name && (
            <div style={{ padding: '4px 0 4px 22px', fontFamily: MONO, fontSize: 11.5, color: AGENT_STATE.error.color, whiteSpace: 'pre-wrap' }}>{s.stack}</div>
          )}
        </div>
      ))}
    </div>
  )
}

/** agent_commit — one quiet row: hash, message, files. */
export function AgCommit({ hash, message, files, verified }: { hash: string; message: string; files: number; verified?: boolean }) {
  return (
    <div className="agent-zen" style={ROW} data-testid="agent-commit">
      <AgStateDot state="done" />
      <span style={{ fontFamily: MONO, fontSize: 12, color: KIT.metal }}>{hash.slice(0, 9)}</span>
      <span style={{ fontSize: 12.5, color: KIT.dust, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{message}</span>
      <AgTag>{files} files</AgTag>
      {verified !== undefined && <AgTag tone={verified ? 'metal' : 'warn'}>{verified ? 'signed' : 'unsigned'}</AgTag>}
    </div>
  )
}

/** agent_inbox — background tasks, quiet rows. */
export function AgInbox({ items }: { items: readonly { title: string; state: AgState; note?: string }[] }) {
  return (
    <div className="agent-zen" style={{ display: 'flex', flexDirection: 'column' }} data-testid="agent-inbox">
      {items.map((it, i) => (
        <div key={i} style={ROW}>
          <AgStateDot state={it.state} />
          <span style={{ fontSize: 12.5, color: KIT.dust, flex: 1 }}>{it.title}</span>
          {it.note && <AgTag>{it.note}</AgTag>}
        </div>
      ))}
    </div>
  )
}

/** agent_running_now — the one pill for the header. */
export function AgRunningNow({ count, label, style }: { count: number; label?: string; style?: CSSProperties }) {
  return (
    <div className="agent-zen" style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 32, ...style }} data-testid="agent-running-now">
      <AgShimmer text={label ?? `${count} agent${count === 1 ? '' : 's'} running`} />
    </div>
  )
}

/** agent_recap — while you were away: needs you / failed / done. */
export function AgRecap({ needsYou, failed, done }: { needsYou: readonly string[]; failed: readonly string[]; done: readonly string[] }) {
  return (
    <div className="agent-zen" style={{ display: 'flex', flexDirection: 'column' }} data-testid="agent-recap">
      <div style={ROW}><span style={{ fontSize: 12.5, fontWeight: 600, color: KIT.ink, flex: 1 }}>While you were away</span></div>
      {needsYou.map(t => (
        <div key={t} style={{ ...ROW, paddingLeft: 16 }}>
          <AgStateDot state="warning" edge={7} />
          <span style={{ fontSize: 12.5, color: KIT.dust, flex: 1 }}>{t}</span>
          <AgTag tone="warn">needs you</AgTag>
        </div>
      ))}
      {failed.map(t => (
        <div key={t} style={{ ...ROW, paddingLeft: 16 }}>
          <AgStateDot state="error" edge={7} />
          <span style={{ fontSize: 12.5, color: KIT.dust, flex: 1 }}>{t}</span>
          <AgTag tone="error">failed</AgTag>
        </div>
      ))}
      {done.map(t => (
        <div key={t} style={{ ...ROW, paddingLeft: 16 }}>
          <AgStateDot state="done" edge={7} />
          <span style={{ fontSize: 12.5, color: KIT.muted, flex: 1 }}>{t}</span>
          <AgTag>done</AgTag>
        </div>
      ))}
    </div>
  )
}

/** agent_memory_panel — what the agent remembers: edit, pause, forget with Undo. */
export function AgMemoryPanel({ items }: { items: readonly { text: string; paused?: boolean }[] }) {
  const [forgotten, setForgotten] = useState<ReadonlySet<number>>(new Set())
  const [paused, setPaused] = useState<ReadonlySet<number>>(new Set())
  return (
    <div className="agent-zen" style={{ display: 'flex', flexDirection: 'column' }} data-testid="agent-memory-panel">
      {items.map((m, i) => (
        <div key={i} style={ROW}>
          <AgStateDot state={forgotten.has(i) ? 'idle' : paused.has(i) || m.paused ? 'idle' : 'done'} edge={7} />
          <span style={{ fontSize: 12.5, color: forgotten.has(i) ? KIT.muted : KIT.dust, flex: 1, ...(forgotten.has(i) ? { textDecoration: 'line-through' } : null) }}>{m.text}</span>
          {forgotten.has(i) ? (
            <AgAction onClick={() => setForgotten(s => { const n = new Set(s); n.delete(i); return n })}>Undo</AgAction>
          ) : (
            <span style={{ display: 'inline-flex', gap: 12 }}>
              <AgAction onClick={() => setPaused(s => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n })}>{paused.has(i) || m.paused ? 'resume' : 'pause'}</AgAction>
              <AgAction onClick={() => setForgotten(s => new Set(s).add(i))}>forget</AgAction>
            </span>
          )}
        </div>
      ))}
    </div>
  )
}

/** agent_autonomy_dial — "self" vs "ask"; locked items always ask. */
export function AgAutonomyDial({ alwaysAsk }: { alwaysAsk: readonly string[] }) {
  const [auto, setAuto] = useState(false)
  return (
    <div className="agent-zen" style={{ display: 'flex', flexDirection: 'column' }} data-testid="agent-autonomy-dial">
      <div style={ROW}>
        <span style={{ fontSize: 12.5, color: KIT.dust, flex: 1 }}>Autonomy</span>
        <span style={{ display: 'inline-flex', gap: 12 }}>
          <AgAction primary={auto} onClick={() => setAuto(true)}>acts on its own</AgAction>
          <AgAction primary={!auto} onClick={() => setAuto(false)}>asks first</AgAction>
        </span>
      </div>
      {alwaysAsk.map(t => (
        <div key={t} style={{ ...ROW, paddingLeft: 16 }}>
          <AgStateDot state="warning" edge={7} />
          <span style={{ fontSize: 12.5, color: KIT.dust, flex: 1 }}>{t}</span>
          <AgTag tone="warn">always asks</AgTag>
        </div>
      ))}
    </div>
  )
}

/** agent_steering — a note for the next step, or interrupt now. */
export function AgSteering({ hint }: { hint?: string }) {
  const [text, setText] = useState('')
  return (
    <div className="agent-zen" style={{ ...ROW, flexDirection: 'column', alignItems: 'stretch', gap: 6 }} data-testid="agent-steering">
      <input
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder={hint ?? 'steer: a note for the next step…'}
        aria-label="Steering note"
        style={{ background: 'transparent', border: 0, borderBottom: HAIR, color: KIT.ink, fontSize: 12.5, padding: '4px 0', outline: 'none', fontFamily: 'inherit' }}
      />
      <div style={{ display: 'flex', gap: 14 }}>
        <AgAction primary={text.length > 0}>Apply on next step</AgAction>
        <AgAction>Interrupt now</AgAction>
      </div>
    </div>
  )
}

/** agent_sources — where the answer came from; quiet refs. */
export function AgSources({ items }: { items: readonly { title: string; ref: string }[] }) {
  return (
    <div className="agent-zen" style={{ display: 'flex', flexDirection: 'column' }} data-testid="agent-sources">
      {items.map((s, i) => (
        <div key={i} style={ROW}>
          <span style={{ fontFamily: MONO, fontSize: 11, color: KIT.metal, width: 20 }}>[{i + 1}]</span>
          <span style={{ fontSize: 12.5, color: KIT.dust, flex: 1 }}>{s.title}</span>
          <AgTag>{s.ref}</AgTag>
        </div>
      ))}
    </div>
  )
}

/** agent_activity_timeline — run events grouped by time. */
export function AgActivityTimeline({ groups }: { groups: readonly { time: string; events: readonly string[] }[] }) {
  return (
    <div className="agent-zen" style={{ display: 'flex', flexDirection: 'column' }} data-testid="agent-activity-timeline">
      {groups.map(g => (
        <div key={g.time} style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ ...ROW }}>
            <AgTag tone="metal">{g.time}</AgTag>
          </div>
          {g.events.map((e, i) => (
            <div key={i} style={{ ...ROW, paddingLeft: 18 }}>
              <span aria-hidden="true" style={{ color: KIT.border }}>·</span>
              <span style={{ fontSize: 12.5, color: KIT.dust, flex: 1 }}>{e}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
