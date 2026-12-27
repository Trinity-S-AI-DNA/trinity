// The UI Kit as a HUD library panel (owner, 2026-12-10): the design system
// grouped like the rail itself — one door per component group, a story canvas
// that renders the real Kit component, and the agent that walks these pages in
// context. The catalog is the Kit's own STORIES list — one source, no copy.
import { useEffect, useMemo, useState } from 'react'
import { CATALOG as STORIES } from '../pages/UIKit'
import { AgRunningNow } from '../lib/kitAgent'
import { ensureAgentKitCss } from '../lib/kitAgentCss'

interface Props {
  lang: 'en' | 'ru'
  /** The story the address names (?story=), as the other HUD tabs accept theirs. */
  story: string | null
}

const GROUP_ORDER: readonly string[] = ['all', 'guide', 'factory', 'app', 'hud', 'spec', 'chat', 'agent', 'button', 'badge', 'nav', 'table', 'task-card', 'input', 'text', 'container', 'dust', 'boot']
const GROUP_LABEL: Record<string, { en: string; ru: string }> = {
  all: { en: 'ALL', ru: 'ВСЁ' },
  guide: { en: 'GUIDE FOR AGENTS', ru: 'ИНСТРУКЦИЯ ДЛЯ АГЕНТОВ' },
  factory: { en: 'PARTICLE FACTORY', ru: 'ФАБРИКА ЧАСТИЦ' },
  app: { en: 'MINI APP', ru: 'ПРИЛОЖЕНИЕ' },
  hud: { en: 'HUD', ru: 'HUD' },
  spec: { en: 'SPEC', ru: 'СПЕКА' },
  chat: { en: 'CHAT', ru: 'ЧАТ' },
  agent: { en: 'AGENT / BEHAVIOR', ru: 'АГЕНТ / ПОВЕДЕНИЕ' },
  button: { en: 'BUTTON', ru: 'КНОПКА' },
  badge: { en: 'BADGE', ru: 'БЕЙДЖ' },
  nav: { en: 'NAV', ru: 'НАВИГАЦИЯ' },
  table: { en: 'TABLE', ru: 'ТАБЛИЦА' },
  'task-card': { en: 'TASK CARD', ru: 'КАРТОЧКА' },
  input: { en: 'INPUT', ru: 'ВВОД' },
  text: { en: 'TEXT', ru: 'ТЕКСТ' },
  container: { en: 'CONTAINER', ru: 'КОНТЕЙНЕР' },
  dust: { en: 'PARTICLES', ru: 'ЧАСТИЦЫ' },
  boot: { en: 'BOOT', ru: 'ЗАГРУЗКА' },
}

export default function QueenUIkit({ lang, story }: Props) {
  const groups = useMemo(() => {
    const seen: string[] = []
    for (const s of STORIES) if (!seen.includes(s.component)) seen.push(s.component)
    return seen.sort((a, b) => {
      const ia = GROUP_ORDER.indexOf(a); const ib = GROUP_ORDER.indexOf(b)
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
    })
  }, [])
  const [activeId, setActiveId] = useState(() => story ?? '')
  // Follow the address when the HUD moves the panel (?story=).
  useEffect(() => { if (story) setActiveId(story) }, [story])
  const active = STORIES.find(s => s.id === activeId) ?? STORIES.find(s => s.component === groupOf(activeId)) ?? STORIES.find(s => s.component === 'agent') ?? STORIES[0]
  const group = active.component
  useEffect(() => { ensureAgentKitCss() }, [])

  return (
    <div style={{ display: 'flex', height: '100%', minHeight: 420, fontFamily: 'Outfit, system-ui, sans-serif', color: '#fff' }} data-testid="queen-uikit">
      {/* group rail — the HUD's own grouping law */}
      <div style={{ width: 190, flexShrink: 0, borderRight: '1px solid rgba(255,255,255,0.08)', overflow: 'auto' }}>
        <div style={{ padding: '10px 12px', fontSize: 10, letterSpacing: '0.1em', color: '#888', textTransform: 'uppercase' }}>
          {lang === 'ru' ? 'Библиотека UI' : 'UI library'} · {STORIES.length}
        </div>
        {groups.map(g => (
          <button key={g} type="button" onClick={() => { const first = STORIES.find(s => s.component === g); if (first) setActiveId(first.id) }} aria-current={group === g}
            style={{ display: 'block', width: '100%', textAlign: 'left', padding: '6px 12px', background: group === g ? 'rgba(255,255,255,0.06)' : 'none', border: 0, borderLeft: group === g ? '2px solid #F8F8F8' : '2px solid transparent', color: group === g ? '#F8F8F8' : '#B0B0B0', fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'inherit' }}>
            {GROUP_LABEL[g]?.[lang] ?? g} · {STORIES.filter(s => s.component === g).length}
          </button>
        ))}
      </div>

      {/* stories of the group */}
      <div style={{ width: 250, flexShrink: 0, borderRight: '1px solid rgba(255,255,255,0.08)', overflow: 'auto' }}>
        {STORIES.filter(s => s.component === group).map(s => (
          <a key={s.id} href={`#/uikit?story=${s.id}`} onClick={(e) => { e.preventDefault(); setActiveId(s.id) }}
            style={{ display: 'block', padding: '5px 12px', fontSize: 12, color: active.id === s.id ? '#F8F8F8' : '#B0B0B0', background: active.id === s.id ? 'rgba(255,255,255,0.05)' : 'none', textDecoration: 'none', borderLeft: active.id === s.id ? '2px solid #F8F8F8' : '2px solid transparent' }}>
            {s.title}
          </a>
        ))}
      </div>

      {/* canvas: the real Kit component + the agent reading it, in context */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <div style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 24, padding: '0 14px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <AgRunningNow count={1} label="1 agent in context" />
        </div>
        <div style={{ flex: 1, overflow: 'auto', padding: 20, background: '#000' }}>
          <h2 style={{ margin: '0 0 4px', fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>{active.title}</h2>
          {active.description && <p style={{ margin: '0 0 12px', fontSize: 12.5, color: '#888', maxWidth: 640 }}>{active.description}</p>}
          <div style={{ fontSize: 11, fontFamily: "'JetBrains Mono', monospace", color: '#888', marginBottom: 14 }}>
            id: {active.id} · law: {active.specPath} · <a href={`#/uikit?story=${active.id}`} style={{ color: '#F8F8F8' }}>{lang === 'ru' ? 'вся страница' : 'full page'} ↗</a>
          </div>
          <div style={{ padding: 20, border: '1px solid rgba(255,255,255,0.12)', borderRadius: 14, background: 'rgba(0,0,0,0.55)', display: 'inline-block', minWidth: 240 }}>
            {active.render('t27')}
          </div>
        </div>
      </div>
    </div>
  )
}

function groupOf(storyId: string): string {
  return STORIES.find(s => s.id === storyId)?.component ?? 'agent'
}