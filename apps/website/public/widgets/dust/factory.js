// Cosmic silver dust factory: SVG / text -> particlesGL grain cloud.
// Law: specs/theme/dust_theme_factory.t27 + dust_ui_kit.t27 (knobs).
// One engine for every theme. Do not fork this file per lesson — register a theme.
// particlesGL is injected by the bundle entry (nn-relu/dust.js today).
// Host only — do not invent morph/scrub numbers here; edit the .t27 then re-emit.

import { T27DustUiKit as KIT } from "./dust-ui-kit.contract.js";

const registry = new Map();

const DEFAULT_PLATE = {
  character: "●",
  fontSize: 40,
  fontFamily: "Inter, system-ui, sans-serif",
  // dust_theme_factory.t27 — smaller grain + dense sample = sharper Cyrillic.
  particleSize: (Number(KIT.K_PARTICLE_SIZE_E4) || 28) / 10000,
  particleColor: KIT.K_GLYPH_TEXT_FILL || "#f8fafc",
  sampling: Number(KIT.K_SAMPLING) || 3,
  tilt: false,
  cloud: 1.05,
  // Galaxy spawn: exponential disk + spiral arms (not a flat oval).
  cloudShape: "galaxy",
  cloudArms: 3,
  cloudTwist: 3.12,
  cloudFill: 1.42,
  cloudFillAspect: 16 / 9,
  cloudDrift: 0.00068,
  gather: true,
  // FIRST PAINT knobs from dust_theme_factory.t27 / dust_ui_kit.t27 (emitted contract).
  cloudHold: KIT.K_CLOUD_HOLD_MS,
  gatherMs: KIT.K_GATHER_MS,
  // Living poke: touch / pointer while cloud or formed drawing.
  // Soft poke — living, not aggressive cursor chase.
  displaceStrength: 0.28,
  displaceRadius: 0.09,
  velocityInfluence: (Number(KIT.K_VELOCITY_INFLUENCE_E2) || 8) / 100,
  returnSpeed: KIT.K_RETURN_SPEED_E2 / 100,
  morphHomeSnap: KIT.MORPH_HOME_SNAP_CENTI / 100,
  videoUpdateRate: 120,
};

const DEFAULT_WORD = {
  character: "●",
  fontSize: 64,
  fontFamily: "Inter, system-ui, sans-serif",
  particleColor: "#f7f9fb",
  sampling: Number(KIT.K_SAMPLING) || 3,
  tilt: false,
  cloud: 1.7,
  gather: true,
  cloudHold: 180,
  gatherMs: 700,
  displaceStrength: 0.22,
  displaceRadius: 0.08,
  velocityInfluence: 0.15,
  returnSpeed: 0.14,
};


const DEFAULT_SHELF_POSES = {
  "act-a": "translate(4px, 88px) scale(1.36)",
  "act-b": "translate(532px, 88px) scale(1.36)",
  "act-c": "translate(1060px, 88px) scale(1.36)",
};

// Online theme from any course widget — no per-lesson themes/*.js required.
// Spec + SVG on the page is enough (SAY_TRIPTYCH_TV / SAY_TRIPTYCH_SVG + K_DUST_THEME|ID).
function themeFromWidget(W) {
  const w = W || (typeof window !== "undefined" ? window.T27_WIDGET : null) || {};
  const id = String(w.K_DUST_THEME || w.ID || "course-dust");
  const colors = {
    silver: w.K_DUST_SILVER || "#d5deea",
    text: w.K_DUST_TEXT || "#eef3f9",
    gold: w.K_DUST_GOLD || "#e4b15a",
  };
  return normalizeTheme({
    id,
    viewBox: w.K_DUST_VIEWBOX || "0 18 1600 612",
    shelfClass: "nn-tv--shelf",
    shelfPoses: Object.assign({}, DEFAULT_SHELF_POSES),
    restPoseClasses: Array.isArray(w.K_DUST_REST) ? w.K_DUST_REST : [],
    colors,
    canvasLong: Number(w.K_DUST_CANVAS) || Number(KIT.K_CANVAS_LONG) || 1920,
    plateParticle: plateFromWidget(w),
  });
}

