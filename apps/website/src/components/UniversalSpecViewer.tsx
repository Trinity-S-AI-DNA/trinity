// Universal Spec viewer — ONE surface for every spec (owner law, 2026-12-10).
//
// Everywhere a .t27 spec is shown read-only, this viewer is the default:
// /play/embed.html with ?spec=…&tab=compile&autoplay=1. The UI Kit story
// (`#/uikit?story=spec-viewer`), AgentSpecPanel and the SpecExplorer Player
// layer all mount this same component, so the player cannot drift between
// surfaces. A spec outside the corpus aliases to the Kit law spec
// (specs/t27f/ui_kit.t27) rather than showing a broken frame.

import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { ensureLessonMetalCss, MFX_CONIC, KIT_METAL } from '../lib/kitMetal'

/** A path the spec corpus serves under /t27/files/. */
export const CORPUS_SPEC = /^specs\/[A-Za-z0-9_\-/.]+\.t27$/
/** Alias target when the requested spec is not in the corpus. */
export const KIT_LAW_SPEC = 'specs/t27f/ui_kit.t27'

/** Relative, so the page also works under app.t27.ai/game/. */
const BASE = import.meta.env.BASE_URL

/** Resolve a spec path to a /play/embed.html URL, aliasing out-of-corpus specs. */
export async function playEmbedSrc(specPath: string): Promise<{ src: string; note: string }> {
  let path = CORPUS_SPEC.test(specPath) ? specPath : KIT_LAW_SPEC
  let aliased = path !== specPath
  if (CORPUS_SPEC.test(specPath)) {
    try {
      let r = await fetch(BASE + 't27/files/' + specPath, { method: 'HEAD' })
      if (!r.ok) r = await fetch(BASE + 't27/files/' + specPath, { method: 'GET', headers: { Range: 'bytes=0-0' } })
      if (!(r.ok || r.status === 206)) { path = KIT_LAW_SPEC; aliased = true }
    } catch { path = KIT_LAW_SPEC; aliased = true }
  }
  const q = new URLSearchParams({ spec: path, tab: 'compile', autoplay: '1' })
  return { src: BASE + 'play/embed.html?' + q.toString(), note: aliased ? `${specPath} → ${path}` : path }
}

interface Props {
  specPath?: string
  /** Fixed pixel height; omit with `fill` to stretch to the parent flex pane. */
  height?: number
  /** Stretch to the parent (flex: 1) instead of a fixed height. */
  fill?: boolean
  width?: number | string
  style?: CSSProperties
  testId?: string
}

/** Metal-framed iframe onto /play/embed.html — the one Spec viewer. */
export default function UniversalSpecViewer({ specPath = KIT_LAW_SPEC, height = 520, fill, width = 'min(920px, 100%)', style, testId = 'spec-viewer' }: Props) {
  const [src, setSrc] = useState('')
  const [note, setNote] = useState('')
  useEffect(() => { ensureLessonMetalCss() }, [])
  useEffect(() => {
    let cancel = false
    ;(async () => {
      const { src: s, note: n } = await playEmbedSrc(specPath)
      if (cancel) return
      setSrc(s)
      setNote(n)
    })()
    return () => { cancel = true }
  }, [specPath])
  return (
    <div
      data-testid={testId}
      className="uikit-mfx kit-mfx"
      style={{
        position: 'relative',
        isolation: 'isolate',
        background: `linear-gradient(#000,#000) padding-box, ${MFX_CONIC} border-box`,
        color: KIT_METAL.token,
        border: '2px solid transparent',
        borderRadius: 16,
        animation: `mfxBeam ${KIT_METAL.beamDurationS}s linear infinite`,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), inset 0 -1px 0 rgba(0,0,0,0.55)',
        fontFamily: 'Outfit, system-ui, sans-serif',
        cursor: 'default',
        width,
        ...(fill ? { flex: 1, minHeight: 0, minWidth: 0 } : { height }),
        padding: 0,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        ...style,
      }}
    >
      <div style={{ flex: 'none', padding: '6px 12px', font: '500 11px/16px ui-monospace, monospace', color: 'rgba(251,251,251,0.55)' }}>{note || '…'}</div>
      {src && <iframe title="Universal Spec viewer" src={src} style={{ flex: 1, width: '100%', border: 0, background: 'transparent' }} />}
    </div>
  )
}
