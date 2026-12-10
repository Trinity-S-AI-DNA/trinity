// Cosmic silver dust: every nn-relu drawing is grains, not flat ink.
// particlesGL video mode resamples live SVG so the clock (punch, dim,
// hinge, ray) and the lesson chart still run. Text mode densifies glyphs.
// Mouse: grains scatter while the pointer moves, then ease back into the
// drawing when it stops or leaves (returnSpeed).
import particlesGL from "./vendor/particlesGL.js";

const SILVER = "#f4f7fb";
const TEXT = "#f7f9fb";
const DUST_SVG =
  "svg.nn-tv, svg.nn-dust, svg.dk-svg, svg.ig-triptych-svg, .ls-chart > svg";

const plates = [];
let dustSeq = 0;
let wordFx = null;
let loopOn = false;
let busy = false;
let readyResolve = () => {};

if (typeof window !== "undefined") {
  window.__dustReady = new Promise((resolve) => {
    readyResolve = resolve;
  });
}

function isGold(c) {
  const m = String(c).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return /e4b15a/i.test(String(c));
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
  const sampleW = aspect >= 1 ? 2048 : Math.round(2048 * aspect);
  const sampleH = aspect >= 1 ? Math.round(2048 / aspect) : 2048;
  // Dense enough that strokes read as continuous lines, not a jagged stair.
  return Math.min(visW / sampleW, visH / sampleH) * 0.62;
}

function cloudHold() {
  return /[?&]phase=cloud\b/.test(location.search);
}

// Shelf poses for the three acts — never bake a mid-flight nnPlace frame,
// or the dust cloud sits on a staircase instead of one axis.
const SHELF = {
  "act-a": "translate(40px, 250px) scale(1)",
  "act-b": "translate(600px, 250px) scale(1)",
  "act-c": "translate(1160px, 250px) scale(1)",
};

const DESK_VIEWBOX = "0 0 1600 900";

function lockTriptychShelf(svg) {
  if (!svg || svg.classList.contains("nn-tv--shelf")) return;
  svg.classList.add("nn-tv--shelf");
  svg.setAttribute("viewBox", DESK_VIEWBOX);
  const fig = svg.closest(".ig-triptych");
  if (fig) fig.dataset.tripMode = "desk";
}

