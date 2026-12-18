import { useEffect, useRef, useState } from 'react'
import { LADDER } from '../lib/courseLadder.generated'
import * as G from '../lib/courseChat.gen'
import { EV, loadSnap, step } from '../lib/ecsmHudApp'
import { CourseChatComposer } from './CourseChatComposer'
import ChatAgentStrip from './ChatAgentStrip'

// The helper chat beside a course (trinity#1813). The words, the numbers, the limits and the
// styles are specs/chat/course-chat.t27, through src/lib/courseChat.gen.ts; the branching below
// mirrors that spec's client_reason, probe_reason, turn_reason, offline_text, unanswered_text and
// send_plan (the generator lowers declarations, not function bodies). Nothing is stored: the lines
// live in state. When the panel opens it probes the route and goes live by itself, and while it
// shows offline it probes again every CHAT_PROBE_RETRY_MS.
// The reader's message is never dropped (trinity#1824): the box and Send work in every state, and
// send_plan decides what follows the reader's line (send, probe once more, a note, the turn cap).
// HUD embed (owner 2026-12-08): parent hash + Z-rail drive live course/lesson into the chip AND
// into every assistant request (title/lessonText/course). Chip alone is not enough.
// Owner 2026-12-09 axes: X = header main menu, Y = left course rail, Z = bottom lesson rail.

type Line = { who: 'you' | 'bot' | 'off'; text: string }
type Props = { course: string; lesson?: string; lessonNo?: number; title?: string; ckey?: string; goal?: string; lessonText?: string; embed?: boolean }
type Reply = { reached: boolean; timedOut: boolean; status: number; answer: string }
type LiveCtx = {
  course: string
  lesson: string
  lessonNo: number
  title: string
  goal: string
  lessonText: string
  courseLabel: string
  hash: string
}

const pageIsRu = () => {
  try {
    if (/[?&]lang=ru\b/.test(location.search) || /\/ru(?:\/|$)/.test(location.pathname)) return true
    if (typeof parent !== 'undefined' && parent !== window) {
      return /\/ru(?:\/|$)/.test(parent.location.pathname) || /[?&]lang=ru\b/.test(parent.location.search)
    }
  } catch { /* cross-origin */ }
  return false
}
const t = (en: string, ru: string) => (pageIsRu() ? ru : en)
const offlineText = (r: number) =>
  r === G.REASON_LIMIT ? t(G.CHAT_OFFLINE_LIMIT, G.CHAT_OFFLINE_LIMIT_RU)
    : r === G.REASON_BUSY ? t(G.CHAT_OFFLINE_BUSY, G.CHAT_OFFLINE_BUSY_RU)
      : r === G.REASON_BAD_REQUEST ? t(G.CHAT_OFFLINE_BAD, G.CHAT_OFFLINE_BAD_RU)
        : t(G.CHAT_OFFLINE, G.CHAT_OFFLINE_RU)
const unansweredText = (r: number) =>
  r === G.REASON_LIMIT ? t(G.CHAT_OFFLINE_LIMIT, G.CHAT_OFFLINE_LIMIT_RU)
    : r === G.REASON_BAD_REQUEST ? t(G.CHAT_OFFLINE_BAD, G.CHAT_OFFLINE_BAD_RU)
      : r === G.REASON_BUSY ? t(G.CHAT_OFFLINE_BUSY, G.CHAT_OFFLINE_BUSY_RU)
        : t(G.CHAT_UNANSWERED, G.CHAT_UNANSWERED_RU)
const clientReason = (reached: boolean, timedOut: boolean, status: number, len: number) =>
  !reached ? G.REASON_UNREACHABLE : timedOut ? G.REASON_TIMEOUT : status === 429 ? G.REASON_LIMIT : status === 503 ? G.REASON_BUSY : status !== 200 ? G.REASON_STATUS : len === 0 ? G.REASON_EMPTY : G.REASON_NONE
