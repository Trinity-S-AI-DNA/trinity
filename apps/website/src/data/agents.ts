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
  name: { en: string; ru: string; he: string }
  promise: { en: string; ru: string; he: string }
  monthlyUsd: number
  allowanceUsd: number
  includes: readonly { en: string; ru: string; he: string }[]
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
    name: { en: 'Manager Agent', ru: 'Менеджер агент', he: 'סוכן מנהל' },
    promise: {
      en: 'Your own Telegram bot that answers clients around the clock in your voice and brings the leads to your CRM.',
      ru: 'Собственный Telegram-бот, который круглосуточно отвечает клиентам в вашем тоне и приносит заявки в CRM.',
      he: 'בוט טלגרם אישי שעונה ללקוחות מסביב לשעון בטון שלך ומביא לידים ל-CRM.',
    },
    monthlyUsd: 100,
    allowanceUsd: 15,
    includes: [
      { en: 'a separate bot in your name', ru: 'отдельный бот на ваше имя', he: 'בוט נפרד باسمך' },
      { en: 'character and rules from your SOUL', ru: 'характер и правила из вашего SOUL', he: 'אופי וחוקים מה-SOUL שלך' },
      { en: 'leads in the CRM', ru: 'заявки в CRM', he: 'לידים ב-CRM' },
      { en: 'set up by the team', ru: 'настройка командой', he: 'הקמה על ידי הצוות' },
    ],
  },
  {
    id: 'blogger',
    icon: '✦',
    name: { en: 'Blogger Agent', ru: 'Блогер агент', he: 'סוכן בלוגר' },
    promise: {
      en: 'Reels with your face and voice, a content plan and publishing — the blogger agent working for your channel.',
      ru: 'Рилсы с вашим лицом и голосом, контент-план и публикации — агент-блогер работает на ваш канал.',
      he: 'רילס עם הפנים והקול שלך, תוכנית תוכן ופרסום — סוכן הבלוגר עובד בשביל הערוץ שלך.',
    },
    monthlyUsd: 160,
    allowanceUsd: 35,
    includes: [
      { en: 'everything in Manager Agent', ru: 'всё из «Менеджер агента»', he: 'כל מה שיש בסוכן המנהל' },
      { en: 'your face and voice clone', ru: 'клон лица и голоса', he: 'שכפול של הפנים והקול שלך' },
      { en: 'story reels on any topic', ru: 'рилсы-истории на любую тему', he: 'רילס-סטוריז בכל נושא' },
      { en: 'EN/RU posts with receipts', ru: 'посты EN/RU с подтверждениями', he: 'פוסטים EN/RU עם הוכחות' },
    ],
    popular: true,
  },
  {
    id: 'twin',
    icon: '◈',
    name: { en: 'Developer Agent', ru: 'Разработчик агент', he: 'סוכן מפתח' },
    promise: {
      en: 'An agent the team develops for your task: your character, voice, face, skills and tools in a bot of its own — ready to be listed on the market.',
      ru: 'Агент, которого команда разрабатывает под вашу задачу: ваш характер, голос, лицо, навыки и инструменты в отдельном боте — готов к выходу на рынок агентов.',
      he: 'סוכן שהצוות מפתח למשימה שלך: האופי, הקול, הפנים, הכישורים והכלים שלך בבוט נפרד — מוכן לרישום בשוק הסוכנים.',
    },
    monthlyUsd: 200,
    allowanceUsd: 50,
    includes: [
      { en: 'everything in Blogger Agent', ru: 'всё из «Блогер агента»', he: 'כל מה שיש בסוכן הבלוגר' },
      { en: 'skills and tools developed for your task', ru: 'навыки и инструменты под вашу задачу', he: 'כישורים וכלים שנבנו למשימה שלך' },
      { en: 'a market listing — 50% to you once payouts open', ru: 'место на рынке — 50% вам, когда откроются выплаты', he: 'מקום בשוק — 50% לך כשהתשלומים ייפתחו' },
      { en: 'acceptance on your account', ru: 'приёмка на вашем аккаунте', he: 'קבלה בחשבון שלך' },
    ],
  },
]
