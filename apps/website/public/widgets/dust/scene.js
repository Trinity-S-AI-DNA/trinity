// Dust interactive tutor scenes — laws:
//   specs/theme/dust_lesson_deck.t27
//   specs/theme/dust_lesson_sigmoid.t27
//   specs/theme/dust_lesson_interactive.t27
//   specs/theme/dust_lesson_layout.t27  (desk 1600x720 / phone 900x1600)
// sceneFromSlide(slide, { isRu, x, phone, logoInner, chipId, nextCta })
// Learner drag_x / poke / scroll drives morph. ONE idea + numbers per beat.

// cover = triptych shelf as scroll beat 0 (owner: обложка, not a tab).
const BEATS = ["cover", "ask", "stake", "shape", "rule", "work", "sense", "trap", "spec", "cta"];
const LAYOUTS = ["cover", "title", "body", "art", "formula", "art", "art", "art", "stack", "cta"];
const AFFORD = ["scroll", "scroll", "scroll", "drag_x", "scroll", "drag_x", "drag_x", "poke", "scroll", "open"];
const SCROLL_LEAD = 0;
const SCRUB_STEPS = 32;
const X_LO = -6;
const X_HI = 6;
const X_DEFAULT = 2;
const NARROW_MAX_PX = 640;

/** Canonical 27-petal mark (landing / SEND_MARK) — always available if fetch lags. */
const LOGO_FALLBACK_INNER = '<g transform="translate(320 320) scale(1.05) translate(-539.547 -455.758)"> <path fill="#e8eef6" d="M543.609 639.667L490.537 546.456L468.444 585.304L543.609 717.477V639.667Z"/> <path fill="#e8eef6" d="M489.786 545.199L438.209 453.966H393.861L467.788 584.09L489.786 545.199Z"/> <path fill="#e8eef6" d="M384.525 360.512L436.994 452.791L393.091 452.811L319.18 322.035L384.525 360.512Z"/> <path fill="#e8eef6" d="M319.922 320.841L385.231 358.858H489.638L468.408 320.815L319.922 320.841Z"/> <path fill="#e8eef6" d="M469.854 320.81L491.695 358.618L596.337 358.912L618.433 320.801L469.854 320.81Z"/> <path fill="#e8eef6" d="M703.129 359.011L598.207 358.965L619.983 321.06L767.697 321.125L703.129 359.011Z"/> <path fill="#e8eef6" d="M702.54 360.827L650.501 452.677L695.338 452.697L769.614 321.531L702.54 360.827Z"/> <path fill="#e8eef6" d="M598.155 544.433L620.701 584.062L694.724 453.922L649.575 453.972L598.155 544.433Z"/> <path fill="#e8eef6" d="M544.819 639.162L597.407 545.611L619.959 585.522L544.819 717.812V639.162Z"/> <path fill="#e8eef6" d="M543.946 567.149L511.486 510.031L491.755 544.962L543.946 636.825V567.149Z"/> <path fill="#e8eef6" d="M510.857 508.805L479.79 454.184H440.322L490.965 543.644L510.857 508.805Z"/> <path fill="#e8eef6" d="M479.052 452.892L447.096 396.758L387.857 362.23L439.599 453.267L479.052 452.892Z"/> <path fill="#e8eef6" d="M389.427 361.072L447.673 395.597L511.235 395.595L491.23 360.678L389.427 361.072Z"/> <path fill="#e8eef6" d="M512.836 395.557L576.043 395.537L595.834 360.751H492.923L512.836 395.557Z"/> <path fill="#e8eef6" d="M577.573 395.548L641.433 395.482L700.284 360.835H597.379L577.573 395.548Z"/> <path fill="#e8eef6" d="M641.979 396.644L609.958 452.951L649.135 452.858L700.736 362.59L641.979 396.644Z"/> <path fill="#e8eef6" d="M578.24 508.803L597.734 543.266L648.408 454.174L609.263 454.131L578.24 508.803Z"/> <path fill="#e8eef6" d="M545.483 567.025L577.45 510.047L597.043 544.548L545.483 635.215V567.025Z"/> <path fill="#e8eef6" d="M543.157 496.408L530.886 474.893L511.632 508.976L543.157 564.23V496.408Z"/> <path fill="#e8eef6" d="M510.799 507.831L530.268 473.478L519.428 454.358L480.586 454.341L510.799 507.831Z"/> <path fill="#e8eef6" d="M506.749 432.127L518.606 453.09L479.871 453.107L448.64 398.108L506.749 432.127Z"/> <path fill="#e8eef6" d="M507.208 431.026L530.649 431.016L511.365 397.077L449.27 397.105L507.208 431.026Z"/> <path fill="#e8eef6" d="M512.645 397.101L531.982 430.989H555.007L574.428 397.101H512.645Z"/> <path fill="#e8eef6" d="M580.435 431.079L556.539 431.069L575.922 397.106L638.353 397.134L580.435 431.079Z"/> <path fill="#e8eef6" d="M580.705 432.287L568.987 453.102L607.741 453.119L638.937 398.141L580.705 432.287Z"/> <path fill="#e8eef6" d="M576.766 507.787L557.383 473.503L568.216 454.334L607.09 454.317L576.766 507.787Z"/> <path fill="#e8eef6" d="M544.716 496.337L556.648 474.865L575.81 509.007L544.716 564.007V496.337Z"/> </g>';

