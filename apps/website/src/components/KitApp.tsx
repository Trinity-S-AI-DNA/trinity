/**
 * THE MINI APP IN THE UI KIT (app.t27.ai). Every control here wears the
 * stylesheet the app itself is served with, and every mark is the drawing its
 * star particles gather into: both come from the app's specs through
 * scripts/uikit-app-from-spec.mjs. Nothing about the look is written here.
 */
import { useState, type CSSProperties, type ReactNode } from 'react'
import { APP_KIT } from '../lib/uikitApp.gen'
import { KIT } from '../lib/kitTokens'

const WIDE: CSSProperties = { width: 'min(640px, calc(100vw - 112px))', maxWidth: '100%', textAlign: 'left', fontFamily: KIT.font, color: KIT.ink }
const row: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }
const small: CSSProperties = { margin: '8px 0 0', fontSize: 13, color: KIT.muted }
const isRu = () => new URLSearchParams(window.location.search).get('lang') === 'ru' || /^\/ru(\/|$)/.test(window.location.pathname)

const Place = ({ id, children }: { id: string; children: ReactNode }) => (
  <div data-testid={id} style={WIDE}><style>{APP_KIT.css}</style>{children}</div>
)

export function UiAppButtons() {
  const [busy, setBusy] = useState(false)
  return (
    <Place id="app-buttons">
      <div style={row}>
        <button type="button" className="kit-primary" onClick={() => setBusy(b => !b)}>{busy ? 'Pressed' : 'The one action'}</button>
        <button type="button" className="kit-quiet" disabled={!busy} onClick={() => setBusy(false)}>Undo the press</button>
        <button type="button" className="kit-round" aria-label="Add" onClick={() => setBusy(true)}>+</button>
        <button type="button" className="kit-primary" disabled>Not now</button>
      </div>
      <p style={small}>One silver edge per screen: it marks the action the screen is for.</p>
    </Place>
  )
}

export function UiAppChips() {
  const [on, setOn] = useState<string>(APP_KIT.headings[0].id)
  return (
    <Place id="app-chips">
      <div className="kit-chips" role="group" aria-label="Rooms of the profile">
        {APP_KIT.headings.map(h => (
          <button key={h.id} type="button" className="kit-chip" aria-pressed={on === h.id} onClick={() => setOn(h.id)}>{h[isRu() ? 'ru' : 'en'].word}</button>
        ))}
      </div>
    </Place>
  )
}

export function UiAppFields() {
  const [text, setText] = useState('')
  const pad: CSSProperties = { boxSizing: 'border-box', width: '100%', minHeight: 44, padding: '10px 14px' }
  return (
    <Place id="app-fields">
      <div style={{ display: 'grid', gap: 12 }}>
        <input className="kit-field" style={pad} aria-label="A line" placeholder="What are we making?" value={text} onChange={e => setText(e.target.value)} />
        <textarea className="kit-field" style={pad} aria-label="A few lines" rows={3} placeholder="Tell it in your own words" />
        <select className="kit-field" style={pad} aria-label="A choice"><option>9:16, a phone</option><option>16:9, a computer</option></select>
      </div>
    </Place>
  )
}

export function UiAppCards() {
  const pad: CSSProperties = { padding: 18, font: `15px ${KIT.font}`, textAlign: 'left' }
  const [picked, setPicked] = useState('deck')
  return (
    <Place id="app-cards">
      <div className="kit-card" style={pad}>A card: a calm surface that holds one thing.</div>
      <div style={{ ...row, marginTop: 12 }}>
        {APP_KIT.marks.filter(m => m.id === 'deck' || m.id === 'reel').map(m => (
          <button key={m.id} type="button" className="kit-choice" aria-pressed={picked === m.id} style={{ ...pad, flex: '1 1 200px', cursor: 'pointer' }} onClick={() => setPicked(m.id)}>
            <Mark body={m.body} side={28} /><span style={{ display: 'block', marginTop: 8 }}>{m.name}{picked === m.id ? ' · chosen' : ''}</span>
          </button>
        ))}
      </div>
    </Place>
  )
}

const Mark = ({ body, side, box = APP_KIT.side }: { body: string; side: number; box?: number }) => (
  <svg width={side} height={side} viewBox={`0 0 ${box} ${box}`} fill="none" aria-hidden="true" dangerouslySetInnerHTML={{ __html: body }} />
)

export function UiAppMarks() {
  return (
    <Place id="app-marks">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(104px, 1fr))', gap: 12 }}>
        {APP_KIT.marks.map(m => (
          <figure key={m.id} className="kit-card" style={{ margin: 0, padding: '18px 8px 12px', textAlign: 'center' }}>
            <Mark body={m.body} side={48} /><figcaption style={small}>{m.name}</figcaption>
          </figure>
        ))}
      </div>
      <p style={small}>Each one is a ready drawing in the particle factory.</p>
    </Place>
  )
}

export function UiAppHeadings() {
  return (
    <Place id="app-headings">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12 }}>
        {APP_KIT.headings.map(h => {
          const { word, body } = h[isRu() ? 'ru' : 'en']
          return <figure key={h.id} role="img" aria-label={word} className="kit-card" style={{ margin: 0, padding: 12, textAlign: 'center' }}><Mark body={body} side={124} box={APP_KIT.board} /></figure>
        })}
      </div>
      <p style={small}>What the star particles gather into above a room of the profile.</p>
    </Place>
  )
}
