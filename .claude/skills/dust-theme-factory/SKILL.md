---
name: dust-theme-factory
description: >-
  Cosmic dust factory. Lesson = interactive tutor in dust. Unified OT morph
  slide→slide (McCann/Cuturi/Lasseter). Scroll t∈[0,1] + smootherstep +
  sort-pair homes. No yellow accents. No descender crop. Law in .t27 first
  (only-t27) — JS is emit/runtime host, never the source of morph logic.
---

# Dust theme factory

**Medium = particle cloud. Goal = interactive learning with continuous morphs.**

## only-t27 (HARD)

Logic for morph, scrub commit, home snap, Spec hold, returnSpeed lives in **`.t27`**.
JS (`factory.js`, `particlesGL.js`, `scene.js`, `lesson-shell.js`) is a thin host that
reads `dust-ui-kit.contract.js` (emitted from `dust_ui_kit.t27`). **Do not invent knobs
in JS.** Edit the spec → `node scripts/widget-pages-from-spec.mjs --shell-only` →
`node scripts/bundle-dust-factory.mjs`.

## Canon

| Piece | Path |
|-------|------|
| Factory | `specs/theme/dust_theme_factory.t27` |
| UI kit knobs | `specs/theme/dust_ui_kit.t27` → `public/widgets/dust/dust-ui-kit.contract.js` |
| Lesson deck | `specs/theme/dust_lesson_deck.t27` |
| Interactive | `specs/theme/dust_lesson_interactive.t27` |
| Transitions | `specs/theme/dust_scene_transition.t27` (I1–I17) |
| Scene API | `public/widgets/dust/scene.js` |
| Engine | `public/widgets/dust/factory.js` + `particlesGL.js` |

## Unified transition (owner 2026-12-10)

One math every beat — not ad-hoc springs:

1. **McCann 1997** — displacement interpolation of coupled homes
2. **Cuturi 2013 Sinkhorn** — sort-(y,x) pairing as Sinkhorn-0 OT match (I13)
3. **Lasseter 1987 + Perlin smootherstep** — one ease on scroll `t` (I11)

Ideal I15: McCann lerp of coupled homes. **Until home-lerp ships (I16):** scrub morphs
**once per target beat** (stable key), **single-plate bake** — never re-key every
`SCRUB_STEPS` quant with dual-opacity plates (that OT-repaired mid-flight and smeared
glyphs). **I17:** hold source homes until `SCRUB_COMMIT_THRESH_CENTI`, then
`MORPH_HOME_SNAP_CENTI` hard lock. Spec: `SPEC_HOLD_HOMES` (no glyph morph over play).
Flush never remounts.

UI kit decomposition: `specs/theme/dust_ui_kit.t27` (DustField…Pager).

## Also

- I14: bake uses live SVG `viewBox` — never theme crop that slices descenders
- Accents = cool gray silver (no yellow) — **звёздная пыль** lock (owner 2026-12-10): black cosmos + B&W / cool gray only; no Material blue, purple gradients, or colorful chrome on Kit/T27OS surfaces
- Interactive: drag `x` / poke / scroll
- First Triptych paint: `cloudHold` 280 + `gatherMs` 1200 + `returnSpeed` 0.16 (≤1.6s shelf). Preload `tv.svg` + bundle.
- Phone: portrait board 900×1600 (`dust_lesson_layout.t27`); taps ≥48 CSS px.
- **State** for site / T27OS shell = ECSM ([t27-ecsm-core](https://github.com/Trinity-S-AI-DNA/t27-ecsm-core)), not flags — skill `t27os-ui-kit`; epic [t27#14158](https://github.com/Trinity-S-AI-DNA/t27/issues/14158). Dust lessons stay this factory; HUD layout stays `hud-shell-frozen`.


## Glyph bake (readable cover)

Cover titles/subs are **dust** (not HTML dual). Tune in `.t27`, then emit+bundle:

| Knob | Spec | Intent |
|------|------|--------|
| `K_GLYPH_LBL_PX` / `K_GLYPH_SUB_PX` | `dust_theme_factory.t27` | Larger labels + subs |
| `K_GLYPH_SUB_STROKE_E2` | same | Thick subtitle stroke so thin Cyrillic survives sample |
| `K_PARTICLE_SIZE_E4` | same | Smaller grain = sharper edges |
| `K_CANVAS_LONG` | same | Higher bake DPI |
| `K_RETURN_SPEED_E2` | same | Fast home lock (less haze) |
| TV CSS `.lbl`/`.sub` | `public/widgets/<id>/tv.svg` | Bright fill, open tracking, gap under title |

## Reuse-first

Before inventing a second particle/text path: skill `reuse-first` — search experience, `dust_*` specs, `particlesGL`, `logic.js` WASM. Propose reuse.

## Rebuild

```
cd apps/website && node scripts/bundle-dust-factory.mjs
node scripts/widget-pages-from-spec.mjs --shell-only
```
