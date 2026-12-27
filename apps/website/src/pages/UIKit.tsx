// t27 UI Kit — live Storybook-like viewer
// Design tokens from specs/t27f/vf_theme.t27 (star-dust B&W lock, owner 2026-12-10)
// Epic: Trinity-S-AI-DNA/t27#14158 — Text H1..H6: specs/t27f/ui_kit.t27 kit_text_md
import { useState, useEffect, useId, useRef, type HTMLAttributes } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { CourseChatComposer, SEND_MARK } from '../components/CourseChatComposer'
import UniversalSpecViewer, { KIT_LAW_SPEC } from '../components/UniversalSpecViewer'
import { ensureLessonMetalCss, MFX_CONIC, KIT_METAL, KIT_METAL_MARK_STOPS } from '../lib/kitMetal'
import { ensureCourseChatCss, KIT_CHAT } from '../lib/kitChat'
import {
  AgStateDot, AgPill, AgTag, AgGlyph, AgShimmer,
  AgToolCallRow, AgApprovalCard, AgPlanCard, AgSubagentCard, AgSessionRow, AgBehaviorScene,
  AgStatusLine, AgTerminalRow, AgPermMode,
  AgCheckpoint, AgRewindGraph, AgContextMeter, AgDiffHunk, AgReviewQueue, AgQueue, AgCitation,
  AgLedger, AgPermissionRequest, AgRunControls, AgDecisionCard, AgThinkingLoader, AgActivityLog,
  AgUsage, AgContextCompaction, AgTraceWaterfall, AgTestResults, AgCommit, AgInbox, AgRunningNow,
  AgRecap, AgMemoryPanel, AgAutonomyDial, AgSteering, AgSources, AgActivityTimeline,
  KIT_AGENT_REGISTRY, KIT_AGENT_LAWS,
  type AgState,
} from '../lib/kitAgent'
import { ensureAgentKitCss } from '../lib/kitAgentCss'
import * as ChatG from '../lib/courseChat.gen'
import { UiAgentsGuide, UiHomeChat, UiParticleFactory } from '../components/KitGuide'
import { UiAppButtons, UiAppCards, UiAppChips, UiAppFields, UiAppHeadings, UiAppMarks } from '../components/KitApp'
import { UiPassportCard, UiRoadStep, UiSignInCard, UiSwitchRow, UiVoicePlayer } from '../components/KitPassport'

// ── Design tokens ──────────────────────────────────────────────
type Theme = 't27' | 'paper'

// TH_RGB_T27 / TH_RGB_PAPER — metal #F8F8F8, dust #B0B0B0; no Material green/gold/blue
const TOKENS = {
  t27: {
    bg: '#000000', text: '#FFFFFF', muted: '#888888',
    accent: '#F8F8F8', accentDark: '#C8C8C8', gold: '#B0B0B0',
    border: 'rgba(255,255,255,0.08)', cardBorder: '#333333', cardBorderHover: '#FFFFFF',
    cardDesc: '#A6A6A6', cardFoot: '#8A8A8A', surfaceInput: '#1A1A1A',
    surfaceCard: '#0A0A0A',
  },
  paper: {
    bg: '#FFFFFF', text: '#000000', muted: '#666666',
    accent: '#1A1A1A', accentDark: '#333333', gold: '#555555',
    border: 'rgba(0,0,0,0.08)', cardBorder: '#CCCCCC', cardBorderHover: '#000000',
    cardDesc: '#4D4D4D', cardFoot: '#666666', surfaceInput: '#F5F5F5',
    surfaceCard: '#FAFAFA',
  },
} as const

type Tok = { bg: string; text: string; muted: string; accent: string; accentDark: string; gold: string; border: string; cardBorder: string; cardBorderHover: string; cardDesc: string; cardFoot: string; surfaceInput: string; surfaceCard: string }
const tok = (theme: Theme): Tok => TOKENS[theme]

// kit_text_font_step → TH_FONT_REM (thousandths of rem) × 16px
const TEXT_FONT_PX: Record<number, number> = {
  0: 16, // P / body — step 3
  1: 68, // H1 — step 8
  2: 42, // H2 — step 7
  3: 33, // H3 — step 6
  4: 26, // H4 — step 5
  5: 20, // H5 — step 4
  6: 16, // H6 — step 3
}
const TEXT_WEIGHT: Record<number, number> = {
  0: 400, 1: 800, 2: 700, 3: 700, 4: 600, 5: 600, 6: 500,
}
const TEXT_LABEL: Record<number, string> = {
  0: 'Body', 1: 'Heading 1', 2: 'Heading 2', 3: 'Heading 3',
  4: 'Heading 4', 5: 'Heading 5', 6: 'Heading 6',
}

// ── Components ─────────────────────────────────────────────────
type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'success' | 'warn'
type BtnState = 'default' | 'hover' | 'active' | 'disabled'

function buttonStyle(theme: Theme, variant: BtnVariant, state: BtnState): CSSProperties {
  const t = tok(theme)
  // B&W brand: primary inverts bg/text between themes (white-on-black ↔ black-on-white)
  const primaryBg = t.text   // text color becomes bg — white in dark, black in light
  const primaryText = t.bg   // bg becomes text — black in dark, white in light
  // star-dust: success/warn are cool metal/dust fills, never Material green/yellow
  const fills: Record<BtnVariant, string> = {
    primary: primaryBg, secondary: 'transparent', ghost: 'transparent',
    success: t.accent, warn: t.gold,
  }
  const borders: Record<BtnVariant, string> = {
    primary: t.text, secondary: t.text, ghost: 'transparent',
    success: t.accent, warn: t.gold,
  }
  const textColors: Record<BtnVariant, string> = {
    primary: primaryText, secondary: t.text, ghost: t.muted,
    success: primaryText, warn: primaryText,
  }
  const fill = state === 'hover'
    ? (variant === 'secondary' ? t.text + '18' : fills[variant] + 'CC')
    : state === 'active'
      ? (variant === 'secondary' ? t.text + '30' : fills[variant] + 'DD')
      : fills[variant]

  // Lesson metal carried over (owner, 2026-12-11): the hud-buttons beam is the
  // best-looking surface, so the t27 theme wears it on primary/secondary/
  // success too — same MFX_CONIC/mfxBeam SSOT, no second metal language.
  // paper keeps the flat B&W (silver beam reads poorly on white); disabled and
  // reduced-motion stay static (LAW_REDUCED_MOTION).
  const metal = theme === 't27' && state !== 'disabled' && variant !== 'ghost' && variant !== 'warn'
  if (metal) {
    return {
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      padding: '12px 20px', borderRadius: '999px',
      border: '2px solid transparent',
      background: `linear-gradient(${variant === 'secondary' ? 'rgba(0,0,0,0.6),rgba(0,0,0,0.6)' : '#000,#000'}) padding-box, ${MFX_CONIC} border-box`,
      color: KIT_METAL.token,
      fontFamily: 'Outfit, system-ui, sans-serif', fontSize: '15px', fontWeight: 400,
      cursor: 'pointer', minHeight: '44px', letterSpacing: 'normal', transition: 'none',
      animation: `mfxBeam ${KIT_METAL.beamDurationS}s linear infinite`,
      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), inset 0 -1px 0 rgba(0,0,0,0.55)',
    }
  }

  return {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    padding: '12px 20px', borderRadius: '999px', border: `1px solid ${borders[variant]}`,
    background: fill, color: textColors[variant],
    fontFamily: 'Outfit, system-ui, sans-serif', fontSize: '15px', fontWeight: 400,
    cursor: state === 'disabled' ? 'not-allowed' : 'pointer',
    opacity: state === 'disabled' ? 0.4 : 1,
    minHeight: '44px', letterSpacing: 'normal', transition: 'none',
  }
}

function UiButton({ theme, variant, state, label }: { theme: Theme; variant: BtnVariant; state: BtnState; label?: string }) {
  const names: Record<BtnVariant, string> = { primary: 'Primary', secondary: 'Secondary', ghost: 'Ghost', success: 'Success', warn: 'Warn' }
  // The metal beam needs the @property --ba registration (mfxBeam keyframes);
  // the class lets prefers-reduced-motion kill the inline animation.
  useEffect(() => { ensureLessonMetalCss() }, [])
  const metal = theme === 't27' && state !== 'disabled' && variant !== 'ghost' && variant !== 'warn'
  return <button className={metal ? 'uikit-mfx kit-mfx' : undefined} style={buttonStyle(theme, variant, state)} disabled={state === 'disabled'}>{label ?? names[variant]}</button>
}

function UiCard({ theme, state }: { theme: Theme; state: 'default' | 'hover' }) {
  const t = tok(theme)
  const border = state === 'hover' ? t.cardBorderHover : t.cardBorder
  return (
    <div style={{ background: t.surfaceCard, border: `1px solid ${border}`, borderRadius: '12px', padding: '20px', maxWidth: '560px', width: '100%' }}>
      <div style={{ color: t.text, fontSize: '15.2px', fontWeight: 600, marginBottom: '8px' }}>Card title</div>
      <div style={{ color: t.cardDesc, fontSize: '15.2px', fontWeight: 400, lineHeight: 1.5, marginBottom: '16px' }}>Card description — a short paragraph of body text that spans two lines for context.</div>
      <div style={{ color: t.cardFoot, fontSize: '11px', fontWeight: 600, letterSpacing: '3.52px', textTransform: 'uppercase' }}>Author · 2026-11-14</div>
    </div>
  )
}

type InputState = 'default' | 'error' | 'focus' | 'disabled'

function UiInput({ theme, state, 'data-testid': testId, onFocus, onBlur }: { theme: Theme; state: InputState; 'data-testid'?: string; onFocus?: () => void; onBlur?: () => void }) {
  const t = tok(theme)
  const borderColor = state === 'error' ? t.gold : state === 'focus' ? t.accent : t.cardBorder
  const shadow = state === 'focus' ? `0 0 0 2px ${t.accent}44` : 'none'
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxWidth: '375px', width: '100%' }}>
      <label style={{ color: state === 'focus' ? t.text : t.muted, fontSize: '12px', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
        {state === 'error' ? 'Email (error)' : 'Email'}
      </label>
      <input
        readOnly disabled={state === 'disabled'}
        data-testid={testId} data-state={state}
        onFocus={onFocus} onBlur={onBlur}
        value={state === 'error' ? 'invalid@' : state === 'disabled' ? 'disabled@t27.ai' : 'hello@t27.ai'}
        style={{
          background: t.surfaceInput, border: `1.5px solid ${borderColor}`,
          borderRadius: '8px', padding: '10px 14px', color: state === 'disabled' ? t.muted : t.text,
          fontSize: '14px', fontFamily: 'Outfit, system-ui, sans-serif',
          outline: 'none', boxShadow: shadow, cursor: state === 'disabled' ? 'not-allowed' : 'text',
        }}
      />
      {state === 'error' && <span style={{ color: t.gold, fontSize: '12px' }}>Invalid email address</span>}
    </div>
  )
}
function InteractiveInput({ theme }: { theme: Theme }) {
  const [s, setS] = useState<InputState>('default')
  return <UiInput theme={theme} state={s} data-testid="input-default"
    onFocus={() => setS('focus')} onBlur={() => setS('default')} />
}

