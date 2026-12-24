---
name: reuse-first
description: >-
  HARD rule before inventing: search experience, .t27, WASM, closed issues,
  skills — then propose reuse to the owner. Companion to read-the-index-first
  and t27os-ui-kit. Owner 2026-12-10 (dust/lesson WASM complaint).
---

# Reuse-first (HARD)

**Inventing without searching past work is a defect.** Same class as re-deriving
a result already in an index (`read-the-index-first`).

## Before writing anything new

Do this in order. **Recommend reuse in the reply** (owner gets a proposal, not a surprise fork).

1. **`.trinity/experience/`** — episodes, mistakes, prior run notes
2. **Related `.t27`** — `apps/website/specs/theme/*`, `specs/t27f/*`, widget specs, closed epic threads (#14158, #13251, #14267)
3. **WASM / bindings already in tree** — see map below; prefer existing path over a new JS hack
4. **Skills** — `dust-theme-factory`, `lesson-shell`, `t27os-ui-kit`, `only-t27`, this skill
5. **Closed issues / QA briefs** — `apps/website/qa/proofs/*`, issue comments

Only invent when search shows a **named gap**. Name the nearest reused module in the issue / PR / reply.

## WASM + dust / lesson asset map (site)

| Asset | Path | Use |
|-------|------|-----|
| Dust field (particles) | `public/widgets/dust/` + `particlesGL` via `dust.bundle.js` | Lesson morph / scrub — **no second particle engine** |
| Dust law | `specs/theme/dust_theme_factory.t27`, `dust_ui_kit.t27`, `dust_scene_transition.t27` | Knobs → `dust-ui-kit.contract.js` |
| Widget math WASM | `public/widgets/<id>/logic.js` (gen from activation `.t27`) | e.g. nn-sigmoid / nn-relu forward+slope |
| T27F live | `public/t27f/live/t27f.wasm`, `layout.wasm` | UI Kit / VF graph layout |
| Triptych WASM (HOLD) | `SAY_TRIPTYCH_WASM` / TVF `#14267` | Prefer when artifact lands; until then particlesGL cover |
| Bindings lab | `tools/bindings/wasm/`, `crates/trios-wasm` | Compiler / interop — not lesson dust |
| Archive (do not revive ad-hoc) | `archive/trinity-web/wasm/*` | Historical; extend live paths, don't fork |

## Checklist (paste into plan)

- [ ] Searched `.trinity/experience/`
- [ ] Grepped related `.t27` + `public/widgets` + `public/t27f`
- [ ] Named existing WASM / particles / ECSM path to reuse
- [ ] Proposed reuse to owner before inventing
- [ ] Gap named only if reuse cannot cover it

## Antipatterns

- New scroll / morph / dust engine in host JS while `SCROLL_NATIVE_DECK` + particlesGL + `.t27` knobs exist
- Second browser VF / compiler WASM beside `t27f.wasm`
- Ignoring `logic.js` and reimplementing widget math in the page
- Shipping a feature without saying what was reused
