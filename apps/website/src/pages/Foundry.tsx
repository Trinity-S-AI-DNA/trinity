"use client";
import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { usePageMeta } from '../hooks/usePageMeta'
import { useI18n } from '../i18n/context'
import Navigation from '../components/Navigation'
import Footer from '../components/Footer'
import QuantumBackground from '../components/QuantumBackground'
import AgentShowcase from '../components/AgentShowcase'
import { CLUB, clubPrice, clubPriceUsd } from '../data/club'
import { ensureLessonMetalCss, KIT_METAL, MFX_CONIC } from '../lib/kitMetal'
import { AgPill, ensureAgentKitCss } from '../lib/kitAgent'
import './Foundry.css'

/**
 * The club landing, built on the T27 UI Kit (star-dust B&W tokens,
 * kitMetal beam buttons, AgPill, card grid). The old "Golden Foundry / TRI DEV"
 * programme is retired; the club is the digital twin + all live agents for one
 * Telegram Stars subscription, with all t27.ai courses open and 30% back in
 * tokens.
 */

const PROOFS = [
  {
    img: 'club/proof-app.jpg',
    title: { ru: 'Мини-приложение T27', en: 'The T27 app', he: 'אפליקציית T27' },
    body: {
      ru: 'Экран входа в клуб: Digital twin, который работает ваш Telegram. Живой экран app.t27.ai, снят 1 января 2027.',
      en: 'The club entrance: a digital twin that works your Telegram. Live screen of app.t27.ai, captured 1 January 2027.',
      he: 'הכניסה למועדון: תאום דיגיטלי שעובד את הטלגרם שלך. מסך חי של app.t27.ai, צולם ב-1 בינואר 2027.',
    },
  },
  {
    img: 'club/proof-courses.jpg',
    title: { ru: 'Курсы t27.ai', en: 't27.ai courses', he: 'קורסי t27.ai' },
    body: {
      ru: 'Первые три курса бесплатны без регистрации, остальные открывает клуб. В каждом курсе 27 уроков с живым виджетом.',
      en: 'The first three courses are free with no sign-up; the club opens the rest. Every course is 27 lessons with a live widget.',
      he: 'שלושת הקורסים הראשונים חינם בלי הרשמה; את השאר פותח המועדון. בכל קורס 27 שיעורים עם ווידג׳ט חי.',
    },
  },
  {
    img: 'club/proof-bot.jpg',
    title: { ru: 'Чат-бот @t27ai_bot', en: '@t27ai_bot in Telegram', he: 'הצ׳אטבוט @t27ai_bot' },
    body: {
      ru: 'Команда /foundry открывает карточку клуба: цена, что внутри, и вход. Здесь же — заявки на агентов.',
      en: 'The /foundry command opens the club card: price, what is inside, and the way in. Agent requests start here too.',
      he: 'הפקודה /foundry פותחת את כרטיס המועדון: מחיר, מה בפנים ודרך הכניסה. גם בקשות לסוכנים מתחילות כאן.',
    },
  },
]

