---
name: hud-shell-frozen
description: >-
  Protects the t27.ai RU/EN landing HUD shell from truncation and redesign.
  Use when editing landing_ru.t27, public/ru|en/index.html HUD CSS/HTML,
  CSS_FRAME, CSS_PHONE, course rails, Y/X/Z menus, chat host drawer, or
  when an agent proposes fewer courses, a new mobile HUD, or Spec CSS in
  the landing host. Owner 2026-12-09.
---

# HUD shell FROZEN — never truncate, never restructure

Owner (2026-12-09): agents kept **cutting** the left course menu and **moving** HUD rails. Stop forever.

Companion Cursor rule (always on): `.cursor/rules/hud-shell-frozen.mdc`.

## Owner order 2026-12-26: the left column and the bottom row are off the screen

This replaces every line below that asks to SHOW the X column (`.x`, `#s-lessons`) or the Z row (`.zr`).

- The header menu is the one way in. Hover (or a tap on a phone) over a `.top .rail` tab drops row 2, the section's
  items; over an item, row 3, its lessons or parts. `CSS_MENU` and `MENU_SCRIPT` in `landing_ru.t27`.
- `CSS_BARE` hides `.x` and `.zr` and gives `.panel` the whole centre, `2/1/4/3`. Do not bring the rails back.
- Their markup STAYS in the page. The menu copies it, so all 12 courses, all lessons and the course count check below
  still hold. Never delete an entry.
- The header has no ground (`CSS_GLASS`): the page behind it shows, a lit tile is only its metal ring (`--lit`), the rows
  of the menu are glass. One star field, `body::after`, lies over every view. No numbers on any tile. No mix-blend-mode here:
  it doubled the letters.
- No stubs. A view opens the real page: the app's screens are app.t27.ai, the specs are the explorer of the whole corpus.
  The articles and the results are lessons from `specs/site/read_deck.t27` (`scripts/read-deck-from-spec.mjs`); a new
  article needs a topic and a drawing there.
- The site is one scroll (`NAV_SCRIPT`): the end of a page hands the next push of wheel, finger or key to the next
  lesson or view. Never call preventDefault on wheel or touch in a page of the panel.
- Every lesson and its spec has a permanent page, `/learn/ID/` and `/learn/ID/spec/` (`/ru/` for Russian), written by
  `scripts/course-pages.mjs`; the share button copies it. Never rename a lesson id.

## Load this skill when

- Touching `apps/website/specs/site/landing_ru.t27`
- Touching `apps/website/public/{ru,en}/index.html` HUD markup/CSS
- Changing `CSS_FRAME`, `CSS_PHONE`, `CSS_ITEM`, `:target` panel pins, `.x` / `.zr` / `.rail` / `.side` / `.hudmeta` / `.chat-float`
- Any request that sounds like "simplify mobile", "hide courses", "new HUD", "move the left menu", "delete the right menu", "header only"

## Non-negotiables (verbatim owner law)

