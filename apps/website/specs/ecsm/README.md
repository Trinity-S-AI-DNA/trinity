# ECSM on the t27.ai website

**Core repository (method, grammar, doors, seals):**
[https://github.com/Trinity-S-AI-DNA/t27-ecsm-core](https://github.com/Trinity-S-AI-DNA/t27-ecsm-core)

## What lives here

| Piece | Role |
|-------|------|
| `specs/site/hud_app.ecsm.t27` | Site shell machine: course / lesson / chat transitions (fail-closed `decide`) |
| `src/lib/ecsmHudApp.ts` | Browser host mirroring that `decide` for SPA + HUD embed |

## Law

- **Layout** of the 4-sided HUD stays in `landing_ru.t27` and is **FROZEN** (see `.claude/skills/hud-shell-frozen`).
- **Menu and application state** (which course, which lesson, chat open/closed) go through the ECSM, not ad-hoc HUD CSS surgery.
- New app modes = extend `hud_app.ecsm.t27` (+ host), do not rearrange rails.

## Upstream

t27-ecsm-core owns `machine` / `state` / `on` / `when` / `do` / `within` / `goto`, KV and media machines, and the compiler door. The website consumes that contract; it does not fork the core.