// Online knobs from the widget spec (K_DUST_*) -> plateParticle. A key present
// and defined wins; absent keys keep DEFAULT_PLATE (undefined would overwrite,
// so only defined keys are copied).
function plateFromWidget(w) {
  const plate = {};
  const map = [
    ["K_DUST_SAMPLING", "sampling", "num"],
    ["K_DUST_PARTICLE_SIZE_E4", "particleSize", "e4"],
    ["K_DUST_FONT_SIZE", "fontSize", "num"],
    ["K_DUST_FONT_FAMILY", "fontFamily", "str"],
    ["K_DUST_PARTICLE_COLOR", "particleColor", "str"],
    ["K_DUST_CLOUD", "cloud", "num"],
    ["K_DUST_CLOUD_SHAPE", "cloudShape", "str"],
    ["K_DUST_CLOUD_ARMS", "cloudArms", "num"],
    ["K_DUST_CLOUD_TWIST", "cloudTwist", "num"],
    ["K_DUST_CLOUD_FILL", "cloudFill", "num"],
    ["K_DUST_CLOUD_DRIFT", "cloudDrift", "num"],
    ["K_DUST_CLOUD_HOLD_MS", "cloudHold", "num"],
    ["K_DUST_GATHER_MS", "gatherMs", "num"],
    ["K_DUST_RETURN_SPEED", "returnSpeed", "num"],
    ["K_DUST_VELOCITY_INFLUENCE", "velocityInfluence", "num"],
    ["K_DUST_DISPLACE_STRENGTH", "displaceStrength", "num"],
    ["K_DUST_DISPLACE_RADIUS", "displaceRadius", "num"],
  ];
  for (const [wk, pk, kind] of map) {
    const raw = w[wk];
    if (raw === undefined || raw === null || raw === "") continue;
    plate[pk] = kind === "num" ? Number(raw) : kind === "e4" ? Number(raw) / 10000 : String(raw);
  }
  return plate;
}

function normalizeTheme(raw) {
  if (!raw || !raw.id) throw new Error("dust theme needs id");
  const colors = Object.assign(
    { silver: "#d5deea", text: "#eef3f9", gold: "#e4b15a" },
    raw.colors || {},
  );
  return {
    id: String(raw.id),
    svgSelector:
      raw.svgSelector ||
      "svg.nn-tv, svg.nn-dust, svg.dk-svg, svg.ig-triptych-svg, .ls-chart > svg",
    wordSelector: raw.wordSelector || ".pgl-clip, .dust-word, .nn-ask",
    viewBox: raw.viewBox || "0 18 1600 612",
    shelfClass: raw.shelfClass || "nn-tv--shelf",
    shelfPoses: Object.assign({}, DEFAULT_SHELF_POSES, raw.shelfPoses || {}),
    restPoseClasses: Array.isArray(raw.restPoseClasses) ? raw.restPoseClasses.slice() : [],
    colors,
    canvasLong: raw.canvasLong || Number(KIT.K_CANVAS_LONG) || 1920,
    plateParticle: Object.assign({}, DEFAULT_PLATE, raw.plateParticle || {}),
    wordParticle: Object.assign({}, DEFAULT_WORD, raw.wordParticle || {}),
  };
}

function registerTheme(theme) {
  const t = normalizeTheme(theme);
  registry.set(t.id, t);
  return t;
}

function getTheme(idOrTheme) {
  if (!idOrTheme) return null;
  if (typeof idOrTheme === "string") return registry.get(idOrTheme) || null;
  if (idOrTheme.id && registry.has(idOrTheme.id)) return registry.get(idOrTheme.id);
  return normalizeTheme(idOrTheme);
}

function resolveTheme(idOrTheme) {
  const W =
    typeof window !== "undefined" && window.T27_WIDGET ? window.T27_WIDGET : null;
  const fromWidget = W && (W.K_DUST_THEME || W.ID);
  const key = idOrTheme || fromWidget || "nn-relu";
  let theme = typeof key === "string" ? getTheme(key) : getTheme(key);
  if (!theme && W) {
    theme = registerTheme(themeFromWidget(W));
  }
  if (!theme && typeof key === "string") {
    theme = registerTheme(themeFromWidget({ ID: key, K_DUST_THEME: key }));
  }
  if (!theme) theme = getTheme("nn-relu");
  if (!theme) throw new Error("dust theme not registered: " + key);
  return theme;
}

function isGold(c, goldHex) {
  const m = String(c).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) {
    const hex = String(goldHex || "#e4b15a").replace("#", "");
    return new RegExp(hex, "i").test(String(c));
  }
  const r = +m[1];
  const g = +m[2];
  const b = +m[3];
  return r > 180 && g > 120 && g < 210 && b < 140 && r > b + 40;
}

function isBlack(c) {
  const m = String(c).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return false;
  return +m[1] < 16 && +m[2] < 16 && +m[3] < 16;
}

function lift(o) {
  if (!(o > 0.02)) return 0;
  if (o >= 0.98) return 1;
  return 0.42 + 0.58 * o;
}

function spacingFor(aspect) {
  const fov = (75 * Math.PI) / 180;
  const visH = 2 * Math.tan(fov / 2) * 1.15;
  const visW = visH * aspect;
  // Slightly denser than the old 2048×0.62 — still the same visual language.
  const sampleW = aspect >= 1 ? 2200 : Math.round(2200 * aspect);
  const sampleH = aspect >= 1 ? Math.round(2200 / aspect) : 2200;
  return Math.min(visW / sampleW, visH / sampleH) * 0.22;
}

function cloudHold() {
  return /[?&]phase=cloud\b/.test(location.search);
}