const COPY = {
  ru: {
    eyebrow: 'T27 CLUB · ВСЕ АГЕНТЫ',
    h1a: 'Клуб — ',
    h1b: 'ваш цифровой двойник',
    lede: 'Не чат-бот в одном окне. Агент, который говорит вашим голосом, ведёт вашу ленту и знает, что вы продаёте. Одна подписка за 10 000 ⭐ в месяц открывает всех агентов и все курсы t27.ai.',
    cta: 'Вступить за 10 000 ⭐',
    ctaAlt: 'Курсы и оплата картой',
    stats: [
      { n: '10 000 ⭐', t: 'в месяц за всех агентов — одна подписка Telegram Stars' },
      { n: '30 дней', t: 'продление само каждые 30 дней, отмена — в настройках Telegram' },
      { n: '2 571 токен', t: '30% каждого платежа возвращается на баланс бота — на генерации' },
      { n: 'Все курсы', t: 'открыты с клубом: 27 коротких уроков с живым виджетом в каждом' },
    ],
    whatKicker: 'Что внутри',
    whatTitle: 'Что клуб открывает',
    whatSub: 'Один платёж — и digital twin, и все живые агенты, и курсы. Ничего не нужно покупать по отдельности.',
    inside: [
      { t: 'Digital twin в Telegram', b: 'Отвечает в личке и группах от вашего имени, помнит ветку и не забывает клиента.' },
      { t: 'Рилсы, фото и голос', b: 'Делает рилсы, изображения и озвучку в вашем стиле — не сток, а ваше.' },
      { t: 'Контент-план и блог', b: 'Ведёт контент-план и публикует по расписанию, пишет блог и читает аналитику, чтобы следующий пост был лучше.' },
      { t: 'Все курсы t27.ai', b: 'Четвёртый и все следующие курсы открываются с клубом: 27 коротких уроков, в каждом живой виджет.' },
    ],
    agentsKicker: 'Все агенты · одна цена',
    agentsTitle: 'Все агенты входят в клуб',
    agentsSub: 'Одна подписка за 10 000 ⭐ в месяц открывает всех агентов. Каждый работает в своём профиле.',
    allAgents: [
      { name: 'Manager', b: 'Отвечает клиентам вашим тоном и ведёт заявки в CRM.' },
      { name: 'Blogger', b: 'Рилсы с вашим лицом и голосом, контент-план и посты.' },
      { name: 'Developer', b: 'Навыки и инструменты под ваши задачи.' },
    ],
    howKicker: 'Как начать',
    howTitle: 'Три шага до работающих агентов',
    steps: [
      { t: 'Выберите оплату', b: 'Звёздами Telegram в боте или картой в рублях на странице курса. Одна подписка открывает всех агентов на месяц.' },
      { t: 'Проверьте SOUL.md', b: 'Черновик собирается из вашего профиля и канала заранее — вы его читаете и проверяете.' },
      { t: 'Агенты начинают работу', b: 'Сообщение человеку уходит только после вашего подтверждения. Каждый живой агент показывает, чем доказана работа.' },
    ],
    proofKicker: 'Пруфы',
    proofTitle: 'Реальные экраны продукта',
    proofSub: 'Снято на живых страницах t27.ai и app.t27.ai 1 января 2027. Без макетов и рисунков.',
    ctaTitle: 'Открыть клуб в Telegram',
    ctaBody: 'Команда /foundry в @t27ai_bot покажет цену и что внутри. Владельцам ботов платформы и хранителям клуб открыт без оплаты, те же 2 571 токен начисляются каждые 30 дней.',
    ctaBtn: 'Вступить в клуб',
    cardBtn: 'Оплатить картой на странице курса',
    note: 'Подписка Telegram Stars — 10 000 ⭐ за 30 дней. Продление автоматическое, отмена в настройках Telegram. Картой — в рублях на странице курса.',
  },
  en: {
    eyebrow: 'T27 CLUB · ALL AGENTS',
    h1a: 'The club — ',
    h1b: 'your digital twin',
    lede: 'Not a chatbot in one window. An agent that speaks in your voice, keeps your feed alive and knows what you sell. One 10 000 ⭐ a month subscription opens all agents and every t27.ai course.',
    cta: 'Join for 10 000 ⭐',
    ctaAlt: 'Courses and card payment',
    stats: [
      { n: '10 000 ⭐', t: 'a month for all agents — one Telegram Stars subscription' },
      { n: '30 days', t: 'renews by itself every 30 days, cancel in Telegram settings' },
      { n: '2 571 tokens', t: '30% of every payment returns to your bot balance — to spend on generations' },
      { n: 'Every course', t: 'the club opens them all: 27 short lessons, each with a live widget' },
    ],
    whatKicker: 'What is inside',
    whatTitle: 'What the club opens',
    whatSub: 'One payment — the digital twin, every live agent and all courses. Nothing has to be bought separately.',
    inside: [
      { t: 'A digital twin in Telegram', b: 'Answers in DMs and groups on your behalf, remembers the thread and never forgets a client.' },
      { t: 'Reels, images and voice', b: 'Makes reels, images and voice-overs in your style — not stock, yours.' },
      { t: 'Content plan and blog', b: 'Keeps a content plan and publishes on schedule, writes your blog and reads the analytics so the next post is better.' },
      { t: 'Every t27.ai course', b: 'The fourth and every course after it open with the club: 27 short lessons, each with a live widget.' },
    ],
    agentsKicker: 'All agents · one price',
    agentsTitle: 'Every agent is in the club',
    agentsSub: 'One 10 000 ⭐ a month subscription opens all agents. Each one works in its own profile.',
    allAgents: [
      { name: 'Manager', b: 'Answers clients in your tone and keeps the leads in the CRM.' },
      { name: 'Blogger', b: 'Reels with your face and voice, a content plan and posts.' },
      { name: 'Developer', b: 'Skills and tools for your own tasks.' },
    ],
    howKicker: 'How to start',
    howTitle: 'Three steps to working agents',
    steps: [
      { t: 'Choose how to pay', b: 'Stars in Telegram in the bot, or roubles by card on the course page. One subscription opens all agents for a month.' },
      { t: 'Check your SOUL.md', b: 'The draft is written ahead from your profile and channel — you read it and check it.' },
      { t: 'The agents start working', b: 'A message to a person leaves only after you confirm it. Each live agent shows what proves its work.' },
    ],
    proofKicker: 'Proofs',
    proofTitle: 'Real product screens',
    proofSub: 'Captured on live t27.ai and app.t27.ai pages on 1 January 2027. No mockups, no drawings.',
    ctaTitle: 'Open the club in Telegram',
    ctaBody: 'The /foundry command in @t27ai_bot shows the price and what is inside. Platform bot owners and keepers get the club free, with the same 2 571 tokens every 30 days.',
    ctaBtn: 'Join the club',
    cardBtn: 'Pay by card on the course page',
    note: 'Telegram Stars subscription — 10 000 ⭐ for 30 days. Renews by itself, cancel in Telegram settings. Card payment in roubles on the course page.',
  },
  he: {
    eyebrow: 'T27 CLUB · כל הסוכנים',
    h1a: 'המועדון — ',
    h1b: 'התאום הדיגיטלי שלך',
    lede: 'לא צ׳אטבוט בחלון אחד. סוכן שמדבר בקול שלך, מחזיק את הפיד שלך חי ויודע מה אתה מוכר. מנוי אחד ב-10 000 ⭐ לחודש פותח את כל הסוכנים ואת כל קורסי t27.ai.',
    cta: 'להצטרף ב-10 000 ⭐',
    ctaAlt: 'קורסים ותשלום בכרטיס',
    stats: [
      { n: '10 000 ⭐', t: 'לחודש עבור כל הסוכנים — מנוי Telegram Stars אחד' },
      { n: '30 ימים', t: 'מתחדש אוטומטית כל 30 ימים, ביטול בהגדרות טלגרם' },
      { n: '2 571 טוקנים', t: '30% מכל תשלום חוזרים ליתרה בבוט — לשימוש בג׳נרציות' },
      { n: 'כל הקורסים', t: 'המועדון פותח את כולם: 27 שיעורים קצרים, בכל אחד ווידג׳ט חי' },
    ],
    whatKicker: 'מה בפנים',
    whatTitle: 'מה המועדון פותח',
    whatSub: 'תשלום אחד — התאום הדיגיטלי, כל הסוכנים החיים וכל הקורסים. אין צורך לקנות בנפרד.',
    inside: [
      { t: 'תאום דיגיטלי בטלגרם', b: 'עונה בפרטי ובקבוצות בשמך, זוכר את השיחה ולא שוכח לקוח.' },
      { t: 'רילס, תמונות וקול', b: 'יוצר רילס, תמונות וקריינות בסטייל שלך — לא סטוק, אלא שלך.' },
      { t: 'תוכנית תוכן ובלוג', b: 'מנהל תוכנית תוכן ומפרסם בזמן, כותב בלוג וקורא אנליטיקה כדי שהפוסט הבא יהיה טוב יותר.' },
      { t: 'כל קורסי t27.ai', b: 'הקורס הרביעי וכל הקורסים שאחריו נפתחים עם המועדון: 27 שיעורים קצרים, בכל אחד ווידג׳ט חי.' },
    ],
    agentsKicker: 'כל הסוכנים · מחיר אחד',
    agentsTitle: 'כל הסוכנים בתוך המועדון',
    agentsSub: 'מנוי אחד ב-10 000 ⭐ לחודש פותח את כל הסוכנים. כל אחד עובד בפרופיל שלו.',
    allAgents: [
      { name: 'Manager', b: 'עונה ללקוחות בטון שלך ושומר את הלידים ב-CRM.' },
      { name: 'Blogger', b: 'רילס עם הפנים והקול שלך, תוכנית תוכן ופוסטים.' },
      { name: 'Developer', b: 'כישורים וכלים למשימות שלך.' },
    ],
    howKicker: 'איך מתחילים',
    howTitle: 'שלושה צעדים לסוכנים שעובדים',
    steps: [
      { t: 'בוחרים איך לשלם', b: 'כוכבים בטלגרם בבוט, או כרטיס ברובלים בעמוד הקורס. מנוי אחד פותח את כל הסוכנים לחודש.' },
      { t: 'בודקים את SOUL.md', b: 'הטיוטה נכתבת מראש מהפרופיל והערוץ שלך — אתה קורא ובודק.' },
      { t: 'הסוכנים מתחילים לעבוד', b: 'הודעה לאדם יוצאת רק אחרי אישור שלך. כל סוכן חי מראה מה מוכיח את העבודה.' },
    ],
    proofKicker: 'הוכחות',
    proofTitle: 'מסכים אמיתיים של המוצר',
    proofSub: 'צולם בעמודים החיים של t27.ai ו-app.t27.ai ב-1 בינואר 2027. בלי מוקאפים ובלי ציורים.',
    ctaTitle: 'לפתוח את המועדון בטלגרם',
    ctaBody: 'הפקודה /foundry ב-@t27ai_bot מציגה את המחיר ומה בפנים. לבעלי בוטים בפלטפורמה ולשומרים המועדון פתוח בחינם, ואותם 2 571 טוקנים נזקפים כל 30 ימים.',
    ctaBtn: 'להצטרף למועדון',
    cardBtn: 'לשלם בכרטיס בעמוד הקורס',
    note: 'מנוי Telegram Stars — 10 000 ⭐ ל-30 ימים. מתחדש אוטומטית, ביטול בהגדרות טלגרם. תשלום בכרטיס ברובלים בעמוד הקורס.',
  },
} as const

