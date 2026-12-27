// The Kit's two doors for people who build with it: the agents' guide and the
// particle factory. Thin host: every word and row of the guide is generated from
// specs/t27f/ui_kit_agents_guide.t27 (scripts/uikit-guide-from-spec.mjs).
import { useState, type CSSProperties, type ReactNode } from 'react'
import { KIT } from '../lib/kitTokens'
import { GUIDE_DUST, GUIDE_HOMES, GUIDE_PICKS, GUIDE_RULES, GUIDE_STEPS, GUIDE_TEMPLATE, GUIDE_TOKENS } from '../lib/uikitGuide.gen'

const BASE = `${import.meta.env.BASE_URL}uikit/`
const WIDE: CSSProperties = { width: 'min(820px, calc(100vw - 112px))', maxWidth: '100%', textAlign: 'left', fontFamily: KIT.font, color: KIT.ink }
const small: CSSProperties = { fontSize: 13, lineHeight: 1.5, color: '#A6A6A6' }
const mono: CSSProperties = { fontFamily: KIT.mono, fontSize: 12, color: KIT.metal, overflowWrap: 'anywhere' }
const row: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: '4px 20px', padding: '12px 0', borderTop: `1px solid ${KIT.border}` }
const button: CSSProperties = { minHeight: 44, padding: '0 18px', borderRadius: 999, border: `1px solid ${KIT.metal}`, background: KIT.bg, color: KIT.metal, font: `600 14px ${KIT.font}`, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }

function Part({ title, children }: { title: string; children: ReactNode }) {
  return <div style={{ marginTop: 32 }}><h2 style={{ fontSize: 20, fontWeight: 600, margin: "0 0 12px", textAlign: "left" }}>{title}</h2>{children}</div>
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [said, setSaid] = useState('')
  const copy = () => navigator.clipboard.writeText(text).then(() => setSaid('Copied'), () => setSaid('Copy was refused, select the text below'))
    .then(() => setTimeout(() => setSaid(''), 2000))
  return <button type="button" style={button} onClick={copy} aria-live="polite">{said || label}</button>
}

export function UiAgentsGuide() {
  return (
    <div data-testid="agents-guide" style={WIDE}>
      <p style={{ fontSize: 16, lineHeight: 1.5, margin: '0 0 16px' }}>Write the interface in .t27 first, then draw it. Start by copying the template.</p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <CopyButton text={GUIDE_TEMPLATE} label="Copy the .t27 template" />
        <a style={button} href={`${BASE}agents.t27`} download="agents.t27">Guide as .t27</a>
      </div>
      <Part title="Order of work">
        <ol style={{ margin: 0, padding: 0, listStyle: 'none' }}>
          {GUIDE_STEPS.map((s, i) => <li key={s.id} style={{ display: 'grid', gridTemplateColumns: '92px minmax(0, 1fr)', gap: 12, padding: '10px 0', borderTop: `1px solid ${KIT.border}` }}>
            <span style={mono}>{i + 1} {s.id}</span><span style={{ fontSize: 14, lineHeight: 1.5 }}>{s.text}</span></li>)}
        </ol>
      </Part>
      <Part title="Rules">
        {GUIDE_RULES.map((r) => <div key={r.id} style={row}>
          <div><div style={mono}>{r.id}</div><div style={{ fontSize: 14, lineHeight: 1.5 }}>{r.text}</div></div><div style={small}>{r.why}</div></div>)}
      </Part>
      <Part title="What to take">
        {GUIDE_PICKS.map((p) => <div key={p.story} style={{ ...row, alignItems: 'center' }}>
          <span style={{ fontSize: 14 }}>{p.need}</span><a href={`#/uikit?story=${p.story}`} style={{ ...mono, padding: '10px 0' }}>{p.story}</a></div>)}
      </Part>
      <Part title="Colours">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(180px, 100%), 1fr))', gap: 16 }}>
          {GUIDE_TOKENS.map((t) => <div key={t.name} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <span aria-hidden="true" style={{ flex: 'none', width: 36, height: 36, borderRadius: 8, background: t.hex, border: '1px solid #666666' }} />
            <span><span style={mono}>{t.name} {t.hex}</span><br /><span style={small}>{t.use}</span></span></div>)}
        </div>
      </Part>
      <Part title="Particle factory">
        <ol style={{ margin: 0, paddingLeft: 20, fontSize: 14, lineHeight: 1.6 }}>{GUIDE_DUST.map((d) => <li key={d.text}>{d.text}</li>)}</ol>
        <a href="#/uikit?story=particle-factory" style={{ ...button, marginTop: 16 }}>Open the factory</a>
      </Part>
      <Part title="Where things live">
        {GUIDE_HOMES.map((h) => <div key={h.path} style={row}><span style={{ fontSize: 14 }}>{h.what}</span><span style={mono}>{h.path}</span></div>)}
      </Part>
      <Part title="The template">
        <pre tabIndex={0} style={{ ...mono, color: '#C8C8C8', lineHeight: 1.6, margin: 0, padding: 16, border: `1px solid ${KIT.cardBorder}`, borderRadius: 12, overflow: 'auto', maxHeight: 420, whiteSpace: 'pre' }}>{GUIDE_TEMPLATE}</pre>
      </Part>
    </div>
  )
}

export function UiParticleFactory() {
  const framed = window.self !== window.top   // inside another page a new tab may be refused
  return (
    <div data-testid="particle-factory" style={WIDE}>
      <iframe title="Particle factory" src={`${BASE}studio/index.html`} loading="lazy" allow="clipboard-write" style={{ display: 'block', width: '100%', height: 'min(860px, 82vh)', minHeight: 560, border: `1px solid ${KIT.cardBorder}`, borderRadius: 12, background: KIT.bg }} />
      {!framed && <a style={{ ...button, marginTop: 12 }} href={`${BASE}studio/index.html`} target="_blank" rel="noreferrer">Open full screen</a>}
    </div>
  )
}

/** The main page of t27.ai: the chat input in the middle, then an agent that answers with the Kit. Source: gHashTag/t27-chat. */
export function UiHomeChat() {
  const own = new URLSearchParams(window.location.search).get('lang') === 'ru' ? 'ru' : 'en'
  return (
    <div data-testid="home-chat" style={WIDE}>
      <iframe title="Chat with the T27 agent" src={`${import.meta.env.BASE_URL}widgets/t27-chat/index.html?lang=${own}`} loading="lazy" allow="clipboard-write; fullscreen" style={{ display: 'block', width: '100%', height: 'min(860px, 82vh)', minHeight: 560, border: `1px solid ${KIT.cardBorder}`, borderRadius: 12, background: KIT.bg }} />
    </div>
  )
}
