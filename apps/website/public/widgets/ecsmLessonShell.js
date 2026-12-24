/* ecsmLessonShell.js -- GENERATED from specs/theme/lesson_shell.ecsm.t27 by scripts/widget-pages-from-spec.mjs; do not edit.
   SSOT decide() lives in the .t27. Host is emit only (only-t27). */
;(function (root) {
  const ST = { LESSON: 0, SPEC: 1, CLIP: 2 }
  const EV = { TAB_LESSON: 1, TAB_SPEC: 2, TAB_CLIP: 3, BEAT: 4 }
  const ACT = {
    NONE: 0,
    SHOW_LESSON: 1,
    SHOW_SPEC: 2,
    SHOW_CLIP: 3,
    SET_BEAT: 4,
  }
  function decide(state, event) {
    if (state === ST.LESSON) {
      if (event === EV.TAB_LESSON) return (ST.LESSON << 8) | ACT.SHOW_LESSON
      if (event === EV.TAB_SPEC) return (ST.SPEC << 8) | ACT.SHOW_SPEC
      if (event === EV.TAB_CLIP) return (ST.CLIP << 8) | ACT.SHOW_CLIP
      if (event === EV.BEAT) return (ST.LESSON << 8) | ACT.SET_BEAT
      return (ST.LESSON << 8) | ACT.NONE
    }
    if (state === ST.SPEC) {
      if (event === EV.TAB_LESSON) return (ST.LESSON << 8) | ACT.SHOW_LESSON
      if (event === EV.TAB_SPEC) return (ST.SPEC << 8) | ACT.SHOW_SPEC
      if (event === EV.TAB_CLIP) return (ST.CLIP << 8) | ACT.SHOW_CLIP
      return (ST.SPEC << 8) | ACT.NONE
    }
    if (state === ST.CLIP) {
      if (event === EV.TAB_LESSON) return (ST.LESSON << 8) | ACT.SHOW_LESSON
      if (event === EV.TAB_SPEC) return (ST.SPEC << 8) | ACT.SHOW_SPEC
      if (event === EV.TAB_CLIP) return (ST.CLIP << 8) | ACT.SHOW_CLIP
      return (ST.CLIP << 8) | ACT.NONE
    }
    return (state << 8) | ACT.NONE
  }
  const nextState = (p) => (p >> 8) & 255
  const actionOf = (p) => p & 255
  const TAB_TO_EV = { lesson: EV.TAB_LESSON, spec: EV.TAB_SPEC, tutorial: EV.TAB_CLIP, clip: EV.TAB_CLIP }
  const ST_TO_TAB = { [ST.LESSON]: 'lesson', [ST.SPEC]: 'spec', [ST.CLIP]: 'tutorial' }
  const EV_TO_TAB = { [EV.TAB_LESSON]: 'lesson', [EV.TAB_SPEC]: 'spec', [EV.TAB_CLIP]: 'tutorial' }
  function step(snap, event, payload) {
    const packed = decide(snap.state | 0, event | 0)
    const action = actionOf(packed)
    const next = { state: nextState(packed), beat: typeof snap.beat === 'number' ? snap.beat : 0 }
    if (action === ACT.SET_BEAT && payload && typeof payload.beat === 'number') next.beat = Math.max(0, payload.beat | 0)
    return { snap: next, action, tab: ST_TO_TAB[next.state] || 'lesson' }
  }
  function tabEvent(which) { return TAB_TO_EV[which] || EV.TAB_LESSON }
  root.T27LessonShellEcsm = {
    ST, EV, ACT, decide, nextState, actionOf, step, tabEvent, ST_TO_TAB, EV_TO_TAB,
    ECSM_CORE_URL: 'https://github.com/Trinity-S-AI-DNA/t27-ecsm-core',
    SPEC: 'specs/theme/lesson_shell.ecsm.t27',
  }
})(typeof window !== 'undefined' ? window : globalThis)