function createDust(themeIdOrTheme, deps) {
  const particlesGL = deps && deps.particlesGL;
  if (!particlesGL) throw new Error("createDust needs particlesGL");

  const theme = resolveTheme(themeIdOrTheme);
  const plates = [];
  let dustSeq = 0;
  let wordFx = null;
  let loopOn = false;
  let busy = false;
  let readyResolve = () => {};
  const ready =
    typeof window !== "undefined"
      ? new Promise((resolve) => {
          readyResolve = resolve;
        })
      : Promise.resolve();

  if (typeof window !== "undefined") {
    window.__dustReady = ready;
  }

  function lockTriptychShelf(svg) {
    if (!svg || (theme.shelfClass && svg.classList.contains(theme.shelfClass))) return;
    if (theme.shelfClass) svg.classList.add(theme.shelfClass);
    // I14 BAKE_OWN_VIEWBOX — never overwrite a live viewBox (ascenders/descenders).
    // Story plates and TV keep their own box; theme.viewBox is fallback only.
    if (
      !svg.getAttribute("viewBox") &&
      !svg.classList.contains("nn-dust-story") &&
      !svg.dataset.storyPin
    ) {
      svg.setAttribute("viewBox", theme.viewBox);
    }
    const fig = svg.closest(".ig-triptych");
    if (fig) fig.dataset.tripMode = "desk";
  }

  function bakeSvg(svg) {
    const clone = svg.cloneNode(true);
    // I14 BAKE_OWN_VIEWBOX — never force theme crop; descenders live below baseline.
    const liveVb = svg.getAttribute("viewBox") || theme.viewBox;
    clone.setAttribute("viewBox", liveVb);
    // Explicit size — without width/height Chrome rasterizes SVG-as-image at
    // 300×150 and clips shelf captions (ghost/double from partial + remorph).
    const vbParts = String(liveVb)
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    const vbW = vbParts.length >= 4 && vbParts[2] > 0 ? vbParts[2] : 1600;
    const vbH = vbParts.length >= 4 && vbParts[3] > 0 ? vbParts[3] : 720;
    clone.setAttribute("width", String(vbW));
    clone.setAttribute("height", String(vbH));
    const style = clone.querySelector("style");
    if (style && style.textContent) {
      // Kill CSS transforms — shelf poses are applied once via JS/attr below.
      // TV rules often omit `;` before `}` — old regex left them alive and
      // double-drew titles (CSS pose + inline pose = ghost captions).
      style.textContent = style.textContent
        .replace(/animation\s*:[^;}]+;?/gi, "animation:none;")
        .replace(/transform\s*:[^;}]+;?/gi, "transform:none;");
    }
    const live = svg.querySelectorAll("*");
    const copy = clone.querySelectorAll("*");
    const kill = [];
    const silver = theme.colors.silver;
    const text = theme.colors.text;
    const gold = theme.colors.gold;
    const rest = theme.restPoseClasses;
    for (let i = 0; i < live.length; i++) {
      const src = live[i];
      const el = copy[i];
      const cs = getComputedStyle(src);
      const tag = src.localName;
      el.style.animation = "none";
      // Live captions are display:none after hidePlate — still bake them.
      const isMutedCaption =
        src.getAttribute && src.getAttribute("data-dust-caption") === "1";
      if (cs.display === "none" && !isMutedCaption) {
        kill.push(el);
        continue;
      }
      el.style.visibility = "visible";
      const shelf =
        src.classList &&
        [...src.classList].map((c) => theme.shelfPoses[c]).find(Boolean);
      // One pose path: inline style only (CSS rules already killed above).
      // Do NOT also set SVG transform="" — CSS/SVG multiply and ghost captions.
      if (shelf) {
        el.style.transform = shelf;
        el.style.opacity = "1";
      } else if (src.classList && rest.some((c) => src.classList.contains(c))) {
        el.style.transform = "none";
      } else if (cs.transform && cs.transform !== "none") {
        el.style.transform = cs.transform;
      }
      el.style.transformOrigin = cs.transformOrigin;
      el.style.transformBox = cs.transformBox;
      el.style.display = cs.display;
      if (!shelf) {
        const o = parseFloat(cs.opacity);
        if (Number.isFinite(o)) el.style.opacity = String(lift(o));
      }
      if (tag === "text" || tag === "tspan") {
        el.style.fontFamily = "Inter, system-ui, sans-serif";
        const sub = src.classList && src.classList.contains("sub");
        const lbl = src.classList && src.classList.contains("lbl");
        // Prefer class/attr size — getComputedStyle on viewBoxed SVG returns
        // tiny CSS px and baked a second wrong-size glyph layer (ghost titles).
        // Sizes from dust_theme_factory.t27 (readable cover, owner 2026-12-10).
        const attrPx = parseFloat(src.getAttribute("font-size"));
        const lblPx = Number(KIT.K_GLYPH_LBL_PX) || 54;
        const subPx = Number(KIT.K_GLYPH_SUB_PX) || 28;
        const classPx = lbl ? lblPx : sub ? subPx : 0;
        const px = classPx || attrPx || parseFloat(cs.fontSize) || 18;
        el.style.fontSize = px + "px";
        el.setAttribute("font-size", String(px));
        el.style.fontWeight = lbl ? "800" : "700";
        el.style.letterSpacing = KIT.K_GLYPH_LETTER_SPACING || "0.03em";
        // hidePlate / CSS sets live text to transparent so DOM never paints
        // under dust. Bake MUST force ink back — cloning transparent text
        // made the video black and froze ghost homes from the first frame.
        el.style.opacity = "1";
        el.style.visibility = "visible";
        const ink = sub
          ? (KIT.K_GLYPH_SUB_FILL || "#e2e8f0")
          : (KIT.K_GLYPH_TEXT_FILL || text || "#f8fafc");
        el.style.fill = isGold(cs.fill, gold) ? cs.fill : ink;
        el.removeAttribute("aria-hidden");
        // Subtitles need a real stroke so thin Cyrillic survives the bake sample.
        const strokeE2 = Number(KIT.K_GLYPH_SUB_STROKE_E2) || 10;
        if (lbl && px >= 48) {
          el.style.stroke = ink;
          el.style.strokeWidth = String(Math.max(0.8, px * 0.018));
          el.style.paintOrder = "stroke fill";
        } else {
          el.style.stroke = ink;
          el.style.strokeWidth = String(Math.max(1.4, (px * strokeE2) / 100));
          el.style.paintOrder = "stroke fill";
        }
        el.setAttribute("dominant-baseline", "alphabetic");
        el.style.dominantBaseline = "alphabetic";
        continue;
      }
      if (cs.stroke && cs.stroke !== "none") {
        el.style.stroke = isGold(cs.stroke, gold) ? gold : silver;
        const sw = parseFloat(cs.strokeWidth) || 2;
        el.style.strokeWidth = String(Math.max(sw * 1.35, sw + 1.2));
        el.style.strokeLinecap = "round";
        el.style.strokeLinejoin = "round";
        el.style.strokeDasharray = "none";
        el.style.strokeDashoffset = "0";
      }
      if (cs.fill && cs.fill !== "none") {
        if (isGold(cs.fill, gold)) el.style.fill = gold;
        else if (isBlack(cs.fill)) el.style.fill = "none";
        else el.style.fill = silver;
      }
    }
    for (const el of kill) {
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }
    clone.style.opacity = "1";
    clone.style.visibility = "visible";
    clone.removeAttribute("aria-hidden");
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    return new XMLSerializer().serializeToString(clone);
  }

  function attach(svg) {
    if (!svg || svg.dataset.dust === "1") return null;
    // Live triptych TV is never a dust plate — story plate holds shelf + lesson ink.
    // (Plating TV destroyed shelf markup and clipped titles when lesson rewrote it.)
    if (
      svg.classList &&
      svg.classList.contains("nn-tv") &&
      !svg.dataset.storyPin
    ) {
      return null;
    }
    const box = svg.getBoundingClientRect();
    // Story plate is opacity:0 / may report 0 box before layout — still attach.
    const isStory = !!(svg.dataset && svg.dataset.storyPin === "1");
    if (!isStory && (box.width < 24 || box.height < 24)) return null;
    lockTriptychShelf(svg);
    svg.dataset.dust = "1";
    svg.classList.add("nn-dust");
    // Never cold-open on ink triptych — first paint is the dust cloud.
    svg.style.opacity = "0";
    svg.style.visibility = "hidden";
    svg.setAttribute("aria-hidden", "true");
    const host = svg.parentElement || svg;
    const board = svg.closest(".ig-triptych") || host;
    // Full-shell backdrop so stardust runs under the tabs, edge to edge.
    const shell =
      svg.closest(".ls") ||
      document.querySelector("html.embed .ls") ||
      board;
    if (getComputedStyle(shell).position === "static") shell.style.position = "relative";
    const canvas = document.createElement("canvas");
    const shellBox = shell.getBoundingClientRect();
    const aspect =
      shellBox.width > 8 && shellBox.height > 8
        ? shellBox.width / shellBox.height
        : box.width / Math.max(box.height, 1);
    const long = theme.canvasLong;
    canvas.width = aspect >= 1 ? long : Math.round(long * aspect);
    canvas.height = aspect >= 1 ? Math.round(long / aspect) : long;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const stream = canvas.captureStream(0);
    const track = stream.getVideoTracks()[0];
    const video = document.createElement("video");
    const id = "nn-dust-" + ++dustSeq;
    video.id = id;
    video.className = "nn-dust-src";
    video.dataset.dustBackdrop = "1";
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.autoplay = true;
    video.srcObject = stream;
    video.setAttribute("aria-hidden", "true");
    video.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none;margin:0;padding:0;border:0;z-index:0";
    shell.appendChild(video);
    const place = () => {
      const sr = shell.getBoundingClientRect();
      video.style.left = "0";
      video.style.top = "0";
      video.style.width = "100%";
      video.style.height = "100%";
      item.aspect = sr.width / Math.max(sr.height, 1);
      // Keep bake buffer matched to the live shell frustum.
      const nextW = item.aspect >= 1 ? long : Math.round(long * item.aspect);
      const nextH = item.aspect >= 1 ? Math.round(long / item.aspect) : long;
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
    };
    const item = {
      svg,
      video,
      canvas,
      ctx,
      track,
      aspect,
      id,
      fx: null,
      board,
      host,
      shell,
    };
    place();
    item.flush = () =>
      new Promise((resolve) => {
        place();
        let xml = "";
        try {
          xml = bakeSvg(svg);
        } catch (err) {
          resolve();
          return;
        }
        // Skip identical rebakes — 180ms loop was re-sampling anti-aliased
        // captions every tick and smearing a second ghost glyph into homes.
        if (item._bakeXml === xml && item._bakeReady) {
          resolve();
          return;
        }
        item._bakeXml = xml;
        const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
        const img = new Image();
        img.onload = () => {
          ctx.fillStyle = "#000";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          // Contain-center the drawing in the FULL shell bake — no cropped strip.
          // Safe-frame bake (dust_lesson_layout): pad tracks SAFE_TOP / SAFE_BOTTOM
          // ratios so ascenders/descenders are not eaten by contain-fit letterbox.
          const padX = 0.05;
          const vb = String(svg.getAttribute("viewBox") || theme.viewBox || "0 0 1600 720")
            .trim()
            .split(/[\s,]+/)
            .map(Number);
          const boardH = vb.length >= 4 && vb[3] > 0 ? vb[3] : 720;
          const safeTop = boardH >= 1400 ? 72 : 56;
          const safeBottom = boardH >= 1400 ? 200 : 112;
          const padTop = Math.max(0.02, Math.min(0.08, safeTop / boardH));
          const padBottom = Math.max(0.08, Math.min(0.18, safeBottom / boardH));
          const maxW = canvas.width * (1 - 2 * padX);
          const maxH = canvas.height * (1 - padTop - padBottom);
          const iw = Math.max(1, img.naturalWidth || img.width || 1600);
          const ih = Math.max(1, img.naturalHeight || img.height || 900);
          const imgAspect = iw / ih;
          let dw;
          let dh;
          if (maxW / maxH > imgAspect) {
            dh = maxH;
            dw = dh * imgAspect;
          } else {
            dw = maxW;
            dh = dw / imgAspect;
          }
          const dx = (canvas.width - dw) / 2;
          // Bias upward so bottom pad stays empty (descenders / CTA / pager).
          const dy = canvas.height * padTop + Math.max(0, (maxH - dh) / 2);
          ctx.drawImage(img, dx, dy, Math.max(1, dw), Math.max(1, dh));
          // Crush anti-alias: soft halo was sampled as a second larger caption.
          try {
            const id = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const d = id.data;
            for (let i = 0; i < d.length; i += 4) {
              const bright = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
              if (bright > 90) {
                d[i] = 236;
                d[i + 1] = 242;
                d[i + 2] = 248;
                d[i + 3] = 255;
              } else {
                d[i] = 0;
                d[i + 1] = 0;
                d[i + 2] = 0;
                d[i + 3] = 255;
              }
            }
            ctx.putImageData(id, 0, 0);
          } catch (_) { /* tainted canvas — keep raw bake */ }
          URL.revokeObjectURL(url);
          item._bakeReady = true;
          if (track && track.requestFrame) track.requestFrame();
          resolve();
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          resolve();
        };
        img.src = url;
      });
    plates.push(item);
    return item;
  }

  function hidePlate(item) {
    if (!item || !item.svg) return;
    item.svg.style.opacity = "0";
    item.svg.style.visibility = "hidden";
    item.svg.setAttribute("aria-hidden", "true");
    // Keep caption markup for bakeSvg (forces ink), but strip live <text>
    // from the DOM tree so nothing can paint under the particle glyphs.
    if (!item._captionKeep) {
      item._captionKeep = true;
      item.svg.querySelectorAll("text, tspan").forEach((t) => {
        t.setAttribute("data-dust-caption", "1");
        t.style.cssText =
          "fill:transparent!important;stroke:none!important;opacity:0!important;display:none!important";
        t.setAttribute("display", "none");
      });
    }
  }

  function keepWebGLBuffer() {
    if (window.__pglKeep) return;
    window.__pglKeep = 1;
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, attrs) {
      if (/webgl/i.test(String(type))) {
        attrs = Object.assign({}, attrs || {}, { preserveDrawingBuffer: true });
      }
      return orig.call(this, type, attrs);
    };
  }

  function shootGather(canvas, key) {
    if (!canvas || canvas.width < 2) return;
    const s = document.createElement("canvas");
    s.width = 520;
    s.height = Math.max(1, Math.round((520 * canvas.height) / canvas.width));
    const ctx = s.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, s.width, s.height);
    ctx.drawImage(canvas, 0, 0, s.width, s.height);
    window.__gatherShots = window.__gatherShots || {};
    window.__gatherShots[key] = s.toDataURL("image/jpeg", 0.72);
  }

  function plateOptions(item) {
    const held = cloudHold();
    const base = theme.plateParticle;
    const shell =
      item.shell ||
      (item.svg && item.svg.closest && item.svg.closest(".ls")) ||
      item.board ||
      null;
    const br = shell ? shell.getBoundingClientRect() : null;
    const fillAspect =
      br && br.width > 8 && br.height > 8
        ? br.width / br.height
        : item.aspect || base.cloudFillAspect || 16 / 9;
    return Object.assign({}, base, {
      target: "#" + item.id,
      particleSpacing: spacingFor(item.aspect),
      cloudFillAspect: fillAspect,
      cloudFill: base.cloudFill || 1.42,
      // ?phase=cloud keeps the nebula living — do not start gather lerp.
      cloudHold: held ? 120000 : base.cloudHold,
      gatherMs: held ? 120000 : base.gatherMs,
      displaceStrength: base.displaceStrength,
      displaceRadius: base.displaceRadius,
      velocityInfluence: base.velocityInfluence,
      returnSpeed: base.returnSpeed,
      morphHomeSnap: base.morphHomeSnap,
    });
  }

  function armLivingScreen(item) {
    if (!item || item.living || !item.fx || !item.fx.reflowCloud) return;
    item.living = true;
    const board =
      item.shell ||
      item.board ||
      (item.svg && item.svg.closest && item.svg.closest(".ls")) ||
      item.host ||
      item.svg;
    let timer = 0;
    let lastKey = "";
    const readKey = () => {
      const r = board.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const vv = window.visualViewport;
      const bw = getComputedStyle(board).getPropertyValue("--board-w").trim();
      const bh = getComputedStyle(board).getPropertyValue("--board-h").trim();
      return [
        Math.round(r.width),
        Math.round(r.height),
        dpr.toFixed(2),
        vv ? Math.round(vv.width) : 0,
        vv ? Math.round(vv.height) : 0,
        vv ? Math.round(vv.offsetTop || 0) : 0,
        bw,
        bh,
      ].join("|");
    };
    const pulse = () => {
      if (!item.fx || !item.fx.reflowCloud) return;
      const key = readKey();
      if (key === lastKey) return;
      lastKey = key;
      // Never reshape mid-gather — organic morph must not get a hard snap.
      const story = typeof window !== "undefined" && window.__dustStory;
      if (story && (story.phase === "gather" || story.phase === "finale")) {
        return;
      }
      const r = board.getBoundingClientRect();
      const aspect = Math.max(0.35, r.width / Math.max(r.height, 1));
      item.aspect = aspect;
      item.fx.reflowCloud({ cloudFillAspect: aspect, pulse: true });
      if (typeof item.flush === "function") item.flush();
    };
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(pulse, 110);
    };
    try {
      const ro = new ResizeObserver(schedule);
      ro.observe(board);
      if (board.parentElement) ro.observe(board.parentElement);
      item._livingRo = ro;
    } catch (_) {}
    window.addEventListener("resize", schedule);
    window.addEventListener("orientationchange", schedule);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", schedule);
      window.visualViewport.addEventListener("scroll", schedule);
    }
    // No pointer/mouse coupling — living screen is viewport/chrome only.
    item._livingOff = () => {
      clearTimeout(timer);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("orientationchange", schedule);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener("resize", schedule);
        window.visualViewport.removeEventListener("scroll", schedule);
      }
      if (item._livingRo) item._livingRo.disconnect();
    };
    // First pulse after mount so spawn matches the live board, not a stale 16:9 guess.
    schedule();
  }

  async function startOne(item) {
    if (!item || item.fx || item.starting) return;
    item.starting = true;
    await item.flush();
    await new Promise((resolve) => {
      let done = false;
      const go = () => {
        if (done) return;
        done = true;
        item.video.play().then(resolve).catch(resolve);
      };
      if (item.video.readyState >= 2) go();
      else item.video.addEventListener("loadeddata", go, { once: true });
      setTimeout(go, 500);
    });
    await item.flush();
    await new Promise((resolve) => {
      // K_START_INIT_FALLBACK_MS — do not park 1.6s waiting on ambient.
      const timer = setTimeout(resolve, 400);
      const opts = plateOptions(item);
      opts.on = {
        init() {
          hidePlate(item);
          if (/[?&]proof=1\b/.test(location.search)) {
            const c =
              document.querySelector(`canvas[data-particles-target="${item.id}"]`) ||
              item.video.parentElement?.querySelector("canvas[data-particles-target]");
            const hold = Number(opts.cloudHold) || 280;
            const gather = Number(opts.gatherMs) || 1200;
            // Cloud first frame, then finale after hold + gather flight.
            shootGather(c, "cloud-" + item.id);
            setTimeout(() => shootGather(c, "form-" + item.id), hold + gather + 200);
          }
          clearTimeout(timer);
          resolve();
        },
      };
      item.fx = particlesGL(opts);
      if (!item.fx) resolve();
      else armLivingScreen(item);
    });
    item.starting = false;
    window.__plateFx = item.fx;
  }

  async function startPlates() {
    if (plates.length === 0) return;
    if (/[?&]proof=1\b/.test(location.search)) keepWebGLBuffer();
    const pending = plates.filter((p) => !p.fx && !p.starting);
    await Promise.all(pending.map(startOne));
    if (!loopOn) {
      loopOn = true;
      const loop = () => {
        if (!loopOn) return;
        if (busy) {
          requestAnimationFrame(loop);
          return;
        }
        busy = true;
        Promise.all(plates.map((item) => item.flush())).then(() => {
          busy = false;
          setTimeout(loop, 180);
        });
      };
      setTimeout(loop, 180);
    }
  }

  function grainFor(el) {
    const h = Math.max(24, el.getBoundingClientRect().height || 28);
    return Math.min(0.22, Math.max(0.03, 1.7 / (h * 0.566)));
  }

  function startWords(root) {
    const sel = theme.wordSelector;
    let nodes = [];
    if (root && root.matches && root.matches(sel)) nodes = [root];
    else if (root && root.querySelectorAll) {
      nodes = [...root.querySelectorAll(sel)];
    } else {
      nodes = [...document.querySelectorAll(sel)];
    }
    const live = nodes.filter((el) => {
      if (el.dataset.dustWord === "1") return false;
      const r = el.getBoundingClientRect();
      return r.width > 8 && r.height > 8;
    });
    if (!live.length) return;
    for (const el of live) {
      el.dataset.dustWord = "1";
      if (!el.classList.contains("pgl-clip") && !el.classList.contains("dust-word")) {
        el.classList.add("dust-word");
      }
      if (!el.classList.contains("pgl-clip")) continue;
      const bar = el.parentElement;
      const buttons = bar
        ? [...bar.querySelectorAll("button")].reduce((n, b) => n + b.offsetWidth + 8, 0)
        : 80;
      const max = Math.max(180, (bar ? bar.clientWidth : 640) - buttons - 12);
      el.style.flex = "0 1 auto";
      el.style.width = "max-content";
      el.style.minWidth = "0";
      el.style.maxWidth = max + "px";
      el.style.overflow = "hidden";
      el.style.whiteSpace = "nowrap";
      el.style.fontFamily = "Inter, system-ui, sans-serif";
      el.style.fontWeight = "600";
      el.style.letterSpacing = "-0.4px";
      let size = 22;
      el.style.fontSize = size + "px";
      while (size > 16 && el.scrollWidth > max) {
        size -= 1;
        el.style.fontSize = size + "px";
      }
    }
    const held = cloudHold();
    const batch = "dust-word-b" + Date.now().toString(36);
    for (const el of live) el.classList.add(batch);
    const wp = theme.wordParticle;
    wordFx = particlesGL(
      Object.assign({}, wp, {
        target: "." + batch,
        particleSize: Math.min(0.045, grainFor(live[0])),
        displaceStrength: held ? 0 : wp.displaceStrength,
        displaceRadius: held ? 0 : wp.displaceRadius,
        returnSpeed: held ? 0 : wp.returnSpeed,
      }),
    );
  }

  function collectSvgs(scope) {
    const out = [];
    const add = (svg) => {
      if (svg && out.indexOf(svg) < 0) out.push(svg);
    };
    if (!scope) return out;
    if (scope.matches && scope.matches("svg")) {
      if (
        scope.classList.contains("nn-tv") ||
        scope.classList.contains("nn-dust") ||
        scope.classList.contains("dk-svg") ||
        scope.classList.contains("ig-triptych-svg")
      ) {
        add(scope);
      }
    }
    if (scope.querySelectorAll) {
      scope.querySelectorAll(theme.svgSelector).forEach(add);
    }
    return out;
  }

  async function mount(root) {
    const scope = root && root.querySelectorAll ? root : document;
    const svgs = collectSvgs(scope);
    const added = svgs.map(attach).filter(Boolean);
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      startWords(scope === document ? document : scope);
      if (added.length || plates.some((p) => !p.fx)) await startPlates();
    } catch (err) {
      console.error(err);
    }
    readyResolve();
  }

  async function flush() {
    if (busy) {
      await new Promise((resolve) => {
        const wait = () => (busy ? setTimeout(wait, 16) : resolve());
        wait();
      });
    }
    await Promise.all(plates.map((item) => item.flush()));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }

  // Scene morph queue — law: specs/theme/dust_scene_transition.t27
  // I1 one pool, I4 no pulse scatter, I6 serial (depth 1), I7 same-key noop.
  let morphKey = "";
  let morphBusy = false;
  let morphPending = null; // { key, apply, resolve, reject }
  const MORPH_COALESCE_MS = 48;

  function primaryPlate() {
    // Prefer dedicated story morph plate over live triptych TV.
    return (
      plates.find((p) => p && p.svg && p.svg.dataset && p.svg.dataset.storyPin === "1") ||
      plates[0] ||
      null
    );
  }

  function rewritePrimaryFromSvg(srcSvg) {
    const primary = primaryPlate();
    if (!primary || !primary.svg || !srcSvg) return null;
    const vb = srcSvg.getAttribute("viewBox");
    if (vb) primary.svg.setAttribute("viewBox", vb);
    while (primary.svg.firstChild) primary.svg.removeChild(primary.svg.firstChild);
    const kids = [...srcSvg.childNodes];
    for (const n of kids) {
      primary.svg.appendChild(document.importNode(n, true));
    }
    primary._bakeXml = null;
    primary._bakeReady = false;
    primary._captionKeep = false;
    return primary;
  }

  function rewritePrimaryMarkup(viewBox, innerHtml) {
    const primary = primaryPlate();
    if (!primary || !primary.svg) return null;
    if (viewBox) primary.svg.setAttribute("viewBox", viewBox);
    primary.svg.innerHTML = String(innerHtml || "");
    primary._bakeXml = null;
    primary._bakeReady = false;
    primary._captionKeep = false;
    return primary;
  }

  async function runMorphJob(job) {
    morphBusy = true;
    try {
      if (job.key && job.key === morphKey) return; // I7
      const plate = job.apply();
      if (!plate) return; // C9 empty — keep previous homes
      await plate.flush(); // I9 spring via resampled homes only — NEVER pulse
      morphKey = job.key || morphKey;
    } finally {
      morphBusy = false;
      const next = morphPending;
      morphPending = null;
      if (next) {
        try {
          await runMorphJob(next);
          next.resolve();
        } catch (err) {
          next.reject(err);
        }
      }
    }
  }

  // morphScene({ key, viewBox, html }) — preferred scene API (I6 coalesce).
  function morphScene(spec) {
    if (!spec) return Promise.resolve();
    const key = String(spec.key || "");
    if (key && key === morphKey && !morphBusy && !morphPending) return Promise.resolve(); // C10
    const apply = () => {
      if (spec.svg) return rewritePrimaryFromSvg(spec.svg);
      if (spec.html != null) return rewritePrimaryMarkup(spec.viewBox, spec.html);
      return null;
    };
    return new Promise((resolve, reject) => {
      const job = { key, apply, resolve, reject };
      if (morphBusy) {
        // Depth 1: newer supersedes (C4 rapid_scroll).
        if (morphPending && morphPending.reject) {
          try { morphPending.resolve(); } catch (_) {}
        }
        morphPending = job;
        return;
      }
      runMorphJob(job).then(resolve).catch(reject);
    });
  }

  // Morph stardust into a new SVG drawing — SAME particle cloud, not a fresh field.
  async function morphTo(svg) {
    if (!svg) return; // C9 empty_target
    const existing = plates.find((p) => p.svg === svg);
    if (existing) {
      // Same plated node already rewritten by host — flush homes only (I4/I7/I9).
      const key =
        "self:" +
        (svg.getAttribute("viewBox") || "") +
        ":" +
        (svg.querySelector("[data-beat]")?.getAttribute("data-beat") || "") +
        ":" +
        svg.childNodes.length;
      if (key === morphKey) return; // C10
      return morphScene({
        key,
        html: svg.innerHTML,
        viewBox: svg.getAttribute("viewBox"),
      });
    }
    const primary = primaryPlate();
    if (primary && primary.svg) {
      const key =
        "vb:" +
        (svg.getAttribute("viewBox") || "") +
        ":" +
        (svg.querySelector("[data-beat]")?.getAttribute("data-beat") || svg.innerHTML.length);
      return morphScene({ key, svg });
    }
    // C1 first_mount only — attach once. Never remount on later morphs.
    const item = attach(svg);
    if (item) {
      await startPlates();
      morphKey = "mount";
    }
  }

  return {
    theme,
    mount,
    flush,
    morphTo,
    morphScene,
    words: startWords,
    lockTriptychShelf,
    bakeSvg,
    hidePlate,
  };
}

function installGlobals(api) {
  if (typeof window === "undefined") return api;
  window.T27Dust = {
    mount: api.mount,
    flush: api.flush,
    morphTo: api.morphTo,
    morphScene: api.morphScene,
    words: api.words,
  };
  window.T27DustFactory = {
    registerTheme,
    createDust,
    getTheme,
    resolveTheme,
    themeFromWidget,
    themes: registry,
  };
  return api;
}

export {
  registerTheme,
  getTheme,
  resolveTheme,
  createDust,
  installGlobals,
  normalizeTheme,
  themeFromWidget,
};
