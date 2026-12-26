/**
 * THE PASSPORT FAMILY OF THE UI KIT, as the mini app (app.t27.ai) draws it:
 * the passport card with an engraving drawn from its number, the sign-in
 * window, a step of the welcome road, the voice player and a switch row.
 * The people and numbers here are examples. Black, white and grey only.
 */
import { useState } from 'react'
import { braid, rosette } from './kitGuilloche'

const CSS = `
@property --kp-turn{syntax:'<angle>';inherits:false;initial-value:0deg}
@keyframes kp-turn{to{--kp-turn:360deg}}
.kp{position:relative;box-sizing:border-box;width:100%;max-width:640px;color:#f8f8f8;font-family:Outfit,system-ui,sans-serif;text-align:left}
.kp *{box-sizing:border-box}
.kp h3{margin:0 0 8px;font-size:26px;line-height:1.15;letter-spacing:-.02em;font-weight:700;color:#fff}
.kp p{margin:0 0 16px;font-size:15px;line-height:1.5;color:#a6a6a6}
.kp-beam{border:1px solid transparent;border-radius:16px;background:linear-gradient(#0a0a0a,#0a0a0a) padding-box,conic-gradient(from var(--kp-turn),#2a2a2a 0deg,#a8b0ba 48deg,#f8f8f8 78deg,#c8d0da 112deg,#2a2a2a 210deg,#d5deea 300deg,#2a2a2a 360deg) border-box;animation:kp-turn 9s linear infinite}
.kp-box{padding:24px;border:1px solid #333;border-radius:16px;background:#000}
.kp-box::before,.kp-box::after{content:'';position:absolute;width:24px;height:24px;border:0 solid #f8f8f8;pointer-events:none}
.kp-box::before{top:0;left:0;border-width:2px 0 0 2px;border-top-left-radius:16px}
.kp-box::after{right:0;bottom:0;border-width:0 2px 2px 0;border-bottom-right-radius:16px}
.kp-card{container-type:inline-size;width:min(640px,calc(100vw - 100px));overflow:hidden;border-radius:20px}
.kp .kp-head{position:relative;z-index:1;display:flex;justify-content:space-between;margin:0;padding:22px 26px 0;letter-spacing:.08em}
.kp-top{display:flex;flex-wrap:wrap;align-items:center;gap:52px;padding:52px 26px 48px}
.kp-top h3{flex:1;min-width:180px;margin:0;font-size:clamp(28px,7cqw,46px);line-height:1.08;letter-spacing:-.03em}
.kp-portrait{position:relative;flex:none;width:136px;height:136px}
.kp-rose{position:absolute;inset:-38.7%;width:177.4%;height:177.4%;fill:none;stroke:#9a9a9a;stroke-width:.28;-webkit-mask-image:radial-gradient(closest-side,#000 60%,#0003 92%);mask-image:radial-gradient(closest-side,#000 60%,#0003 92%)}
.kp-seam{display:block;width:100%;height:14px;fill:none;stroke:#6a6a6a;stroke-width:.7}.kp-seam path{vector-effect:non-scaling-stroke}
.kp-face{position:relative;display:grid;place-items:center;width:100%;height:100%;border:1px solid #f8f8f8;border-radius:50%;background:#000;box-shadow:0 0 0 5px #0a0a0a;font-size:46px;font-weight:600}
.kp-kind,.kp-zone{font-family:'JetBrains Mono',ui-monospace,monospace}
.kp .kp-kind{margin:0 0 6px;font-size:12px}
.kp dl{display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px 24px;margin:0;padding:0 26px 26px}.kp dt{font-size:12px;color:#a6a6a6}.kp dd{margin:2px 0 0;font-size:15px}
.kp-zone{overflow:hidden;padding:16px 26px 22px;font-size:calc((100cqw - 54px)/19.3);line-height:1.6;white-space:pre;color:#a6a6a6}
.kp-btn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:44px;margin:0 0 8px;padding:10px 20px;border:1px solid #4a4a4a;border-radius:999px;background:transparent;color:#f8f8f8;font:600 15px/1.2 Outfit,system-ui,sans-serif;cursor:pointer}
.kp-btn[data-main]{border-color:#f8f8f8;background:#f8f8f8;color:#000}
.kp button:focus-visible{outline:2px solid #f8f8f8;outline-offset:2px}
.kp-steps{display:flex;gap:4px;margin:0 0 14px;padding:0;list-style:none}.kp-steps li{flex:1;height:2px;background:#333}.kp-steps li[data-on='true']{background:#f8f8f8}
.kp-list{margin:0 0 18px;padding:0;list-style:none}.kp-list li{padding:12px 0;border-top:1px solid #222;font-size:15px;line-height:1.4}.kp-list li:last-child{border-bottom:1px solid #222}
.kp-row{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 0;border-bottom:1px solid #222}
.kp-row span{display:block;margin-top:2px;color:#a6a6a6;font-size:13px}
.kp-switch{position:relative;flex:none;width:48px;height:44px;padding:0;border:0;background:none;cursor:pointer}
.kp-switch::before{content:'';position:absolute;inset:8px 0;border:1px solid #6a6a6a;border-radius:999px;background:#000}
.kp-switch::after{content:'';position:absolute;top:12px;left:4px;width:20px;height:20px;border-radius:50%;background:#a6a6a6;transition:transform .16s ease-out}
.kp-switch[aria-checked='true']::before{border-color:#f8f8f8;background:#f8f8f8}
.kp-switch[aria-checked='true']::after{transform:translateX(20px);background:#000}
.kp-voice{display:flex;align-items:center;gap:14px;padding:14px 16px;border:1px solid #333;border-radius:12px;background:#0a0a0a}
.kp-play{display:grid;place-items:center;flex:none;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:#f8f8f8;color:#000;cursor:pointer}
.kp-bars{display:flex;flex:1;align-items:center;gap:3px;height:32px;min-width:0;overflow:hidden}.kp-bars i{flex:1;min-width:2px;background:#4a4a4a}.kp-bars i[data-on='true']{background:#f8f8f8}
@media (prefers-reduced-motion:reduce){.kp-beam{animation:none}.kp-switch::after{transition:none}}
`
const Sheet = () => <style>{CSS}</style>
const NUMBER = 'T27-B2Q3-1HC8'