/** Desk vs phone artboard — law dust_lesson_layout.t27. */
export function metrics(phone) {
  if (phone) {
    return {
      phone: true,
      W: 900,
      H: 1600,
      SAFE_TOP: 72,
      SAFE_BOTTOM: 200,
      SAFE_X: 40,
      GAP: 36,
      DESCENDER: 36,
      CHIP_H: 132,
      CHIP_GAP: 40,
      CHIP_W: 780,
      kick: 28,
      title: 64,
      body: 40,
      formula: 56,
      stack: 48,
      lab: 36,
      tick: 28,
      wrapKick: 22,
      wrapTitle: 18,
      wrapBody: 28,
      maxContentW: 820,
    };
  }
  return {
    phone: false,
    W: 1600,
    H: 720,
    SAFE_TOP: 56,
    SAFE_BOTTOM: 112,
    SAFE_X: 48,
    GAP: 28,
    DESCENDER: 28,
    CHIP_H: 76,
    CHIP_GAP: 44,
    CHIP_W: 880,
    kick: 30,
    title: 54,
    body: 36,
    formula: 72,
    stack: 40,
    lab: 34,
    tick: 26,
    wrapKick: 36,
    wrapTitle: 32,
    wrapBody: 48,
    maxContentW: 1400,
  };
}

/** Lowest ink edge (incl. descenders) — dust_lesson_layout CONTENT_FLOOR. */
export function contentFloor(m) {
  return m.H - m.SAFE_BOTTOM;
}

/** Max SVG text baseline for a font size — leaves DESCENDER air under glyphs. */
export function baselineFloor(m, fontPx) {
  const desc = Math.max(m.DESCENDER || 28, Math.ceil((Number(fontPx) || 36) * 0.35));
  return contentFloor(m) - desc;
}

export function detectPhone(opts) {
  if (opts && opts.phone != null) return !!opts.phone;
  if (typeof window === "undefined") return false;
  try {
    if (window.matchMedia && window.matchMedia("(max-width: " + NARROW_MAX_PX + "px)").matches) {
      return true;
    }
    const w = window.innerWidth || 0;
    const h = window.innerHeight || 0;
    return w > 0 && w <= NARROW_MAX_PX && h / Math.max(w, 1) >= 1.15;
  } catch (_) {
    return false;
  }
}

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapLines(text, maxChars, maxLines) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? cur + " " + w : w;
    if (next.length > maxChars && cur) {
      lines.push(cur);
      cur = w;
      if (lines.length >= maxLines) break;
    } else cur = next;
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines.length ? lines : [""];
}

function clampX(x) {
  const n = Number(x);
  if (!Number.isFinite(n)) return X_DEFAULT;
  return Math.max(X_LO, Math.min(X_HI, n));
}

/** sigma(x) = 1/(1+e^-x) */
export function sigma(x) {
  const z = clampX(x);
  if (z >= 20) return 1;
  if (z <= -20) return 0;
  return 1 / (1 + Math.exp(-z));
}

/** slope = s(1-s); peak 0.25 at x=0 */
export function slopeAt(x) {
  const s = sigma(x);
  return s * (1 - s);
}

