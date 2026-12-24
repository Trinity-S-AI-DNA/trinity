# ECSM on the t27.ai website

**Core repository (method, grammar, doors, seals):**
[https://github.com/Trinity-S-AI-DNA/t27-ecsm-core](https://github.com/Trinity-S-AI-DNA/t27-ecsm-core)

**Skill:** `.claude/skills/t27os-ui-kit/SKILL.md`  
**Agents entry:** `AGENTS.md` § ECSM core

## What lives here

| Piece | Role |
|-------|------|
| `specs/site/hud_app.ecsm.t27` | Site shell machine: course / lesson / chat transitions (fail-closed `decide`) |
| `src/lib/ecsmHudApp.ts` | Browser host mirroring that `decide` for SPA + HUD embed |
| `specs/theme/lesson_shell.ecsm.t27` | Widget tabs + beat (Урок \| Спека \| Клип) |
| `public/widgets/ecsmLessonShell.js` | Host for lesson-shell; wired from `lesson-shell.js` |

## Law

- **Layout** of the 4-sided HUD stays in `landing_ru.t27` and is **FROZEN** (see `.claude/skills/hud-shell-frozen`). Do not weaken that freeze.
- **Menu and application state** (which course, which lesson, chat open/closed, and M0+ UI Kit / T27OS view·route·panel transitions) go through the **ECSM**, not ad-hoc flags, `setState` trees, or HUD CSS surgery.
- **Lesson widget** tab/beat transitions go through `lesson_shell.ecsm.t27`, not random `dataset` flags.
- New app modes = extend `hud_app.ecsm.t27` (+ host), do not rearrange rails.
- **Visual** = **звёздная пыль** (black cosmos, minimal B&W, cool gray glass) — `dust_ui_kit.t27` / epic [t27#14158](https://github.com/Trinity-S-AI-DNA/t27/issues/14158).

## Upstream

t27-ecsm-core owns `machine` / `state` / `on` / `when` / `do` / `within` / `goto`, KV and media machines, and the compiler door. The website consumes that contract; it does not fork the core.