const probeReason = (r: Reply) => (r.reached && !r.timedOut && r.status === 503 ? G.REASON_OFF : clientReason(r.reached, r.timedOut, r.status, 1))
const turnReason = (turn: number) => (turn >= G.CHAT_TURNS_MAX ? G.REASON_LIMIT : G.REASON_NONE)
const sendPlan = (len: number, up: boolean, flight: boolean, turn: number) =>
  len < 1 || len > G.CHAT_MSG_MAX ? G.ACT_IGNORE : turnReason(turn) !== G.REASON_NONE ? G.ACT_LIMIT : flight ? G.ACT_WAIT : !up ? G.ACT_REPROBE : G.ACT_SEND

const courses = G.CHAT_COURSES as readonly string[]
const ctxY = (course: string) => {
  const i = courses.indexOf(course)
  return i >= 0 ? i + 1 : 0
}
const ctxZ = (n: number) => (n >= 1 && n <= G.CHAT_CTX_LESSONS_MAX ? n : 0)
const ctxX = (slot: number) => (slot >= 1 && slot <= G.CHAT_CTX_HEADERS_N ? slot : 0)
/** Map parent hash / lit rail to header slot X (Courses = 1). */
const headerSlotFromHash = (hash: string, course: string) => {
  const h = (hash || '').replace(/^#/, '').toLowerCase()
  if (!h || h === 'v-courses' || h === 'lessons' || h === 'v-t27-basics') return 1
  if (h.startsWith('v-')) {
    const id = h.slice(2)
    if (courses.includes(id)) return 1
    if (id === 'q-specs') return 5
    if (id === 'q-feed') return 6
    if (id === 'q-factory') return 7
    if (id === 'q-leaderboard') return 8
    if (id === 'queen') return 9
  }
  if (h === 'h-articles' || h === 'articles') return 2
  if (h === 'h-results' || h === 'results') return 3
  if (h === 'h-about' || h === 'about') return 4
  return course ? 1 : 0
}
const ctxText = (course: string, n: number, headerSlot = 1) => {
  const x = ctxX(headerSlot)
  const y = ctxY(course)
  const z = ctxZ(n)
  if (!x || !y || !z) return ''
  return `X${x} Y${y} Z${z}`
}

const promptTitle = (ctx: LiveCtx) => {
  const chip = ctxText(ctx.course, ctx.lessonNo, headerSlotFromHash(ctx.hash, ctx.course))
  const label = ctx.courseLabel || ctx.course
  const lesson = ctx.title || ctx.lesson || (ctx.lessonNo > 0 ? `lesson ${ctx.lessonNo}` : '')
  const raw = [chip, label, lesson ? `L${String(ctx.lessonNo).padStart(2, '0')} ${lesson}` : '']
    .filter(Boolean)
    .join(' · ')
  return raw.slice(0, G.CHAT_TITLE_MAX)
}

const promptBody = (ctx: LiveCtx) => {
  const chip = ctxText(ctx.course, ctx.lessonNo, headerSlotFromHash(ctx.hash, ctx.course))
  const parts = [
    ctx.courseLabel && `Course: ${ctx.courseLabel}`,
    ctx.course && `Course id: ${ctx.course}`,
    ctx.lessonNo > 0 && `Lesson number: ${ctx.lessonNo}`,
    chip && `Coordinates: ${chip} (X=header Y=left Z=bottom)`,
    ctx.title && `Lesson title: ${ctx.title}`,
    ctx.goal && `Goal: ${ctx.goal}`,
    ctx.hash && `Page hash: ${ctx.hash}`,
    ctx.lessonText,
  ].filter(Boolean)
  return parts.join('\n').slice(0, G.CHAT_BODY_MAX)
}

function payloadFrom(ctx: LiveCtx, ckey: string | undefined, extra: Record<string, unknown>) {
  return {
    course: ctx.course,
    lesson: ctx.lesson || (ctx.lessonNo > 0 ? String(ctx.lessonNo) : ''),
    title: promptTitle(ctx),
    goal: (ctx.goal || ctx.courseLabel || '').slice(0, 300),
    lessonText: promptBody(ctx),
    key: ckey,
    ...extra,
  }
}

function tieAbort(ctl: AbortController, outer?: AbortSignal) {
  if (!outer) return
  if (outer.aborted) ctl.abort()
  else outer.addEventListener('abort', () => ctl.abort(), { once: true })
}

// call() already aborts at CHAT_TIMEOUT_MS. This bound still resolves if that
// abort never settles the body read, so the send lock cannot stay taken.
function boundReply(p: Promise<Reply>, ms: number, onLate: () => void): Promise<Reply> {
  return new Promise((resolve) => {
    let done = false
    const timer = setTimeout(() => {
      if (done) return
      done = true
      onLate()
      resolve({ reached: true, timedOut: true, status: 0, answer: '' })
    }, ms)
    p.then((r) => {
      if (done) return
      done = true
      clearTimeout(timer)
      resolve(r)
    }, () => {
      if (done) return
      done = true
      clearTimeout(timer)
      resolve({ reached: false, timedOut: false, status: 0, answer: '' })
    })
  })
}

async function call(ctx: LiveCtx, ckey: string | undefined, extra: Record<string, unknown>, outer?: AbortSignal): Promise<Reply> {
  const ctl = new AbortController()
  tieAbort(ctl, outer)
  let timedOut = false
  const timer = setTimeout(() => { timedOut = true; ctl.abort() }, G.CHAT_TIMEOUT_MS)
  try {
    const r = await fetch(LADDER.renderBase + G.CHAT_ROUTE, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      signal: ctl.signal,
      body: JSON.stringify(payloadFrom(ctx, ckey, extra)),
    })
    const body = r.status === 200 ? await r.json().catch(() => null) : null
    const answer = typeof body?.answer === 'string' ? body.answer.slice(0, G.CHAT_ANSWER_MAX) : ''
    return { reached: true, timedOut, status: r.status, answer }
  } catch {
    return { reached: timedOut, timedOut, status: 0, answer: '' }
  } finally {
    clearTimeout(timer)
  }
}

