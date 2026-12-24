// Browser host for specs/site/hud_app.ecsm.t27.
// SSOT method: https://github.com/Trinity-S-AI-DNA/t27-ecsm-core
// Layout stays in landing_ru.t27 (FROZEN). This module owns menu/app transitions only.

export const ST = {
  IDLE: 0,
  COURSE: 1,
  LESSON: 2,
  COURSE_CHAT: 3,
  LESSON_CHAT: 4,
} as const

export const EV = {
  SELECT_COURSE: 1,
  SELECT_LESSON: 2,
  OPEN_CHAT: 3,
  CLOSE_CHAT: 4,
  CLOSE_LESSON: 5,
} as const

export const ACT = {
  NONE: 0,
  SET_COURSE: 1,
  SET_LESSON: 2,
  OPEN_CHAT: 3,
  CLOSE_CHAT: 4,
  CLEAR_LESSON: 5,
} as const

/** Packed u16 = (next << 8) | action — mirrors site_hud_app_ecsm.decide */
export function decide(state: number, event: number): number {
  if (state === ST.IDLE) {
    if (event === EV.SELECT_COURSE) return (ST.COURSE << 8) | ACT.SET_COURSE
    return (ST.IDLE << 8) | ACT.NONE
  }
  if (state === ST.COURSE) {
    if (event === EV.SELECT_COURSE) return (ST.COURSE << 8) | ACT.SET_COURSE
    if (event === EV.SELECT_LESSON) return (ST.LESSON << 8) | ACT.SET_LESSON
    if (event === EV.OPEN_CHAT) return (ST.COURSE_CHAT << 8) | ACT.OPEN_CHAT
    return (ST.COURSE << 8) | ACT.NONE
  }
  if (state === ST.LESSON) {
    if (event === EV.SELECT_COURSE) return (ST.COURSE << 8) | ACT.SET_COURSE
    if (event === EV.SELECT_LESSON) return (ST.LESSON << 8) | ACT.SET_LESSON
    if (event === EV.OPEN_CHAT) return (ST.LESSON_CHAT << 8) | ACT.OPEN_CHAT
    if (event === EV.CLOSE_LESSON) return (ST.COURSE << 8) | ACT.CLEAR_LESSON
    return (ST.LESSON << 8) | ACT.NONE
  }
  if (state === ST.COURSE_CHAT) {
    if (event === EV.CLOSE_CHAT) return (ST.COURSE << 8) | ACT.CLOSE_CHAT
    if (event === EV.SELECT_COURSE) return (ST.COURSE_CHAT << 8) | ACT.SET_COURSE
    if (event === EV.SELECT_LESSON) return (ST.LESSON_CHAT << 8) | ACT.SET_LESSON
    return (ST.COURSE_CHAT << 8) | ACT.NONE
  }
  if (state === ST.LESSON_CHAT) {
    if (event === EV.CLOSE_CHAT) return (ST.LESSON << 8) | ACT.CLOSE_CHAT
    if (event === EV.SELECT_COURSE) return (ST.COURSE_CHAT << 8) | ACT.SET_COURSE
    if (event === EV.SELECT_LESSON) return (ST.LESSON_CHAT << 8) | ACT.SET_LESSON
    if (event === EV.CLOSE_LESSON) return (ST.COURSE_CHAT << 8) | ACT.CLEAR_LESSON
    return (ST.LESSON_CHAT << 8) | ACT.NONE
  }
  return (state << 8) | ACT.NONE
}

export const nextState = (p: number) => (p >> 8) & 255
export const actionOf = (p: number) => p & 255

export type HudAppSnap = {
  state: number
  course: string
  lessonNo: number
}

const KEY = 't27.hud_app.ecsm'

export function loadSnap(): HudAppSnap {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return { state: ST.IDLE, course: '', lessonNo: 0 }
    const j = JSON.parse(raw) as HudAppSnap
    return {
      state: typeof j.state === 'number' ? j.state : ST.IDLE,
      course: typeof j.course === 'string' ? j.course : '',
      lessonNo: typeof j.lessonNo === 'number' ? j.lessonNo : 0,
    }
  } catch {
    return { state: ST.IDLE, course: '', lessonNo: 0 }
  }
}

export function saveSnap(s: HudAppSnap) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(s))
  } catch { /* private mode */ }
}

/** Apply one event; returns new snap + action for the host. */
export function step(
  snap: HudAppSnap,
  event: number,
  payload?: { course?: string; lessonNo?: number },
): { snap: HudAppSnap; action: number } {
  const packed = decide(snap.state, event)
  const action = actionOf(packed)
  const next: HudAppSnap = {
    state: nextState(packed),
    course: snap.course,
    lessonNo: snap.lessonNo,
  }
  if (action === ACT.SET_COURSE && payload?.course) {
    next.course = payload.course
    next.lessonNo = 0
  }
  if (action === ACT.SET_LESSON && payload?.lessonNo && payload.lessonNo > 0) {
    next.lessonNo = payload.lessonNo
    if (payload.course) next.course = payload.course
  }
  if (action === ACT.CLEAR_LESSON) next.lessonNo = 0
  saveSnap(next)
  return { snap: next, action }
}

export const ECSM_CORE_URL = 'https://github.com/Trinity-S-AI-DNA/t27-ecsm-core'
