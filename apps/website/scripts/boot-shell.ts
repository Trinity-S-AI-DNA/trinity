// The first screen, written into index.html at build time.
//
// Owner 2026-12-10: visual boot is MINIMAL — matte black cosmos + 27-petal mark
// only. Almost no visible copy (star-dust). Crawler / no-JS readers still get
// an h1 + absolute section links, but those live in .boot-sr (visually hidden).
// React clears #boot on first render. Chat iframe uses html.chat-boot (tiny ring).
//
// One module, two readers: vite.config.ts writes the shell into index.html, and
// qa/boot-shell-contract.mjs holds it to the rules below.

import { COURSES } from '../src/lib/course.generated.ts'
import { MOTTO, SITE_NAME } from '../src/lib/motto.ts'

export const escapeHtml = (s: unknown) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

export const APEX = 'https://t27.ai/'

export const STATIC_PAGES = [
  { path: 'blog/', label: 'Blog: measured results' },
  { path: 'proof/', label: 'Every number here was measured' },
  { path: 'verification/', label: 'RTL verified on an FPGA' },
  { path: 'ip/', label: 'Arithmetic cores' },
  { path: 'gft/', label: 'GF-T, a ternary-native float' },
  { path: 'cases/', label: "Runs on other people's RTL" },
  { path: 'status/', label: 'What has been checked, and when' },
  ...COURSES.map((c) => ({ path: c.share, label: c.say.en.TITLE })),
  { path: 'course/', label: 'Train a neural network on an FPGA' },
  { path: 'resources/', label: 'Papers, datasets and patches' },
  { path: 'about/', label: 'About' },
] as const

export const RU_PAGE = { path: 'ru/', label: MOTTO.ru.headline } as const

/** Visible boot: petal mark only. Crawler words/links stay in .boot-sr. */
export function bootShell(): string {
  const m = MOTTO.en
  const link = (p: { path: string; label: string }) =>
    `<a href="${APEX}${p.path}">${escapeHtml(p.label)}</a>`
  return `<div id="boot">
      <img class="boot-mark" src="favicon.svg" alt="" width="512" height="512" />
      <div class="boot-sr">
        <p class="mark">${escapeHtml(SITE_NAME)}</p>
        <p class="cap">${escapeHtml(m.caption)}</p>
        <h1>${escapeHtml(`${m.headline}: ${m.clause}`)}</h1>
        <nav aria-label="Pages">
          ${STATIC_PAGES.map(link).join('\n          ')}
          <a href="${APEX}${RU_PAGE.path}" hreflang="ru" lang="ru">${escapeHtml(RU_PAGE.label)}</a>
        </nav>
      </div>
    </div><!-- /boot -->`
}