type BadgeVariant = 'primary' | 'secondary' | 'ghost' | 'success' | 'warn'
type BadgeState = 'default' | 'hover' | 'active' | 'disabled'
interface InteractionStep { action: 'hover' | 'click' | 'focus'; expect: string }

function UiBadge({ theme, variant, state = 'default', label, ...rest }: { theme: Theme; variant: BadgeVariant; state?: BadgeState; label?: string } & HTMLAttributes<HTMLSpanElement>) {
  const t = tok(theme)
  const baseFills: Record<BadgeVariant, string> = {
    primary: t.accent, secondary: 'transparent', ghost: 'transparent',
    success: t.accentDark, warn: t.gold,
  }
  const borders: Record<BadgeVariant, string> = {
    primary: t.accent, secondary: t.cardBorder, ghost: 'transparent',
    success: t.accentDark, warn: t.gold,
  }
  const textColors: Record<BadgeVariant, string> = {
    primary: '#000000', secondary: t.text, ghost: t.muted,
    success: '#000000', warn: '#000000',
  }
  const names: Record<BadgeVariant, string> = { primary: 'Primary', secondary: 'Secondary', ghost: 'Ghost', success: 'Success', warn: 'Warn' }
  const base = baseFills[variant]
  const fill = state === 'hover' ? base + 'CC' : state === 'active' ? base + 'DD' : base
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', padding: '3px 10px',
      borderRadius: '99px', border: `1px solid ${borders[variant]}`,
      background: fill, color: textColors[variant],
      fontSize: '12px', fontWeight: 600, letterSpacing: '0.04em',
      opacity: state === 'disabled' ? 0.4 : 1, cursor: state === 'disabled' ? 'not-allowed' : 'default',
    }} data-testid={`badge-${variant}`} data-state={state} {...rest}>{label ?? names[variant]}</span>
  )
}

function InteractiveBadge({ theme, variant }: { theme: Theme; variant: BadgeVariant }) {
  const [s, setS] = useState<BadgeState>('default')
  return <UiBadge theme={theme} variant={variant} state={s} tabIndex={0}
    onMouseEnter={() => setS('hover')} onMouseLeave={() => setS('default')} onMouseDown={() => setS('active')} onMouseUp={() => setS('hover')} onFocus={() => setS('hover')} onBlur={() => setS('default')} />
}

function UiNav({ theme, activeIdx }: { theme: Theme; activeIdx: number }) {
  const t = tok(theme)
  const items = ['Home', 'Specs', 'Course', 'Tools']
  return (
    <nav style={{ display: 'flex', gap: '0', borderBottom: `1px solid ${t.cardBorder}`, width: '100%', maxWidth: '480px' }}>
      {items.map((item, i) => (
        <div key={item} style={{
          padding: '10px 20px', fontSize: '14px', fontWeight: i === activeIdx ? 600 : 400,
          color: i === activeIdx ? t.accent : t.muted,
          borderBottom: i === activeIdx ? `2px solid ${t.accent}` : '2px solid transparent',
          cursor: 'pointer', letterSpacing: '0.02em',
        }}>{item}</div>
      ))}
    </nav>
  )
}

function UiTable({ theme, rows }: { theme: Theme; rows: number }) {
  const t = tok(theme)
  const data = [
    { name: 'Button', spec: 'vf_card.t27', status: 'live' },
    { name: 'Badge', spec: 'vf_card.t27', status: 'live' },
  ]
  return (
    <table style={{ width: '100%', maxWidth: '480px', borderCollapse: 'collapse', fontSize: '14px' }}>
      <thead>
        <tr style={{ borderBottom: `1px solid ${t.cardBorder}` }}>
          {['Component', 'Spec', 'Status'].map(h => (
            <th key={h} style={{ textAlign: 'left', padding: '8px 12px', color: t.muted, fontWeight: 500, fontSize: '12px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.slice(0, rows).map((row, i) => (
          <tr key={i} style={{ borderBottom: `1px solid ${t.border}` }}>
            <td style={{ padding: '10px 12px', color: t.text }}>{row.name}</td>
            <td style={{ padding: '10px 12px', color: t.muted, fontFamily: 'monospace', fontSize: '12px' }}>{row.spec}</td>
            <td style={{ padding: '10px 12px' }}>
              <UiBadge theme={theme} variant="success" />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function UiTaskCard({ theme }: { theme: Theme }) {
  const t = tok(theme)
  return (
    <div style={{ background: t.surfaceCard, border: `1px solid ${t.cardBorder}`, borderRadius: '12px', padding: '20px', maxWidth: '375px', width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <UiBadge theme={theme} variant="primary" />
        <span style={{ color: t.muted, fontSize: '12px' }}>2026-11-14</span>
      </div>
      <div style={{ color: t.text, fontSize: '15px', fontWeight: 700, marginBottom: '8px' }}>Implement live UIKit viewer</div>
      <div style={{ color: t.cardDesc, fontSize: '13px', lineHeight: 1.5, marginBottom: '16px' }}>Storybook-like page at t27.ai/uikit with 35 stories, live render, theme switch.</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderTop: `1px solid ${t.border}`, paddingTop: '12px' }}>
        <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: t.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 700, color: '#000' }}>D</div>
        <span style={{ color: t.cardFoot, fontSize: '12px' }}>Dmitrii Vasilev</span>
        <span style={{ marginLeft: 'auto', color: t.muted, fontSize: '12px' }}>#13426</span>
      </div>
    </div>
  )
}

// Markdown Text — mirrors kit_text_md(level) / TEXT_H1..H6 / TEXT_P in ui_kit.t27
type TextLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6

function UiText({ theme, level = 0 as TextLevel, children, metal = false }: { theme: Theme; level?: TextLevel; children?: ReactNode; metal?: boolean }) {
  const t = tok(theme)
  const tag = level === 0 ? 'p' : (`h${level}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6')
  const style: CSSProperties = {
    color: metal ? (level === 0 ? KIT_METAL.tokenDim : KIT_METAL.token) : (level === 0 ? t.cardDesc : t.text),
    fontSize: `${TEXT_FONT_PX[level]}px`,
    fontWeight: TEXT_WEIGHT[level],
    fontFamily: 'Outfit, system-ui, sans-serif',
    lineHeight: level <= 2 ? 1.15 : 1.4,
    letterSpacing: level === 1 ? '-0.03em' : 'normal',
    margin: 0,
    maxWidth: level === 0 ? '520px' : undefined,
  }
  const content = children ?? TEXT_LABEL[level]
  return <div data-testid={`text-md-${level}`} data-level={level}>{(() => {
    const Tag = tag
    return <Tag style={style}>{content}</Tag>
  })()}</div>
}

function UiTextMdDoc({ theme }: { theme: Theme }) {
  useEffect(() => { ensureLessonMetalCss() }, [])
  const levels: TextLevel[] = [1, 2, 3, 4, 5, 6, 0]
  return (
    <div
      data-testid="text-md-doc"
      className="uikit-mfx kit-mfx"
      style={{
        ...METAL_FX,
        cursor: 'default',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        alignItems: 'flex-start',
        maxWidth: '560px',
        width: '100%',
        padding: '22px 24px',
        borderRadius: 16,
      }}
    >
      <div style={{ color: KIT_METAL.tokenDim, fontSize: '11px', fontWeight: 500, letterSpacing: '1.76px', textTransform: 'uppercase' }}>kit_text_md_doc · #14158 · mfxBeam</div>
      {levels.map(lv => (
        <UiText key={lv} theme={theme} level={lv} metal>
          {lv === 0
            ? 'Body — φ² = φ + 1. Every spec is a theorem; every test is a proof.'
            : TEXT_LABEL[lv]}
        </UiText>
      ))}
    </div>
  )
}

function UiContainer({ theme }: { theme: Theme }) {
  const t = tok(theme)
  return (
    <div style={{ display: 'flex', flexDirection: 'row', gap: '12px', alignItems: 'center', padding: '16px', border: `1px solid ${t.cardBorder}`, borderRadius: '8px', background: t.surfaceCard, flexWrap: 'wrap' }}>
      <UiButton theme={theme} variant="primary" state="default" label="Action" />
      <UiButton theme={theme} variant="secondary" state="default" label="Cancel" />
      <UiBadge theme={theme} variant="primary" />
      <UiBadge theme={theme} variant="warn" />
    </div>
  )
}

// ── HUD / chat chrome (course-chat.t27 + lesson_shell; frozen mark paths) ──
/** 27-petal mark with lesson metal sheen (TOKEN_METAL / mfxBeam stops) — paths stay frozen. */
function PetalMark({ size = 22 }: { size?: number }) {
  useEffect(() => { ensureLessonMetalCss() }, [])
  const uid = useId().replace(/:/g, '')
  const gid = `kit-metal-mark-${uid}`
  return (
    <svg
      className="kit-metal-mark"
      viewBox="281.493 192.704 526.108 526.108"
      width={size}
      height={size}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gid} x1="0%" y1="0%" x2="100%" y2="100%">
          {KIT_METAL_MARK_STOPS.map((s) => (
            <stop key={s.offset} offset={s.offset} stopColor={s.color} />
          ))}
        </linearGradient>
        <radialGradient id={`${gid}-shine`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="45%" stopColor={KIT_METAL.token} stopOpacity="0.85" />
          <stop offset="100%" stopColor={KIT_METAL.tokenDim} stopOpacity="0.55" />
        </radialGradient>
      </defs>
      <g className="kit-metal-sheen">
        {SEND_MARK.map((d) => (
          <path key={d} d={d} fill={`url(#${gid})`} />
        ))}
      </g>
      <g style={{ mixBlendMode: 'screen', opacity: 0.55 }} pointerEvents="none">
        {SEND_MARK.map((d) => (
          <path key={`shine-${d.slice(0, 24)}`} d={d} fill={`url(#${gid}-shine)`} />
        ))}
      </g>
    </svg>
  )
}

/** Lesson metal language (mfxBeam) — kitMetal.ts / lesson_shell CSS_LIBDEV. No npm metal-fx required. */
const METAL_FX: CSSProperties = {
  position: 'relative',
  isolation: 'isolate',
  background: `linear-gradient(#000,#000) padding-box, ${MFX_CONIC} border-box`,
  color: KIT_METAL.token,
  border: '2px solid transparent',
  borderRadius: 999,
  animation: `mfxBeam ${KIT_METAL.beamDurationS}s linear infinite`,
  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), inset 0 -1px 0 rgba(0,0,0,0.55)',
  fontFamily: 'Outfit, system-ui, sans-serif',
  cursor: 'pointer',
}

function UiMetalPill({ label = 'Metal' }: { label?: string }) {
  useEffect(() => { ensureLessonMetalCss() }, [])
  return (
    <button type="button" data-testid="btn-metal" className="uikit-mfx kit-mfx" style={{
      ...METAL_FX,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      padding: '12px 20px', minHeight: 44, borderRadius: 999, fontSize: 15, fontWeight: 500,
    }}>{label}</button>
  )
}

function UiGhostGlass({ label = 'Ghost glass' }: { label?: string }) {
  return (
    <button type="button" data-testid="btn-ghost-glass" style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      padding: '12px 20px', minHeight: 44, borderRadius: 999,
      border: '1px solid rgba(255,255,255,0.35)', background: 'rgba(0,0,0,0.4)',
      color: '#F8F8F8', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
      fontFamily: 'Outfit, system-ui, sans-serif', fontSize: 15, cursor: 'pointer',
    }}>{label}</button>
  )
}