export default function Foundry() {
  const { lang } = useI18n()
  const ru = lang === 'ru'
  const he = lang === 'he'
  const c = he ? COPY.he : ru ? COPY.ru : COPY.en
  const arrow = he ? '←' : '→'
  usePageMeta(
    he ? 'מועדון T27 — התאום הדיגיטלי שלך וכל הסוכנים' : ru ? 'Клуб T27 — цифровой двойник и все агенты' : 'T27 Club — your digital twin and all agents',
    c.lede
  )
  useEffect(() => {
    ensureLessonMetalCss()
    ensureAgentKitCss()
  }, [])

  return (
    <div
      className="foundry-kit"
      style={{
        ['--fk-conic' as string]: MFX_CONIC,
        ['--fk-beam' as string]: `${KIT_METAL.beamDurationS}s`,
      }}
    >
      <QuantumBackground />
      <Navigation />
      <main className="fk-main">
        <section className="fk-hero">
          <div className="fk-wrap">
            <motion.div
              className="fk-hero-inner"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="fk-eyebrow"><span className="fk-dot" aria-hidden="true" />{c.eyebrow}</div>
              <h1 className="fk-h1">{c.h1a}<span className="fk-h1-accent">{c.h1b}</span></h1>
              <p className="fk-lede">{c.lede}</p>
              <div className="fk-actions">
                <a className="fk-metal-btn kit-mfx" href={CLUB.telegram} target="_blank" rel="noopener noreferrer">
                  {c.cta} {arrow}
                </a>
                <a className="fk-ghost-btn" href="#/courses">{c.ctaAlt}</a>
              </div>
              <div className="fk-badges">
                <AgPill active>{he ? '10 000 ⭐ / חודש' : clubPrice(ru)}</AgPill>
                <AgPill>{he ? '≈ $160 / חודש' : clubPriceUsd(ru)}</AgPill>
                <AgPill>{he ? '2 571 טוקנים במתנה' : ru ? '2 571 токен в подарок' : '2 571 tokens back'}</AgPill>
              </div>
            </motion.div>
          </div>
        </section>

        <section className="fk-section" aria-label={he ? 'מספרי המועדון' : ru ? 'Цифры клуба' : 'Club numbers'}>
          <div className="fk-wrap">
            <div className="fk-stats">
              {c.stats.map(s => (
                <div className="fk-stat" key={s.n}>
                  <strong>{s.n}</strong>
                  <span>{s.t}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="fk-section" aria-labelledby="foundry-what">
          <div className="fk-wrap">
            <div className="fk-kicker">{c.whatKicker}</div>
            <h2 className="fk-h2" id="foundry-what">{c.whatTitle}</h2>
            <p className="fk-sub">{c.whatSub}</p>
            <div className="fk-grid">
              {c.inside.map((x, i) => (
                <article className="fk-card" key={x.t}>
                  <div className="fk-card-num">{String(i + 1).padStart(2, '0')}</div>
                  <h3>{x.t}</h3>
                  <p>{x.b}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="fk-section" aria-labelledby="foundry-all-agents">
          <div className="fk-wrap">
            <div className="fk-kicker">{c.agentsKicker}</div>
            <h2 className="fk-h2" id="foundry-all-agents">{c.agentsTitle}</h2>
            <p className="fk-sub">{c.agentsSub}</p>
            <div className="fk-grid">
              {c.allAgents.map(a => (
                <article className="fk-card" key={a.name}>
                  <h3>{a.name}</h3>
                  <p>{a.b}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="fk-section" aria-labelledby="foundry-how">
          <div className="fk-wrap">
            <div className="fk-kicker">{c.howKicker}</div>
            <h2 className="fk-h2" id="foundry-how">{c.howTitle}</h2>
            <div className="fk-steps">
              {c.steps.map((s, i) => (
                <div className="fk-step" key={s.t}>
                  <b>{String(i + 1).padStart(2, '0')}</b>
                  <h3>{s.t}</h3>
                  <p>{s.b}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <AgentShowcase lang={lang} />

        <section className="fk-section" aria-labelledby="foundry-proofs">
          <div className="fk-wrap">
            <div className="fk-kicker">{c.proofKicker}</div>
            <h2 className="fk-h2" id="foundry-proofs">{c.proofTitle}</h2>
            <p className="fk-sub">{c.proofSub}</p>
            <div className="fk-proofs">
              {PROOFS.map(p => (
                <figure className="fk-proof" key={p.img}>
                  <img src={`${import.meta.env.BASE_URL}${p.img}`} alt={he ? p.title.he : ru ? p.title.ru : p.title.en} loading="lazy" />
                  <figcaption>
                    <span className="fk-proof-kicker">{he ? 'הוכחה' : ru ? 'Пруф' : 'Proof'}</span>
                    <strong>{he ? p.title.he : ru ? p.title.ru : p.title.en}</strong>
                    {he ? p.body.he : ru ? p.body.ru : p.body.en}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section className="fk-section">
          <div className="fk-wrap">
            <div className="fk-cta-band">
              <div>
                <h2>{c.ctaTitle}</h2>
                <p>{c.ctaBody}</p>
              </div>
              <div className="fk-btn-row">
                <a className="fk-metal-btn kit-mfx" href={CLUB.telegram} target="_blank" rel="noopener noreferrer">
                  {c.ctaBtn} {arrow}
                </a>
                <a className="fk-ghost-btn" href="#/courses">{c.cardBtn}</a>
              </div>
            </div>
            <p className="fk-note">{c.note}</p>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