// Message calls stream NDJSON: {"delta":"tok"}\n lines then {"ok":true}\n or {"ok":false,...}\n
async function callStream(ctx: LiveCtx, ckey: string | undefined, extra: Record<string, unknown>, onDelta: (token: string) => void, outer?: AbortSignal): Promise<Reply> {
  const ctl = new AbortController()
  tieAbort(ctl, outer)
  let timedOut = false
  const timer = setTimeout(() => { timedOut = true; ctl.abort() }, G.CHAT_TIMEOUT_MS)
  try {
    const r = await fetch(LADDER.renderBase + G.CHAT_ROUTE, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      signal: ctl.signal,
      body: JSON.stringify(payloadFrom(ctx, ckey, extra)),
    })
    if (r.status !== 200) return { reached: true, timedOut, status: r.status, answer: '' }
    const reader = r.body?.getReader()
    if (!reader) return { reached: true, timedOut, status: r.status, answer: '' }
    const dec = new TextDecoder()
    let buf = ''
    let answer = ''
    let finalOk = false
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      buf += dec.decode(value, { stream: true })
      const parts = buf.split('\n')
      buf = parts.pop() ?? ''
      for (const raw of parts) {
        const line = raw.trim()
        if (!line) continue
        try {
          const obj = JSON.parse(line) as Record<string, unknown>
          if (typeof obj.delta === 'string') { onDelta(obj.delta); answer += obj.delta }
          else if (obj.ok === true) finalOk = true
          else if (obj.ok === false) return { reached: true, timedOut, status: 503, answer: '' }
        } catch { /* skip malformed */ }
      }
    }
    if (buf.trim()) {
      try {
        const obj = JSON.parse(buf.trim()) as Record<string, unknown>
        if (typeof obj.delta === 'string') { onDelta(obj.delta); answer += obj.delta }
        else if (obj.ok === false) return { reached: true, timedOut, status: 503, answer: '' }
        else if (obj.ok === true) finalOk = true
      } catch { /* skip */ }
    }
    return { reached: true, timedOut, status: finalOk ? 200 : 503, answer: answer.slice(0, G.CHAT_ANSWER_MAX) }
  } catch {
    return { reached: timedOut, timedOut, status: 0, answer: '' }
  } finally {
    clearTimeout(timer)
  }
}