function UiTabPill({ selected, label, onClick }: { selected: boolean; label: string; onClick?: () => void }) {
  useEffect(() => { ensureLessonMetalCss() }, [])
  return (
    <button type="button" data-testid="btn-tab" aria-selected={selected} onClick={onClick}
      className={selected ? 'uikit-mfx kit-mfx' : undefined}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        height: KIT_METAL.tabHPx, padding: '0 12px', borderRadius: 8,
        border: selected ? '2px solid transparent' : '1px solid transparent',
        background: selected
          ? `linear-gradient(#000,#000) padding-box, ${MFX_CONIC} border-box`
          : '#000',
        color: selected ? '#fbfbfb' : 'rgba(251,251,251,0.45)',
        animation: selected ? `mfxBeam ${KIT_METAL.beamDurationS}s linear infinite` : 'none',
        font: '500 14px/16px Outfit, system-ui, sans-serif', letterSpacing: '-0.2px', cursor: 'pointer',
      }}>{label}</button>
  )
}

/** Quiet Metal send disc — course-chat CHAT_SEND_* (36px, mark luminous). Beam rim = lesson metal. */
function UiSendDisc({ disabled = false }: { disabled?: boolean }) {
  useEffect(() => { ensureLessonMetalCss(); ensureCourseChatCss() }, [])
  return (
    <button type="button" data-testid="chat-send" aria-label={KIT_CHAT.send} disabled={disabled}
      className="cc-go uikit-mfx kit-mfx"
      style={{
        ...METAL_FX,
        flex: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: KIT_METAL.sendPx, height: KIT_METAL.sendPx, minWidth: KIT_METAL.sendPx, minHeight: KIT_METAL.sendPx,
        padding: 0, borderRadius: '50%',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.4 : 1,
        background: KIT_CHAT.sendBg,
      }}><PetalMark size={18} /></button>
  )
}

/** Particle Text story: knobs from ui_kit_catalog PT_*; engine = particlesGL (dust). Reduced-motion = solid Text. */
function UiTextParticle({ theme }: { theme: Theme }) {
  const t = tok(theme)
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced) {
    return <UiText theme={theme} level={1}>Heading 1</UiText>
  }
  return (
    <div data-testid="text-particle" style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-start' }}>
      <div style={{ color: t.muted, fontSize: 11, letterSpacing: '1.76px', textTransform: 'uppercase' }}>kit particle Text · PT_* · particlesGL</div>
      <div style={{
        ...METAL_FX,
        padding: '28px 36px', borderRadius: 16, minWidth: 280,
        fontSize: 42, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1,
        // denser readable stand-in until dust host mounts PT_ knobs (density=1)
        textShadow: '0 0 1px #f8f8f8, 0 0 12px rgba(248,248,248,0.25)',
      }}>Heading 1</div>
      <div style={{ color: t.cardFoot, fontSize: 12, fontFamily: 'ui-monospace, monospace' }}>
        fontSize=64 · particleSize=1.6 · density=1 · scatter=48 · load=1s · morph=1.4s · magnetic=0.35
      </div>
    </div>
  )
}

/** Universal Spec viewer — /play/embed.html (playEmbedSrc). One surface for every spec. */
function UiSpecViewer({ specPath = KIT_LAW_SPEC }: { specPath?: string }) {
  return <UniversalSpecViewer specPath={specPath} />
}

function UiLogoLoader() {
  return (
    <div data-testid="logo-loader" style={{
      width: 280, height: 180, display: 'grid', placeItems: 'center',
      background: '#000', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)',
    }}>
      <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={72} height={72} style={{ opacity: 0.72 }} />
    </div>
  )
}

/** Live CourseChatComposer — oval glass + Metal send (frozen law). */
function UiChatComposer() {
  const box = useRef<HTMLTextAreaElement | null>(null)
  const [text, setText] = useState('What is φ² + 1/φ²?')
  useEffect(() => { ensureCourseChatCss(); ensureLessonMetalCss() }, [])
  return (
    <div className="kit-chat-story" data-testid="chat-composer">
      <CourseChatComposer
        text={text}
        maxLength={KIT_CHAT.msgMax}
        placeholder={KIT_CHAT.placeholder}
        label={KIT_CHAT.placeholder}
        sendLabel={KIT_CHAT.send}
        box={box}
        onText={setText}
        onSubmit={() => { /* story preview — no network */ }}
      />
    </div>
  )
}

function UiChatInput() {
  useEffect(() => { ensureCourseChatCss() }, [])
  return (
    <div className="kit-chat-story" data-testid="chat-input">
      <div className="cc-form" style={{ margin: 0, maxWidth: 360 }}>
        <textarea className="cc-in" readOnly defaultValue="" placeholder={KIT_CHAT.placeholder} aria-label={KIT_CHAT.placeholder} rows={1} />
      </div>
    </div>
  )
}

function UiChatBubbles() {
  useEffect(() => { ensureCourseChatCss() }, [])
  return (
    <div className="kit-chat-story cc-log" data-testid="chat-bubbles" role="log" style={{ position: 'relative', minHeight: 120, padding: 12, maxWidth: 340, borderRadius: 12, background: 'rgba(0,0,0,0.28)' }}>
      <p className="cc-m">Spec is a theorem. Ask anything about this lesson.</p>
      <p className="cc-m cc-you">What is φ² + 1/φ²?</p>
      <p className="cc-m">φ² + 1/φ² = 3. That identity is the Trinity seal.</p>
    </div>
  )
}

/** Full frozen chat card — face lock ghashtag-avatar, no ЗАКРЫТЬ, real composer. */
function UiChatCard() {
  const box = useRef<HTMLTextAreaElement | null>(null)
  const [text, setText] = useState('')
  useEffect(() => { ensureCourseChatCss(); ensureLessonMetalCss() }, [])
  const av = `${import.meta.env.BASE_URL}${KIT_CHAT.avatar}`
  return (
    <div className="kit-chat-host" data-testid="chat-card">
      <aside className="cc is-open" aria-label={KIT_CHAT.title}>
        <div className="cc-head">
          <button type="button" className="cc-av-btn" aria-label="Course helper face">
            <img className="cc-av" src={av} alt="" width={ChatG.CHAT_HEAD_AVATAR_PX} height={ChatG.CHAT_HEAD_AVATAR_PX} />
          </button>
          <h2 className="cc-title">{KIT_CHAT.title}</h2>
          <span className="cc-ctx" title="Kit story">Y12·Z1</span>
        </div>
        <p className="cc-hint">{KIT_CHAT.hint}</p>
        <div className="cc-log" role="log">
          <p className="cc-m">Spec is a theorem. Ask anything about this lesson.</p>
          <p className="cc-m cc-you">What is φ² + 1/φ²?</p>
          <p className="cc-m">φ² + 1/φ² = 3. That identity is the Trinity seal.</p>
        </div>
        <CourseChatComposer
          text={text}
          maxLength={KIT_CHAT.msgMax}
          placeholder={KIT_CHAT.placeholder}
          label={KIT_CHAT.placeholder}
          sendLabel={KIT_CHAT.send}
          box={box}
          onText={setText}
          onSubmit={() => setText('')}
        />
      </aside>
    </div>
  )
}

function UiHudButtonRow() {
  useEffect(() => { ensureLessonMetalCss() }, [])
  return (
    <div data-testid="hud-buttons" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
      <UiMetalPill />
      <UiGhostGlass />
      <UiTabPill selected={false} label="Lesson" />
      <UiTabPill selected label="Spec" />
      <UiSendDisc />
    </div>
  )
}

function UiNetlistCard({ theme }: { theme: Theme }) {
  const t = tok(theme)
  const nodes = ['VDD', 'GND', 'IN+', 'IN−', 'OUT', 'FB']
  return (
    <div style={{ background: t.surfaceCard, border: `1px solid ${t.cardBorder}`, borderRadius: '12px', padding: '16px', maxWidth: '300px', width: '100%' }}>
      <div style={{ color: t.muted, fontSize: '11px', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '10px' }}>Netlist Card</div>
      <div style={{ color: t.text, fontSize: '15px', fontWeight: 700, marginBottom: '12px' }}>OTA_2stage_v1</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {nodes.map(n => (
          <span key={n} style={{ padding: '2px 8px', borderRadius: '4px', background: t.border, color: t.muted, fontSize: '11px', fontFamily: 'monospace' }}>{n}</span>
        ))}
      </div>
      <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: `1px solid ${t.border}`, color: t.cardFoot, fontSize: '11px' }}>6 ports · analog · specs/analog/netlist_card.t27</div>
    </div>
  )
}

// ── Story registry ─────────────────────────────────────────────
interface StoryProp { name: string; type: string; def: string; note: string }
interface Story {
  id: string; title: string; component: string
  render: (theme: Theme) => ReactNode
  specPath: string; description?: string; interactions?: InteractionStep[]
  props?: StoryProp[]; code?: string
}

const CHAT_PROPS: StoryProp[] = [
  { name: 'CHAT_HOST_INSET_PX', type: 'u32', def: '16', note: 'Host card inset' },
  { name: 'CHAT_HOST_RADIUS_PX', type: 'u32', def: '16', note: 'Glass card radius' },
  { name: 'CHAT_SEND_PX', type: 'u32', def: '36', note: 'Metal send disc' },
  { name: 'CHAT_SEND_MARK', type: 'str', def: '#f8f8f8', note: '27-petal luminous' },
  { name: 'CHAT_AVATAR', type: 'str', def: 'ghashtag-avatar.jpg', note: 'Face lock — do not replace' },
]