- **NEVER truncate** the HUD course list / Y-rail / Z-rail / top nav items — if main has N courses, keep N
- **NEVER restructure** the left course rail or the bottom Z rail without explicit owner order
- **NEVER remove or hide** courses to simplify or for mobile by deleting entries — mobile = CSS overflow/scroll, not fewer courses
- **Owner 2026-12-09 (correction):** the header main menu is the square rail `.top .rail` (Courses through Map). GitHub, Telegram, X, the spec link, the counters and EN **live in the header** (`.hudmeta`). That is their home. Do **not** restore `<nav class="side">`. Commit `83efe4fe8` put the column back and duplicated the chips; that restore was wrong.
- **NEVER** shrink `.top .rail` (`flex:1 1 auto; min-width:0`) so `.hudmeta` eats the main menu.
- **Chat** is the floating face `.chat-float` (`@keyframes avDrift`), Telegram-style. It is not a right-rail tile. Click toggles `#chatbox`. The open panel is a compact fixed glass card (`.chat`, about 340×520, alpha 0.46) over the lesson so the lesson stays visible under it. **Inset `right:16px` (not flush 0), `border-radius:16px` on every corner.** **NEVER** a full-stage column. **NEVER** `grid-area:2/1`. **NEVER** a ЗАКРЫТЬ pill. **NEVER** a circle that covers Ask/Send while the panel is open. Close: embed avatar, Escape, or a click on the HUD outside the card. Composer law (oval, white send, black petal mark) is skill `course-chat` — do not restyle it here.
- **Chat face file** stays the approved `ghashtag-avatar.jpg` (`CHAT_AVATAR` in `specs/chat/course-chat.t27`, landing `CHAT_AVATAR` = `/ghashtag-avatar.jpg`). Already approved. Do not replace, recrop, or re-download the file. Lipsync animates that still. Super-admin human is Telegram 144022504 (@t27_dev). Bot @t27ai_bot is 8527452024 (the triangle mark, not the face). Voice: `specs/automation/owner_voice_reel.t27` (his sample, not a generic TTS voice). Desk float calc(75px * 1.3), phone calc(62px * 1.3). Ring travels only while lipsync audio plays, then fades. No visible chat word on the float.
- New features = **separate components**, not landing HTML surgery
- **Menu / app state** = ECSM (`specs/site/hud_app.ecsm.t27` + `src/lib/ecsmHudApp.ts`); method from [t27-ecsm-core](https://github.com/Trinity-S-AI-DNA/t27-ecsm-core) — never encode navigation law as HUD grid CSS
- XYZ chip + chat host wiring (`#chatbox`) are sacred
- Before editing `landing_ru.t27` / public ru|en index HUD markup: diff course-count vs main; refuse if count drops

## HUD shell (header holds the old right rail, chat floats)

Do not truncate the course list. Do not put the social and stats tiles back on the right.

| Side | Place | Must keep |
|------|--------|-----------|
| Top | Y `.rail` | **Main menu.** All square tabs (Courses … Map). Do not shrink this rail away. |
| Header | `.hudmeta` | **Home** of GitHub, Telegram, X, spec, counters, EN. Visible. Not a copy of a right column. |
| Left | X `.x` / `#s-lessons` | **All `N_LESSONS` courses** (`#v-t27-basics` … 12th), `grid-area:2/1/3/2`. **Do not truncate.** |
| Right | (none) | No `<nav class="side">` and no right tile column. Do not restore it. |
| Chat face | `.chat-float` | Fixed circle, `avDrift` while closed, at the right edge above Z. Not a rail tile. Hidden while the card is open so Ask/Send stay clickable. |
| Chat panel | `.chat` | Compact fixed glass card over the lesson (not a full column). **NEVER** `grid-area:2/1`. No ЗАКРЫТЬ pill. |
| Bottom | Z `.zr` | Full lesson rail for the open course |
| Center | `.panel` | Widget host `2/2/3/3` |

`prefers-reduced-motion` sets `animation:none` on the float and the open panel. Do not wrap the face in a right column.

Chat host: matte glass card (`--chat-glass-bg` alpha 0.46, no backdrop-filter) + `chat.src` + avatar close. Embed skips `CHAT_CSS_SHEET` so the card does not arm the mobile FAB.

## Pre-edit gate (mandatory)

```bash
# Course count on origin/main vs working tree — must not drop
python3 - <<'PY'
import re, subprocess
from pathlib import Path

def courses(html: str):
    m = re.search(r'<section[^>]*(?:class="x"|id="s-lessons")[^>]*>(.*?)</section>', html, re.S)
    if not m:
        return []
    return [h for h in re.findall(r'href="(#v-[^"]+)"', m.group(1)) if h != '#v-courses']

main = subprocess.check_output(
    ['git', 'show', 'origin/main:apps/website/public/ru/index.html'], text=True
)
wt = Path('apps/website/public/ru/index.html').read_text()
cm, cw = courses(main), courses(wt)
print('main', len(cm), 'worktree', len(cw))
if len(cw) < len(cm):
    raise SystemExit('REFUSE: course count dropped — restore full X rail from main')
if cm != cw and set(cw) < set(cm):
    raise SystemExit('REFUSE: course hrefs missing vs main — ' + str(sorted(set(cm)-set(cw))))
print('OK course rail')
PY
```

Also refuse if the diff adds `.x,#s-lessons{display:none` or phone media that hides `.x`.

## Allowed

- Matte black glass vars, `chat.src`, `CHAT_HOST_SCRIPT` (no rail moves)
- Features in **separate** specs/components (e.g. `specs/theme/lesson_shell.t27`)
- Overflow/scroll CSS that keeps **all** course entries in the DOM

## Forbidden patterns (seen in the wild)

- `@media (max-width:719px){ .x,#s-lessons{display:none!important} }` — **deletes** the course level on phone
- Dropping courses from `LESSON_TITLES` / emit loops "for space"
- Rewriting `CSS_FRAME` into a one-column invent-a-HUD
- Putting Spec/Lesson chrome into `landing_ru.t27` host CSS
- Restoring `<nav class="side">` or a right tile column for GitHub / Telegram / X / spec / counters / EN — those live in `.hudmeta`

## After any landing_ru change

1. Keep `N_LESSONS` course `#v-*` links in the X strip (today **12**, same as `origin/main`).
2. Sync `public/{ru,en}/index.html` **and** preview `dist/{ru,en}/index.html` if a local server serves `dist`.
3. Screenshot desktop + phone: left course rail present; course 12 reachable (scroll OK; hide Not OK).
