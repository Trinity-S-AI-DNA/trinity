// One price for every agent, in one place: #/foundry, #/devkit, the agents
// showcase and the homepage read it from here.
//
// The club is the one Telegram Stars subscription: 10 000 Stars per 30 days
// (Telegram's measured subscription ceiling). It opens the digital twin and
// all live agents, and 30% of every charge returns to the buyer as tokens.
// The three done-for-you agent packages are sold separately at their own
// monthly prices (data/agents.ts), all in the same Stars currency.
export const STAR_PRICE_USD = 0.016

export const AGENT_PRICE = {
  stars: 10000,
  periodDays: 30,
}

export const agentPriceUsd = Math.round(AGENT_PRICE.stars * STAR_PRICE_USD)

const BOT = 'https://t.me/t27ai_bot'
export const orderUrl = (id: string) => `${BOT}?start=agentpkg_${id}`

// The club door in @t27ai_bot: /foundry and ?start=foundry both open the club
// card (the digital twin + all agents for 10 000 Stars a month).
export const CLUB = {
  stars: AGENT_PRICE.stars,
  usdPerMonth: agentPriceUsd,
  href: '#/foundry',
  telegram: `${BOT}?start=foundry`,
}

const stars = AGENT_PRICE.stars.toLocaleString('en-US').replace(/,/g, ' ')

export const clubPrice = (ru: boolean) => `${stars} ⭐ / ${ru ? 'мес' : 'mo'}`
export const clubPriceUsd = (ru: boolean) => `≈ $${agentPriceUsd} / ${ru ? 'мес' : 'mo'}`
