import { AGENT_PROFILES, agentStars } from '../data/agents'
import { orderUrl } from '../data/club'

const n = (x: number) => x.toLocaleString('en-US').replace(/,/g, ' ')

// The three done-for-you agent packages: a separate bot in the buyer's name,
// set up by the team, charged monthly. The club (10 000 ★ / month, all live
// agents) is described on the Foundry page above this section.
export default function AgentShowcase({ lang }: { lang: string }) {
  const ru = lang === 'ru'
  const he = lang === 'he'
  const tr = (en: string, ruText: string, heText: string) => (he ? heText : ru ? ruText : en)
  return (
    <section className="fk-section" aria-labelledby="foundry-agents-title">
      <div className="fk-wrap">
        <div className="fk-kicker">{tr('A dedicated agent for your task', 'Отдельный агент под задачу', 'סוכן נפרד למשימה')}</div>
        <h2 className="fk-h2" id="foundry-agents-title">
          {tr('The team sets up a bot in your name', 'Команда настраивает бота на ваше имя', 'הצוות מקים לך בוט בשמך')}
        </h2>
        <p className="fk-sub">
          {tr(
            'These packages are a separate Telegram bot the team builds for your task. The price is monthly from the first month, paid in Telegram Stars in the bot.',
            'Эти пакеты — отдельный Telegram-бот, которого команда собирает под вашу задачу. Цена месячная с первого месяца, оплата звёздами Telegram в боте.',
            'החבילות האלה הן בוט טלגרם נפרד שהצוות בונה למשימה שלך. המחיר חודשי מהחודש הראשון, התשלום בכוכבי טלגרם בבוט.',
          )}
        </p>
        <div className="fk-grid fk-agent-grid">
          {AGENT_PROFILES.map(a => (
            <article key={a.id} className={`fk-card fk-agent-card${a.popular ? ' is-popular' : ''}`}>
              <div className="fk-agent-head">
                <div>
                  <div className="fk-agent-icon" aria-hidden="true">{a.icon}</div>
                  <h3 className="fk-agent-name">{he ? a.name.he : ru ? a.name.ru : a.name.en}</h3>
                </div>
                {a.popular ? <span className="fk-card-tag is-metal">{tr('Popular', 'Популярный', 'פופולרי')}</span> : null}
              </div>
              <p>{he ? a.promise.he : ru ? a.promise.ru : a.promise.en}</p>
              <div className="fk-agent-price">
                <strong>${a.monthlyUsd} / {tr('mo', 'мес', 'חודש')}</strong>
                <span>{n(agentStars(a.monthlyUsd))} ⭐</span>
              </div>
              <ul className="fk-list">
                {a.includes.map(x => <li key={x.en}>{he ? x.he : ru ? x.ru : x.en}</li>)}
              </ul>
              <div className="fk-card-foot">
                <a className="fk-link-btn is-primary" href={orderUrl(a.id)} target="_blank" rel="noopener noreferrer">
                  {tr('Request it in Telegram', 'Оставить заявку в Telegram', 'לשלוח בקשה בטלגרם')} {he ? '←' : '→'}
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
