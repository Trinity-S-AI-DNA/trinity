---
name: lesson-shell
description: >-
  Lesson shell: Урок | Spec | Clip. Triptych is the scroll cover (beat 0), not a
  tab. Lesson = interactive dust tutor (drag x / scroll scrub / poke). Logic in
  .t27 first (only-t27); JS is thin host. Chat/HUD frozen.
---

# lesson-shell

## only-t27 (HARD)

Tab/beat **state** = `lesson_shell.ecsm.t27`. Scrub/morph/Spec-hold **knobs** =
`dust_ui_kit.t27` + `dust_scene_transition.t27`. Emit → `dust-ui-kit.contract.js` +
`lesson-shell.css`. `lesson-shell.js` / `ecsmLessonShell.js` **read** contracts —
do not add new scrub thresholds, snap, or Spec morph policy only in JS.

## SSOT

| Law | Path |
|-----|------|
| Shell | `specs/theme/lesson_shell.t27` |
| ECSM tabs/beat | `specs/theme/lesson_shell.ecsm.t27` + `public/widgets/ecsmLessonShell.js` ([t27-ecsm-core](https://github.com/Trinity-S-AI-DNA/t27-ecsm-core)) |
| Deck | `specs/theme/dust_lesson_deck.t27` |
| Interactive | `specs/theme/dust_lesson_interactive.t27` |
| Sigmoid pedagogy | `specs/theme/dust_lesson_sigmoid.t27` |
| Transitions | `specs/theme/dust_scene_transition.t27` |
| UI kit | `specs/theme/dust_ui_kit.t27` → `public/widgets/dust/dust-ui-kit.contract.js` |
| Dust factory | `specs/theme/dust_theme_factory.t27` |
| Emit CSS/contract | `scripts/widget-pages-from-spec.mjs` → `lesson-shell.css` + dust contract |
| Scene | `public/widgets/dust/scene.js` (`sceneFromSlide({x})`, `blendScenes`) |
| Host | `public/widgets/lesson-shell.js` |

## Scroll story (owner 2026-12-10)

- Tabs: **Урок | Спека | Клип** — no separate Триптих tab.
- Beat 0 **cover** = dust cloud → gather into triptych (particlesGL). Everything is dust.
- Never crisp SVG shelf / glass HTML prose as content. Mute DOM `<text>` under dust only.
- Job after style lock: **continuous scroll morph** (same pool). Not new caption systems.
- Scroll down: cover → ask…trap → spec → cta. Same dust pool the whole way.

## Jitter lock (owner 2026-12-10)

- Root: scrub re-keyed morph every `SCRUB_STEPS` q + dual-opacity plate bake → OT re-pair mid-flight → horizontal smear.
- Fix (I16/I17 in `.t27`): **one morph per target beat**, stable key, **single-plate bake**;
  hold homes until `SCRUB_COMMIT_THRESH_CENTI`, then `MORPH_HOME_SNAP_CENTI`. No `scrub:i0-i1:q`.
- Spec tab: **SpecGlass** matte + `SPEC_HOLD_HOMES` (no OT glyph morph over play chrome).

## Kit pieces

DustField · DustScene · CoverTriptych · LessonBeat · SpecGlass · TutorChrome · Pager — see `dust_ui_kit.t27`.

## Interactive learning

- Touch chrome `.ls-tutor`: drag `x`, presets −4/0/2/4 → dust reforms σ + slope.
- Scroll = particle scrub (`_t27MorphScrub` → stable beat morph, I16).
- Live TV SVG stays hidden — dust paints; visible TV = double clipped titles.

## Critical specs index (owner 2026-12-10)

Indexed in `lesson_t27f_bridge.t27` `INDEX_SPECS`: bridge, `lesson_shell(.ecsm)`, `dust_ui_kit`,
`dust_theme_factory`, `dust_scene_transition`, `dust_lesson_*`, `nn-sigmoid`, `theme_contract`, `ui_kit`.
`K_SAMPLING` ≥ 3 (1 freezes scroll). Bust = `DUST_BUNDLE_VER` in `lesson-shell.js` (pgl88+).

## T27F bridge (owner 2026-12-10)

Chrome roles bind through `specs/theme/lesson_t27f_bridge.t27` (epic #14158):
**Button** → `.ls-tab` metal beam B&W (`mfxBeam`, silver only); **Loader** → `.ls-boot` logo-only;
**Text** → dust glyphs + Inter; **Chat** → frozen `course-chat`. Field = dust factory + particlesGL; state = ECSM.
ONE system with T27OS/Kit — no parallel chrome tokens.

## Pager + boot

- **Pager** outside `.ls-deck` (`PAGER_OUTSIDE_SCROLL`) — sibling on `.ls-lesson`; 3px B&W dots.
- **Boot** = logo only on black (tabs/panels hidden) until dust ready — no prose.

## Emit

```
cd apps/website && node scripts/widget-pages-from-spec.mjs --shell-only
node scripts/bundle-dust-factory.mjs
```

CHAT / FACE / HUD frozen — skills `course-chat`, `hud-shell-frozen`.

## State + visual (owner 2026-12-10)

- **Menu / app state** = ECSM ([t27-ecsm-core](https://github.com/Trinity-S-AI-DNA/t27-ecsm-core); `hud_app.ecsm.t27` + `ecsmHudApp.ts`). Not ad-hoc flags. Skill `t27os-ui-kit`.
- **Look** for Kit / T27OS chrome = **звёздная пыль** (black cosmos, B&W, cool gray, metal buttons). Lesson content stays dust particles (`dust-theme-factory`); do not invent a second colorful shell.
- UI Kit rebuild epic: [t27#14158](https://github.com/Trinity-S-AI-DNA/t27/issues/14158).
