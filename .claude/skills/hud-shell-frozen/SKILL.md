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

## Load this skill when

- Touching `apps/website/specs/site/landing_ru.t27`
- Touching `apps/website/public/{ru,en}/index.html` HUD markup/CSS
- Changing `CSS_FRAME`, `CSS_PHONE`, `CSS_ITEM`, `:target` panel pins, `.x` / `.zr` / `.rail` / `.side` / `.hudmeta` / `.chat-float`
- Any request that sounds like "simplify mobile", "hide courses", "new HUD", "move the left menu", "delete the right menu", "header only"

## Non-negotiables (verbatim owner law)

- **NEVER truncate** the HUD course list / Y-rail / Z-rail / top nav items — if main has N courses, keep N
- **NEVER restructure** the left course rail or the bottom Z rail without explicit owner order
- **NEVER remove or hide** courses to simplify or for mobile by deleting entries — mobile = CSS overflow/scroll, not fewer courses
- **Owner 2026-12-09 (addition, not a replacement):** the header main menu is the square rail `.top .rail` (Courses through Map). The right square column `<nav class="side">` stays (GitHub / Telegram / X / spec / counters / EN). `.hudmeta` **adds** those same links in the header. Deleting `.side` because the links also sit in the header is the bug the owner rejected (add to the menu, do not remake it).
- **NEVER** shrink `.top .rail` (`flex:1 1 auto; min-width:0`) so `.hudmeta` eats the main menu.
- **Chat** is the floating face `.chat-float` (`@keyframes avDrift`), Telegram-style. It is not a tile inside `.side` and not the only home of the menu. Click toggles `#chatbox`. The open panel is `.chat` at `grid-area:2/3/3/4`. **NEVER** `grid-area:2/1`. **NEVER** a circle that covers Ask/Send while the panel is open.
- New features = **separate components**, not landing HTML surgery
- **Menu / app state** = ECSM (`specs/site/hud_app.ecsm.t27` + `src/lib/ecsmHudApp.ts`); method from [t27-ecsm-core](https://github.com/Trinity-S-AI-DNA/t27-ecsm-core) — never encode navigation law as HUD grid CSS
- XYZ chip + chat host wiring (`#chatbox`) are sacred
- Before editing `landing_ru.t27` / public ru|en index HUD markup: diff course-count vs main; refuse if count drops

## HUD shell (menus stay, header adds, chat floats)

Do not truncate the course list. Do not delete the right square menu to "move" it into the header.

| Side | Place | Must keep |
|------|--------|-----------|
| Top | Y `.rail` | **Main menu.** All square tabs (Courses … Map). Do not shrink this rail away. |
| Top extra | `.hudmeta` | Compact **copies** of the right-menu links. An addition. Not a replacement. |
| Left | X `.x` / `#s-lessons` | **All `N_LESSONS` courses** (`#v-t27-basics` … 12th), `grid-area:2/1/3/2`. **Do not truncate.** |
| Right | `.side` | Square link menu, `grid-area:2/4/3/5`. GitHub, Telegram, X, spec, counters, EN. **Do not delete.** |
| Chat face | `.chat-float` | Fixed circle, `avDrift` while closed, clear of the right menu. Not a `.side` tile. Hidden while the panel is open so Ask/Send stay clickable. |
| Chat panel | `.chat` | `#chatbox` drawer at `grid-area:2/3/3/4` beside the panel. **NEVER** `grid-area:2/1`. |
| Bottom | Z `.zr` | Full lesson rail for the open course |
| Center | `.panel` | Widget host `2/2/3/3` |

`prefers-reduced-motion` sets `animation:none` on the float and the open panel. Do not wrap the face in `.side` chrome.

Chat host: black glass + `chat.src` + avatar close. Embed skips `CHAT_CSS_SHEET` so a 360px frame does not arm the mobile FAB.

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

## After any landing_ru change

1. Keep `N_LESSONS` course `#v-*` links in the X strip (today **12**, same as `origin/main`).
2. Sync `public/{ru,en}/index.html` **and** preview `dist/{ru,en}/index.html` if a local server serves `dist`.
3. Screenshot desktop + phone: left course rail present; course 12 reachable (scroll OK; hide Not OK).