// Exported: the HUD UI Kit library (QueenUIKit) renders this same catalog.
// ── Chat × Agent: the real composer, every permission mode, live (owner law) ──
type ChatMode = 'chat' | 'act'
type Phase = 'idle' | 'thinking' | 'running' | 'awaiting' | 'done'
function UiChatAgentModes() {
  const [mode, setMode] = useState<ChatMode>('act')
  const [perm, setPerm] = useState<'manual' | 'acceptEdits' | 'plan' | 'auto'>('manual')
  const [phase, setPhase] = useState<Phase>('idle')
  const [log, setLog] = useState<string[]>([])
  const [needsApproval, setNeedsApproval] = useState(false)
  const [text, setText] = useState('')
  const box = useRef<HTMLTextAreaElement | null>(null)
  const timers = useRef<number[]>([])
  useEffect(() => () => { timers.current.forEach((t) => window.clearTimeout(t)) }, [])
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)) }
  const run = (input: string) => {
    timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []
    setLog([`you · ${input}`]); setNeedsApproval(false)
    if (mode === 'chat') {
      setPhase('thinking')
      later(() => { setPhase('done'); setLog(l => [...l, 'kit-curator · answer (chat mode: no tools run)']) }, 900)
      return
    }
    setPhase('thinking')
    later(() => { setPhase('running'); setLog(l => [...l, 'bash · t27c compile specs/t27f/ui_kit_agent.t27 — running']) }, 700)
    later(() => {
      if (perm === 'manual') { setPhase('awaiting'); setNeedsApproval(true); setLog(l => [...l, 'bash · approval needed before the write lands']) }
      else { setPhase('done'); setLog(l => [...l, `bash · exit 0 (${perm}: no approval gate)`]) }
    }, 1900)
  }
  const approve = () => { setNeedsApproval(false); setPhase('done'); setLog(l => [...l, 'write · allowed — exit 0']) }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }} data-testid="chat-agent-modes">
      {/* the mode axes */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <AgPill active={mode === 'chat'} onClick={() => setMode('chat')}>chat</AgPill>
        <AgPill active={mode === 'act'} onClick={() => setMode('act')}>act</AgPill>
        <span style={{ color: '#555' }}>·</span>
        <AgPermMode mode={perm} onChange={setPerm} />
      </div>
      {/* the log */}
      <div style={{ minHeight: 130, padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.08)', fontFamily: "'JetBrains Mono', monospace", fontSize: 11.5, color: '#B0B0B0', display: 'flex', flexDirection: 'column', gap: 5 }}>
        {log.length === 0 && <span style={{ color: '#888' }}>send a line — the agent runs it through the current mode</span>}
        {log.map((l, i) => <span key={i}>{l}</span>)}
        {phase === 'thinking' && <AgShimmer text="Thinking…" />}
        {phase === 'running' && <AgShimmer text="bash — running" />}
        {phase === 'awaiting' && needsApproval && <AgShimmer text="awaiting your approval" />}
      </div>
      {/* approval gate — only where the mode demands it */}
      {needsApproval && (
        <AgApprovalCard
          title="Approval · write outside Kit"
          subject="write specs/t27f/ui_kit_agent.t27"
          requester="subagent kit-curator"
        />
      )}
      {/* the REAL composer, frozen law */}
      <CourseChatComposer
        text={text}
        maxLength={KIT_CHAT.msgMax}
        placeholder="type for the agent…"
        label="type for the agent"
        sendLabel="Send"
        box={box}
        onText={setText}
        onSubmit={() => { if (text.trim()) { run(text.trim()); setText('') } }}
      />
    </div>
  )
}