function bakeSvg(svg) {
  const clone = svg.cloneNode(true);
  clone.setAttribute("viewBox", DESK_VIEWBOX);
  const style = clone.querySelector("style");
  if (style && style.textContent) {
    style.textContent = style.textContent.replace(/animation\s*:[^;]*;/g, "animation:none;");
  }
  const live = svg.querySelectorAll("*");
  const copy = clone.querySelectorAll("*");
  const kill = [];
  for (let i = 0; i < live.length; i++) {
    const src = live[i];
    const el = copy[i];
    const cs = getComputedStyle(src);
    const tag = src.localName;
    el.style.animation = "none";
    // Drop the inactive language so EN+RU never ghost on top of each other.
    // Do not use visibility — hidePlate hides the live SVG; descendants then
    // compute as hidden and the bake clone would be empty (black video).
    if (cs.display === "none") {
      kill.push(el);
      continue;
    }
    el.style.visibility = "visible";
    const shelf = src.classList && [...src.classList].map((c) => SHELF[c]).find(Boolean);
    if (shelf) {
      el.style.transform = shelf;
      // Full shelf: never bake a waiting plate at .18 opacity.
      el.style.opacity = "1";
    } else if (
      src.classList &&
      (src.classList.contains("a-gate") ||
        src.classList.contains("c-gate") ||
        src.classList.contains("a-spike") ||
        src.classList.contains("a-shadow") ||
        src.classList.contains("b-hinge"))
    ) {
      // Rest pose on the shared origin — no mid-spike / mid-swing bake.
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
      const px = parseFloat(cs.fontSize) || 18;
      const sub = src.classList && src.classList.contains("sub");
      el.style.fontSize = (sub ? px * 1.2 : px) + "px";
      el.style.fontWeight = sub ? "600" : "700";
      el.style.letterSpacing = cs.letterSpacing;
      el.style.fill = isGold(cs.fill) ? cs.fill : TEXT;
      el.style.stroke = "none";
      el.style.paintOrder = "normal";
      continue;
    }
    if (cs.stroke && cs.stroke !== "none") {
      el.style.stroke = isGold(cs.stroke) ? "#e4b15a" : SILVER;
      // Slightly thicker so particle grains form a straight ribbon, not a stair.
      const sw = parseFloat(cs.strokeWidth) || 2;
      el.style.strokeWidth = String(Math.max(sw * 1.35, sw + 1.2));
      el.style.strokeLinecap = "round";
      el.style.strokeLinejoin = "round";
      // Prefer solid strokes in the dust bake — dash mid-draw looks broken.
      el.style.strokeDasharray = "none";
      el.style.strokeDashoffset = "0";
    }
    if (cs.fill && cs.fill !== "none") {
      if (isGold(cs.fill)) el.style.fill = "#e4b15a";
      else if (isBlack(cs.fill)) el.style.fill = "none";
      else el.style.fill = SILVER;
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
  const box = svg.getBoundingClientRect();
  if (box.width < 24 || box.height < 24) return null;
  lockTriptychShelf(svg);
  svg.dataset.dust = "1";
  svg.classList.add("nn-dust");
  const host = svg.parentElement || svg;
  if (getComputedStyle(host).position === "static") host.style.position = "relative";
  const canvas = document.createElement("canvas");
  const vb = (svg.getAttribute("viewBox") || "0 0 1600 900").trim().split(/[\s,]+/).map(Number);
  const aspect = vb.length === 4 && vb[3] ? vb[2] / vb[3] : box.width / Math.max(box.height, 1);
  const long = 1280;
  canvas.width = aspect >= 1 ? long : Math.round(long * aspect);
  canvas.height = aspect >= 1 ? Math.round(long / aspect) : long;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const stream = canvas.captureStream(0);
  const track = stream.getVideoTracks()[0];
  const video = document.createElement("video");
  const id = "nn-dust-" + ++dustSeq;
  video.id = id;
  video.className = "nn-dust-src";
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.srcObject = stream;
  video.setAttribute("aria-hidden", "true");
  video.style.cssText =
    "position:absolute;opacity:0;pointer-events:none;margin:0;padding:0;border:0";
  host.appendChild(video);
  const place = () => {
    const hr = host.getBoundingClientRect();
    const sr = svg.getBoundingClientRect();
    video.style.left = sr.left - hr.left + "px";
    video.style.top = sr.top - hr.top + "px";
    video.style.width = Math.max(1, sr.width) + "px";
    video.style.height = Math.max(1, sr.height) + "px";
  };
  place();
  const item = { svg, video, canvas, ctx, track, aspect, id, fx: null };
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
      const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml;charset=utf-8" }));
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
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
  // Full hide — opacity alone still ghosted under the WebGL canvas.
  item.svg.style.opacity = "0";
  item.svg.style.visibility = "hidden";
  item.svg.setAttribute("aria-hidden", "true");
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
  return {
    target: "#" + item.id,
    character: "●",
    fontSize: 40,
    fontFamily: "Inter, system-ui, sans-serif",
    particleSize: 0.0036,
    particleSpacing: spacingFor(item.aspect),
    particleColor: "sample",
    sampling: 1,
    tilt: false,
    cloud: 1.15,
    gather: true,
    cloudHold: 700,
    gatherMs: held ? 120000 : 2000,
    // Soft mouse only — hard scatter made the assemble look crooked.
    displaceStrength: held ? 0 : 0.32,
    displaceRadius: held ? 0 : 0.11,
    velocityInfluence: 0.22,
    returnSpeed: held ? 0 : 0.085,
    videoUpdateRate: 160,
  };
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
    const timer = setTimeout(resolve, 1600);
    const opts = plateOptions(item);
    opts.on = {
      init() {
        hidePlate(item);
        if (/[?&]proof=1\b/.test(location.search)) {
          const c = document.querySelector(`canvas[data-particles-target="${item.id}"]`)
            || item.video.parentElement?.querySelector("canvas[data-particles-target]");
          shootGather(c, "cloud-" + item.id);
          setTimeout(() => shootGather(c, "form-" + item.id), 1600);
        }
        clearTimeout(timer);
        resolve();
      },
    };
    item.fx = particlesGL(opts);
    if (!item.fx) resolve();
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
        // Slower resample = fewer ghost trails while plates animate.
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
  let nodes = [];
  if (root && root.matches && root.matches(".pgl-clip, .dust-word, .nn-ask")) nodes = [root];
  else if (root && root.querySelectorAll) {
    nodes = [...root.querySelectorAll(".pgl-clip, .dust-word, .nn-ask")];
  } else {
    nodes = [...document.querySelectorAll(".pgl-clip, .dust-word, .nn-ask")];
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
  // One particlesGL call covers every matching live node not yet dusted as
  // words — mark with a unique class so we can target only this batch.
  const batch = "dust-word-b" + Date.now().toString(36);
  for (const el of live) el.classList.add(batch);
  wordFx = particlesGL({
    target: "." + batch,
    character: "●",
    fontSize: 64,
    fontFamily: "Inter, system-ui, sans-serif",
    particleSize: Math.min(0.045, grainFor(live[0])),
    particleColor: "#f7f9fb",
    sampling: 1,
    tilt: false,
    cloud: 1.7,
    gather: true,
    cloudHold: 700,
    gatherMs: 2200,
    displaceStrength: held ? 0 : 0.28,
    displaceRadius: held ? 0 : 0.11,
    velocityInfluence: 0.3,
    returnSpeed: held ? 0 : 0.07,
  });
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
    scope.querySelectorAll(DUST_SVG).forEach(add);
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

if (typeof window !== "undefined") {
  window.__dustFlush = flush;
  window.T27Dust = { mount, flush, words: startWords };
}

export { mount, flush, startWords as words };
