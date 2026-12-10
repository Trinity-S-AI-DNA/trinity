---
name: t27os-ui-kit
description: >-
  T27OS UI Kit rebuild (epic #14158): reuse-first (experience, .t27, T27F VF,
  existing WASM, t27-ecsm-core) before inventing. Only .t27 for logic
  (T27B → .o → kit). Star-dust B&W. Use for ui_kit / vf_* / T27OS / M0 work.
  Owner 2026-12-10.
---

# T27OS UI Kit — rebuild + star dust + ECSM + Only t27

## Load when

- Touching UI Kit / visual factory: `ui_kit.t27`, `vf_theme.t27`, `vf_tokens.t27`, `vf_storybook.t27`, `vf_card.t27`, T27OS story hosts
- Filing or implementing M0+ issues under epic **#14158** (`T27OS_UI_KIT_REBUILD_V1`)
- Adding view / route / panel / storybook state for Kit screens
- Choosing colours or chrome for T27OS or Kit stories
- Tempted to invent a new renderer, kit, WASM, or state dialect

## Reuse-first (owner 2026-12-10) — research before invent

**Do this before writing anything new.** Recommend reuse in the reply / issue; invent only with a named gap.

1. **Experience** — `.trinity/experience/`, epic #14158 / #13251 threads, `runs/m0*` screenshots and T27L records
2. **`.t27` already in tree** — `specs/t27f/ui_kit.t27`, `vf_*`, `visual_factory_contract.t27`, `theme_contract.t27`, T27OS `vf_*_main.t27`
3. **T27F visual factory** — graph → meaning → layout → theme → render → diff (epic #13251); extend, do not fork
4. **Existing WASM stack** — site `public/t27f/` (`t27f.wasm`), vendored `t27_compiler.wasm`, dust/widget bundles; **no second browser compiler / parallel VF WASM**
5. **ECSM** — [t27-ecsm-core](https://github.com/Trinity-S-AI-DNA/t27-ecsm-core) + `hud_app.ecsm.t27` / `ecsmHudApp.ts`

A parallel kit, a new WASM pipeline, or host rules that duplicate `.t27` are antipatterns.

## Non-negotiables

0. **Only `.t27` for logic (owner 2026-12-10).** Contracts, components, tokens, theme, layout rules, and ECSM state for the M0 UI Kit rebuild live in `.t27` specs and reach native only as **T27B → `.o` → kit**. Hand logic outside specs (TS/JS/Zig/C rules, parallel kits, ad-hoc state) is an **antipattern**. Thin host glue may call generated/`decide` surfaces; it must not invent the rules. Same spirit as AGENTS.md "Only t27" / own-language-first.
1. **State = ECSM** from [t27-ecsm-core](https://github.com/Trinity-S-AI-DNA/t27-ecsm-core). Fail-closed `decide` in `.t27` (site: `hud_app.ecsm.t27`). No ad-hoc flags or `setState` trees for shell/view transitions.
2. **HUD layout stays frozen** — skill `hud-shell-frozen`. ECSM owns state; landing rails are not the state machine.
3. **Visual = звёздная пыль only** — black cosmos + cool gray dust + minimal B&W controls; kit buttons metal (`#f8f8f8` on black). No Material blue, yellow, purple gradients, or colorful chrome. Colours live in `vf_theme.t27` / `theme_contract.t27`, not in host CSS as a second SSOT.
4. **No hand-written pixel layout** in T27OS / Kit screens — graphs from `ui_kit` → VfGraph → layout/theme/render.
5. **No issue closes without a screenshot** + visual regression (`vf_diff` / `vf_regress`).
6. **BUDGET_FIRST** — free models for impl; wait on rate limit; no silent paid fallback.

## Pointers

| Piece | Where |
|-------|--------|
| Epic | [Trinity-S-AI-DNA/t27#14158](https://github.com/Trinity-S-AI-DNA/t27/issues/14158) |
| Graph-first VF | [t27#13251](https://github.com/Trinity-S-AI-DNA/t27/issues/13251) |
| ECSM core | [t27-ecsm-core](https://github.com/Trinity-S-AI-DNA/t27-ecsm-core) |
| Site ECSM | `apps/website/specs/site/hud_app.ecsm.t27`, `apps/website/src/lib/ecsmHudApp.ts` |
| ECSM map | `apps/website/specs/ecsm/README.md` |
| Kit / theme (t27) | `specs/t27f/ui_kit.t27`, `ui_kit_catalog.t27`, `vf_theme.t27`, `vf_mood.t27`, `theme_contract.t27` |
| Binding index | `specs/t27f/ui_kit_rebuild.t27` + `design_system_law.t27` — every component path + story URL |
| Kit host (Vite) | `http://127.0.0.1:5173/#/uikit` — HashRouter (`UIKit.tsx`); metal: `?story=hud-buttons` |
| Dust ↔ Kit contract | `dust_ui_kit.t27` → `public/widgets/dust/dust-ui-kit.contract.js` (`KIT_LAW_*`, `KIT_FN_*`) |
| Chat chrome law | `apps/website/specs/chat/course-chat.t27` + skill `course-chat` (face/send frozen) |
| T27F WASM (site) | `apps/website/public/t27f/` (`t27f.wasm`), vendored `t27_compiler.wasm` |
| Experience | `.trinity/experience/`, `runs/m0*` |
| Dust lessons (separate) | skill `dust-theme-factory` — lesson particles; Kit screens still star-dust B&W |
| HUD layout freeze | skill `hud-shell-frozen` |
| Minimal boot | `scripts/boot-shell.ts` + `#boot` logo-only; prose in `.boot-sr` only |
| ONE design system | T27OS + website + lesson consume same Kit; no second accent language (no `#00FF88`) |

## Stack

```text
T27B → UI Kit → VfGraph → T27F → T27OS screens → screenshot → vf_diff → T27L → issue closed
```

M0 components (tokens, theme, button, card, badge, text, container, screenshot pipeline, VR, storybook) each get story + screenshot under `runs/m0_v1/`. Do not start glass_window / queen_dash migration until M1/M3.

## Website wiring

New app modes extend `hud_app.ecsm.t27` (+ `ecsmHudApp.ts`). UI Kit / T27OS panel state follows the same grammar — consume t27-ecsm-core; do not fork a second state dialect on the site.