/** One passport, one engraving: the number decides every line of it. */
export function UiPassportCard({ number = NUMBER, name = 'Ada Example' }: { number?: string; name?: string }) {
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2)
  const line = (s: string) => s.padEnd(32, '<').slice(0, 32)
  return (
    <article className="kp kp-beam kp-card" aria-label={`Digital passport: ${name}`}>
      <Sheet />
      <p className="kp-kind kp-head"><span>Digital passport</span><span>T27</span></p>
      <div className="kp-top">
        <div className="kp-portrait">
          <svg className="kp-rose" viewBox="-110 -110 220 220" aria-hidden="true">{rosette(number).map((d, i) => <path key={i} d={d} />)}</svg>
          <div className="kp-face" aria-hidden="true">{initials}</div>
        </div>
        <h3>{name}</h3>
      </div>
      <dl>
        <div><dt>Number</dt><dd>{number}</dd></div>
        <div><dt>Issued</dt><dd>26 December 2026</dd></div>
        <div><dt>Status</dt><dd>Active</dd></div>
      </dl>
      <svg className="kp-seam" viewBox="0 0 800 14" preserveAspectRatio="none" aria-hidden="true">{braid(number, 800, 14).map((d, i) => <path key={i} d={d} />)}</svg>
      <div className="kp-zone" aria-hidden="true">{line(`P<T27<<${name.toUpperCase().replace(/ /g, '<')}`)}{'\n'}{line(`${number.replace(/-/g, '')}<<20261226`)}</div>
    </article>
  )
}

/** The window every "Sign in" opens. The button is Telegram's own on the live page. */
export function UiSignInCard() {
  return (
    <div className="kp kp-box" style={{ maxWidth: 420 }}>
      <Sheet />
      <h3>Sign in with Telegram</h3>
      <p>One sign-in for the studio, your clients and the board.</p>
      <button type="button" className="kp-btn" data-main="">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M21 4 3 11l6 2.5L11.5 20 15 15.5l4.5 3z M9 13.5 21 4" /></svg>
        Sign in with Telegram
      </button>
      <button type="button" className="kp-btn">Not now</button>
    </div>
  )
}

/** One step of the welcome road: where you are, what it gives, one main button. */
export function UiRoadStep() {
  const total = 4
  const [at, setAt] = useState(1)
  return (
    <div className="kp" style={{ maxWidth: 480 }}>
      <Sheet />
      <ol className="kp-steps" aria-label={`Step ${at} of ${total}`}>{Array.from({ length: total }, (_, i) => <li key={i} data-on={i < at} />)}</ol>
      <div className="kp kp-box">
        <p className="kp-kind">STEP {at} OF {total}</p>
        <h3>A digital twin that runs your Telegram</h3>
        <ul className="kp-list"><li>Answers in your voice and remembers the conversation</li><li>Keeps the content plan and publishes on time</li></ul>
        <button type="button" className="kp-btn" data-main="" onClick={() => setAt(at === total ? 1 : at + 1)}>{at === total ? 'Start again' : 'Next'}</button>
      </div>
    </div>
  )
}

/** The voice sample. Here the bars only move; on a passport they follow the audio. */
export function UiVoicePlayer() {
  const bars = Array.from({ length: 44 }, (_, i) => 22 + Math.round(38 * Math.abs(Math.sin(i * 0.7) + 0.6 * Math.sin(i * 1.9))))
  const [at, setAt] = useState(16)
  return (
    <div className="kp"><Sheet />
      <div className="kp-voice">
        <button type="button" className="kp-play" aria-label="Move the example forward" onClick={() => setAt((at + 7) % bars.length)}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" /></svg>
        </button>
        <div className="kp-bars" aria-hidden="true">{bars.map((h, i) => <i key={i} data-on={i < at} style={{ height: `${h}%` }} />)}</div>
        <span className="kp-kind" style={{ fontSize: 13 }}>0:{String(Math.round(at / 3)).padStart(2, '0')}</span>
      </div>
    </div>
  )
}

/** A choice that takes effect at once, with the consequence said under it. */
export function UiSwitchRow() {
  const [on, setOn] = useState({ page: true, photo: false })
  const row = (key: 'page' | 'photo', title: string, note: string) => (
    <div className="kp-row">
      <div>{title}<span>{note}</span></div>
      <button type="button" role="switch" aria-checked={on[key]} aria-label={title} className="kp-switch" onClick={() => setOn({ ...on, [key]: !on[key] })} />
    </div>
  )
  return <div className="kp"><Sheet />{row('page', 'Public passport page', 'Anyone with the link sees the name, the number and the status.')}{row('photo', 'Show the photo', 'Off: the page shows initials.')}</div>
}
