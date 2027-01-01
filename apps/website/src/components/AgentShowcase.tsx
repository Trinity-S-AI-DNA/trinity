import { AGENT_PROFILES, agentStars } from '../data/agents'
import { orderUrl } from '../data/club'

const n = (x: number) => x.toLocaleString('en-US').replace(/,/g, ' ')

// The three done-for-you agent packages: a separate bot in the buyer's name,
// set up by the team, charged monthly. The club (10 000 ★ / month, all live
// agents) is described on the Foundry page above this section.
export default function AgentShowcase({ ru }: { ru: boolean }) {
  return (
    <section className="fk-section" aria-labelledby="foundry-agents-title">
      <div className="fk-wrap">
        <div className="fk-kicker">{ru ? 'Отдельный агент под задачу' : 'A dedicated agent for your task'}</div>
        <h2 className="fk-h2" id="foundry-agents-title">
          {ru ? 'Команда настраивает бота на ваше имя' : 'The team sets up a bot in your name'}
        </h2>
        <p className="fk-sub">
          {ru
            ? 'Эти пакеты — отдельный Telegram-бот, которого команда собирает под вашу задачу. Цена месячная с первого месяца, оплата звёздами Telegram в боте.'
            : 'These packages are a separate Telegram bot the team builds for your task. The price is monthly from the first month, paid in Telegram Stars in the bot.'}
        </p>
        <div className="fk-grid fk-agent-grid">
          {AGENT_PROFILES.map(a => (
            <article key={a.id} className={`fk-card fk-agent-card${a.popular ? ' is-popular' : ''}`}>
              <div className="fk-agent-head">
                <div>
                  <div className="fk-agent-icon" aria-hidden="true">{a.icon}</div>
                  <h3 className="fk-agent-name">{ru ? a.name.ru : a.name.en}</h3>
                </div>
                {a.popular ? <span className="fk-card-tag is-metal">{ru ? 'Популярный' : 'Popular'}</span> : null}
              </div>
              <p>{ru ? a.promise.ru : a.promise.en}</p>
              <div className="fk-agent-price">
                <strong>${a.monthlyUsd} / {ru ? 'мес' : 'mo'}</strong>
                <span>{n(agentStars(a.monthlyUsd))} ⭐</span>
              </div>
              <ul className="fk-list">
                {a.includes.map(x => <li key={x.en}>{ru ? x.ru : x.en}</li>)}
              </ul>
              <div className="fk-card-foot">
                <a className="fk-link-btn is-primary" href={orderUrl(a.id)} target="_blank" rel="noopener noreferrer">
                  {ru ? 'Оставить заявку в Telegram' : 'Request it in Telegram'} →
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