function readParentCourseId(parent: Window): string {
  try {
    const h = parent.location.hash || ''
    const m = h.match(/^#v-([a-z0-9-]+)/i)
    if (m && courses.includes(m[1])) return m[1]
    const on = parent.document.querySelector('.x a[href^="#v-"].on, .x a[href^="#v-"][aria-current="true"]') as HTMLAnchorElement | null
    if (on) {
      const id = (on.getAttribute('href') || '').replace(/^#v-/, '')
      if (courses.includes(id)) return id
    }
  } catch { /* cross-origin */ }
  return ''
}

// HUD drawer (landing_ru): host listens for G.CHAT_MSG_CLOSE and unchecks #chatbox; same-origin may also uncheck directly.
function closeHostDrawer(): boolean {
  if (window.parent === window) return false
  const msg = { type: G.CHAT_MSG_CLOSE }
  try {
    window.parent.postMessage(msg, window.parent.location.origin)
  } catch {
    try { window.parent.postMessage(msg, '*') } catch { /* ignore */ }
  }
  try {
    const doc = window.parent.document
    const box = doc.getElementById('chatbox') as HTMLInputElement | null
    if (box?.checked) {
      box.checked = false
      return true
    }
    const shut = doc.querySelector('label.chat-shut') as HTMLElement | null
    if (shut) {
      shut.click()
      return true
    }
  } catch { /* host script handles postMessage */ }
  return true
}

function lessonFromAnchor(a: Element): { n: number; title: string } {
  const key = a.querySelector('.key')?.textContent?.trim() ?? ''
  const n = Number.parseInt(key, 10)
  const title = a.querySelector('span')?.getAttribute('title') || a.querySelector('span')?.textContent?.trim() || key
  return { n: n > 0 && n <= G.CHAT_CTX_LESSONS_MAX ? n : 0, title }
}

function readParentLesson(parent: Window, course: string): { n: number; title: string; label: string; hash: string } {
  const empty = { n: 0, title: '', label: '', hash: '' }
  try {
    const hash = parent.location.hash || ''
    const zr = parent.document.getElementById(`z-${course}`)
    const label = zr?.getAttribute('aria-label') || course
    if (!zr) return { ...empty, label, hash }
    const active = zr.querySelector('a.on, a[aria-current="true"], a[aria-selected="true"]') as Element | null
    const first = zr.querySelector('a') as Element | null
    const pick = active || first
    if (!pick) return { ...empty, label, hash }
    const { n, title } = lessonFromAnchor(pick)
    return { n, title, label, hash }
  } catch {
    return empty
  }
}

export default function CourseChat(p: Props) {
  // Embed (trinity#1919): the frame route renders only the panel, open, so the
  // sheet starts open and the floating bubble and the close cross stay hidden
  // (a closed embed is an empty frame); the input takes focus on mount.
  const emb = p.embed === true
  // Persist open state across lesson navigations (trinity#1959): the embed always starts open; otherwise the reader's last choice comes back.
  const [open, setOpen] = useState(() => {
    if (emb) return true
    try {
      // ?kit=demo — UI Kit demo: the chat opens so the agent strip is visible
      // without a real agent session (owner order 2026-12-10). The param may
      // live in the hash query (#/route?kit=demo) or the real search.
      const q = window.location.hash.split('?')[1] ?? window.location.search
      if (new URLSearchParams(q).get('kit') === 'demo') return true
      return localStorage.getItem('course-chat-open') === '1'
    } catch { return false }
  })
  const [text, setText] = useState('')
  const [lines, setLines] = useState<Line[]>([])
  const [up, setUp] = useState(false)
  const [why, setWhy] = useState(-1)
  const [wide, setWide] = useState(false)
  const [sent, setSent] = useState(0)
  const [streamingText, setStreamingText] = useState<string | null>(null)
  const flight = useRef(false)
  const queue = useRef<string[]>([])
  const sentRef = useRef(0)
  const upRef = useRef(false)
  const box = useRef<HTMLTextAreaElement | null>(null)
  const initCourse = courses.includes(p.course) ? p.course : courses[0]
  const [liveCourse, setLiveCourse] = useState(initCourse)
  const [liveLessonNo, setLiveLessonNo] = useState(() => p.lessonNo && p.lessonNo > 0 ? p.lessonNo : emb ? 1 : 0)
  const [liveLesson, setLiveLesson] = useState(p.lesson ?? '')
  const [liveTitle, setLiveTitle] = useState(p.title ?? '')
  const [liveGoal, setLiveGoal] = useState(p.goal ?? '')
  const [liveLessonText, setLiveLessonText] = useState(p.lessonText ?? '')
  const [courseLabel, setCourseLabel] = useState(p.goal || p.course)
  const [pageHash, setPageHash] = useState('')
  const liveRef = useRef<LiveCtx>({
    course: initCourse,
    lesson: p.lesson ?? '',
    lessonNo: p.lessonNo && p.lessonNo > 0 ? p.lessonNo : emb ? 1 : 0,
    title: p.title ?? '',
    goal: p.goal ?? '',
    lessonText: p.lessonText ?? '',
    courseLabel: p.goal || p.course,
    hash: '',
  })
  const logRef = useRef<HTMLDivElement | null>(null)
  const allowed = courses.includes(liveCourse)
  const ctx = ctxText(liveCourse, liveLessonNo, headerSlotFromHash(pageHash, liveCourse))

  const applyCtx = (next: Partial<LiveCtx>) => {
    const merged: LiveCtx = { ...liveRef.current, ...next }
    liveRef.current = merged
    setLiveCourse(merged.course)
    setLiveLesson(merged.lesson)
    setLiveLessonNo(merged.lessonNo)
    setLiveTitle(merged.title)
    setLiveGoal(merged.goal)
    setLiveLessonText(merged.lessonText)
    setCourseLabel(merged.courseLabel)
    setPageHash(merged.hash)
    if (emb) {
      try {
        const q = new URLSearchParams()
        q.set('course', merged.course)
        if (merged.lessonNo > 0) q.set('lessonNo', String(merged.lessonNo))
        if (merged.lesson) q.set('lesson', merged.lesson)
        if (merged.title) q.set('title', merged.title.slice(0, G.CHAT_TITLE_MAX))
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#/course-chat?${q.toString()}`)
      } catch { /* ignore */ }
    }
  }

  useEffect(() => {
    if (emb) box.current?.focus()
  }, [emb])

  useEffect(() => {
    if (!emb) {
      applyCtx({
        course: courses.includes(p.course) ? p.course : liveRef.current.course,
        lesson: p.lesson ?? '',
        lessonNo: p.lessonNo && p.lessonNo > 0 ? p.lessonNo : 0,
        title: p.title ?? '',
        goal: p.goal ?? '',
        lessonText: p.lessonText ?? '',
        courseLabel: p.goal || p.course,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emb, p.course, p.lesson, p.lessonNo, p.title, p.goal, p.lessonText])

  // Auto-scroll to the newest line — a top-level hook, never nested in the
  // embed effect below (a hook called inside a hook = React #321, and the
  // framed chat crashes to a blank box on mount).
  useEffect(() => {
    const el = logRef.current
    if (el) {
      const shouldScroll = el.scrollHeight - el.scrollTop - el.clientHeight < 24
      if (shouldScroll) {
        el.scrollTop = el.scrollHeight
      }
    }
  }, [lines, streamingText])

  useEffect(() => {
    if (!emb || window.parent === window) return
    const parent = window.parent
    const syncFromParent = () => {
      const course = readParentCourseId(parent) || liveRef.current.course
      const les = readParentLesson(parent, course)
      applyCtx({
        course,
        lessonNo: les.n || liveRef.current.lessonNo || 1,
        title: les.title || liveRef.current.title,
        lesson: les.title || liveRef.current.lesson,
        courseLabel: les.label || course,
        goal: les.label || liveRef.current.goal,
        hash: les.hash || parent.location.hash || '',
      })
    }
    syncFromParent()
    const onClick = (ev: Event) => {
      const t = ev.target as Node | null
      if (!t || t.nodeType !== 1) return
      const el = t as Element
      const a = el.closest('a')
      if (!a || !parent.document.contains(a)) return
      const href = a.getAttribute('href') || ''
      if (href.startsWith('#v-')) {
        const id = href.slice(3)
        if (courses.includes(id)) {
          step(loadSnap(), EV.SELECT_COURSE, { course: id })
          window.setTimeout(syncFromParent, 0)
          return
        }
      }
      if (!a.closest('.zr')) return
      const { n, title } = lessonFromAnchor(a)
      if (!n) return
      const course = readParentCourseId(parent) || liveRef.current.course
      const zr = a.closest('.zr')
      const label = zr?.getAttribute('aria-label') || liveRef.current.courseLabel || course
      step(loadSnap(), EV.SELECT_LESSON, { course, lessonNo: n })
      applyCtx({
        course,
        lessonNo: n,
        title,
        lesson: title,
        courseLabel: label,
        goal: label,
        hash: parent.location.hash || '',
      })
    }
    const onHash = () => syncFromParent()
    parent.document.addEventListener('click', onClick, true)
    parent.addEventListener('hashchange', onHash)
    return () => {
      parent.document.removeEventListener('click', onClick, true)
      parent.removeEventListener('hashchange', onHash)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emb])

  useEffect(() => {
    const m = window.matchMedia(`(min-width:${G.CHAT_WIDE_MIN}px)`)
    const on = () => setWide(m.matches)
    on()
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])

  useEffect(() => {
    if (!allowed || !(open || wide) || up) return
    let dead = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const run = async () => {
      const reason = probeReason(await call(liveRef.current, p.ckey, { probe: true }))
      if (dead) return
      if (reason === G.REASON_NONE) { setWhy(G.REASON_NONE); upRef.current = true; setUp(true); return }
      setWhy(reason)
      timer = setTimeout(run, G.CHAT_PROBE_RETRY_MS)
    }
    void run()
    return () => { dead = true; if (timer) clearTimeout(timer) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed, open, wide, up, liveCourse])

  useEffect(() => {
    try { localStorage.setItem('course-chat-open', open ? '1' : '0') } catch { /* private mode */ }
  }, [open])

  if (!allowed) return null
  const closeChat = () => {
    // ECSM: close_chat is the only legal way to dismiss the drawer (hud_app.ecsm.t27).
    step(loadSnap(), EV.CLOSE_CHAT)
    if (emb && closeHostDrawer()) return
    setOpen(false)
  }
  const capped = turnReason(sent) !== G.REASON_NONE
  // ACT_WAIT used to wipe the box, log the line, then say it was not sent, and
  // flight stayed true until callStream settled. A hung read never settled, so
  // every later send hit the wait note. The line stays in this session and is
  // sent when the previous request ends. The lock drops on success, error, and
  // the timeout even if abort does not settle the body.
  const deliver = async (message: string) => {
    const snap = { ...liveRef.current }
    const ctl = new AbortController()
    let late = false
    const stopLate = () => { late = true; ctl.abort() }
    if (!upRef.current) {
      const gone = probeReason(await boundReply(call(snap, p.ckey, { probe: true }, ctl.signal), G.CHAT_TIMEOUT_MS + 500, stopLate))
      if (gone !== G.REASON_NONE) {
        setWhy(gone)
        setLines((l) => [...l, { who: 'off', text: unansweredText(gone) }])
        upRef.current = false
        setUp(false)
        return
      }
      setWhy(G.REASON_NONE)
      upRef.current = true
      setUp(true)
    }
    const turn = sentRef.current
    sentRef.current = turn + 1
    setSent(turn + 1)
    setStreamingText('')
    const r = await boundReply(callStream(snap, p.ckey, { message, turn }, (token) => {
      if (!late) setStreamingText((prev) => (prev ?? '') + token)
    }, ctl.signal), G.CHAT_TIMEOUT_MS + 500, stopLate)
    setStreamingText(null)
    const reason = clientReason(r.reached, r.timedOut, r.status, r.answer.length)
    setLines((l) => [...l, reason === G.REASON_NONE ? { who: 'bot', text: r.answer } : { who: 'off', text: unansweredText(reason) }])
    if (reason === G.REASON_UNREACHABLE || reason === G.REASON_TIMEOUT || reason === G.REASON_STATUS) {
      setWhy(reason)
      upRef.current = false
      setUp(false)
    }
  }
  const pump = () => {
    if (flight.current) return
    flight.current = true
    void (async () => {
      try {
        while (queue.current.length > 0) {
          if (turnReason(sentRef.current) !== G.REASON_NONE) { queue.current = []; break }
          const message = queue.current.shift()
          if (!message) break
          try {
            await deliver(message)
          } catch {
            setStreamingText(null)
            upRef.current = false
            setUp(false)
            setLines((l) => [...l, { who: 'off', text: unansweredText(G.REASON_UNREACHABLE) }])
          }
        }
      } finally {
        flight.current = false
        setStreamingText(null)
        if (queue.current.length > 0) pump()
      }
    })()
  }
  const send = () => {
    const message = text.trim()
    const act = sendPlan(message.length, true, false, sentRef.current)
    if (act === G.ACT_IGNORE) return
    setText('')
    setLines((l) => [...l, { who: 'you', text: message }])
    if (act === G.ACT_LIMIT) return
    queue.current.push(message)
    pump()
  }
  return (
    <>
      {/* HUD iframe is ~360px wide, so CHAT_CSS_SHEET would arm the mobile FAB/clip-path
          and paint a circular avatar over Ask/Send. Embed never loads the sheet. */}
      <style>{emb ? G.CHAT_CSS + G.CHAT_CSS_GLASS : G.CHAT_CSS + G.CHAT_CSS_SHEET + G.CHAT_CSS_MOTION + G.CHAT_CSS_GLASS}</style>
      <aside className={emb || open ? 'cc is-open' : 'cc'} aria-label={t(G.CHAT_TITLE, G.CHAT_TITLE_RU)}>
        <div className="cc-head">
          <button type="button" className="cc-av-btn" onClick={closeChat} aria-label={t(G.CHAT_CLOSE, G.CHAT_CLOSE_RU)}>
            <img className="cc-av" src={`${import.meta.env.BASE_URL}${G.CHAT_AVATAR}`} alt="" width={G.CHAT_HEAD_AVATAR_PX} height={G.CHAT_HEAD_AVATAR_PX} />
          </button>
          <h2 className="cc-title">{t(G.CHAT_TITLE, G.CHAT_TITLE_RU)}</h2>
          {ctx && <span key={ctx} className="cc-ctx" title={liveTitle || liveLesson || courseLabel || pageHash}>{ctx}</span>}
          {!emb && <button type="button" className="cc-x" onClick={closeChat}>{t(G.CHAT_CLOSE, G.CHAT_CLOSE_RU)}</button>}
        </div>
        <p className="cc-hint">{t(G.CHAT_HINT, G.CHAT_HINT_RU)}</p>
        <div className="cc-log" ref={logRef} role="log" aria-live="polite">
          {lines.map((l, i) => <p key={i} className={l.who === 'you' ? 'cc-m cc-you' : l.who === 'off' ? 'cc-m cc-off' : 'cc-m'}>{l.text}</p>)}
          {streamingText !== null && streamingText.length > 0 ? <p className="cc-m">{streamingText}</p> : null}
          {!up && why > G.REASON_NONE && lines.length === 0 ? <p className="cc-m cc-off">{offlineText(why)}</p> : null}
          {capped ? <p className="cc-m cc-off">{t(G.CHAT_OFFLINE_TURN_LIMIT, G.CHAT_OFFLINE_TURN_LIMIT_RU)}</p> : null}
        </div>
        <CourseChatComposer
          text={text}
          maxLength={G.CHAT_MSG_MAX}
          placeholder={t(G.CHAT_PLACEHOLDER, G.CHAT_PLACEHOLDER_RU)}
          label={t(G.CHAT_PLACEHOLDER, G.CHAT_PLACEHOLDER_RU)}
          sendLabel={t(G.CHAT_SEND, G.CHAT_SEND_RU)}
          box={box}
          onText={setText}
          onSubmit={() => { void send() }}
        />
        {/* Agent context strip — ADDITIVE ONLY (owner, 2026-12-10): the avatar,
            send disc and composer above are FROZEN and untouched. */}
        <ChatAgentStrip context={ctx} />
      </aside>
      {!emb && (
        <button type="button" className="cc-open" aria-label={t(G.CHAT_OPEN, G.CHAT_OPEN_RU)} onClick={() => setOpen(true)}>
          <img src={`${import.meta.env.BASE_URL}${G.CHAT_AVATAR}`} alt="" width={G.CHAT_AVATAR_PX} height={G.CHAT_AVATAR_PX} />
        </button>
      )}
    </>
  )
}
