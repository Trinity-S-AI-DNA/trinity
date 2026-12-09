import type { RefObject } from 'react'

// Frozen composer (owner 2026-12-09).
// Law: specs/chat/course-chat.t27 (CHAT_CSS, CHAT_SEND_BG, CHAT_SEND_MARK)
// and skill course-chat. One oval .cc-form, white circular send, black
// 27-petal mark. Do not restyle this file without an owner GO.

// HUD brand mark: same 27 paths as landing_ru.t27 LOGO_SVG. Black on the white send circle.
// viewBox is the square circumcircle of the three outer tips (center 544.547, 455.758,
// radius 262.054). The old 300 300 480 440 box sat 64 units below that center.
const SEND_MARK = ["M543.609 639.667L490.537 546.456L468.444 585.304L543.609 717.477V639.667Z","M489.786 545.199L438.209 453.966H393.861L467.788 584.09L489.786 545.199Z","M384.525 360.512L436.994 452.791L393.091 452.811L319.18 322.035L384.525 360.512Z","M319.922 320.841L385.231 358.858H489.638L468.408 320.815L319.922 320.841Z","M469.854 320.81L491.695 358.618L596.337 358.912L618.433 320.801L469.854 320.81Z","M703.129 359.011L598.207 358.965L619.983 321.06L767.697 321.125L703.129 359.011Z","M702.54 360.827L650.501 452.677L695.338 452.697L769.614 321.531L702.54 360.827Z","M598.155 544.433L620.701 584.062L694.724 453.922L649.575 453.972L598.155 544.433Z","M544.819 639.162L597.407 545.611L619.959 585.522L544.819 717.812V639.162Z","M543.946 567.149L511.486 510.031L491.755 544.962L543.946 636.825V567.149Z","M510.857 508.805L479.79 454.184H440.322L490.965 543.644L510.857 508.805Z","M479.052 452.892L447.096 396.758L387.857 362.23L439.599 453.267L479.052 452.892Z","M389.427 361.072L447.673 395.597L511.235 395.595L491.23 360.678L389.427 361.072Z","M512.836 395.557L576.043 395.537L595.834 360.751H492.923L512.836 395.557Z","M577.573 395.548L641.433 395.482L700.284 360.835H597.379L577.573 395.548Z","M641.979 396.644L609.958 452.951L649.135 452.858L700.736 362.59L641.979 396.644Z","M578.24 508.803L597.734 543.266L648.408 454.174L609.263 454.131L578.24 508.803Z","M545.483 567.025L577.45 510.047L597.043 544.548L545.483 635.215V567.025Z","M543.157 496.408L530.886 474.893L511.632 508.976L543.157 564.23V496.408Z","M510.799 507.831L530.268 473.478L519.428 454.358L480.586 454.341L510.799 507.831Z","M506.749 432.127L518.606 453.09L479.871 453.107L448.64 398.108L506.749 432.127Z","M507.208 431.026L530.649 431.016L511.365 397.077L449.27 397.105L507.208 431.026Z","M512.645 397.101L531.982 430.989H555.007L574.428 397.101H512.645Z","M580.435 431.079L556.539 431.069L575.922 397.106L638.353 397.134L580.435 431.079Z","M580.705 432.287L568.987 453.102L607.741 453.119L638.937 398.141L580.705 432.287Z","M576.766 507.787L557.383 473.503L568.216 454.334L607.09 454.317L576.766 507.787Z","M544.716 496.337L556.648 474.865L575.81 509.007L544.716 564.007V496.337Z"] as const
function SendMark() {
  return (
    <svg className="cc-mark" viewBox="281.493 192.704 526.108 526.108" preserveAspectRatio="xMidYMid meet" width={22} height={22} aria-hidden="true" fill="#000" stroke="#000">
      {SEND_MARK.map((d) => <path key={d} d={d} fill="#000" stroke="#000" />)}
    </svg>
  )
}

type ComposerProps = {
  text: string
  maxLength: number
  placeholder: string
  label: string
  sendLabel: string
  box: RefObject<HTMLTextAreaElement | null>
  onText: (value: string) => void
  onSubmit: () => void
}

export function CourseChatComposer(p: ComposerProps) {
  return (
    <form className="cc-form" onSubmit={(e) => { e.preventDefault(); p.onSubmit() }}>
      <textarea ref={p.box} className="cc-in" value={p.text} maxLength={p.maxLength} placeholder={p.placeholder} aria-label={p.label} rows={1} onChange={(e) => p.onText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); p.onSubmit() } }} />
      <button type="submit" className="cc-go" disabled={p.text.trim().length < 1} aria-label={p.sendLabel} title={p.sendLabel}>
        <SendMark />
      </button>
    </form>
  )
}
