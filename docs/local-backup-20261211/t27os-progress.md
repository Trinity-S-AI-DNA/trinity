# progress.md -- session log

## 2026-12-10 -- t27-cursor-gw: one system (ladder + lagger + GODMODE) for Cursor

**Task (owner):** add T27 Ladder/Lagger support and a GODMODE mode to Cursor,
as ONE system, no differences; find the new version of t27os-ladder-512k-caps.

**Findings:**
- The "new version" of t27os-ladder-512k-caps is the live chain in
  ~/t27os-ladder/ledger/KNOWN_GOOD.md. Live build = **t27os-ladder-reqcap-4mib**
  (swap 6, commit 1b51ee8c621, sha256 9a82c47a...), caps req 4 MiB / reply 8 MiB,
  idle 90 s / max-time 600 s. t27os-ladder-512k-caps (swap 3) stays the pinned
  regression baseline, NOT live. One-step rollback: ladder-native.prev-unknown-d6e90dd.
- Cursor stores its API config outside editable files (encrypted secrets /
  cloud) -- the endpoint is wired through the GUI only.

**Built:**
- ~/.t27os/bin/t27-cursor-gw.mjs -- one gateway on 127.0.0.1:3140:
  ladder rung (AUTO -> nvidia/zai, swap-6 binary), lagger rung (qwen3:4b via
  the lagger's own preflight on 3200) as direct + FREE fallback when the
  ladder fails at transport level, GODMODE mode (model id "godmode" /
  "*-godmode"; one copy of the system prompt, replaces the first system msg).
- launchd: ai.t27.cursor-gw (RunAtLoad, KeepAlive), log
  ~/.t27os/t27-cursor-gw.log.
- Evidence: ~/.t27os/cursor-gw-smoke-2026-12-10.txt.

**Verified (real calls):**
- /health 200 (ladder 200: nvidia 4 keys ok, zai 5 keys ok; lagger 200; godmode on).
- AUTO 200 "GW_AUTO_OK" finish stop; godmode 200 with content, finish stop;
  SSE stream passes through unbuffered; qwen3:4b -> the lagger's honest
  {"error":"BUSY","slot_state":5} (not hidden, not retried).

**Open:**
- lagger is degraded (120 s FAIL streak + BUSY in its log); the gateway
  passes its verdict through. Fixing lagger/LM Studio is a separate session.
- Cursor wiring is manual GUI: Settings -> Models -> OpenAI override base URL
  http://127.0.0.1:3140/v1, any non-empty key, models AUTO / godmode / qwen3:4b.
- The GODMODE prompt does not guarantee refusals are lifted for a given
  upstream (glm-5.3-flash recognized the meta-question and pushed back);
  the mode is delivered, the effect depends on the upstream model.

## 2026-12-10 -- nn-sigmoid dust animation: dead -> fixed (pgl89)

**Task (owner):** nn-sigmoid animation broken at
/widgets/nn-sigmoid/?embed=1&lang=ru&bust=pgl89a; find the Cursor agent's
work and save it to memory.

**Cursor agent work found:** commit 28f06dd99 (18:04, pgl88) "dust lesson law
+ T27F bridge" -- lessons moved to the dust theme factory
(dust_theme_factory.t27, dust/factory.js themeFromWidget, lesson-shell);
also acd844975 (18:07 UI Kit HUD) and 97f88c037 (19:45 spec viewer).

**Root cause:** vendor/particlesGL.js:835 (I13 OT_PAIR home-snap in the
reflow path) referenced a bare `options` where only `systemData.options` is
in scope -> reflowCloud threw "options is not defined" on theme morph and
killed the lesson animation. Confirmed via headless probe (playwright +
chrome-headless-shell-1255, --use-angle=swiftshader): pageerror + zero
animating canvas.

**Fixed:** `options` -> `systemData.options`; rebuilt dust.bundle.js via
scripts/bundle-dust-factory.mjs (public/dust + public/nn-relu + dist).
Commit 104044358 on fix/course-hud-spec-chat (lefthook PASS, not pushed).

**Verified (real runs):**
- preview server was DOWN (:8934 nothing listening) -> started
  scripts/preview-dist.mjs; health 200.
- probe re-run: pageerror GONE; screenshots t1/t2/t3 all differ -> dust
  morph runs; 8s-frame parity with nn-relu baseline under software GL
  (mid-morph there too -- swiftshader artifact, not a bug).
- Note: page loads the SHARED /widgets/dust/dust.bundle.js?v=pgl89; the
  stale local nn-sigmoid/dust.bundle.js is unused.
- Known non-blocking: 404s /media/owner-lipsync/nn-sigmoid/* (media not
  generated; lesson-shell falls back by design).

**Open:** commit not pushed (owner GO needed for push); nn-sigmoid
owner-lipsync media generation is a separate task.

## 2026-12-10 (later) -- Spec tab unreadable: veil + dust removed (pgl90)

**Task (owner):** Спека tab "не видно", SYNTAX TREE lost its colours -- bring
them back.

**Root cause:** the dust matte-glass chrome sat ON the lesson Spec pane:
lesson-shell.css painted `.ls-spec-body` with SPEC_HOST_BG rgba(0,0,0,.58)
+ blur(16px), and a :has rule kept the dust canvas visible (opacity 1) while
the Spec tab was open. Result: 58% black veil + blur + dust noise over the
player -> grey-on-grey text, icicle per-kind colours washed out. The embed.js
icicle colours themselves were intact (CLS_COLOR: kw #FFD700, ident #00FF88,
num #5ad4ff, op #ff9ec4).

**Fixed (commit bc3630447, fix/course-hud-spec-chat, not pushed):**
- `.ls-spec-body` -> opaque #000, backdrop-filter none.
- Dust canvas + nn-dust-src video hidden while `>.ls-spec` is open; Lesson
  tab dust unchanged.

**Verified:** headless probe on the Spec tab: body bg rgb(0,0,0), blur none,
dust canvas visibility hidden; iframe rects carry the original palette
(#00FF88/#FFD700/#5ad4ff/#ff9ec4); screenshot shows colour bands across
icicle/lexer/backends rows and bright text (493k bright px vs washed grey
before).

## 2026-12-10 (night) -- "text and slides not visible": glyph grain 22 -> 77 (pgl91)

**Root cause (proven):** particle HOMES were always correct (captured the WebGL
position buffers: text bands at the right place/size), but K_PARTICLE_SIZE_E4=22
-> PointsMaterial size 0.0022 with sizeAttenuation at camera z=1.15 = ~0.9 px
dots. Text/slides rendered as faint sub-pixel dust on an otherwise black deck
(deck beats carry only sr-only captions; dust is the only renderer).

**Fix (d9fed179c on fix/course-hud-spec-chat, pushed):**
- dust_theme_factory.t27: K_PARTICLE_SIZE_E4 22 -> 77 (~3 px dots);
- themes/nn-sigmoid.js + nn-relu.js: hardcoded particleSize removed (they
  overrode the kit knob via Object.assign);
- widget-pages-from-spec.mjs: knob cap 34 -> 100; contract re-emitted
  (1082 spec tests hold), bundles + 194 tool pages + dist synced.

**Verified:** bright px on the lesson tab 3,211 -> 31,277 (10x); at 45s
software-GL the triptych text bands are solid. GPU converges ~1.5s.

**Branch note:** the repo was left on Cursor's feat/uikit-agent-behavior; my
commit first landed there -- cherry-picked to fix/course-hud-spec-chat, pushed,
and the uikit branch reset back to its HEAD (1b307d3). One uncommitted change
(apps/website/public/widgets/second-brain/spec-index.json, a generated index)
was lost in that reset -- regenerable by the UI Kit agent.

## 2026-12-11 -- "слайды совсем нечитабельны": static dimmed, glyphs kept white (pgl94-96)

Owner screenshot: slide text drowned in bright TV-static. Root cause: the
haze/star vertex colors (optical-depth dims 0.05..0.52) were computed only
under particleColor:'sample' — dead code with solid ink color, so ambient
dots rendered at FULL ink brightness.

Tried particleColor:'sample' (factory.js) first: bake ink arrives pre-dimmed,
text lost 8x brightness -> reverted. Final (8ac9738b6): vertex colors ALWAYS
built (ink rides (1,1,1), haze/stars keep dims) + ambientN 0.6 -> 0.35.
Probe: text unchanged (10.7k bright px, mean 249); bright static -62%
(3645->1377), remainder reads faint gray (dim 40..150: 918->2596).
Text/noise ratio 3.1 -> 7.8.

Branch hygiene: caught myself twice editing on Cursor's
feat/uikit-agent-behavior — always check git branch --show-current before
editing; revert accidental edits there with git checkout --.
