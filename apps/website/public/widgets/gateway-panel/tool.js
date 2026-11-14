// gateway-panel tool.js -- the runtime of the observation-only gateway panel.
// Every decision is the generated law (gateway_panel_law.gen.js from
// specs/policy/gateway_panel_law.t27); this file only renders what the law
// decides. Demo polling: no fetch, nothing sent (DATA_SOURCES in the spec).
import { next_state, is_visible_tool, STATE_OFF, STATE_POLLING, STATE_ERROR, TOOL_GATEWAY_STATUS, TOOL_DSH_STATUS, TOOL_CDP_OBSERVE } from './gateway_panel_law.gen.js'

const TOOLS = [TOOL_GATEWAY_STATUS, TOOL_DSH_STATUS, TOOL_CDP_OBSERVE]
let state = STATE_OFF
let ticks = 0

function tick() {
    ticks += 1
    // demo poll: healthy on even ticks, error on odd -- the law decides the
    // transition, this file only supplies the poll result.
    const ok = ticks % 2 === 1
    state = next_state(state, ok)
    render()
}

function render() {
    const el = document.getElementById('gateway-panel-state')
    if (!el) return
    el.textContent = `state=${state === STATE_POLLING ? 'polling' : state === STATE_ERROR ? 'error' : 'off'} ticks=${ticks}`
    const list = document.getElementById('gateway-panel-tools')
    if (!list) return
    list.textContent = ''
    for (const t of TOOLS) {
        if (!is_visible_tool(t)) continue
        const li = document.createElement('li')
        li.textContent = t
        list.appendChild(li)
    }
}

document.addEventListener('DOMContentLoaded', () => { tick(); setInterval(tick, 2000) })