function fmt(n, digits) {
  const d = digits == null ? 2 : digits;
  return (Math.round(n * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d);
}

function styleBlock(m) {
  const kick = m.kick;
  const ttl = m.title;
  const body = m.body;
  const formula = m.formula;
  const stack = m.stack;
  const lab = m.lab;
  const tick = m.tick;
  return (
    "<style>" +
    ".ink{fill:none;stroke:#d5deea;stroke-linecap:round;stroke-linejoin:round}" +
    ".wA{stroke-width:12;stroke:#f2f5f9}.wB{stroke-width:8;stroke:#e0e6ef}" +
    ".wD{stroke-width:3;opacity:.7;stroke:#9aa6b6}" +
    ".mark{stroke:#c8d0da;fill:#c8d0da}" +
    ".kick{fill:#9aa6b6;font:600 " + kick + "px Inter,system-ui,sans-serif;letter-spacing:.14em}" +
    ".ttl{fill:#f8f8f8;font:700 " + ttl + "px Inter,system-ui,sans-serif;stroke:#aeb9c9;stroke-width:1.5;paint-order:stroke fill}" +
    ".ttl-lg{fill:#f8f8f8;font:700 " + (ttl + 8) + "px Inter,system-ui,sans-serif;stroke:#aeb9c9;stroke-width:1.5;paint-order:stroke fill}" +
    ".body{fill:#c8d0da;font:500 " + body + "px Inter,system-ui,sans-serif;stroke:#9aa6b6;stroke-width:1.5;paint-order:stroke fill}" +
    ".formula{fill:#f2f5f9;font:700 " + formula + "px Inter,system-ui,sans-serif}" +
    ".stack{fill:#e8eef6;font:700 " + stack + "px Inter,system-ui,sans-serif;stroke:#9aa6b6;stroke-width:1.25;paint-order:stroke fill}" +
    ".lab{fill:#e8eef6;font:700 " + lab + "px Inter,system-ui,sans-serif;stroke:#9aa6b6;stroke-width:1.25;paint-order:stroke fill}" +
    ".tick{fill:#aeb9c9;font:600 " + tick + "px Inter,system-ui,sans-serif;stroke:#6e7a8a;stroke-width:1;paint-order:stroke fill}" +
    ".box{fill:none;stroke:#d5deea;stroke-width:" + (m.phone ? 5 : 3.5) + "}" +
    "</style>"
  );
}

function textAt(x, y, cls, lines, lineH, size) {
  return lines
    .map((ln, i) => {
      return (
        '<text class="' +
        cls +
        '" x="' +
        x +
        '" y="' +
        (y + i * lineH) +
        '" text-anchor="middle"' +
        (size ? ' font-size="' + size + '"' : "") +
        ">" +
        esc(ln) +
        "</text>"
      );
    })
    .join("");
}

function plotGeom(cx, cy, w, h) {
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  return {
    x0,
    y0,
    w,
    h,
    xOf: (xv) => x0 + ((clampX(xv) - X_LO) / (X_HI - X_LO)) * w,
    yOf: (s) => y0 + h - Math.max(0, Math.min(1, s)) * h,
  };
}

function sigmoidPath(g, samples) {
  const n = samples || 48;
  let d = "";
  for (let i = 0; i <= n; i++) {
    const xv = X_LO + ((X_HI - X_LO) * i) / n;
    const px = g.xOf(xv);
    const py = g.yOf(sigma(xv));
    d += (i === 0 ? "M" : "L") + px.toFixed(1) + " " + py.toFixed(1);
  }
  return d;
}

function slopePath(g, samples) {
  const n = samples || 48;
  let d = "";
  for (let i = 0; i <= n; i++) {
    const xv = X_LO + ((X_HI - X_LO) * i) / n;
    const px = g.xOf(xv);
    const py = g.yOf(slopeAt(xv) / 0.25);
    d += (i === 0 ? "M" : "L") + px.toFixed(1) + " " + py.toFixed(1);
  }
  return d;
}

function axes(g) {
  const midY = g.yOf(0.5);
  const zeroX = g.xOf(0);
  return (
    '<path class="ink wD" d="M' +
    g.x0 +
    " " +
    (g.y0 + g.h) +
    " H" +
    (g.x0 + g.w) +
    '"/>' +
    '<path class="ink wD" d="M' +
    zeroX +
    " " +
    g.y0 +
    " V" +
    (g.y0 + g.h) +
    '"/>' +
    '<path class="ink wD" opacity=".35" d="M' +
    g.x0 +
    " " +
    midY +
    " H" +
    (g.x0 + g.w) +
    '"/>'
  );
}

function labelTick(g, xv, text, dy) {
  const px = g.xOf(xv);
  const py = g.y0 + g.h + (dy || 28);
  return (
    '<text class="tick" x="' +
    px.toFixed(1) +
    '" y="' +
    py +
    '" text-anchor="middle">' +
    esc(text) +
    "</text>"
  );
}

function calloutAway(g, ax, ay, text, prefer, pad) {
  const p = pad || 28;
  let lx;
  let ly;
  let anchor = "start";
  if (prefer === "peak") {
    lx = ax + p + 36;
    ly = g.y0 - 20;
    if (lx + 180 > g.x0 + g.w) {
      lx = g.x0 + g.w - 8;
      anchor = "end";
    }
  } else if (prefer === "marker") {
    lx = g.x0 + 4;
    ly = g.y0 - 20;
    anchor = "start";
  } else {
    lx = g.x0 + 4;
    ly = g.y0 - 20;
  }
  return (
    '<text class="lab" x="' +
    lx.toFixed(1) +
    '" y="' +
    ly.toFixed(1) +
    '" text-anchor="' +
    anchor +
    '">' +
    esc(text) +
    "</text>"
  );
}

/** S-curve with live marker. Soft sat region = dashed only (FORBID_SOLID_REGION_FILL). */
function artSigmoidLive(cx, cy, w, h, x, mode, m) {
  const g = plotGeom(cx, cy, w, h);
  const xv = clampX(x);
  const s = sigma(xv);
  const sl = slopeAt(xv);
  const px = g.xOf(xv);
  const py = mode === "slope" ? g.yOf(sl / 0.25) : g.yOf(s);
  const path =
    mode === "slope"
      ? '<path class="ink wB" d="' + slopePath(g) + '"/>'
      : '<path class="ink wA" d="' + sigmoidPath(g) + '"/>';
  let extra = "";
  if (mode === "sat") {
    const left = g.xOf(-4);
    const right = g.xOf(4);
    const y1 = g.y0;
    const y2 = g.y0 + g.h;
    extra =
      '<path class="ink wD" stroke-dasharray="10 8" d="M' +
      g.x0.toFixed(1) +
      " " +
      y1.toFixed(1) +
      " H" +
      left.toFixed(1) +
      " V" +
      y2.toFixed(1) +
      " H" +
      g.x0.toFixed(1) +
      '"/>' +
      '<path class="ink wD" stroke-dasharray="10 8" d="M' +
      right.toFixed(1) +
      " " +
      y1.toFixed(1) +
      " H" +
      (g.x0 + g.w).toFixed(1) +
      " V" +
      y2.toFixed(1) +
      " H" +
      right.toFixed(1) +
      '"/>' +
      '<path class="ink mark" stroke-width="3" d="M' +
      left.toFixed(1) +
      " " +
      (y1 + 12).toFixed(1) +
      " V" +
      (y1 - 4).toFixed(1) +
      " H" +
      (left + 14).toFixed(1) +
      '"/>' +
      '<path class="ink mark" stroke-width="3" d="M' +
      right.toFixed(1) +
      " " +
      (y1 + 12).toFixed(1) +
      " V" +
      (y1 - 4).toFixed(1) +
      " H" +
      (right - 14).toFixed(1) +
      '"/>';
  }
  let callouts = "";
  const pad = (m && m.GAP) || 28;
  if (mode === "slope") {
    const peakX = g.xOf(0);
    const peakY = g.yOf(1);
    extra +=
      '<circle class="mark" cx="' +
      peakX.toFixed(1) +
      '" cy="' +
      peakY.toFixed(1) +
      '" r="11"/>';
    callouts += calloutAway(g, px, py, "x=" + fmt(xv, 1) + "  slope=" + fmt(sl, 2), "marker", pad);
    callouts += calloutAway(g, peakX, peakY, "peak 0.25", "peak", pad);
  } else {
    callouts += calloutAway(g, px, py, "x=" + fmt(xv, 1) + "  →  σ=" + fmt(s, 2), "marker", pad);
  }
  const marker =
    '<circle class="mark" cx="' +
    px.toFixed(1) +
    '" cy="' +
    py.toFixed(1) +
    '" r="14"/>' +
    '<path class="ink mark" stroke-width="3.5" d="M' +
    px.toFixed(1) +
    " " +
    (g.y0 + g.h) +
    " V" +
    py.toFixed(1) +
    '"/>';
  const yLabX = g.x0 - 18;
  const tickDy = m && m.phone ? 48 : 40;
  return (
    axes(g) +
    extra +
    path +
    marker +
    callouts +
    labelTick(g, -4, "-4", tickDy) +
    labelTick(g, 0, "0", tickDy) +
    labelTick(g, 2, "2", tickDy) +
    labelTick(g, 4, "4", tickDy) +
    '<text class="tick" x="' +
    yLabX.toFixed(1) +
    '" y="' +
    (g.yOf(1) + 8).toFixed(1) +
    '" text-anchor="end">' +
    (mode === "slope" ? "0.25" : "1") +
    "</text>" +
    '<text class="tick" x="' +
    yLabX.toFixed(1) +
    '" y="' +
    (g.yOf(0.5) + 8).toFixed(1) +
    '" text-anchor="end">' +
    (mode === "slope" ? "0.12" : "0.5") +
    "</text>" +
    '<text class="tick" x="' +
    yLabX.toFixed(1) +
    '" y="' +
    (g.yOf(0) + 8).toFixed(1) +
    '" text-anchor="end">0</text>'
  );
}

const SPEC_STAGES = [
  { id: "source", label: "SOURCE", blurb: "Raw .t27 bytes — the rule as written." },
  { id: "lexer", label: "LEXER", blurb: "Tokens from the source stream." },
  { id: "parser", label: "PARSER", blurb: "AST — structure the compiler checks." },
  { id: "backends", label: "BACKENDS", blurb: "Seven targets from the same tree." },
];

/**
 * Vertical chip stack. Phone: CHIP_H=132 so meet-scale ≥ ~48 CSS px (Material 48dp).
 * Returns { svg, chips:[{id,label,x,y,w,h}] } for hit targets.
 */
function stackBoxes(startY, selectedId, m) {
  const steps = SPEC_STAGES;
  const n = steps.length;
  const floor = contentFloor(m);
  const y0 = Math.max(m.SAFE_TOP + (m.phone ? 160 : 100), Number(startY) || (m.phone ? 420 : 340));
  let gap = m.CHIP_GAP;
  let chipH = m.CHIP_H;
  const room = floor - y0;
  const need = chipH * n + gap * (n - 1);
  if (need > room) {
    gap = Math.max(m.phone ? 28 : 24, Math.floor((room - chipH * n) / (n - 1)));
    if (chipH * n + gap * (n - 1) > room) {
      chipH = Math.floor((room - gap * (n - 1)) / n);
    }
  }
  // Never drop below Material/HIG floor in board space for phone.
  if (m.phone && chipH < 112) chipH = 112;
  if (!m.phone && chipH < 48) chipH = 48;
  if (chipH > (m.phone ? 160 : 88)) chipH = m.phone ? 160 : 88;
  const chipW = Math.min(m.CHIP_W, m.W - 2 * m.SAFE_X);
  const chipX = (m.W - chipW) / 2;
  const fontPx = Math.min(m.stack + 8, Math.max(m.phone ? 40 : 28, Math.round(chipH * 0.42)));
  const chips = [];
  const svg = steps
    .map((s, i) => {
      const y = y0 + i * (chipH + gap);
      const cy = y + chipH / 2;
      const on = selectedId && selectedId === s.id;
      chips.push({ id: s.id, label: s.label, blurb: s.blurb, x: chipX, y, w: chipW, h: chipH });
      return (
        '<rect class="box' +
        (on ? " box-on" : "") +
        '" data-chip="' +
        s.id +
        '" x="' +
        chipX +
        '" y="' +
        y +
        '" width="' +
        chipW +
        '" height="' +
        chipH +
        '" rx="' +
        (m.phone ? 22 : 16) +
        '"' +
        (on ? ' stroke-width="6" stroke="#f2f5f9"' : "") +
        "/>" +
        '<text class="stack" data-chip="' +
        s.id +
        '" x="' +
        (m.W / 2).toFixed(1) +
        '" y="' +
        cy.toFixed(1) +
        '" text-anchor="middle" dominant-baseline="middle" font-size="' +
        fontPx +
        '">' +
        s.label +
        "</text>"
      );
    })
    .join("");
  return { svg, chips, chipH, gap, y0, boardW: m.W, boardH: m.H };
}

function stripStyle(svgMarkup) {
  return String(svgMarkup || "").replace(/<style[\s\S]*?<\/style>/gi, "");
}

/** Perlin smootherstep — Lasseter ease, one curve for every beat (I11). */
export function easeScroll(t) {
  const x = Math.max(0, Math.min(1, Number(t) || 0));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/**
 * Continuous scrub blend (I15 POS_CONTINUOUS_IN_T).
 * BOTH plates stay in memory; alphaA=1-s, alphaB=s. No hard swap at 0.5.
 */
export function blendScenes(sceneA, sceneB, t) {
  const raw = Math.max(0, Math.min(1, Number(t) || 0));
  const s = easeScroll(raw);
  const viewBox = (sceneA && sceneA.viewBox) || (sceneB && sceneB.viewBox) || "0 0 1600 720";
  if (!sceneB || s <= 0.02) {
    return {
      viewBox,
      svg: (sceneA && sceneA.svg) || "",
      layout: "scrub",
      beat: sceneA && sceneA.beat,
      t: 0,
      s: 0,
      from: sceneA && sceneA.beat,
      to: sceneB && sceneB.beat,
      phone: sceneA && sceneA.phone,
      chips: sceneA && sceneA.chips,
    };
  }
  if (!sceneA || s >= 0.98) {
    return {
      viewBox,
      svg: (sceneB && sceneB.svg) || "",
      layout: "scrub",
      beat: sceneB && sceneB.beat,
      t: 1,
      s: 1,
      from: sceneA && sceneA.beat,
      to: sceneB && sceneB.beat,
      phone: sceneB && sceneB.phone,
      chips: sceneB && sceneB.chips,
    };
  }
  const oa = (1 - s).toFixed(4);
  const ob = s.toFixed(4);
  const aInner = stripStyle(sceneA.svg);
  const bInner = stripStyle(sceneB.svg);
  const svg =
    styleBlock(metrics(!!(sceneA && sceneA.phone))) +
    '<g class="scrub-a" opacity="' +
    oa +
    '">' +
    aInner +
    "</g>" +
    '<g class="scrub-b" opacity="' +
    ob +
    '">' +
    bInner +
    "</g>";
  // Chips/beat metadata follow the nearer end — never a hard plate cut at 0.5
  // (plates already crossfade via alphaA/alphaB above; I15 FORBID_HARD_PLATE_SWAP).
  return {
    viewBox,
    svg,
    layout: "scrub",
    beat: s < 0.85 ? sceneA.beat : sceneB.beat,
    t: s,
    s,
    from: sceneA.beat,
    to: sceneB.beat,
    phone: !!(sceneA.phone || sceneB.phone),
    chips: s < 0.85 ? sceneA.chips : sceneB.chips,
  };
}

/** Interactive pitch scene. opts.x = live learner value. opts.phone = portrait board. */
export function sceneFromSlide(slide, opts = {}) {
  const isRu = !!opts.isRu;
  const phone = detectPhone(opts);
  const m = metrics(phone);
  const i = slide.i != null ? Number(slide.i) : 0;
  const beat = slide.beat || BEATS[i] || "ask";
  const layout = LAYOUTS[Math.max(0, Math.min(LAYOUTS.length - 1, i))] || "body";
  const afford = AFFORD[Math.max(0, Math.min(AFFORD.length - 1, i))] || "scroll";
  const lessonTitle = slide.lessonTitle || "";
  const kicker = slide.kicker || "";
  const title = slide.title || "";
  const body = slide.body || "";
  const x = clampX(opts.x != null ? opts.x : slide.x != null ? slide.x : X_DEFAULT);
  const s = sigma(x);
  const sl = slopeAt(x);
  const cx = m.W / 2;
  const GAP = m.GAP;
  let y = m.SAFE_TOP;
  let chipsOut = null;

  let inner = "";
  if (layout === "cover" || beat === "cover") {
    // Host paints the TV shelf into the story plate; empty marker keeps API stable.
    return {
      viewBox: "0 18 1600 612",
      svg: '<g class="deck-slide" data-beat="cover" data-layout="cover" data-afford="scroll"></g>',
      layout: "cover",
      beat: "cover",
      afford: "scroll",
      x,
      sigma: s,
      slope: sl,
      chips: null,
      stages: SPEC_STAGES,
      waveMs: 120,
      panels: null,
      phone,
      boardW: m.W,
      boardH: m.H,
      cover: true,
    };
  } else if (layout === "title") {
    const lines = wrapLines(lessonTitle || title, m.wrapTitle, phone ? 4 : 3);
    const size = phone ? (lines.join(" ").length > 36 ? 52 : 68) : lines.join(" ").length > 40 ? 48 : 60;
    if (kicker) {
      inner += textAt(cx, y + m.kick, "kick", [kicker.toUpperCase()], m.kick + 4, m.kick - 2);
      y += m.kick + GAP;
    }
    inner += textAt(cx, y + size, "ttl-lg", lines, size + 10, size);
    y += lines.length * (size + 10) + GAP;
    const bodyLines = wrapLines(body, m.wrapBody, phone ? 3 : 2);
    const bodyStep = m.body + 8;
    const bodyBlock = bodyLines.length * bodyStep;
    const floor = baselineFloor(m, m.body);
    // Keep body readable above plot; shrink plot to honor CONTENT_FLOOR.
    const minPlot = phone ? 240 : 140;
    const plotBudget = Math.max(minPlot, floor - y - bodyBlock - GAP * 2 - (phone ? 24 : 16));
    const plotH = Math.min(phone ? 400 : 240, plotBudget);
    const bodyFirst = Math.min(y + m.body, floor - plotH - GAP - (bodyLines.length - 1) * bodyStep);
    inner += textAt(cx, bodyFirst, "body", bodyLines, bodyStep, m.body);
    y = bodyFirst + (bodyLines.length - 1) * bodyStep + GAP + (phone ? 24 : 16);
    inner += artSigmoidLive(cx, y + plotH / 2, m.W - 2 * m.SAFE_X - (phone ? 40 : 80), plotH, 0, "curve", m);
  } else if (layout === "formula") {
    const formula = "σ(x) = 1 / (1 + e⁻ˣ)";
    inner += textAt(cx, y + m.kick, "kick", [kicker.toUpperCase()], m.kick + 4, m.kick);
    y += m.kick + GAP;
    const tLines = wrapLines(title, m.wrapTitle, 2);
    inner += textAt(cx, y + m.title, "ttl", tLines, m.title + 8, m.title);
    y += tLines.length * (m.title + 8) + GAP + (phone ? 24 : 16);
    inner += textAt(cx, y + m.formula, "formula", [formula], m.formula + 8, m.formula);
    y += m.formula + GAP;
    inner += textAt(cx, y + m.lab, "lab", ["x=" + fmt(x, 1) + "  →  σ=" + fmt(s, 2)], m.lab + 6, m.lab);
    y += m.lab + GAP;
    inner += textAt(cx, y + m.body, "body", wrapLines(body, m.wrapBody, phone ? 3 : 2), m.body + 6, m.body);
  } else if (layout === "art") {
    const mode = beat === "sense" ? "slope" : beat === "trap" ? "sat" : "curve";
    inner += textAt(cx, y + m.kick, "kick", [kicker.toUpperCase()], m.kick + 4, m.kick);
    y += m.kick + GAP;
    const tLines = wrapLines(title, m.wrapTitle, phone ? 3 : 2);
    inner += textAt(cx, y + m.title, "ttl", tLines, m.title + 8, m.title - 2);
    y += tLines.length * (m.title + 8) + GAP + (phone ? 20 : 12);
    y += phone ? 36 : 28;
    // Body ALWAYS below plot and above BASELINE_FLOOR — shrink plot first, never overlap.
    const bodyLines = wrapLines(body, m.wrapBody, phone ? 3 : 2);
    const bodyStep = m.body + 6;
    const bodyBlock = bodyLines.length * bodyStep + (phone ? 48 : 36);
    const floor = baselineFloor(m, m.body);
    const maxPlotH = Math.max(phone ? 280 : 160, floor - bodyBlock - y - GAP);
    const plotH = Math.max(
      phone ? 280 : 160,
      Math.min(phone ? 480 : 280, maxPlotH),
    );
    const plotCy = y + plotH / 2;
    inner += artSigmoidLive(cx, plotCy, m.W - 2 * m.SAFE_X - (phone ? 48 : 100), plotH, x, mode, m);
    const bodyFirst = Math.min(
      plotCy + plotH / 2 + (phone ? 48 : 36) + m.body,
      floor - (bodyLines.length - 1) * bodyStep,
    );
    inner += textAt(cx, bodyFirst, "body", bodyLines, bodyStep, m.body);
  } else if (layout === "stack") {
    inner += textAt(cx, y + m.kick, "kick", [kicker.toUpperCase()], m.kick + 4, m.kick - 2);
    y += m.kick + GAP;
    const rawTitle = String(title || "");
    const colon = rawTitle.indexOf(":");
    let head = rawTitle;
    let file = "";
    if (colon >= 0) {
      head = rawTitle.slice(0, colon + 1).trim();
      file = rawTitle.slice(colon + 1).trim();
    }
    const headLines = wrapLines(head, m.wrapTitle, phone ? 3 : 2);
    inner += textAt(cx, y + m.title, "ttl", headLines, m.title + 6, m.title - 4);
    y += headLines.length * (m.title + 6) + GAP + 8;
    if (file) {
      inner += textAt(cx, y + m.lab, "lab", [file], m.lab + 6, m.lab);
      y += m.lab + (phone ? 56 : 96);
    } else {
      y += phone ? 48 : 72;
    }
    y = Math.max(y, phone ? 380 : 340);
    const stack = stackBoxes(y, opts.chipId || slide.chipId || "", m);
    inner += stack.svg;
    chipsOut = stack.chips;
  } else if (layout === "cta") {
    const nextCta =
      slide.nextCta || opts.nextCta || (isRu ? "К следующему уроку" : "Open next lesson");
    inner += textAt(cx, y + m.kick, "kick", [kicker.toUpperCase()], m.kick + 4, m.kick - 2);
    y += m.kick + GAP;
    const tLines = wrapLines(title || "Next lesson", m.wrapTitle, phone ? 4 : 2);
    inner += textAt(cx, y + m.title, "ttl", tLines, m.title + 8, m.title - 4);
    y += tLines.length * (m.title + 8) + GAP;
    // Phone: leave room under logo for WHY + CTA label (no overlap; DOM hit is primary).
    const logoMarkup = String(opts.logoInner || '').trim() || LOGO_FALLBACK_INNER;
    const logoY = y + (phone ? 20 : 8);
    // Hero mark — large, centered. Phone board is tall: use ~0.42 of remaining height.
    const logoH = Math.min(
      phone ? 420 : 320,
      Math.max(phone ? 280 : 220, contentFloor(m) - logoY - (phone ? 280 : 160)),
    );
    const logoScale = logoH / 640;
    const logoX = (m.W - 640 * logoScale) / 2;
    inner +=
      '<g class="cta-logo" data-logo="t27" transform="translate(' +
      logoX.toFixed(1) +
      "," +
      logoY +
      ") scale(" +
      logoScale.toFixed(3) +
      ')" fill="#e8eef6">' +
      logoMarkup +
      "</g>";
    y = logoY + logoH + GAP;
    const whyLines = wrapLines(body, m.wrapBody, phone ? 4 : 2);
    const whyStep = m.body + 6;
    const whyH = whyLines.length * whyStep;
    const labY = baselineFloor(m, m.lab + (phone ? 4 : 0));
    // WHY sits above CTA label with MIN_GAP; both above CONTENT_FLOOR.
    const whyLast = labY - m.GAP - whyStep;
    const whyFirst = Math.min(y + m.body, whyLast - (whyLines.length - 1) * whyStep);
    inner += textAt(cx, whyFirst, "body", whyLines, whyStep, m.body);
    inner += textAt(cx, labY, "lab", [nextCta], m.lab + 6, m.lab + (phone ? 4 : 0));
  } else {
    inner += textAt(cx, y + m.kick, "kick", [kicker.toUpperCase()], m.kick + 4, m.kick);
    y += m.kick + GAP;
    const tLines = wrapLines(title, m.wrapTitle, phone ? 4 : 3);
    inner += textAt(cx, y + m.title, "ttl", tLines, m.title + 10, m.title);
    y += tLines.length * (m.title + 10) + GAP + (phone ? 36 : 24);
    inner += textAt(cx, y + m.body, "body", wrapLines(body, m.wrapBody, phone ? 6 : 5), m.body + 10, m.body + 4);
    if (beat === "stake") {
      y += phone ? 280 : 220;
      inner += textAt(cx, Math.min(y, baselineFloor(m, m.lab + 4)), "lab", ["output ∈ (0, 1)"], m.lab + 6, m.lab + 4);
    }
  }

  const svg =
    styleBlock(m) +
    '<g class="deck-slide" data-beat="' +
    esc(beat) +
    '" data-layout="' +
    layout +
    '" data-afford="' +
    esc(afford) +
    '" data-phone="' +
    (phone ? "1" : "0") +
    '" data-x="' +
    fmt(x, 2) +
    '">' +
    inner +
    "</g>";
  return {
    viewBox: "0 0 " + m.W + " " + m.H,
    svg,
    layout,
    beat,
    afford,
    x,
    sigma: s,
    slope: sl,
    chips: chipsOut,
    stages: SPEC_STAGES,
    waveMs: 120,
    panels: null,
    phone,
    boardW: m.W,
    boardH: m.H,
  };
}

export function pointsFromScene(scene, sample = 8) {
  const W = (scene && scene.boardW) || 1600;
  const safe = scene && scene.phone ? 40 : 48;
  const pts = [];
  for (let i = 0; i < sample; i++) {
    pts.push({
      x: (safe + ((W - 2 * safe) * (i + 0.5)) / sample) / W,
      y: 0.42,
      panel: "stage",
    });
  }
  return pts;
}

export function installSceneApi(target) {
  const api = target || (typeof window !== "undefined" ? window : null);
  if (!api) return;
  api.T27DustScene = {
    sceneFromSlide,
    blendScenes,
    easeScroll,
    pointsFromScene,
    metrics,
    contentFloor,
    baselineFloor,
    detectPhone,
    sigma,
    slopeAt,
    BEATS,
    LAYOUTS,
    AFFORD,
    SCROLL_LEAD,
    SCRUB_STEPS,
    X_LO,
    X_HI,
    X_DEFAULT,
    NARROW_MAX_PX,
  };
  if (api.T27DustFactory) {
    api.T27DustFactory.sceneFromSlide = sceneFromSlide;
    api.T27DustFactory.blendScenes = blendScenes;
    api.T27DustFactory.easeScroll = easeScroll;
    api.T27DustFactory.pointsFromScene = pointsFromScene;
    api.T27DustFactory.metrics = metrics;
    api.T27DustFactory.contentFloor = contentFloor;
    api.T27DustFactory.baselineFloor = baselineFloor;
    api.T27DustFactory.detectPhone = detectPhone;
  }
}

if (typeof window !== "undefined") installSceneApi(window);