// Exported: the HUD UI Kit library (QueenUIKit) renders this same catalog.
export const STORIES: readonly Story[] = [
  { id: 'agents-guide',              title: 'Guide / For agents',            component: 'guide',     render: () => <UiAgentsGuide />,                        specPath: 'specs/t27f/ui_kit_agents_guide.t27', description: 'How an agent writes interface here: the order of work, the rules, what to take. Written in .t27.' },
  { id: 'particle-factory',          title: 'Particle factory / Studio',     component: 'factory',   render: () => <UiParticleFactory />,                    specPath: 'specs/t27f/ui_kit_agents_guide.t27', description: 'A word, a logo or a picture made of star particles. Five motion styles, live controls, PNG export and a device test.' },
  { id: 'app-buttons', title: 'App / Buttons', component: 'app', render: () => <UiAppButtons />, specPath: 'specs/t27f/app/kit-controls.t27', description: 'The one action with its silver edge, the quiet one beside it, the round one, and an action that cannot be done now.' },
  { id: 'app-chips', title: 'App / Chips', component: 'app', render: () => <UiAppChips />, specPath: 'specs/t27f/app/kit-controls.t27', description: 'One of several. The chosen chip carries the silver edge.' },
  { id: 'app-fields', title: 'App / Fields', component: 'app', render: () => <UiAppFields />, specPath: 'specs/t27f/app/kit-controls.t27', description: 'A line, a few lines and a list. The edge turns light when the field is in use.' },
  { id: 'app-cards', title: 'App / Cards and choices', component: 'app', render: () => <UiAppCards />, specPath: 'specs/t27f/app/kit-controls.t27', description: 'A card holds one thing; a choice is a card a person presses.' },
  { id: 'app-marks', title: 'App / Marks of star particles', component: 'app', render: () => <UiAppMarks />, specPath: 'specs/t27f/app/kit-dust.t27', description: 'The agents and the things the chat makes, as the drawings the particles gather into.' },
  { id: 'app-headings', title: 'App / Headings of star particles', component: 'app', render: () => <UiAppHeadings />, specPath: 'specs/t27f/app/kit-dust.t27', description: 'A mark and a word under it: the rooms of the profile, in English and Russian.' },
  { id: 'home-chat',                 title: 'Chat / Main page and presentations', component: 'chat', render: () => <UiHomeChat />,                         specPath: 'specs/t27f/ui_kit_agents_guide.t27', description: 'The input stands in the middle and moves down when you write. The agent answers with Kit parts and builds a presentation from star particles.' },
  { id: 'passport-card', title: 'Passport / Card', component: 'passport', render: () => <UiPassportCard />, specPath: 'specs/t27f/ui_kit_agents_guide.t27', description: 'The digital passport. The engraving is drawn from the number: no two passports share it.' },
  { id: 'sign-in-card', title: 'Passport / Sign in with Telegram', component: 'passport', render: () => <UiSignInCard />, specPath: 'specs/t27f/ui_kit_agents_guide.t27', description: 'The window behind every Sign in button. Black, a hairline, brackets on two corners.' },
  { id: 'road-step', title: 'Passport / Welcome step', component: 'passport', render: () => <UiRoadStep />, specPath: 'specs/t27f/ui_kit_agents_guide.t27', description: 'Where the person is, what the step gives, one main button. Press Next.' },
  { id: 'voice-player', title: 'Passport / Voice player', component: 'passport', render: () => <UiVoicePlayer />, specPath: 'specs/t27f/ui_kit_agents_guide.t27', description: 'The voice sample of a passport.' },
  { id: 'switch-row', title: 'Passport / Switch row', component: 'passport', render: () => <UiSwitchRow />, specPath: 'specs/t27f/ui_kit_agents_guide.t27', description: 'A choice that takes effect at once, with its consequence under the title.' },
  { id: 'hud-buttons',               title: 'HUD / All buttons (lesson metal)', component: 'hud',  render: () => <UiHudButtonRow />,                       specPath: 'apps/website/specs/theme/lesson_shell.t27', description: 'mfxBeam + Metal disc — same as .ls-tab / cc-go' },
  { id: 'spec-viewer',               title: 'Spec / Universal viewer',       component: 'spec',      render: () => <UiSpecViewer />,                        specPath: 'apps/website/public/play/embed.html', description: 'One Spec viewer — /play/embed.html. Lesson Spec tab and this story load the same player.' },
  { id: 'button-metal',              title: 'HUD / Metal pill',              component: 'hud',       render: () => <UiMetalPill />,                          specPath: 'apps/website/specs/theme/lesson_t27f_bridge.t27' },
  { id: 'button-tab-pill',           title: 'HUD / Tab pill (mfxBeam)',      component: 'hud',       render: () => <div style={{ display: 'flex', gap: 8 }}><UiTabPill selected={false} label="Lesson" /><UiTabPill selected label="Spec" /></div>, specPath: 'apps/website/specs/theme/lesson_shell.t27', description: 'Selected Spec tab = CSS_LIBDEV mfxBeam' },
  { id: 'chat-card',                 title: 'Chat / Glass card',             component: 'chat',      render: () => <UiChatCard />,                           specPath: 'apps/website/specs/chat/course-chat.t27', description: 'Frozen course helper — face lock, oval composer, no close pill', props: CHAT_PROPS, code: '<CourseChatComposer … /> + CHAT_CSS_GLASS' },
  { id: 'chat-composer',             title: 'Chat / Composer',               component: 'chat',      render: () => <UiChatComposer />,                       specPath: 'apps/website/specs/chat/course-chat.t27', description: 'Real CourseChatComposer oval + Metal send', props: CHAT_PROPS },
  { id: 'agent-chat-modes',          title: 'Chat × Agent / All modes live', component: 'chat',      render: () => <UiChatAgentModes />,                     specPath: 'specs/t27f/ui_kit_agent.t27', description: 'The REAL composer (frozen law) + the agent running it: chat/act × manual/acceptEdits/plan/auto. Send a line and watch the gate move.' },
  { id: 'chat-input',                title: 'Chat / Ask input',              component: 'chat',      render: () => <UiChatInput />,                          specPath: 'apps/website/specs/chat/course-chat.t27', description: '.cc-in inside oval — no bright rectangle' },
  { id: 'chat-bubbles',              title: 'Chat / Message bubbles',        component: 'chat',      render: () => <UiChatBubbles />,                        specPath: 'apps/website/specs/chat/course-chat.t27', description: '.cc-m / .cc-you matte glass bubbles' },
  { id: 'chat-send',                 title: 'Chat / Send disc 36',           component: 'chat',      render: () => <UiSendDisc />,                           specPath: 'apps/website/specs/chat/course-chat.t27', description: 'CHAT_SEND metal + metallic 27-petal mark' },
  { id: 'button-ghost-glass',        title: 'HUD / Ghost glass',             component: 'hud',       render: () => <UiGhostGlass />,                         specPath: 'specs/t27f/ui_kit_catalog.t27' },
  { id: 'button-icon-disc',          title: 'HUD / Send disc 36',            component: 'hud',       render: () => <UiSendDisc />,                           specPath: 'apps/website/specs/chat/course-chat.t27', description: 'Same send disc — metallic triangle/petal mark' },
  { id: 'button-primary-default',    title: 'Button / Primary / Default',    component: 'button',    render: t => <UiButton theme={t} variant="primary"   state="default" />,  specPath: 'specs/uikit/stories.t27' },
  { id: 'button-primary-hover',      title: 'Button / Primary / Hover',      component: 'button',    render: t => <UiButton theme={t} variant="primary"   state="hover" />,    specPath: 'specs/uikit/stories.t27' },
  { id: 'button-primary-active',     title: 'Button / Primary / Active',     component: 'button',    render: t => <UiButton theme={t} variant="primary"   state="active" />,   specPath: 'specs/uikit/stories.t27' },
  { id: 'button-primary-disabled',   title: 'Button / Primary / Disabled',   component: 'button',    render: t => <UiButton theme={t} variant="primary"   state="disabled" />, specPath: 'specs/uikit/stories.t27' },
  { id: 'button-secondary-default',  title: 'Button / Secondary / Default',  component: 'button',    render: t => <UiButton theme={t} variant="secondary" state="default" />,  specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'button-secondary-hover',    title: 'Button / Secondary / Hover',    component: 'button',    render: t => <UiButton theme={t} variant="secondary" state="hover" />,    specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'button-secondary-disabled', title: 'Button / Secondary / Disabled', component: 'button',    render: t => <UiButton theme={t} variant="secondary" state="disabled" />, specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'button-ghost-default',      title: 'Button / Ghost / Default',      component: 'button',    render: t => <UiButton theme={t} variant="ghost"     state="default" />,  specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'button-ghost-hover',        title: 'Button / Ghost / Hover',        component: 'button',    render: t => <UiButton theme={t} variant="ghost"     state="hover" />,    specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'button-ghost-disabled',     title: 'Button / Ghost / Disabled',     component: 'button',    render: t => <UiButton theme={t} variant="ghost"     state="disabled" />, specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'button-success-default',    title: 'Button / Success / Default',    component: 'button',    render: t => <UiButton theme={t} variant="success"   state="default" />,  specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'button-success-hover',      title: 'Button / Success / Hover',      component: 'button',    render: t => <UiButton theme={t} variant="success"   state="hover" />,    specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'button-success-disabled',   title: 'Button / Success / Disabled',   component: 'button',    render: t => <UiButton theme={t} variant="success"   state="disabled" />, specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'button-warn-default',       title: 'Button / Warn / Default',       component: 'button',    render: t => <UiButton theme={t} variant="warn"      state="default" />,  specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'button-warn-hover',         title: 'Button / Warn / Hover',         component: 'button',    render: t => <UiButton theme={t} variant="warn"      state="hover" />,    specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'button-warn-disabled',      title: 'Button / Warn / Disabled',      component: 'button',    render: t => <UiButton theme={t} variant="warn"      state="disabled" />, specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'card-default',              title: 'Card / Default',                component: 'card',      render: t => <UiCard theme={t} state="default" />,   specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'card-hover',                title: 'Card / Hover',                  component: 'card',      render: t => <UiCard theme={t} state="hover" />,     specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'input-default',             title: 'Input / Default',               component: 'input',
    render: t => <InteractiveInput theme={t} />,
    specPath: 'specs/uikit/stories.t27',
    interactions: [{ action: 'focus', expect: 'focus' }] },
  { id: 'input-error',               title: 'Input / Error',                 component: 'input',     render: t => <UiInput theme={t} state="error" />,    specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'input-focus',               title: 'Input / Focus',                 component: 'input',     render: t => <UiInput theme={t} state="focus" />,    specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'badge-primary',             title: 'Badge / Primary / Default',     component: 'badge',
    render: t => <InteractiveBadge theme={t} variant="primary" />,
    specPath: 'specs/uikit/stories.t27',
    interactions: [
      { action: 'hover', expect: 'hover' },
      { action: 'click', expect: 'active' },
      { action: 'focus', expect: 'hover' },
    ] },
  { id: 'badge-primary-hover',       title: 'Badge / Primary / Hover',       component: 'badge',     render: t => <UiBadge theme={t} variant="primary" state="hover" />,             specPath: 'specs/uikit/stories.t27' },
  { id: 'badge-primary-active',      title: 'Badge / Primary / Active',      component: 'badge',     render: t => <UiBadge theme={t} variant="primary" state="active" />,            specPath: 'specs/uikit/stories.t27' },
  { id: 'badge-primary-disabled',    title: 'Badge / Primary / Disabled',    component: 'badge',     render: t => <UiBadge theme={t} variant="primary" state="disabled" />,          specPath: 'specs/uikit/stories.t27' },
  { id: 'badge-secondary',           title: 'Badge / Secondary',             component: 'badge',     render: t => <UiBadge theme={t} variant="secondary" />, specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'badge-ghost',               title: 'Badge / Ghost',                 component: 'badge',     render: t => <UiBadge theme={t} variant="ghost" />,     specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'badge-success',             title: 'Badge / Success',               component: 'badge',     render: t => <UiBadge theme={t} variant="success" />,   specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'badge-warn',                title: 'Badge / Warn',                  component: 'badge',     render: t => <UiBadge theme={t} variant="warn" />,      specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'nav-active-0',              title: 'Nav / Active 0',                component: 'nav',       render: t => <UiNav theme={t} activeIdx={0} />,         specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'nav-active-1',              title: 'Nav / Active 1',                component: 'nav',       render: t => <UiNav theme={t} activeIdx={1} />,         specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'nav-active-2',              title: 'Nav / Active 2',                component: 'nav',       render: t => <UiNav theme={t} activeIdx={2} />,         specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'table-1-row',               title: 'Table / 1 Row',                 component: 'table',     render: t => <UiTable theme={t} rows={1} />,            specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'table-2-rows',              title: 'Table / 2 Rows',                component: 'table',     render: t => <UiTable theme={t} rows={2} />,            specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'task-card',                 title: 'Task Card',                     component: 'task-card', render: t => <UiTaskCard theme={t} />,                   specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'input-disabled',            title: 'Input / Disabled',              component: 'input',     render: t => <UiInput theme={t} state="disabled" />,    specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'text-md-doc',               title: 'Text / H1…H6 + Body',           component: 'text',      render: t => <UiTextMdDoc theme={t} />,                 specPath: 'specs/t27f/ui_kit.t27', description: 'kit_text_md_doc on lesson metal — mfxBeam plate, KIT_METAL silver type' },
  { id: 'text-h1',                   title: 'Text / H1',                     component: 'text',      render: t => <UiText theme={t} level={1} />,            specPath: 'specs/t27f/ui_kit.t27' },
  { id: 'text-h2',                   title: 'Text / H2',                     component: 'text',      render: t => <UiText theme={t} level={2} />,            specPath: 'specs/t27f/ui_kit.t27' },
  { id: 'text-h3',                   title: 'Text / H3',                     component: 'text',      render: t => <UiText theme={t} level={3} />,            specPath: 'specs/t27f/ui_kit.t27' },
  { id: 'text-h4',                   title: 'Text / H4',                     component: 'text',      render: t => <UiText theme={t} level={4} />,            specPath: 'specs/t27f/ui_kit.t27' },
  { id: 'text-h5',                   title: 'Text / H5',                     component: 'text',      render: t => <UiText theme={t} level={5} />,            specPath: 'specs/t27f/ui_kit.t27' },
  { id: 'text-h6',                   title: 'Text / H6',                     component: 'text',      render: t => <UiText theme={t} level={6} />,            specPath: 'specs/t27f/ui_kit.t27' },
  { id: 'text-body',                 title: 'Text / Body',                   component: 'text',      render: t => <UiText theme={t} level={0}>Body — φ² = φ + 1. Every spec is a theorem; every test is a proof.</UiText>, specPath: 'specs/t27f/ui_kit.t27' },
  { id: 'container-row',             title: 'Container / Row',               component: 'container', render: t => <UiContainer theme={t} />,                 specPath: 'specs/t27f/vf_storybook.t27' },
  { id: 'text-particle',             title: 'Text / Particle',               component: 'dust',      render: t => <UiTextParticle theme={t} />,              specPath: 'specs/t27f/ui_kit_catalog.t27', description: 'Wensity knobs → particlesGL; reduced-motion solid' },
  { id: 'logo-loader',               title: 'Boot / Logo loader',            component: 'boot',      render: () => <UiLogoLoader />,                         specPath: 'scripts/boot-shell.ts', description: 'Minimal star-dust boot — petal only' },
  // ── AGENT / Behavior — atoms & molecules systematized from deepseek-harness (dsh) ──
  { id: 'agent-state-dot',           title: 'Agent / State dot',             component: 'agent',     render: () => (
      <div style={{ display: 'flex', gap: 18, alignItems: 'center', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        {(['done', 'warning', 'ongoing', 'error', 'idle'] as AgState[]).map(s => (
          <span key={s} style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#B0B0B0', fontSize: 12 }}>
            <AgStateDot state={s} edge={12} /> {s}
          </span>
        ))}
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_state_dot — dsh StateDot semantic, Kit metal beam for ongoing' },
  { id: 'agent-pill',                title: 'Agent / Pill',                  component: 'agent',     render: () => (
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgPill>static</AgPill>
        <AgPill active>selected</AgPill>
        <AgPill onClick={() => {}}>interactive</AgPill>
        <AgPill active onClick={() => {}}>active + click</AgPill>
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_pill — interactive iff onClick (dsh Pill law), active = mfxBeam border' },
  { id: 'agent-tag',                 title: 'Agent / Tag',                   component: 'agent',     render: () => (
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgTag>neutral</AgTag><AgTag tone="metal">metal</AgTag><AgTag tone="warn">warn</AgTag><AgTag tone="error">error</AgTag>
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_tag — 11px read-only badge; size separates it from Pill (dsh law)' },
  { id: 'agent-glyph',               title: 'Agent / Tool glyph',            component: 'agent',     render: () => (
      <div style={{ display: 'flex', gap: 14, fontFamily: 'Outfit, system-ui, sans-serif', color: '#B0B0B0', fontSize: 12, alignItems: 'center' }}>
        {['bash', 'read', 'search', 'web', 'write', 'ask', 'todo', 'plan'].map(tool => (
          <span key={tool} style={{ display: 'flex', alignItems: 'center', gap: 4 }}><AgGlyph tool={tool} /> {tool}</span>
        ))}
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_glyph — wire-name keyed dispatch (dsh keyed toolviews); unknown tool falls back to ·' },
  { id: 'agent-shimmer',             title: 'Agent / Shimmer',               component: 'agent',     render: () => (
      <div style={{ display: 'flex', gap: 24, fontFamily: 'Outfit, system-ui, sans-serif', fontSize: 13, alignItems: 'center' }}>
        <AgShimmer text="Running t27c compile" />
        <AgShimmer text="awaiting args" duration={3} />
        <span style={{ color: '#B0B0B0' }}>settled — static</span>
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_shimmer — motion only on running-now states; KIT colors, pauses offscreen, reduced-motion static' },
  { id: 'agent-tool-call',           title: 'Agent / Tool call (3 phases)',  component: 'agent',     render: () => (
      <div style={{ display: 'flex', flexDirection: 'column', width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgToolCallRow phase="preparing" tool="write" summary="specs/t27f/ui_kit_agent.t27" meta="awaiting args" />
        <AgToolCallRow phase="start" tool="bash" summary="t27c compile specs/uikit/stories.t27" meta="running" />
        <AgToolCallRow phase="result" tool="read" summary="src/lib/kitTokens.ts" meta="74 lines">
          export const KIT = {'{'} bg: '#000000', metal: '#F8F8F8', dust: '#B0B0B0' {'}'}
        </AgToolCallRow>
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_tool_call — preparing|start|result wire phases; active rows shimmer their tool name, result rows keep the dot' },
  { id: 'agent-status-line',         title: 'Agent / Status line',           component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgStatusLine action="Running t27c compile specs/uikit/stories.t27" elapsed="12s" />
        <AgStatusLine action="Reading kitAgent review notes" elapsed="3s" />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_status — the one line saying what the agent is doing now (Hermes law), shimmer + elapsed' },
  { id: 'agent-terminal-row',        title: 'Agent / Terminal row',          component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgTerminalRow command="t27c gen ts specs/t27f/ui_kit.t27" exit={0} duration="3.1s" output="wrote src/lib/courseChat.gen.ts (412 lines)" />
        <AgTerminalRow command="t27c compile specs/broken.t27" exit={1} duration="0.4s" output="error: expected type u8, found i8" />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_terminal — command + exit code, output under the disclosure (assistant-ui law)' },
  { id: 'agent-perm-mode',           title: 'Agent / Permission modes',      component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgPermMode mode="manual" onChange={() => {}} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_perm_mode — manual · acceptEdits · plan · auto (Claude Code law); active reads metal with an underline' },
  { id: 'agent-tool-tree',           title: 'Agent / Tool tree',             component: 'agent',     render: () => (
      <div style={{ display: 'flex', flexDirection: 'column', width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgToolCallRow phase="result" tool="search" summary="grep kitMetal — 5 matches" meta="12ms" />
        <AgToolCallRow phase="result" tool="read" summary="src/lib/kitMetal.ts" meta="69 lines" />
        <AgToolCallRow phase="result" tool="web" summary="deepseek-harness docs · slots.ts" meta="200" />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_tool_tree — composed call rows on hairlines (dsh ToolCallTree)' },
  { id: 'agent-approval-card',       title: 'Agent / Approval card',         component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgApprovalCard
          title="Approval · write outside Kit"
          description="The agent asks to write beyond apps/website/src/lib/kitAgent.tsx."
          subject="write apps/website/specs/theme/lesson_shell.t27"
          warning="Host shell is FROZEN (owner law 2026-12-10)."
          requester="subagent kit-curator"
        />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_approval — no box: dust vertical line, text actions, subagent attribution (Claude Code law)' },
  { id: 'agent-plan-card',           title: 'Agent / Plan card',             component: 'agent',     render: () => (
      <AgPlanCard title="Plan · systematize agent kit" steps={[
        { text: 'inventory dsh ui-* packages', state: 'done' },
        { text: 'atoms: dot / pill / tag / glyph', state: 'done' },
        { text: 'molecules: call / approval / plan', state: 'ongoing' },
        { text: 'thinking trace + timeline', state: 'idle' },
      ]} />
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_plan — submitted plan checklist (dsh PlanCard)' },
  { id: 'agent-subagent-card',       title: 'Agent / Subagent row',          component: 'agent',     render: () => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgSubagentCard name="kit-curator" lineage="owner → kit-curator · 2 hops" state="ongoing" progress="3/7" />
        <AgSubagentCard name="spec-auditor" lineage="owner → kit-curator → spec-auditor" state="done" progress="7/7" />
        <AgSubagentCard name="film-render" lineage="owner → film-render" state="error" progress="4/9" />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_subagent — lineage + live progress (dsh SubagentsSection + HeaderLineage)' },
  { id: 'agent-session-status',      title: 'Agent / Session status',        component: 'agent',     render: () => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgSessionRow title="session · kit-agent-demo" state="ongoing" unread />
        <AgSessionRow title="session · dust-lesson" state="done" />
        <AgSessionRow title="session · nn-relu-film" state="warning" unread />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_session — read/unread/failed reading state (dsh ui-session-status)' },
  { id: 'agent-behavior-scene',      title: 'Agent / Behavior scene',        component: 'agent',     render: () => <AgBehaviorScene />, specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_scene — a whole turn composed from the atoms above, in Kit dust/metal' },
  // ── AGENT / Wave 1 — control, edits, dialogue (owner one-shot, .t27 → WASM → gen) ──
  { id: 'agent-checkpoint',          title: 'Agent / Checkpoint',            component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgCheckpoint label="checkpoint · before write spec" time="14:02" current />
        <AgCheckpoint label="checkpoint · after dsh audit" time="13:47" />
        <AgCheckpoint label="checkpoint · kit wave 1" time="13:31" />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_checkpoint — return point per turn: restore · fork · replay (LAW_AGENT_CHECKPOINT)' },
  { id: 'agent-rewind-graph',        title: 'Agent / Rewind graph',          component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgRewindGraph points={['cp:0 start', 'cp:1 dsh audit', 'cp:2 forked write', 'cp:3 live']} liveIndex={1} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_rewind_graph — checkpoint chain; the abandoned branch reads gray' },
  { id: 'agent-context-meter',       title: 'Agent / Context meter',         component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgContextMeter used={61200} limit={200000} />
        <AgContextMeter used={9400} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_context_meter — % only when computable (LAW_AGENT_CONTEXT_HONEST); second row has no limit' },
  { id: 'agent-diff-hunk',           title: 'Agent / Diff hunk',             component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgDiffHunk file="src/lib/kitAgent.tsx" lines={[
          { kind: 'ctx', text: 'export function AgPlanCard({ title, steps }) {' },
          { kind: 'del', text: '  return <div style={GLASS}>' },
          { kind: 'add', text: '  return <div style={{ display: flex, flexDirection: column }}>' },
          { kind: 'ctx', text: '  // …' },
        ]} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_diff_hunk — Keep · Undo · Apply per block' },
  { id: 'agent-review-queue',        title: 'Agent / Review queue',          component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgReviewQueue items={[
          { title: 'push fix/course-hud-spec-chat', risk: 'high' },
          { title: 'edit specs/uikit/stories.t27', risk: 'med' },
          { title: 'read t27f contract', risk: 'low' },
        ]} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_review_queue — by risk, riskiest first with actions in reach' },
  { id: 'agent-queue',               title: 'Agent / Queue',                 component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgQueue items={[
          { text: 'и проверь спеки после', state: 'sending' },
          { text: 'потом коммить', state: 'queued' },
        ]} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_queue — messages typed while generating wait in line' },
  { id: 'agent-citation',            title: 'Agent / Citation',              component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgCitation
          text="The kit holds no colours of its own — the theme layer resolves them later."
          source="specs/t27f/ui_kit.t27"
          quote="The kit holds no colours, no pixel sizes and no layout code."
        />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_citation — marker opens the verbatim quote and its source' },
  { id: 'agent-ledger',              title: 'Agent / Ledger',                component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgLedger entries={[
          { what: 'wrote src/lib/kitAgent.tsx', time: '14:05' },
          { what: 'wrote specs/t27f/ui_kit_agent.t27', time: '14:01' },
          { what: 'pushed fix/course-hud-spec-chat', time: '13:52', irreversible: true },
        ]} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_ledger — every change Undo-able or marked irreversible (LAW_AGENT_LEDGER)' },
  { id: 'agent-permission-request',  title: 'Agent / Permission request',    component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgPermissionRequest who="kit-curator" why="the law file lives outside the host mirror" what="write specs/t27f/ui_kit_agent.t27" />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_permission_request — one right: once | hour | always, Revoke visible after grant (LAW_AGENT_PERMISSION_SCOPE)' },
  { id: 'agent-run-controls',        title: 'Agent / Run controls',          component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgRunControls />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_run_controls — Stop · Resume · Retry · Steer · Queue, Chat/Act axis' },
  { id: 'agent-decision-card',       title: 'Agent / Decision card',         component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgDecisionCard question="Which wave first: control or edits?" options={['control', 'edits', 'both in parallel']} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_decision_card — options plus a line for your own answer' },
  { id: 'agent-thinking-loader',     title: 'Agent / Thinking loader',       component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgThinkingLoader />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_thinking_loader — one shimmer line, the phrase changes calmly' },
  { id: 'agent-activity-log',        title: 'Agent / Activity log',          component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgActivityLog events={[
          { time: '14:02', text: 'read the one-shot order: waves 1 and 2' },
          { time: '14:03', text: 'compiled the spec through the WASM' },
          { time: '14:05', text: 'writing kitAgent.gen.ts consumers', live: true },
        ]} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_activity_log — the run as a story, one quiet sentence per row' },
  // ── AGENT / Wave 2 — context, observability, multi-agent, trust ──
  { id: 'agent-usage',               title: 'Agent / Usage',                 component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgUsage input={48210} output={6140} reasoning={12900} cache={24000} limit={200000} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_usage — input / output / reasoning / cache; % only against a declared limit' },
  { id: 'agent-context-compaction',  title: 'Agent / Context compaction',    component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgContextCompaction slices={[
          { label: 'turn 1-4 · dsh audit', tokens: 18400 },
          { label: 'turn 5-9 · kit atoms', tokens: 22800 },
          { label: 'turn 10-12 · review', tokens: 12200 },
        ]} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_context_compaction — slice strip folds into one summary row' },
  { id: 'agent-trace-waterfall',     title: 'Agent / Trace waterfall',       component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgTraceWaterfall steps={[
          { name: 'analyze spec (WASM)', ms: 410, cost: 0 },
          { name: 'thinking', ms: 8600, cost: 0.021 },
          { name: 'write kitAgent.tsx', ms: 1900, cost: 0.004 },
          { name: 'tsc + vite build', ms: 41000, cost: 0 },
        ]} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_trace_waterfall — time per step, slowest marked, cost at the right' },
  { id: 'agent-test-results',        title: 'Agent / Test results',          component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgTestResults suites={[
          { name: 'kit spec compile', pass: 3, fail: 0 },
          { name: 'uikit bilingual contract', pass: 12, fail: 1, stack: 'expected en/ru parity on key agent_commit_note\n  got: ru missing 1 key' },
          { name: 'secrets scan', pass: 5, fail: 0 },
        ]} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_test_results — suites on rows, failures open their stack' },
  { id: 'agent-commit',              title: 'Agent / Commit',                component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgCommit hash="97f88c037e" message="feat(site): universal spec viewer everywhere" files={234} verified />
        <AgCommit hash="acd844975f" message="feat(site): save UI Kit host metal HUD Text boot stories" files={18} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_commit — hash, message, files; signed / unsigned reads honestly' },
  { id: 'agent-inbox',               title: 'Agent / Inbox',                 component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgInbox items={[
          { title: 'rebuild dust-lesson film after atlas change', state: 'ongoing', note: '7/12' },
          { title: 'RFQ mail wave-2 sweep', state: 'done', note: '0 new' },
          { title: 'sigmoid triptych rerender', state: 'warning' },
        ]} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_inbox — background tasks as quiet rows' },
  { id: 'agent-running-now',         title: 'Agent / Running now',           component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgRunningNow count={2} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_running_now — the one shimmer pill for the header' },
  { id: 'agent-recap',               title: 'Agent / Recap',                 component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgRecap
          needsYou={['approval: write lesson_shell.t27 (frozen host)']}
          failed={['nn-sigmoid lipsync pass 2']}
          done={['wave 1 catalog in .t27', 'WASM integration green']}
        />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_recap — while you were away: needs you / failed / done' },
  { id: 'agent-memory-panel',        title: 'Agent / Memory panel',          component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgMemoryPanel items={[
          { text: 'owner law: Kit = SSOT, only-t27' },
          { text: 'course-chat FROZEN 2026-12-09', paused: true },
          { text: 'remote moved to Trinity-S-AI-DNA/trinity' },
        ]} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_memory_panel — pause / forget with Undo on every row' },
  { id: 'agent-autonomy-dial',       title: 'Agent / Autonomy dial',         component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgAutonomyDial alwaysAsk={['push to origin', 'write outside apps/website']} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_autonomy_dial — acts on its own vs asks first; locked items always ask' },
  { id: 'agent-steering',            title: 'Agent / Steering',              component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgSteering />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_steering — a note for the next step or interrupt now' },
  { id: 'agent-sources',             title: 'Agent / Sources',               component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgSources items={[
          { title: 'DeepSeek Harness · ui-tool contract slots.ts', ref: 'local src' },
          { title: 'dsh ui-primitives StateDot.tsx', ref: 'local src' },
          { title: 'owner review: Hermes / Claude Code / assistant-ui', ref: 'chat' },
        ]} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_sources — where the answer came from, quiet refs' },
  { id: 'agent-activity-timeline',   title: 'Agent / Activity timeline',     component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <AgActivityTimeline groups={[
          { time: '13:31', events: ['owner review landed', 'minimalism law applied'] },
          { time: '13:49', events: ['one-shot order: waves 1+2', 'spec rewritten as one t27 module'] },
          { time: '13:55', events: ['WASM compile green', 'kitAgent.gen.ts written'] },
        ]} />
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'agent_activity_timeline — run events grouped by time' },
  { id: 'agent-registry',            title: 'Agent / Registry (.t27)',       component: 'agent',     render: () => (
      <div style={{ width: 'min(560px, 100%)', fontFamily: 'Outfit, system-ui, sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#888' }}>
            specs/t27f/ui_kit_agent.t27 · WASM · v{KIT_AGENT_REGISTRY.length > 0 ? '1' : '0'} · {KIT_AGENT_REGISTRY.length} components · laws: {KIT_AGENT_LAWS.length}
          </span>
        </div>
        {KIT_AGENT_REGISTRY.map(x => (
          <div key={x.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 0', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#F8F8F8', width: 26 }}>w{x.wave}</span>
            <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: x.kind === 'composition' ? '#F8F8F8' : '#B0B0B0', flex: 1 }}>{x.id}</span>
            <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#888' }}>{x.from}</span>
          </div>
        ))}
      </div>
    ), specPath: 'specs/t27f/ui_kit_agent.t27', description: 'The .t27 catalog as the WASM compiler read it — the host renders this registry, not its own list' },
]

// ── Group "All" — every behavior of a group on one page (owner, 2026-12-10) ──
/** Renders every story of one group, top to bottom, each under its own label. */
function UiGroupAll({ group }: { group: string }) {
  const rows = STORIES.filter(s => s.component === group)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0, width: '100%' }} data-testid={`all-${group}`}>
      {rows.map(s => (
        <div key={s.id} style={{ padding: '18px 0 22px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 12 }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#FFFFFF' }}>{s.title}</span>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: '#888' }}>{s.id}</span>
          </div>
          {s.description && <p style={{ margin: '-8px 0 12px', fontSize: 12, color: '#888', maxWidth: 640 }}>{s.description}</p>}
          <div style={{ padding: 16, border: '1px solid rgba(255,255,255,0.10)', borderRadius: 12, background: 'rgba(0,0,0,0.5)', display: 'inline-block', minWidth: 200 }}>
            {s.render('t27')}
          </div>
        </div>
      ))}
    </div>
  )
}

/** One All story per group, FIRST in the group (owner, 2026-12-10), plus the one
 * global All: the whole kit — every group, every behavior — on a single page. */
function UiGroupAllAll() {
  const groups = [...new Set(STORIES.map(s => s.component))]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }} data-testid="all-everything">
      {groups.map(g => (
        <div key={g}>
          <div style={{ padding: '26px 0 4px', fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#888', fontFamily: "'JetBrains Mono', monospace" }}>
            {g} · {STORIES.filter(s => s.component === g).length}
          </div>
          <UiGroupAll group={g} />
        </div>
      ))}
    </div>
  )
}

const ALL_STORIES: Story[] = [
  {
    id: 'all',
    title: 'All / everything',
    component: 'all',
    render: () => <UiGroupAllAll />,
    specPath: 'specs/t27f/ui_kit.t27',
    description: `The whole kit on one page — ${STORIES.length} stories across ${new Set(STORIES.map(s => s.component)).size} groups, live`,
  },
  ...[...new Set(STORIES.map(s => s.component))].map(group => ({
    id: `all-${group}`,
    title: `All / ${group}`,
    component: group,
    render: () => <UiGroupAll group={group} />,
    specPath: 'specs/t27f/ui_kit.t27',
    description: `Every behavior of the ${group} group on one page — ${STORIES.filter(s => s.component === group).length} stories, live`,
  })),
]

// ── Layout ─────────────────────────────────────────────────────
// All stories first: the owner opens a group and sees everything before singles.
export const CATALOG: readonly Story[] = [...ALL_STORIES, ...STORIES]
const COMPONENTS = [...new Set(CATALOG.map(s => s.component))]

/** One height for both halves of the header, so their bottom line is one line. */
const HEAD_PX = 60

type Tab = 'stories' | 'gallery' | 'netlist' | 'badge-vr'
type DetailPane = 'preview' | 'spec' | 'props' | 'code'

function storyIdFromHash(): string {
  const p = new URLSearchParams(window.location.hash.split('?')[1] ?? '')
  const id = p.get('story')
  // Default = lesson metal row (not buried primary button)
  return CATALOG.some(x => x.id === id) ? (id as string) : 'hud-buttons'
}

export default function UIKit() {
  const [theme, setTheme] = useState<Theme>('t27')
  const [activeId, setActiveId] = useState(storyIdFromHash)
  const [tab, setTab] = useState<Tab>('stories')
  const [detail, setDetail] = useState<DetailPane>('preview')
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set(['hud', 'chat', ...COMPONENTS]))
  const [stepResults, setStepResults] = useState<{ pass: boolean; msg: string }[]>([])

  // Host chrome stays the lesson dust shell. `theme` only swaps the story under preview.
  const t = tok('t27')
  const story = CATALOG.find(s => s.id === activeId)!

  useEffect(() => { ensureLessonMetalCss(); ensureCourseChatCss(); ensureAgentKitCss() }, [])
  useEffect(() => { setStepResults([]); setDetail('preview') }, [activeId])

  // At <=640px the sidebar becomes an off-canvas drawer toggled from the
  // toolbar (issue #1867); above 640px it stays inline and the drawer is closed.
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 640px)').matches)
  const [drawerOpen, setDrawerOpen] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)')
    const onChange = () => { setNarrow(mq.matches); if (!mq.matches) setDrawerOpen(false) }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // The story id lives in the hash query; read it on mount and again on every
  // hashchange so Back/Forward restore the matching story (issue #1866).
  // history.replaceState above does not fire hashchange, so this cannot loop.
  useEffect(() => {
    const apply = () => setActiveId(storyIdFromHash())
    window.addEventListener('hashchange', apply)
    return () => window.removeEventListener('hashchange', apply)
  }, [])
  useEffect(() => {
    const base = window.location.hash.split('?')[0] || '#/uikit'
    const next = base + '?story=' + activeId
    if (window.location.hash !== next) history.replaceState(null, '', next)
  }, [activeId])

  const runSteps = async () => {
    const el = document.getElementById('uikit-canvas')?.querySelector('[data-testid]') as HTMLElement | null
    const run = async (s: InteractionStep) => { if (!el) return { pass: false, msg: 'not found' }; s.action === 'hover' ? el.dispatchEvent(new MouseEvent('mouseenter')) : s.action === 'click' ? el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })) : el.focus(); await new Promise<void>(r => setTimeout(r, 80)); return { pass: el.dataset.state === s.expect, msg: `${s.action} → "${el.dataset.state}"` } }
    setStepResults(await Promise.all((story.interactions ?? []).map(run)))
  }

  const toggle = (comp: string) => {
    setOpenGroups(prev => {
      const next = new Set(prev)
      next.has(comp) ? next.delete(comp) : next.add(comp)
      return next
    })
  }

  // Off-canvas when narrow (issue #1867): fixed overlay off-screen until opened.
  const matte = true
  const glassBg = matte ? 'rgba(0,0,0,0.62)' : '#FFFFFF'
  const asideStyle: CSSProperties = narrow
    ? { position: 'fixed', top: 0, bottom: 0, left: drawerOpen ? '0' : '-240px', width: '230px', zIndex: 40, transition: 'left 0.2s ease', boxShadow: drawerOpen ? '0 0 24px rgba(0,0,0,0.5)' : 'none', borderRight: `1px solid ${t.cardBorder}`, overflow: 'auto', background: glassBg, backdropFilter: matte ? 'blur(16px)' : undefined, WebkitBackdropFilter: matte ? 'blur(16px)' : undefined }
    : { width: '230px', borderRight: `1px solid ${t.cardBorder}`, overflow: 'auto', flexShrink: 0, background: glassBg, backdropFilter: matte ? 'blur(16px)' : undefined, WebkitBackdropFilter: matte ? 'blur(16px)' : undefined }

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'Outfit, system-ui, sans-serif', background: matte ? '#000' : t.bg, color: t.text, overflow: 'hidden' }}>
      {/* Sidebar */}
      <aside style={asideStyle}>
        <div style={{ boxSizing: 'border-box', height: HEAD_PX, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 12px', borderBottom: `1px solid ${t.cardBorder}` }}>
          <div style={{ color: t.accent, fontWeight: 800, fontSize: '15px', lineHeight: '20px', letterSpacing: '0.04em' }}>t27 UI Kit</div>
          <div style={{ color: t.muted, fontSize: '11px', lineHeight: '16px' }}>SSOT · {CATALOG.length} stories · inherit</div>
        </div>
        {COMPONENTS.map(comp => (
          <div key={comp}>
            <button onClick={() => toggle(comp)} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '6px 12px', background: 'none', border: 'none', color: t.muted, fontSize: '11px', letterSpacing: '0.1em', textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'inherit' }}>
              {comp}
            </button>
            {openGroups.has(comp) && CATALOG.filter(s => s.component === comp).map(s => (
              <button key={s.id} onClick={() => { setActiveId(s.id); setTab('stories'); setDrawerOpen(false) }} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '5px 20px', background: activeId === s.id ? (theme === 't27' ? '#111' : '#EEE') : 'none', border: 'none', borderLeft: activeId === s.id ? `2px solid ${t.accent}` : '2px solid transparent', color: activeId === s.id ? t.accent : t.text, fontSize: '12px', cursor: 'pointer', fontFamily: 'inherit' }}>
                {s.title.split(' / ').slice(-2).join(' / ')}
              </button>
            ))}
          </div>
        ))}
        <div style={{ borderTop: `1px solid ${t.cardBorder}`, marginTop: '8px' }}>
          <div style={{ color: t.muted, fontSize: '11px', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '6px 12px' }}>Tools</div>
          {(['netlist', 'badge-vr'] as Tab[]).map(id => (
            <button key={id} onClick={() => { setTab(id); setDrawerOpen(false) }} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '5px 20px', background: tab === id ? (theme === 't27' ? '#111' : '#EEE') : 'none', border: 'none', borderLeft: tab === id ? `2px solid ${t.accent}` : '2px solid transparent', color: tab === id ? t.accent : t.text, fontSize: '12px', cursor: 'pointer', fontFamily: 'inherit' }}>
              {id === 'badge-vr' ? 'Badge VR' : 'Netlist'}
            </button>
          ))}
        </div>
      </aside>

      {/* Main */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Toolbar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', boxSizing: 'border-box', height: HEAD_PX, padding: '0 16px', borderBottom: `1px solid ${t.cardBorder}`, background: glassBg, backdropFilter: matte ? 'blur(16px)' : undefined, flexShrink: 0 }}>
          <span style={{ color: t.muted, fontSize: '12px', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontFamily: 'monospace' }}>{narrow ? '' : tab === 'netlist' ? 'Tools / Netlist' : tab === 'badge-vr' ? 'Tools / Badge VR' : story.title}</span>
          {narrow && <button aria-label={drawerOpen ? 'Close story tree' : 'Open story tree'} onClick={() => setDrawerOpen(v => !v)} className={matte ? 'uikit-mfx kit-mfx' : undefined} style={matte ? { ...METAL_FX, height: 36, padding: '0 12px', borderRadius: 8, fontSize: 14 } : { padding: '5px 10px', fontSize: '14px', border: `1px solid ${t.cardBorder}`, background: 'none', color: t.text, cursor: 'pointer', borderRadius: '4px', fontFamily: 'inherit', lineHeight: 1 }}>☰</button>}
          {(['stories', 'gallery'] as Tab[]).map(tabId => (
            matte
              ? <UiTabPill key={tabId} selected={tab === tabId} label={tabId === 'stories' ? 'Catalog' : 'Gallery'} onClick={() => setTab(tabId)} />
              : <button key={tabId} onClick={() => setTab(tabId)} style={{ padding: '5px 12px', fontSize: '12px', border: `1px solid ${tab === tabId ? t.accent : t.cardBorder}`, background: tab === tabId ? '#EEE' : 'none', color: tab === tabId ? t.accent : t.muted, cursor: 'pointer', borderRadius: '4px', fontFamily: 'inherit' }}>{tabId === 'stories' ? 'Catalog' : 'Gallery'}</button>
          ))}
          <button onClick={() => setTheme(th => th === 't27' ? 'paper' : 't27')} className={matte ? 'uikit-mfx kit-mfx' : undefined} style={matte ? { ...METAL_FX, height: 36, padding: '0 14px', borderRadius: 8, fontSize: 12, fontWeight: 600 } : { padding: '5px 14px', fontSize: '12px', border: `1px solid ${t.accent}`, background: 'none', color: t.accent, cursor: 'pointer', borderRadius: '4px', fontFamily: 'inherit', fontWeight: 600 }} title="Theme swap via Kit tokens — no per-screen refactor">
            {theme === 't27' ? 't27' : 'paper'}
          </button>
        </div>

        {/* Canvas */}
        <div style={{ flex: 1, overflow: 'auto', padding: '32px 28px', background: t.bg }}>
          {tab === 'stories' && (
            <div style={{ maxWidth: 920 }}>
              <h1 style={{ color: t.text, fontSize: 22, fontWeight: 700, margin: '0 0 6px', letterSpacing: '-0.02em' }}>{story.title}</h1>
              {story.description && <p style={{ color: t.muted, fontSize: 13, margin: '0 0 14px', maxWidth: 640 }}>{story.description}</p>}
              {/* the agent reads the page you are on, in context (owner law) */}
              <div style={{ borderBottom: `1px solid ${t.border}`, marginBottom: 14, padding: '2px 0' }}>
              </div>
              <div style={{ display: 'flex', gap: 14, fontSize: 11, color: t.muted, marginBottom: 10, flexWrap: 'wrap', fontFamily: 'monospace' }}>
                <span>id: {story.id}</span>
                <span>component: {story.component}</span>
                <span>theme: TH_{theme.toUpperCase()}</span>
              </div>
              <div style={{ color: t.muted, fontSize: 11, marginBottom: 16, fontFamily: 'monospace' }}>
                law: <a href={`https://github.com/Trinity-S-AI-DNA/t27/blob/master/${story.specPath}`} style={{ color: t.accent, textDecoration: 'none' }} target="_blank" rel="noreferrer">{story.specPath} ↗</a>
              </div>
              <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
                {([
                  ['preview', 'Preview'],
                  ['spec', 'Spec'],
                  ['props', 'Props'],
                  ['code', 'Code'],
                ] as [DetailPane, string][]).map(([id, label]) => (
                  matte
                    ? <UiTabPill key={id} selected={detail === id} label={label} onClick={() => setDetail(id)} />
                    : <button key={id} type="button" onClick={() => setDetail(id)} style={{
                      padding: '6px 12px', fontSize: 12, borderRadius: 6, cursor: 'pointer', fontFamily: 'inherit',
                      border: `1px solid ${detail === id ? t.accent : t.cardBorder}`,
                      background: detail === id ? '#EEE' : 'transparent',
                      color: detail === id ? t.accent : t.muted,
                    }}>{label}</button>
                ))}
              </div>
              {detail === 'preview' && (
                <div id="uikit-canvas" style={{ padding: 28, border: `1px solid ${matte ? 'rgba(255,255,255,0.12)' : t.border}`, borderRadius: 16, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: 220, minHeight: 100, background: matte ? 'rgba(0,0,0,0.55)' : '#FEFEFE', backdropFilter: matte ? 'blur(14px)' : undefined, WebkitBackdropFilter: matte ? 'blur(14px)' : undefined }}>
                  {story.render(theme)}
                </div>
              )}
              {detail === 'spec' && <UiSpecViewer specPath={story.specPath} />}
              {detail === 'props' && (
                <table style={{ width: '100%', maxWidth: 640, borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${t.cardBorder}` }}>
                      {['Prop', 'Type', 'Default', 'Notes'].map((h) => (
                        <th key={h} style={{ textAlign: 'left', padding: '8px 10px', color: t.muted, fontWeight: 600, fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(story.props ?? [
                      { name: 'theme', type: 't27|paper', def: 't27', note: 'Kit token swap — inherits vf_theme' },
                      { name: 'spec', type: 'path', def: story.specPath, note: 'Only-t27 law' },
                    ]).map((row) => (
                      <tr key={row.name} style={{ borderBottom: `1px solid ${t.border}` }}>
                        <td style={{ padding: '8px 10px', color: t.accent, fontFamily: 'monospace', fontSize: 12 }}>{row.name}</td>
                        <td style={{ padding: '8px 10px', color: t.muted, fontFamily: 'monospace', fontSize: 12 }}>{row.type}</td>
                        <td style={{ padding: '8px 10px', color: t.text, fontFamily: 'monospace', fontSize: 12 }}>{row.def}</td>
                        <td style={{ padding: '8px 10px', color: t.cardDesc, fontSize: 12 }}>{row.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {detail === 'code' && (
                <pre style={{ margin: 0, padding: 16, borderRadius: 10, border: `1px solid ${t.border}`, background: theme === 't27' ? '#080808' : '#F5F5F5', color: t.cardDesc, fontSize: 12, lineHeight: 1.5, overflow: 'auto', maxWidth: 720, whiteSpace: 'pre-wrap' }}>
{story.code ?? `// ${story.specPath}\n// Host story id=${story.id}\n// Theme inherits Kit tokens (vf_theme / design_system_law).\nexport default function Example() {\n  return (${story.component === 'chat' ? ' <UiChat… />' : ` /* ${story.title} */`})\n}`}
                </pre>
              )}
              {story.interactions && detail === 'preview' && <div style={{ marginTop: '20px' }}>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '8px', alignItems: 'center' }}>
                  <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: t.muted }}>Steps</span>
                  <button onClick={runSteps} style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '4px', border: `1px solid ${t.cardBorder}`, background: 'none', color: t.text, cursor: 'pointer', fontFamily: 'inherit' }}>▶ Run</button>
                </div>
                {story.interactions.map((s, i) => <div key={i} style={{ display: 'flex', gap: '8px', fontSize: '12px', marginBottom: '4px', fontFamily: 'monospace' }}><span style={{ color: stepResults[i]?.pass === true ? '#C8C8C8' : stepResults[i] ? '#888' : t.muted }}>{stepResults[i] ? (stepResults[i].pass ? '✓' : '✗') : '○'}</span><span>{s.action}</span><span style={{ color: t.muted }}>{stepResults[i]?.msg ?? s.expect}</span></div>)}
              </div>}
            </div>
          )}
          {tab === 'gallery' && (
            <div style={{ maxWidth: '900px' }}>
              <div style={{ color: t.text, fontWeight: 700, fontSize: '16px', marginBottom: '16px' }}>All stories — live catalog</div>
              <p style={{ color: t.muted, fontSize: 13, margin: 0, maxWidth: 560 }}>Open Catalog. Each story renders live from Kit tokens.</p>
            </div>
          )}
          {tab === 'netlist' && (
            <div>
              <div style={{ color: t.text, fontWeight: 700, fontSize: '16px', marginBottom: '24px' }}>Netlist card — live render</div>
              <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', marginBottom: '32px' }}>
                {[1,2,3].map(i => <UiNetlistCard key={i} theme={theme} />)}
              </div>
              <div style={{ color: t.text, fontWeight: 700, fontSize: '14px', marginBottom: '12px', marginTop: '8px' }}>PNG evidence (nc11 run)</div>
              <img src="https://t27.ai/uikit/netlist/gallery-t0.png" alt="Netlist cards light" style={{ maxWidth: '100%', border: `1px solid ${t.cardBorder}`, marginBottom: '12px', display: 'block' }} />
              <img src="https://t27.ai/uikit/netlist/gallery-t1.png" alt="Netlist cards dark" style={{ maxWidth: '100%', border: `1px solid ${t.cardBorder}` }} />
            </div>
          )}
          {tab === 'badge-vr' && (
            <div>
              <div style={{ color: t.text, fontWeight: 700, fontSize: '16px', marginBottom: '8px' }}>Badge fix — before / after (iteration 3)</div>
              <div style={{ color: t.muted, fontSize: '12px', fontFamily: 'monospace', marginBottom: '20px' }}>Closes gHashTag/t27#13677 — badge fill sized to label; pen_min clamped at card inset</div>
              <div style={{ display: 'flex', gap: '24px', marginBottom: '24px', flexWrap: 'wrap' }}>
                {(['primary','secondary','ghost','success','warn'] as BadgeVariant[]).map(v => (
                  <div key={v} style={{ textAlign: 'center' }}>
                    <UiBadge theme={theme} variant={v} />
                    <div style={{ color: t.muted, fontSize: '11px', marginTop: '6px' }}>{v}</div>
                  </div>
                ))}
              </div>
              <p style={{ color: t.muted, fontSize: 13, margin: 0 }}>Badges above are the live Kit components.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
