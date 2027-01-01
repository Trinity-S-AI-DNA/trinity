// The agents the bot sells. Source: AGENT_PACKAGES in
// gHashTag/999-multibots-telegraf (apps/vibee-editor/packages/vibee-atoms/src/agent-packages.ts).
// The club itself opens all live agents for one price; these three packages are
// the done-for-you separate bots the team sets up for a client.
// The price of every package is monthly; Stars are computed at the same
// STAR_PRICE_USD the club uses — never typed twice.
import { STAR_PRICE_USD } from './club'

export type AgentPackageId = 'manager' | 'blogger' | 'twin'

export type AgentProfile = {
  id: AgentPackageId
  icon: string
  name: { en: string; ru: string }
  promise: { en: string; ru: string }
  monthlyUsd: number
  allowanceUsd: number
  includes: readonly { en: string; ru: string }[]
  popular?: boolean
}

/** Dollars to whole Stars, rounded up so a package is never sold below its price. */
export function agentStars(monthlyUsd: number): number {
  return Math.ceil(Math.round((monthlyUsd / STAR_PRICE_USD) * 1e6) / 1e6)
}

export const AGENT_PROFILES: readonly AgentProfile[] = [
  {
    id: 'manager',
    icon: '◎',
    name: { en: 'Manager Agent', ru: 'Менеджер агент' },
    promise: {
      en: 'Your own Telegram bot that answers clients around the clock in your voice and brings the leads to your CRM.',
      ru: 'Собственный Telegram-бот, который круглосуточно отвечает клиентам в вашем тоне и приносит заявки в CRM.',
    },
    monthlyUsd: 100,
    allowanceUsd: 15,
    includes: [
      { en: 'a separate bot in your name', ru: 'отдельный бот на ваше имя' },
      { en: 'character and rules from your SOUL', ru: 'характер и правила из вашего SOUL' },
      { en: 'leads in the CRM', ru: 'заявки в CRM' },
      { en: 'set up by the team', ru: 'настройка командой' },
    ],
  },
  {
    id: 'blogger',
    icon: '✦',
    name: { en: 'Blogger Agent', ru: 'Блогер агент' },
    promise: {
      en: 'Reels with your face and voice, a content plan and publishing — the blogger agent working for your channel.',
      ru: 'Рилсы с вашим лицом и голосом, контент-план и публикации — агент-блогер работает на ваш канал.',
    },
    monthlyUsd: 160,
    allowanceUsd: 35,
    includes: [
      { en: 'everything in Manager Agent', ru: 'всё из «Менеджер агента»' },
      { en: 'your face and voice clone', ru: 'клон лица и голоса' },
      { en: 'story reels on any topic', ru: 'рилсы-истории на любую тему' },
      { en: 'EN/RU posts with receipts', ru: 'посты EN/RU с подтверждениями' },
    ],
    popular: true,
  },
  {
    id: 'twin',
    icon: '◈',
    name: { en: 'Developer Agent', ru: 'Разработчик агент' },
    promise: {
      en: 'An agent the team develops for your task: your character, voice, face, skills and tools in a bot of its own — ready to be listed on the market.',
      ru: 'Агент, которого команда разрабатывает под вашу задачу: ваш характер, голос, лицо, навыки и инструменты в отдельном боте — готов к выходу на рынок агентов.',
    },
    monthlyUsd: 200,
    allowanceUsd: 50,
    includes: [
      { en: 'everything in Blogger Agent', ru: 'всё из «Блогер агента»' },
      { en: 'skills and tools developed for your task', ru: 'навыки и инструменты под вашу задачу' },
      { en: 'a market listing — 50% to you once payouts open', ru: 'место на рынке — 50% вам, когда откроются выплаты' },
      { en: 'acceptance on your account', ru: 'приёмка на вашем аккаунте' },
    ],
  },
]
