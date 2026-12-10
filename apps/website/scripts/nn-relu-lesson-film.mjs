// nn-relu Film tab. Not a PNG slideshow.
// Parts punch to center, draw, then settle — the same grammar as tv.svg.
// Owner lipsync is a circular capture in the corner (Reels face-cam).
//   node scripts/nn-relu-lesson-film.mjs
//   node scripts/nn-relu-lesson-film.mjs --smoke
import { spawn, execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync, copyFileSync, rmSync, existsSync, statSync } from 'node:fs'
import { join } from 'node:path'

const SHELL = process.env.HOME
  + '/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell'
const COMET = '/Applications/Comet.app/Contents/MacOS/Comet'
const HS = existsSync(SHELL) ? SHELL : COMET
const SITE = '/Users/playra/trinity/apps/website'
const TV = join(SITE, 'public/widgets/nn-relu/tv.svg')
const LIP = join(SITE, 'public/media/owner-lipsync/nn-relu')
const OUT_PUBLIC = join(SITE, 'public/media/lesson-film/nn-relu')
const OUT_DIST = join(SITE, 'dist/media/lesson-film/nn-relu')
const PROOF = '/tmp/nn-film-proof'
const WORK = '/tmp/nn-film-build'
const PORT = 9347
const SMOKE = process.argv.includes('--smoke')

const CH = 3.85
const XF = 0.55
const STEP = +(CH - XF).toFixed(3)
const END = 2.45
const END_AT = +(STEP * 2 + (CH - XF)).toFixed(3)
const TOTAL = +(END_AT + END).toFixed(3)
const FPS = 30
const CLOCK12 = 12

// Kinetic type = the lesson beats (ReLU gate), not a marketing punchline.
// Must match SAY_ASK / triptych panels / SAY_NOTE in nn-relu.t27.
const LINES = {
  en: [
    { k: '01   TRIPTYCH', words: ['Below', 'zero', '\u2192', '0'], run: 'a neuron zeros the negative' },
    { k: '02   LESSON', words: ['At', 'zero,', 'the', 'hinge'], run: 'leaky slope keeps the gradient' },
    { k: '03   SPEC', words: ['Above', 'zero', 'passes'], run: 'relu_activation.t27' },
  ],
  ru: [
    { k: '01   \u0422\u0420\u0418\u041f\u0422\u0418\u0425', words: ['\u041c\u0438\u043d\u0443\u0441', '\u2192', '\u043d\u043e\u043b\u044c'], run: '\u043d\u0435\u0439\u0440\u043e\u043d \u043e\u0431\u043d\u0443\u043b\u044f\u0435\u0442 \u043c\u0438\u043d\u0443\u0441' },
    { k: '02   \u0423\u0420\u041e\u041a', words: ['\u041d\u0430', '\u043d\u0443\u043b\u0435', '\u2014', '\u043f\u043e\u0440\u043e\u0433'], run: '\u0443\u0442\u0435\u0447\u043a\u0430 \u0434\u0435\u0440\u0436\u0438\u0442 \u0433\u0440\u0430\u0434\u0438\u0435\u043d\u0442' },
    { k: '03   \u0421\u041f\u0415\u041a\u0410', words: ['\u041f\u043b\u044e\u0441', '\u043f\u0440\u043e\u0445\u043e\u0434\u0438\u0442'], run: 'relu_activation.t27' },
  ],
}
// Spoken line per chapter (~3.4 s). Replaces the old T27F-basics reel words.
const VOICE_LINES = {
  ru: [
    '\u0427\u0442\u043e \u0434\u0435\u043b\u0430\u0435\u0442 \u043d\u0435\u0439\u0440\u043e\u043d \u0441 \u043c\u0438\u043d\u0443\u0441\u043e\u043c? \u041c\u0438\u043d\u0443\u0441 \u043e\u0431\u043d\u0443\u043b\u044f\u0435\u0442\u0441\u044f.',
    '\u041d\u0430 \u043d\u0443\u043b\u0435 \u2014 \u043f\u043e\u0440\u043e\u0433. \u0421\u043c\u043e\u0442\u0440\u0438 \u0438\u0437\u043b\u043e\u043c \u043d\u0430 \u0443\u0440\u043e\u043a\u0435.',
    '\u041f\u043b\u044e\u0441 \u043f\u0440\u043e\u0445\u043e\u0434\u0438\u0442. \u0421\u043f\u0435\u043a\u0430 \u0434\u0435\u0440\u0436\u0438\u0442 \u0437\u0430\u043a\u043e\u043d.',
  ],
  en: [
    'What does a neuron do with a negative? It becomes zero.',
    'At zero, the hinge. Watch the kink in the lesson.',
    'Above zero passes through. The spec holds the law.',
  ],
}
const FONT_DIR = join(SITE, 'public/fonts')
const outfitB64 = readFileSync(join(FONT_DIR, 'outfit-latin.woff2')).toString('base64')
const monoLatB64 = readFileSync(join(FONT_DIR, 'jetbrains-mono-latin.woff2')).toString('base64')
const monoCyrB64 = readFileSync(join(FONT_DIR, 'jetbrains-mono-cyrillic.woff2')).toString('base64')
const AVATAR_B64 = readFileSync(join(SITE, 'public/ghashtag-avatar.jpg')).toString('base64')

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
function ffmpeg(args) {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], { stdio: 'inherit' })
}
function ffprobe(file) {
  return execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration:stream=width,height,codec_name',
    '-of', 'compact', file,
  ], { encoding: 'utf8' }).trim()
}

const tvRaw = readFileSync(TV, 'utf8')
const tvStyle = tvRaw.match(/<style>([\s\S]*?)<\/style>/)[1]
const baseLook = tvStyle.slice(0, tvStyle.indexOf('@media'))
const keyframes = tvStyle.slice(tvStyle.indexOf('@keyframes'))
function geometry() {
  return tvRaw.replace(/<style>[\s\S]*?<\/style>/, '')
}

function sec(original, shift) {
  return (original * (CH / CLOCK12) + shift).toFixed(3)
}
function one(name, original, shift) {
  return `${name} ${CH.toFixed(3)}s linear ${sec(original, shift)}s both`
}
function pair(place, pDelay, fade, fDelay, shift) {
  return `${one(place, pDelay, shift)},${one(fade, fDelay, shift)}`
}

const PLATES = [
  ['act-a', 'nnPlaceA', 'nnFadeA', 'nnPlaceAPhone', 0, 0],
  ['act-b', 'nnPlaceB', 'nnFadeB', 'nnPlaceBPhone', 2.4, 0],
  ['act-c', 'nnPlaceC', 'nnFadeC', 'nnPlaceCPhone', 5.35, 0],
]
const DRAWS = [
  ['a-gate', 'nnDrop', 0.04], ['a-rail', 'nnDrawFast', 0.02],
  ['a-b1', 'nnDraw', 0.06], ['a-b2', 'nnDraw', 0.14], ['a-b3', 'nnDraw', 0.28],
  ['a-b4', 'nnDraw', 0.39], ['a-b5', 'nnDraw', 0.55], ['a-b6', 'nnDraw', 0.66],
  ['a-b7', 'nnDraw', 0.84],
  ['a-s1', 'nnSpike', 0.32], ['a-s2', 'nnSpike', 0.4], ['a-s3', 'nnSpike', 0.5],
  ['a-s4', 'nnSpike', 0.58], ['a-s5', 'nnSpike', 0.68], ['a-s6', 'nnSpike', 0.76],
  ['a-s7', 'nnSpike', 0.86],
  ['a-hatch', 'nnHatch', 0.12], ['a-shadow', 'nnShadow', 0.7], ['a-hit', 'nnHit', 1.2],
  ['b-axis', 'nnDrawFast', 2.55], ['b-left', 'nnDraw', 2.78], ['b-hinge', 'nnSwing', 2.7],
  ['b-arm', 'nnDrawSlow', 3.05], ['b-cal', 'nnDraw', 3.55], ['b-cross', 'nnDrawFast', 4.15],
  ['b-joint', 'nnJoint', 3.35],
  ['c-rail', 'nnDrawFast', 5.48], ['c-bar', 'nnDraw', 5.55], ['c-gate', 'nnLift', 5.85],
  ['c-slope', 'nnDrawSlow', 6.2], ['c-ray', 'nnRay', 6.6],
]
const DELAY_ONLY = [
  ['a-rail2', 0.46], ['c-b2', 5.7], ['c-b3', 5.92], ['c-b4', 6.08], ['c-b5', 6.28],
]
const HOLDS = [
  ['a-lbl', 0.55], ['a-sub', 0.7],
  ['b-lbl', 2.9], ['b-sub', 3.05],
  ['c-lbl', 6.3], ['c-sub', 6.5],
]

function chapterCss(id, shift) {
  let css = ''
  // Shelf holds — do NOT run nnPlace zoom inside a chapter. Compressing the
  // 12s place clock into 3.85s made t=0 a teleport and the three panels climb
  // a staircase while the voice was still talking.
  for (const [cls] of PLATES) {
    css += `#${id} .${cls}{animation:none}\n`
  }
  css += `#${id} .act-a{transform:translate(40px,250px) scale(1);opacity:1}\n`
  css += `#${id} .act-b{transform:translate(600px,250px) scale(1);opacity:1}\n`
  css += `#${id} .act-c{transform:translate(1160px,250px) scale(1);opacity:1}\n`
  // Chapter type owns the words — hide per-panel labels so they never collide.
  css += `#${id} .lbl,#${id} .sub{opacity:0 !important;animation:none !important}\n`
  css += `#${id}[data-trip-mode="phone"] .act-a{transform:translate(160px,40px) scale(1.45)}\n`
  css += `#${id}[data-trip-mode="phone"] .act-b{transform:translate(160px,660px) scale(1.45)}\n`
  css += `#${id}[data-trip-mode="phone"] .act-c{transform:translate(160px,1280px) scale(1.45)}\n`
  for (const [cls, name, at] of DRAWS) css += `#${id} .${cls}{animation:${one(name, at, shift)}}\n`
  for (const [cls, at] of DELAY_ONLY) css += `#${id} .${cls}{animation-delay:${sec(at, shift)}s}\n`
  for (const [cls, at] of HOLDS) css += `#${id} .${cls}{animation:${one('nnLabHold', at, shift)}}\n`
  return css
}
function extraDraws(id, shift, rows) {
  return rows.map(([cls, name, at]) => `#${id} .${cls}{animation:${one(name, at, shift)}}`).join('\n')
}

function lessonSvg(lang) {
  const L = lang === 'ru'
    ? { a: 'A  \u0418\u0417\u041b\u041e\u041c', as: '0.1, \u043f\u043e\u0442\u043e\u043c 1', b: 'B  \u0412\u042b\u0425\u041e\u0414', bs: '\u043c\u0438\u043d\u0443\u0441 \u0436\u0438\u0432', c: 'C  \u041f\u0410\u0427\u041a\u0410', cs: '-2  0  2' }
    : { a: 'A  KINK', as: '0.1, then 1', b: 'B  OUTPUT', bs: 'negative lives', c: 'C  BATCH', cs: '-2  0  2' }
  return `<svg class="nn-tv" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet">
    <g class="act-a"><rect class="plate" width="400" height="400"/>
      <path class="ink wD draw lk-ax" pathLength="1" d="M36 280 H364"/>
      <path class="ink wD draw lk-ay" pathLength="1" d="M200 36 V364"/>
      <path class="ink wA draw lk-curve" pathLength="1" d="M36 304 L200 280 L364 40"/>
      <circle class="b-joint lk-joint" cx="200" cy="280" r="8"/>
      <text class="lbl a-lbl" x="22" y="40">${L.a}</text>
      <text class="sub a-sub" x="22" y="62">${L.as}</text></g>
    <g class="act-b"><rect class="plate" width="400" height="400"/>
      <path class="ink wC draw lk-flat" pathLength="1" d="M48 250 H200"/>
      <path class="ink wA draw lk-rise" pathLength="1" d="M200 250 L340 70"/>
      <circle class="b-joint lk-jointb" cx="200" cy="250" r="7"/>
      <text class="lbl lk-num" x="36" y="210">-0.200</text>
      <text class="sub a-sub" x="22" y="62">${L.b}</text>
      <text class="sub b-sub" x="22" y="340">${L.bs}</text></g>
    <g class="act-c"><rect class="plate" width="400" height="400"/>
      <path class="ink wB draw lk-t1" pathLength="1" d="M80 300 V248"/>
      <path class="ink wC draw lk-t2" pathLength="1" d="M170 300 V292"/>
      <path class="ink wA draw lk-t3" pathLength="1" d="M260 300 V80"/>
      <text class="lbl c-lbl" x="22" y="40">${L.c}</text>
      <text class="sub c-sub" x="22" y="62">${L.cs}</text>
      <text class="sub lk-vals" x="40" y="340">-0.20  0.00  2.00</text></g>
  </svg>`
}

function specSvg(lang) {
  const L = lang === 'ru'
    ? { a: 'A  \u0421\u041f\u0415\u041a\u0410', as: 'relu_activation.t27', b: 'B  \u0414\u0415\u0420\u0415\u0412\u041e', bs: '391 \u0443\u0437\u043b\u043e\u0432', c: 'C  \u0411\u0410\u0419\u0422\u042b', cs: '7 \u0431\u044d\u043a\u0435\u043d\u0434\u043e\u0432' }
    : { a: 'A  SPEC', as: 'relu_activation.t27', b: 'B  TREE', bs: '391 nodes', c: 'C  BYTES', cs: '7 backends' }
  const backs = [['verilog', 8333], ['c', 5687], ['zig', 5673], ['rust', 3829], ['js', 3446]]
  const rows = backs.map(([name, n], i) => {
    const w = Math.round(36 + (n / 8333) * 300)
    const y = 108 + i * 46
    return `<rect class="sp-bar sp-b${i}" x="36" y="${y}" width="${w}" height="14" fill="#e8e4d8"/>
      <text class="sub sp-lab${i}" x="36" y="${y - 4}">${name} ${n}</text>`
  }).join('')
  return `<svg class="nn-tv" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet">
    <g class="act-a"><rect class="plate" width="400" height="400"/>
      <path class="ink wC draw sp-l1" pathLength="1" d="M36 120 H340"/>
      <path class="ink wB draw sp-l2" pathLength="1" d="M36 168 H260"/>
      <path class="ink wA draw sp-l3" pathLength="1" d="M36 216 H310"/>
      <path class="ink wC draw sp-l4" pathLength="1" d="M36 264 H200"/>
      <text class="lbl a-lbl" x="22" y="40">${L.a}</text>
      <text class="sub a-sub" x="22" y="62">${L.as}</text></g>
    <g class="act-b"><rect class="plate" width="400" height="400"/>
      <rect class="sp-seg sp-s0" x="28" y="150" width="84" height="26" fill="#7dffb2"/>
      <rect class="sp-seg sp-s1" x="116" y="150" width="64" height="26" fill="#e4b15a"/>
      <rect class="sp-seg sp-s2" x="184" y="150" width="96" height="26" fill="#ff8ec4"/>
      <rect class="sp-seg sp-s3" x="284" y="150" width="84" height="26" fill="#7ad7ff"/>
      <rect class="sp-seg sp-s4" x="28" y="186" width="120" height="16" fill="#7dffb2"/>
      <rect class="sp-seg sp-s5" x="152" y="186" width="56" height="16" fill="#e4b15a"/>
      <rect class="sp-seg sp-s6" x="212" y="186" width="156" height="16" fill="#7ad7ff"/>
      <text class="lbl b-lbl" x="22" y="40">${L.b}</text>
      <text class="sub b-sub" x="22" y="62">${L.bs}</text></g>
    <g class="act-c"><rect class="plate" width="400" height="400"/>
      ${rows}
      <text class="lbl c-lbl" x="22" y="40">${L.c}</text>
      <text class="sub c-sub" x="22" y="62">${L.cs}</text></g>
  </svg>`
}

const LESSON_DRAWS = [
  ['lk-ax', 'nnDrawFast', 0.04], ['lk-ay', 'nnDrawFast', 0.1],
  ['lk-curve', 'nnDrawSlow', 0.2], ['lk-joint', 'nnJoint', 0.55],
  ['lk-flat', 'nnDraw', 2.6], ['lk-rise', 'nnDrawSlow', 3.05], ['lk-jointb', 'nnJoint', 3.3],
  ['lk-num', 'nnLabHold', 2.85],
  ['lk-t1', 'nnDraw', 5.55], ['lk-t2', 'nnDraw', 5.75], ['lk-t3', 'nnDraw', 6.0],
  ['lk-vals', 'nnLabHold', 6.4],
]
const SPEC_DRAWS = [
  ['sp-l1', 'nnDraw', 0.08], ['sp-l2', 'nnDraw', 0.2], ['sp-l3', 'nnDraw', 0.34], ['sp-l4', 'nnDraw', 0.5],
  ['sp-s0', 'nnBar', 2.55], ['sp-s1', 'nnBar', 2.72], ['sp-s2', 'nnBar', 2.96],
  ['sp-s3', 'nnBar', 3.18], ['sp-s4', 'nnBar', 3.4], ['sp-s5', 'nnBar', 3.58], ['sp-s6', 'nnBar', 3.8],
  ['sp-b0', 'nnBar', 5.5], ['sp-b1', 'nnBar', 5.7], ['sp-b2', 'nnBar', 5.92],
  ['sp-b3', 'nnBar', 6.16], ['sp-b4', 'nnBar', 6.4],
  ['sp-lab0', 'nnLabHold', 5.7], ['sp-lab1', 'nnLabHold', 5.9], ['sp-lab2', 'nnLabHold', 6.1],
  ['sp-lab3', 'nnLabHold', 6.3], ['sp-lab4', 'nnLabHold', 6.5],
]

function ruTriptych(svg) {
  return svg
    .replace('A  NEGATIVE', 'A  \u041c\u0418\u041d\u0423\u0421')
    .replace('B  THRESHOLD', 'B  \u041f\u041e\u0420\u041e\u0413')
    .replace('x = 0  hinge', 'x = 0  \u0448\u0430\u0440\u043d\u0438\u0440')
    .replace('C  POSITIVE', 'C  \u041f\u041b\u042e\u0421')
}

function fitSvg(svg, port) {
  const vb = port ? '0 0 900 1900' : '0 0 1600 900'
  const fit = port ? 'xMidYMid slice' : 'xMidYMid meet'
  return svg
    .replace(/viewBox="[^"]*"/, `viewBox="${vb}"`)
    .replace(/preserveAspectRatio="[^"]*"/, `preserveAspectRatio="${fit}"`)
}

function typeBlock(line, _t0, size) {
  const phrase = line.words.join(' ')
  const sub = Math.max(28, Math.round(size * 0.42))
  return `<div class="type"><p class="kicker"><span>${line.k}</span></p><h1 class="hero dust-word" style="font-size:${size}px">${phrase}</h1><i class="rule"></i><p class="sub dust-word" style="font-size:${sub}px">${line.run}</p></div>`
}
function typeDelays() {
  const starts = [0, STEP, STEP * 2]
  let css = ''
  for (let c = 0; c < 3; c++) {
    const shift = starts[c]
    const n = Math.max(LINES.en[c].words.length, LINES.ru[c].words.length)
    css += `#ch${c} .kicker span{animation-delay:${shift.toFixed(3)}s}\n`
    css += `#ch${c} .rule{animation-delay:${(shift + 0.06).toFixed(3)}s}\n`
    css += `#ch${c} .run span{animation-delay:${(shift + 0.12).toFixed(3)}s}\n`
    for (let i = 0; i < n; i++) {
      css += `#ch${c} .w${i}>span{animation-delay:${(shift + 0.04 + i * 0.13).toFixed(3)}s}\n`
    }
  }
  return css
}

function page({ lang, aspect }) {
  const port = aspect === 'port'
  const mode = port ? ' data-trip-mode="phone"' : ''
  const lines = LINES[lang]
  let trip = geometry()
  if (lang === 'ru') trip = ruTriptych(trip)
  trip = fitSvg(trip, port)
  const css = `
${baseLook}
${keyframes}
@keyframes nnLabHold{0%{opacity:0;animation-timing-function:cubic-bezier(.23,1,.32,1)}6%{opacity:1}100%{opacity:1}}
@keyframes nnBar{0%{transform:scaleX(.08);opacity:0;animation-timing-function:cubic-bezier(.16,.8,.22,1)}8%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:1}}
.sp-seg,.sp-bar{transform-box:fill-box;transform-origin:0% 50%}
@font-face{font-family:Outfit;src:url(data:font/woff2;base64,${outfitB64}) format('woff2');font-weight:100 900;font-display:block}
@font-face{font-family:"JetBrains Mono";src:url(data:font/woff2;base64,${monoLatB64}) format('woff2');font-weight:500;unicode-range:U+0000-00FF}
@font-face{font-family:"JetBrains Mono";src:url(data:font/woff2;base64,${monoCyrB64}) format('woff2');font-weight:500;unicode-range:U+0400-04FF}
html,body{margin:0;height:100%;background:#000;overflow:hidden}
.nn-tv{background:transparent}
#orbs{position:absolute;inset:0;z-index:0;display:block;background:#000}
.stage{position:absolute;inset:0;z-index:1;background:transparent;overflow:hidden}
.chapter{position:absolute;inset:0}
#ch0{opacity:1}#ch1,#ch2{opacity:0}
.world{position:absolute;inset:0;transform-origin:50% 46%}
.world svg{display:block;width:100%;height:100%}
.type{position:absolute;z-index:5;left:48px;top:36px;width:52%;color:#f7f9fb;pointer-events:none;overflow:visible}
.plate{fill:none;stroke:none}
.port .type{left:28px;top:12%;width:78%}
.kicker{margin:0 0 10px;overflow:hidden;height:28px}
.kicker span{display:inline-block;font:700 18px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:-0.4px;color:#f7f9fb;border-top:0;padding-top:0;transform:translateX(-108%);animation:kickIn .48s cubic-bezier(.16,.8,.22,1) both}
.dust-word{display:block;width:max-content;max-width:100%;margin:0;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;font-weight:800;line-height:1.25;letter-spacing:-.04em;color:#f7f9fb}
.sub.dust-word{font-weight:700;margin-top:8px}
.ct{display:block;background:transparent}
.rule{display:block;height:1px;width:42%;margin:10px 0 8px;background:#d5dee8;transform:scaleX(0);transform-origin:0 50%;animation:ruleIn .55s cubic-bezier(.16,.8,.22,1) both}
@keyframes nnDraw{0%{stroke-dasharray:.02 .06;stroke-dashoffset:.3}22%{stroke-dasharray:1 0;stroke-dashoffset:0}100%{stroke-dasharray:1 0;stroke-dashoffset:0}}
@keyframes nnDrawFast{0%{stroke-dasharray:.02 .05;stroke-dashoffset:.2}12%{stroke-dasharray:1 0;stroke-dashoffset:0}100%{stroke-dasharray:1 0;stroke-dashoffset:0}}
@keyframes nnDrawSlow{0%{stroke-dasharray:.015 .07;stroke-dashoffset:.4}30%{stroke-dasharray:1 0;stroke-dashoffset:0}100%{stroke-dasharray:1 0;stroke-dashoffset:0}}
@keyframes kickIn{to{transform:translateX(0)}}
@keyframes wordIn{to{transform:translateY(0)}}
@keyframes ruleIn{to{transform:scaleX(1)}}
@keyframes runLine{from{transform:translateX(8%)}to{transform:translateX(-48%)}}
.end{position:absolute;inset:0;z-index:6;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;opacity:0;pointer-events:none;box-sizing:border-box;padding:0 7% 10%}
.port .end{justify-content:flex-start;padding:12% 8% 24%}
.end-glow{position:absolute;width:42%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.28) 0%,rgba(255,255,255,.08) 42%,rgba(255,255,255,0) 70%);transform:scale(.7)}
.port .end-glow{width:70%;top:10%}
.mark{width:220px;aspect-ratio:1;position:relative}
.port .mark{width:250px;margin-top:8px}
.mark svg{width:100%;height:100%;display:block;overflow:visible}
.mark path{fill:#fff;opacity:0;animation:petal .5s cubic-bezier(.16,.8,.22,1) both}
.cta{position:relative;text-align:center;margin-top:2px;width:min(640px,86%)}
.cta .kicker{height:auto;margin:0 0 14px;overflow:visible}
.cta{display:flex;flex-direction:column;align-items:center}
.cta .kicker span{border-top:0;padding-top:0;letter-spacing:-0.5px;font-size:22px;font-weight:600;line-height:1;color:#e7eef4;-webkit-text-fill-color:#e7eef4;text-shadow:none}
.port .cta .kicker span{font-size:26px;letter-spacing:-0.5px}
.cta .ct{margin-left:auto;margin-right:auto}
@keyframes petal{to{opacity:1}}
${chapterCss('ch0', 0)}
${chapterCss('ch1', STEP)}
${chapterCss('ch2', STEP * 2)}
${extraDraws('ch1', STEP, LESSON_DRAWS)}
${extraDraws('ch2', STEP * 2, SPEC_DRAWS)}
${typeDelays()}
#end .kicker span{animation-delay:${(END_AT + 0.18).toFixed(3)}s}
#end .w0>span{animation-delay:${(END_AT + 0.28).toFixed(3)}s}
#end .w1>span{animation-delay:${(END_AT + 0.4).toFixed(3)}s}
#end .w2>span{animation-delay:${(END_AT + 0.52).toFixed(3)}s}
#end .sub span{animation-delay:${(END_AT + 0.66).toFixed(3)}s}
`
  const END_CARD = {
  en: { k: 'T27', words: ['Open', 'the', 'lesson.'], sub: 'Ask in the chat.' },
  ru: { k: 'T27', words: ['\u041e\u0442\u043a\u0440\u043e\u0439', '\u0443\u0440\u043e\u043a.'], sub: '\u0421\u043f\u0440\u043e\u0441\u0438 \u0432 \u0447\u0430\u0442\u0435.' },
}
function logoSvg() {
  const raw = readFileSync(join(SITE, 'public/trinity-logo-with-label.svg'), 'utf8')
  const paths = [...raw.matchAll(/d="([^"]+)"/g)].map((m) => m[1]).filter((d) => d.length < 400)
  const body = paths.map((d, i) => `<path style="animation-delay:${(END_AT + 0.08 + i * 0.012).toFixed(3)}s" d="${d}"/>`).join('')
  return `<svg viewBox="281.493 192.704 526.108 526.108" aria-hidden="true">${body}</svg>`
}
function endBlock(line) {
  const phrase = line.words.join(' ')
  const hero = port ? 58 : 72
  const sub = port ? 28 : 32
  return `<div id="end" class="end"><div class="end-glow"></div><div class="mark">${logoSvg()}</div><div class="cta"><p class="kicker"><span>${line.k}</span></p><h1 class="hero dust-word" style="font-size:${hero}px">${phrase}</h1><p class="sub dust-word" style="font-size:${sub}px">${line.sub}</p></div></div>`
}

const seekJs = `
const CH=${CH}, XF=${XF}, STEP=${STEP}, TOTAL=${TOTAL}, END_AT=${END_AT};
const smooth=(u)=>u*u*(3-2*u);
function glow(ctx,x,y,r,a){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'rgba(255,255,255,'+a+')');
  g.addColorStop(0.42,'rgba(255,255,255,'+(a*0.28)+')');
  g.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=g;
  ctx.beginPath(); ctx.arc(x,y,r,0,6.2832); ctx.fill();
}
function dot(ctx,x,y,r,a){
  ctx.fillStyle='rgba(255,255,255,'+a+')';
  ctx.beginPath(); ctx.arc(x,y,r,0,6.2832); ctx.fill();
}
function drawOrbs(t){
  const c=document.getElementById('orbs');
  if(!c) return;
  const w=window.innerWidth, h=window.innerHeight;
  if(c.width!==w) c.width=w;
  if(c.height!==h) c.height=h;
  const ctx=c.getContext('2d');
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle='#000';
  ctx.fillRect(0,0,w,h);
  const port=h>w;
  const ax=port?w*0.78:w*0.8, ay=port?h*0.22:h*0.3;
  const bx=port?w*0.22:w*0.62, by=port?h*0.58:h*0.78;
  const R=Math.min(w,h)*(port?0.22:0.2);
  glow(ctx, ax+Math.sin(t*0.18)*6, ay+Math.cos(t*0.14)*5, R*2.0, 0.09);
  glow(ctx, bx, by, R*1.2, 0.04);
  const tilt=0.45, rot=t*0.22;
  for(let i=1;i<6;i++){
    const lat=(i/6-0.5)*Math.PI;
    for(let j=0;j<12;j++){
      const lon=j/12*6.2832+rot;
      const x=Math.cos(lat)*Math.sin(lon);
      const y=Math.sin(lat);
      const z=Math.cos(lat)*Math.cos(lon);
      const y2=y*Math.cos(tilt)-z*Math.sin(tilt);
      const z2=y*Math.sin(tilt)+z*Math.cos(tilt);
      dot(ctx, ax+x*R, ay+y2*R, z2>0?1.1:0.55, z2>0?0.18+0.4*z2:0.08);
    }
  }
  ctx.strokeStyle='rgba(255,255,255,.35)';
  ctx.lineWidth=0.9;
  ctx.beginPath();
  const scan=t*0.55;
  for(let k=0;k<=28;k++){
    const lat=-1.5708+k/28*3.1416;
    const x=Math.cos(lat)*Math.sin(scan);
    const y=Math.sin(lat);
    const z=Math.cos(lat)*Math.cos(scan);
    const y2=y*Math.cos(tilt)-z*Math.sin(tilt);
    const px=ax+x*R, py=ay+y2*R;
    if(k===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
  }
  ctx.stroke();
  const rings=[[0.7,0.32,0.45],[1.05,0.22,0.7]];
  const r2=R*0.68;
  for(let n=0;n<rings.length;n++){
    const rx=rings[n][0], ry=rings[n][1], sp=rings[n][2];
    for(let i=0;i<10;i++){
      const a=t*sp+i/10*6.2832;
      dot(ctx, bx+Math.cos(a)*r2*rx, by+Math.sin(a)*r2*ry, 1.05, 0.4);
    }
  }
  for(let i=0;i<14;i++){
    const s=(i*97%100)/100;
    const px=(0.08+s*0.84)*w, py=((i*53%100)/100)*h;
    if(px<w*0.22 && py>h*0.62) continue;
    dot(ctx, px, py, 0.55, 0.16);
  }
}
const CT_FONT='ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';
const ctCache=new Map();
function ctSample(text,size,weight){
  const key=weight+'|'+size+'|'+text;
  if(ctCache.has(key)) return ctCache.get(key);
  const c=document.createElement('canvas');
  const ctx=c.getContext('2d');
  if(!ctx) return {w:64,h:64,pts:[],pad:8};
  ctx.font=weight+' '+size+'px '+CT_FONT;
  const m=ctx.measureText(text);
  const pad=10;
  const w=Math.ceil(m.width)+pad*2;
  const h=Math.ceil(size*1.4)+pad*2;
  c.width=w; c.height=h;
  ctx.font=weight+' '+size+'px '+CT_FONT;
  ctx.fillStyle='#fff';
  ctx.textBaseline='middle';
  ctx.fillText(text,pad,h*0.54);
  const pts=[];
  try {
    const img=ctx.getImageData(0,0,w,h).data;
    for(let y=0;y<h;y+=2){
      for(let x=0;x<w;x+=2){
        if(img[(y*w+x)*4+3]>140) pts.push(x,y);
      }
    }
  } catch (err) { window.__paintErr = String(err && err.message || err) }
  const rec={w:w,h:h,pts:pts,pad:pad};
  ctCache.set(key,rec);
  return rec;
}
function paintType(t){
  const nodes=document.querySelectorAll('canvas.ct');
  for(let n=0;n<nodes.length;n++){
    const canvas=nodes[n];
    const text=canvas.getAttribute('data-text')||'';
    const size=+canvas.getAttribute('data-size')||64;
    const weight=canvas.getAttribute('data-weight')||'600';
    const t0=+canvas.getAttribute('data-t0')||0;
    const local=t-t0;
    const u=Math.max(0,Math.min(1,(local+0.05)/0.62));
    const ease=u*u*(3-2*u);
    const rec=ctSample(text,size,weight);
    if(canvas.width!==rec.w) canvas.width=rec.w;
    if(canvas.height!==rec.h) canvas.height=rec.h;
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,rec.w,rec.h);
    ctx.font=weight+' '+size+'px '+CT_FONT;
    ctx.textBaseline='middle';
    ctx.fillStyle='rgba(214,222,230,'+(0.62+0.28*ease)+')';
    ctx.fillText(text,rec.pad,rec.h*0.54);
    ctx.fillStyle='#f5f8fb';
    const scatter=(1-ease)*7;
    const npts=rec.pts.length/2;
    for(let i=0;i<npts;i++){
      const hx=rec.pts[i*2];
      const hy=rec.pts[i*2+1];
      const j=i*12.9898;
      ctx.globalAlpha=0.72+0.28*ease;
      ctx.beginPath();
      ctx.arc(hx+Math.sin(j)*scatter, hy+Math.cos(j*1.17)*scatter, 0.95, 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha=1;
  }
}
function apply(t){
  drawOrbs(t);
  [0, STEP, STEP*2].forEach((st,i)=>{
    const el=document.getElementById('ch'+i);
    const local=t-st;
    let o=0;
    if(local>=-0.001 && local<=CH+0.001){
      if(i===0) o = local>CH-XF ? smooth(Math.max(0,(CH-local)/XF)) : 1;
      else {
        o=1;
        if(local<XF) o=smooth(Math.max(0,local)/XF);
        if(local>CH-XF) o=Math.min(o, smooth(Math.max(0,(CH-local)/XF)));
      }
    }
    el.style.opacity=String(Math.max(0,Math.min(1,o)));
    const u=Math.max(0,Math.min(1,local/0.7));
    const e=1-Math.pow(1-u,3);
    const world=el.querySelector('.world');
    // Almost flat — perspective tilt made the shelf look off-axis and busy.
    const sc=(1.04-0.04*e).toFixed(3);
    world.style.transform = local<0 ? 'scale(1)'
      : 'scale('+sc+')';
  });
  const end=document.getElementById('end');
  if(end){
    const local=t-END_AT;
    const u=Math.max(0, Math.min(1, local/0.72));
    const o=u*u*(3-2*u);
    end.style.opacity=String(o);
    const e=1-Math.pow(1-Math.min(1, Math.max(0, local)/0.9), 3);
    const mark=end.querySelector('.mark');
    const glow=end.querySelector('.end-glow');
    if(mark) mark.style.transform='scale('+(1.12-0.12*e).toFixed(3)+')';
    if(glow) glow.style.transform='scale('+(0.72+0.38*e).toFixed(3)+')';
  }
  try { paintType(t) } catch (err) { window.__paintErr = String(err && err.stack || err) }
}
window.__seek=(t)=>new Promise((resolve)=>{
  try {
    const anims=document.getAnimations();
    for (const a of anims){ try { a.pause(); a.currentTime=t*1000; } catch(e){} }
    apply(t);
    const done=()=>resolve(anims.length);
    requestAnimationFrame(()=>requestAnimationFrame(done));
  } catch (err) {
    window.__paintErr = String(err && err.stack || err);
    resolve(0);
  }
});
window.__arm=()=>{
  const anims=document.getAnimations();
  for (const a of anims){ try { a.pause(); a.currentTime=0; a.play(); } catch(e){} }
  const t0=performance.now();
  const step=()=>{
    const t=(performance.now()-t0)/1000;
    apply(t);
    if(t<TOTAL+0.25) requestAnimationFrame(step);
  };
  apply(0);
  requestAnimationFrame(step);
  return anims.length;
};
window.__ready=0;
requestAnimationFrame(()=>{ window.__ready=document.getAnimations().length; });
`
  return `<!doctype html><html lang="${lang}" class="${port ? 'port' : 'land'}"><head><meta charset="utf-8"><style>${css}</style></head>
<body><canvas id="orbs" width="${port ? 720 : 1280}" height="${port ? 1280 : 720}"></canvas><div class="stage ${port ? 'port' : 'land'}">
  <div id="ch0" class="chapter"${mode}><div class="world">${trip}</div>${typeBlock(lines[0], 0, port ? 54 : 68)}</div>
  <div id="ch1" class="chapter"${mode}><div class="world">${fitSvg(lessonSvg(lang), port)}</div>${typeBlock(lines[1], STEP, port ? 50 : 62)}</div>
  <div id="ch2" class="chapter"${mode}><div class="world">${fitSvg(specSvg(lang), port)}</div>${typeBlock(lines[2], STEP * 2, port ? 46 : 56)}</div>
  ${endBlock(END_CARD[lang])}
</div><script>${seekJs}</script></body></html>`
}

async function withChrome(fn) {
  if (!existsSync(HS)) throw new Error('missing headless shell')
  const profile = join(WORK, 'profile')
  rmSync(profile, { recursive: true, force: true })
  mkdirSync(profile, { recursive: true })
  const chromeArgs = [
    '--hide-scrollbars', '--enable-webgl', '--ignore-gpu-blocklist', '--no-first-run',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    '--window-size=1280,720', 'about:blank',
  ]
  if (!HS.includes('headless-shell')) chromeArgs.unshift('--headless=new')
  const chrome = spawn(HS, chromeArgs, { stdio: ['ignore', 'pipe', 'pipe'] })
  const kill = () => { try { chrome.kill('SIGKILL') } catch { /* gone */ } }
  try {
    for (let i = 0; i < 80; i++) {
      try {
        const r = await fetch(`http://127.0.0.1:${PORT}/json/version`)
        if (r.ok) { await r.json(); break }
      } catch { /* booting */ }
      if (i === 79) throw new Error('debug port did not open')
      await sleep(250)
    }
    const list = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json())
    const tab = list.find((t) => t.type === 'page')
    const ws = new WebSocket(tab.webSocketDebuggerUrl)
    await new Promise((res, rej) => {
      ws.addEventListener('open', res)
      ws.addEventListener('error', () => rej(new Error('cdp failed')))
    })
    let seq = 0
    const pending = new Map()
    const bucket = []
    let collect = false
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.method === 'Page.screencastFrame') {
        if (collect) bucket.push(Buffer.from(msg.params.data, 'base64'))
        const id = ++seq
        ws.send(JSON.stringify({
          id, method: 'Page.screencastFrameAck',
          params: { sessionId: msg.params.sessionId },
        }))
        return
      }
      if (msg.id && pending.has(msg.id)) {
        const p = pending.get(msg.id)
        pending.delete(msg.id)
        if (msg.error) p.reject(new Error(JSON.stringify(msg.error)))
        else p.resolve(msg.result)
      }
    })
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++seq
      pending.set(id, { resolve, reject })
      ws.send(JSON.stringify({ id, method, params }))
    })
    await send('Page.enable')
    await send('Runtime.enable')
    await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 1 } })
    const cam = {
      start() { bucket.length = 0; collect = true },
      take() { collect = false; return bucket.splice(0, bucket.length) },
    }
    await fn(send, cam)
    ws.close()
  } finally { kill() }
}

async function shoot(send, { lang, aspect, times, dir, png, pipe }) {
  const port = aspect === 'port'
  const [w, h] = port ? [720, 1280] : [1280, 720]
  const html = page({ lang, aspect })
  writeFileSync(join(WORK, `debug-${lang}-${aspect}.html`), html)
  await send('Emulation.setDeviceMetricsOverride', {
    width: w, height: h, deviceScaleFactor: 1, mobile: port,
  })
  const tree = await send('Page.getFrameTree')
  await send('Page.setDocumentContent', { frameId: tree.frameTree.frame.id, html })
  const jsStart = html.lastIndexOf('<script>')
  const js = html.slice(jsStart + 8, html.lastIndexOf('</script>'))
  // Film plates stay ink SVG — cosmic dust belongs on the interactive Triptych
  // tab. Baking particlesGL into the reel made t=0 a cloud and every seek stutter.
  const boot = await send('Runtime.evaluate', {
    expression: '(function(){\n' + js + '\n})()',
    returnByValue: true,
  })
  if (boot.exceptionDetails) throw new Error('boot ' + JSON.stringify(boot.exceptionDetails).slice(0, 400))
  await sleep(80)
  let ready = 0
  let diag = ''
  for (let i = 0; i < 40; i++) {
    const r = await send('Runtime.evaluate', {
      expression: 'JSON.stringify({ready:window.__ready||0,live:document.getAnimations().length,rules:(()=>{try{return document.styleSheets[0].cssRules.length}catch(e){return String(e)}})(),anim:(()=>{const e=document.querySelector("#ch0 .act-a");return e?getComputedStyle(e).animationName:"no-el"})()})',
      returnByValue: true,
    })
    diag = r.result?.value || ''
    try { const d = JSON.parse(diag); ready = d.ready || d.live || 0 } catch { ready = 0 }
    if (ready > 8) break
    await sleep(80)
  }
  if (ready < 8) throw new Error(`animations missing ${diag} ${lang} ${aspect}`)
  if (dir) mkdirSync(dir, { recursive: true })
  for (let i = 0; i < times.length; i++) {
    const r = await send('Runtime.evaluate', {
      expression: `window.__seek(${times[i]})`,
      returnByValue: true,
      awaitPromise: true,
    })
    if (r.exceptionDetails) throw new Error('seek ' + JSON.stringify(r.exceptionDetails).slice(0, 220))
    const shot = await send('Page.captureScreenshot', png ? { format: 'png' } : { format: 'jpeg', quality: 72 })
    const buf = Buffer.from(shot.data, 'base64')
    if (pipe) {
      if (!pipe.write(buf)) await new Promise((res) => pipe.once('drain', res))
    } else {
      const name = png ? `f${String(i).padStart(2, '0')}.png` : `f${String(i + 1).padStart(4, '0')}.jpg`
      writeFileSync(join(dir, name), buf)
    }
    if (i === 0) {
      const err = await send('Runtime.evaluate', { expression: 'window.__paintErr||""', returnByValue: true })
      if (err.result?.value) console.log('paint', err.result.value.slice(0, 300))
    }
    if (i % 40 === 0) console.log('frame', lang, aspect, i, '/', times.length)
  }
}

function faceBox(w, h) {
  const port = h > w
  const d = port ? 210 : 168
  const x = port ? 28 : 36
  const bottom = port ? Math.round(h * 0.76) : h - 32
  return { d, x, y: bottom - d }
}

function ensureMask(d) {
  const mask = join(WORK, `mask-${d}.png`)
  if (!existsSync(mask)) {
    const r = (d / 2 - 2).toFixed(1)
    ffmpeg([
      '-y', '-f', 'lavfi', '-i', `color=c=white:s=${d}x${d}`,
      '-vf', `format=gray,geq=lum='if(lte(hypot(X-W/2\\,Y-H/2)\\,${r})\\,255\\,0)'`,
      '-frames:v', '1', mask,
    ])
  }
  return mask
}

function ensureRing(d) {
  const ring = d + 10
  const ringPng = join(WORK, `ring-${d}.png`)
  if (!existsSync(ringPng)) {
    ffmpeg([
      '-y', '-f', 'lavfi', '-i', `color=c=black:s=${ring}x${ring},format=rgba`,
      '-vf', `geq=r=232:g=228:b=216:a='if(between(hypot(X-W/2,Y-H/2),W/2-4,W/2-1),255,0)'`,
      '-frames:v', '1', ringPng,
    ])
  }
  return statSync(ringPng).size > 80 ? ringPng : ''
}

function composite(plate, w, h, outMp4) {
  const { d, x, y } = faceBox(w, h)
  let ringPng = ''
  try { ringPng = ensureRing(d) } catch (err) { console.log('ring skipped', err.message) }
  const lips = ['triptych', 'lesson', 'spec'].map((k) => join(LIP, k + '.mp4'))
  // Lip clips are authored to CH with a closed-mouth tail, so a short clone
  // pad never freezes an open jaw over speech.
  const face = [
    `[1:v]trim=0:${CH},setpts=PTS-STARTPTS[t0]`,
    `[2:v]trim=0:${CH},setpts=PTS-STARTPTS[t1]`,
    `[3:v]trim=0:${CH},setpts=PTS-STARTPTS[t2]`,
    `[t0][t1]xfade=transition=fade:duration=${XF}:offset=${STEP.toFixed(3)}[vx1]`,
    `[vx1][t2]xfade=transition=fade:duration=${XF}:offset=${(STEP * 2).toFixed(3)}[vface]`,
    `[vface]tpad=stop_mode=clone:stop_duration=${(TOTAL - (STEP * 2 + CH) + 0.35).toFixed(3)},setpts=PTS-STARTPTS[vhold]`,
    `[vhold]scale=${d}:${d}:force_original_aspect_ratio=increase,crop=${d}:${d},format=yuv420p[vf]`,
    `[4:v]format=gray,scale=${d}:${d}[msk]`,
    `[vf][msk]alphamerge[pip]`,
  ]
  const over = ringPng
    ? `[0:v]fps=${FPS},setpts=PTS-STARTPTS[plate];[plate][pip]overlay=${x}:${y}:format=auto[base];[base][5:v]overlay=${x - 5}:${y - 5}:format=auto[vout]`
    : `[0:v]fps=${FPS},setpts=PTS-STARTPTS[plate];[plate][pip]overlay=${x}:${y}:format=auto[vout]`
  const audio = [
    `[1:a]aformat=sample_rates=48000:channel_layouts=stereo,apad=whole_dur=${CH},atrim=0:${CH},asetpts=PTS-STARTPTS[a0]`,
    `[2:a]aformat=sample_rates=48000:channel_layouts=stereo,apad=whole_dur=${CH},atrim=0:${CH},asetpts=PTS-STARTPTS[a1]`,
    `[3:a]aformat=sample_rates=48000:channel_layouts=stereo,apad=whole_dur=${CH},atrim=0:${CH},asetpts=PTS-STARTPTS[a2]`,
    `[a0][a1]acrossfade=d=${XF}:c1=tri:c2=tri[ax1]`,
    `[ax1][a2]acrossfade=d=${XF}:c1=tri:c2=tri[ax2]`,
    `[ax2]afade=t=out:st=${END_AT}:d=0.7,apad=whole_dur=${TOTAL},atrim=0:${TOTAL},asetpts=PTS-STARTPTS[aout]`,
  ]
  const mask = ensureMask(d)
  const fc = [...face, over, ...audio].join(';')
  const args = ['-y', '-i', plate, '-i', lips[0], '-i', lips[1], '-i', lips[2], '-loop', '1', '-i', mask]
  if (ringPng) args.push('-loop', '1', '-i', ringPng)
  args.push('-filter_complex', fc, '-map', '[vout]', '-map', '[aout]', '-t', String(TOTAL),
    '-r', String(FPS), '-fps_mode', 'cfr', '-g', String(FPS), '-keyint_min', String(FPS),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-crf', '18', '-preset', 'veryfast',
    '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', outMp4)
  ffmpeg(args)
}

// Re-encode only the end-card tail. The face circle is copied from the
// previous cut so the mouth stays continuous; the plate under it is new.
function spliceTail(oldMp4, frameDir, w, h, outMp4) {
  const nframes = Math.round(TOTAL * FPS)
  const from = Math.round(9.6 * FPS)
  const nTail = nframes - from
  const start = from / FPS
  const { d, x, y } = faceBox(w, h)
  const box = d + 10
  const cx = x - 5
  const cy = y - 5
  const r = (box / 2 - 1).toFixed(1)
  const plate = join(WORK, `tail-plate-${w}x${h}.mp4`)
  const faced = join(WORK, `tail-faced-${w}x${h}.mp4`)
  const joined = join(WORK, `tail-joined-${w}x${h}.mp4`)
  ffmpeg([
    '-y', '-framerate', String(FPS), '-start_number', '1', '-i', join(frameDir, 'f%04d.jpg'),
    '-frames:v', String(nTail),
    '-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-color_range', 'tv',
    '-r', String(FPS), '-fps_mode', 'cfr', '-g', String(FPS), '-keyint_min', String(FPS),
    '-crf', '16', '-preset', 'veryfast', plate,
  ])
  const fc = [
    `[0:v]trim=start=${start.toFixed(4)},setpts=PTS-STARTPTS,crop=${box}:${box}:${cx}:${cy},format=rgba[src]`,
    `[src]geq=r='r(X\\,Y)':g='g(X\\,Y)':b='b(X\\,Y)':a='if(lte(hypot(X-W/2\\,Y-H/2)\\,${r})\\,255\\,0)'[pip]`,
    `[1:v]fps=${FPS},setpts=PTS-STARTPTS[plate]`,
    `[plate][pip]overlay=${cx}:${cy}:format=auto:shortest=1[vout]`,
  ].join(';')
  ffmpeg([
    '-y', '-i', oldMp4, '-i', plate,
    '-filter_complex', fc, '-map', '[vout]', '-t', (nTail / FPS).toFixed(4),
    '-r', String(FPS), '-fps_mode', 'cfr', '-g', String(FPS),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-color_range', 'tv',
    '-crf', '16', '-preset', 'veryfast', faced,
  ])
  ffmpeg([
    '-y', '-i', oldMp4, '-i', faced,
    '-filter_complex',
    `[0:v]trim=end=${start.toFixed(4)},setpts=PTS-STARTPTS[head];[1:v]setpts=PTS-STARTPTS[tail];[head][tail]concat=n=2:v=1:a=0[v]`,
    '-map', '[v]', '-map', '0:a',
    '-r', String(FPS), '-fps_mode', 'cfr', '-g', String(FPS),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-color_range', 'tv',
    '-crf', '18', '-preset', 'veryfast',
    '-c:a', 'copy', '-movflags', '+faststart', joined,
  ])
  copyFileSync(joined, outMp4)
  console.log('tail', outMp4, ffprobe(outMp4))
}

function patchTemplates() {
  const ru16 = '/media/lesson-film/nn-relu/ru/tutorial-16x9.mp4'
  const ru9 = '/media/lesson-film/nn-relu/ru/tutorial-9x16.mp4'
  const p16 = '/media/lesson-film/nn-relu/ru/poster-16x9.jpg'
  const p9 = '/media/lesson-film/nn-relu/ru/poster-9x16.jpg'
  const jsonPath = join(SITE, 'i18n/widgets.ru.json')
  let json = readFileSync(jsonPath, 'utf8')
  const webmNeedle = `"SAY_TUTORIAL_VIDEO_16X9": "/media/lesson-film/nn-relu/tutorial-16x9.webm"`
  const webmNeedle9 = `"SAY_TUTORIAL_VIDEO_9X16": "/media/lesson-film/nn-relu/tutorial-9x16.webm"`
  if (json.includes(webmNeedle)) {
    json = json.replace(webmNeedle, `"SAY_TUTORIAL_VIDEO_16X9": "${ru16}"`)
    json = json.replace(webmNeedle9, `"SAY_TUTORIAL_VIDEO_9X16": "${ru9}"`)
  } else if (!json.includes(ru16)) throw new Error('ru json film block missing')
  const at = json.indexOf('"nn-relu":')
  const next = json.indexOf('\n    "nn-rmsprop"', at)
  let block = json.slice(at, next)
  block = block
    .replace('"SAY_ASK": "What does a neuron do with a negative number?"', '"SAY_ASK": "\u0427\u0442\u043e \u043d\u0435\u0439\u0440\u043e\u043d \u0434\u0435\u043b\u0430\u0435\u0442 \u0441 \u043e\u0442\u0440\u0438\u0446\u0430\u0442\u0435\u043b\u044c\u043d\u044b\u043c \u0447\u0438\u0441\u043b\u043e\u043c?"')
    .replace('"SAY_X": "input x"', '"SAY_X": "\u0432\u0445\u043e\u0434 x"')
    .replace('"SAY_SLOPE": "leaky slope"', '"SAY_SLOPE": "\u0443\u0442\u0435\u0447\u043a\u0430"')
    .replace('"SAY_NOTE": "A slope of 0 means no gradient flows back, so a unit that only ever sees negative inputs stops learning. The leaky slope is the fix the spec takes as its fourth argument."',
      '"SAY_NOTE": "\u041d\u0443\u043b\u0435\u0432\u043e\u0439 \u043d\u0430\u043a\u043b\u043e\u043d \u043d\u0435 \u043f\u0443\u0441\u043a\u0430\u0435\u0442 \u0433\u0440\u0430\u0434\u0438\u0435\u043d\u0442: \u043d\u0435\u0439\u0440\u043e\u043d, \u043a\u043e\u0442\u043e\u0440\u044b\u0439 \u0432\u0438\u0434\u0438\u0442 \u0442\u043e\u043b\u044c\u043a\u043e \u043c\u0438\u043d\u0443\u0441, \u043f\u0435\u0440\u0435\u0441\u0442\u0430\u0451\u0442 \u0443\u0447\u0438\u0442\u044c\u0441\u044f. \u0423\u0442\u0435\u0447\u043a\u0430 \u2014 \u0447\u0435\u0442\u0432\u0451\u0440\u0442\u044b\u0439 \u0430\u0440\u0433\u0443\u043c\u0435\u043d\u0442 \u0441\u043f\u0435\u043a\u0438."')
  json = json.slice(0, at) + block + json.slice(next)
  writeFileSync(jsonPath, json)
  const htmlNeedle = '"SAY_TUTORIAL_VIDEO_16X9":"/media/lesson-film/nn-relu/tutorial-16x9.webm"'
  const htmlRepl = `"SAY_TUTORIAL_VIDEO_16X9":"${ru16}"`
  for (const html of [
    join(SITE, 'public/widgets/nn-relu/index.html'),
    join(SITE, 'dist/widgets/nn-relu/index.html'),
  ]) {
    if (!existsSync(html)) continue
    let t = readFileSync(html, 'utf8')
    if (t.includes(htmlNeedle)) t = t.replace(htmlNeedle, htmlRepl)
    writeFileSync(html, t)
  }
  console.log('template RU film paths set')
}

mkdirSync(WORK, { recursive: true })
mkdirSync(PROOF, { recursive: true })

if (SMOKE) {
  const times = [0.2, 0.62, 1.55, 4.2, 7.55]
  await withChrome(async (send) => {
    for (const aspect of ['land', 'port']) {
      await shoot(send, { lang: 'en', aspect, times, dir: join(PROOF, 'smoke-' + aspect), png: true })
    }
  })
  console.log('SMOKE_OK')
  process.exit(0)
}

if (process.argv.includes('--sting')) {
  const times = [END_AT - 0.15, END_AT + 0.4, END_AT + 1.05, TOTAL - 0.12]
  await withChrome(async (send) => {
    for (const aspect of ['land', 'port']) {
      await shoot(send, { lang: 'ru', aspect, times, dir: join(PROOF, 'sting-' + aspect), png: true })
    }
  })
  console.log('STING_OK', times.join(','))
  process.exit(0)
}

if (process.argv.includes('--tails')) {
  const nframes = Math.round(TOTAL * FPS)
  const from = Math.round(9.6 * FPS)
  const times = []
  for (let i = from; i < nframes; i++) times.push(+(i / FPS).toFixed(4))
  const tails = [
    ['en', 'land', 1280, 720, 'tutorial-16x9'],
    ['en', 'port', 720, 1280, 'tutorial-9x16'],
    ['ru', 'land', 1280, 720, 'tutorial-16x9'],
    ['ru', 'port', 720, 1280, 'tutorial-9x16'],
  ]
  await withChrome(async (send) => {
    for (const [lang, aspect] of tails) {
      await shoot(send, {
        lang, aspect, times, dir: join(WORK, `tail-${lang}-${aspect}`), png: false,
      })
    }
  })
  mkdirSync(join(OUT_DIST, 'ru'), { recursive: true })
  for (const [lang, aspect, w, h, name] of tails) {
    const destDir = lang === 'ru' ? join(OUT_PUBLIC, 'ru') : OUT_PUBLIC
    const mp4 = join(destDir, name + '.mp4')
    spliceTail(mp4, join(WORK, `tail-${lang}-${aspect}`), w, h, mp4)
    const webm = join(destDir, name + '.webm')
    ffmpeg([
      '-y', '-i', mp4, '-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-cpu-used', '8',
      '-row-mt', '1', '-deadline', 'realtime', '-c:a', 'libopus', '-b:a', '96k', webm,
    ])
    const distDir = lang === 'ru' ? join(OUT_DIST, 'ru') : OUT_DIST
    mkdirSync(distDir, { recursive: true })
    copyFileSync(mp4, join(distDir, name + '.mp4'))
    copyFileSync(webm, join(distDir, name + '.webm'))
    const hold = (TOTAL - 0.12).toFixed(3)
    const png = join(PROOF, `${lang}-${aspect}-cta.png`)
    ffmpeg(['-y', '-ss', hold, '-i', mp4, '-frames:v', '1', png])
    const still = join(destDir, aspect === 'port' ? 'cta-9x16.png' : 'cta-16x9.png')
    copyFileSync(png, still)
    copyFileSync(png, join(distDir, aspect === 'port' ? 'cta-9x16.png' : 'cta-16x9.png'))
    console.log('cta', png)
  }
  console.log('TAILS_OK', times.length, 'frames from', times[0])
  process.exit(0)
}

function startPlate(outMp4, nframes) {
  const ff = spawn('ffmpeg', [
    '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(FPS), '-i', 'pipe:0',
    '-frames:v', String(nframes),
    '-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-color_range', 'tv',
    '-r', String(FPS), '-fps_mode', 'cfr', '-g', String(FPS), '-keyint_min', String(FPS),
    '-crf', '18', '-preset', 'veryfast', outMp4,
  ], { stdio: ['pipe', 'ignore', 'pipe'] })
  let log = ''
  ff.stderr.on('data', (d) => { log = (log + d).slice(-400) })
  const closed = new Promise((resolve, reject) => {
    ff.on('error', reject)
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error('plate ' + code + ' ' + log))))
  })
  return { stdin: ff.stdin, closed }
}

async function record(send, { lang, aspect, dir }) {
  const nframes = Math.round(TOTAL * FPS)
  const times = []
  for (let i = 0; i < nframes; i++) times.push(+(i / FPS).toFixed(4))
  await shoot(send, { lang, aspect, times, dir, png: false })
  console.log('frames', lang, aspect, nframes, 'at', FPS, 'fps')
  return nframes
}

function voiceEnvelope(file, fps) {
  const raw = execFileSync('ffmpeg', [
    '-v', 'error', '-i', file, '-ac', '1', '-ar', '16000', '-f', 'f32le', 'pipe:1',
  ], { maxBuffer: 12 << 20 })
  const sr = 16000
  const nSamp = Math.floor(raw.length / 4)
  const dur = nSamp / sr
  const n = Math.max(8, Math.round(dur * fps))
  const rms = []
  for (let i = 0; i < n; i++) {
    const a = Math.floor(i * nSamp / n)
    const b = Math.max(a + 1, Math.floor((i + 1) * nSamp / n))
    let s = 0
    for (let j = a; j < b; j++) {
      const v = raw.readFloatLE(j * 4)
      s += v * v
    }
    rms.push(Math.sqrt(s / (b - a)))
  }
  const sorted = [...rms].sort((x, y) => x - y)
  const p90 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.9))] || 0.02
  const scale = Math.max(p90, 0.012)
  let level = 0
  return rms.map((r) => {
    const target = Math.max(0, Math.min(1, r / scale))
    const shaped = Math.pow(target, 0.55)
    const k = shaped > level ? 0.85 : 0.32
    level += (shaped - level) * k
    return +Math.min(1, level * 1.15).toFixed(4)
  })
}

function faceHtml() {
  const src = `data:image/jpeg;base64,${AVATAR_B64}`
  return `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;background:#000}
.stage{width:256px;height:256px;position:relative;overflow:hidden;background:#000}
img{width:256px;height:256px;display:block}
.jaw{position:absolute;left:0;top:0;width:256px;height:256px;
  -webkit-mask-image:linear-gradient(#0000 0 150px,#000 164px,#000 100%);
  mask-image:linear-gradient(#0000 0 150px,#000 164px,#000 100%)}
.hole{position:absolute;left:108px;top:146px;width:40px;height:8px;border-radius:50%;
  background:radial-gradient(ellipse at 50% 45%, #070504 0 58%, #07050400 74%);opacity:0}
</style></head><body><div class="stage">
<img alt="" src="${src}">
<div class="jaw" id="jaw"><img alt="" src="${src}"></div>
<div class="hole" id="hole"></div>
</div></body></html>`
}

function faceOpenExpr(a) {
  // Inline jaw drive — Comet setDocumentContent does not always run <script>.
  return `(function(a){
    var jaw=document.getElementById('jaw');
    var h=document.getElementById('hole');
    if(!jaw||!h) throw new Error('face-dom');
    var y=a*26;
    jaw.style.transform='translateY('+y.toFixed(2)+'px)';
    h.style.height=(8+a*22).toFixed(1)+'px';
    h.style.width=(36+a*16).toFixed(1)+'px';
    h.style.opacity=String(Math.min(1, 0.2+a*1.5));
    h.style.top=(146+y*0.18).toFixed(1)+'px';
    return new Promise(function(res){requestAnimationFrame(function(){requestAnimationFrame(function(){res(1)})})});
  })(${a})`
}

async function shootFace(send, opens, dir) {
  await send('Emulation.setDeviceMetricsOverride', {
    width: 256, height: 256, deviceScaleFactor: 1, mobile: false,
  })
  const tree = await send('Page.getFrameTree')
  await send('Page.setDocumentContent', { frameId: tree.frameTree.frame.id, html: faceHtml() })
  for (let i = 0; i < 40; i++) {
    const ready = await send('Runtime.evaluate', {
      expression: '!!document.getElementById("jaw") && !!document.getElementById("hole")',
      returnByValue: true,
    })
    if (ready.result?.value) break
    if (i === 39) throw new Error('face-dom-missing')
    await sleep(50)
  }
  mkdirSync(dir, { recursive: true })
  for (let i = 0; i < opens.length; i++) {
    const a = Number(opens[i]) || 0
    const r = await send('Runtime.evaluate', {
      expression: faceOpenExpr(a),
      awaitPromise: true,
      returnByValue: true,
    })
    if (r.exceptionDetails) {
      throw new Error('face ' + JSON.stringify(r.exceptionDetails).slice(0, 400))
    }
    const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90 })
    writeFileSync(join(dir, `f${String(i + 1).padStart(4, '0')}.jpg`), Buffer.from(shot.data, 'base64'))
  }
}

function encodeTalk(dir, n, audioSrc, outMp4) {
  const wav = outMp4 + '.wav'
  ffmpeg(['-y', '-i', audioSrc, '-vn', '-ac', '1', '-ar', '48000', wav])
  ffmpeg([
    '-y', '-framerate', String(FPS), '-start_number', '1', '-i', join(dir, 'f%04d.jpg'),
    '-i', wav, '-frames:v', String(n),
    '-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-color_range', 'tv',
    '-r', String(FPS), '-fps_mode', 'cfr', '-g', String(FPS), '-keyint_min', String(FPS),
    '-crf', '16', '-preset', 'veryfast',
    '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', outMp4,
  ])
  rmSync(wav, { force: true })
  ffmpeg([
    '-y', '-i', outMp4, '-c:v', 'libvpx-vp9', '-crf', '32', '-b:v', '0', '-cpu-used', '8',
    '-row-mt', '1', '-deadline', 'realtime', '-c:a', 'libopus', '-b:a', '96k',
    outMp4.replace(/\.mp4$/, '.webm'),
  ])
}

// Lesson-matched speech. Owner-clone host is retired; macOS say stands in until
// the clone returns. Words follow VOICE_LINES (ReLU), not the old T27F reel.
function synthesizeLessonVoice() {
  const target = 3.392
  const tabs = ['triptych', 'lesson', 'spec']
  const voiceDir = join(WORK, 'voice-relu')
  mkdirSync(voiceDir, { recursive: true })
  mkdirSync(LIP, { recursive: true })
  const wavs = []
  for (let i = 0; i < tabs.length; i++) {
    const tab = tabs[i]
    const aiff = join(voiceDir, tab + '.aiff')
    const wav = join(voiceDir, tab + '.wav')
    const line = VOICE_LINES.ru[i]
    execFileSync('say', ['-v', 'Milena', '-r', '170', '-o', aiff, line], { stdio: 'inherit' })
    ffmpeg(['-y', '-i', aiff, '-ac', '1', '-ar', '48000', wav])
    const dur = parseFloat(execFileSync('ffprobe', [
      '-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', wav,
    ], { encoding: 'utf8' }).trim())
    const padded = join(voiceDir, tab + '-pad.wav')
    if (dur < target - 0.05) {
      const pad = (target - dur).toFixed(3)
      ffmpeg(['-y', '-i', wav, '-af', `apad=pad_dur=${pad}`, '-t', String(target), padded])
    } else {
      ffmpeg(['-y', '-i', wav, '-t', String(target), padded])
    }
    // Black still + lesson audio becomes the chapter webm the lip builder reads.
    const webm = join(LIP, tab + '.webm')
    ffmpeg([
      '-y', '-f', 'lavfi', '-i', `color=c=black:s=256x256:r=${FPS}`,
      '-i', padded, '-t', String(target),
      '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '40', '-cpu-used', '8',
      '-c:a', 'libopus', '-b:a', '96k', '-shortest', webm,
    ])
    wavs.push(padded)
    console.log('voice', tab, ffprobe(webm))
  }
}

function stitchWelcomeFromChapters() {
  const distLip = join(SITE, 'dist/media/owner-lipsync/nn-relu')
  mkdirSync(distLip, { recursive: true })
  const list = join(WORK, 'welcome-concat.txt')
  writeFileSync(list, ['triptych', 'lesson', 'spec']
    .map((t) => `file '${join(LIP, t + '.mp4')}'`)
    .join('\n'))
  const welcome = join(LIP, 'welcome.mp4')
  ffmpeg(['-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', welcome])
  ffmpeg([
    '-y', '-i', welcome,
    '-c:v', 'libvpx-vp9', '-crf', '32', '-b:v', '0', '-cpu-used', '8',
    '-c:a', 'libopus', '-b:a', '96k',
    join(LIP, 'welcome.webm'),
  ])
  copyFileSync(welcome, join(distLip, 'welcome.mp4'))
  copyFileSync(join(LIP, 'welcome.webm'), join(distLip, 'welcome.webm'))
  console.log('voice welcome', ffprobe(welcome))
}

async function buildTalkingHeads(send) {
  synthesizeLessonVoice()
  const distLip = join(SITE, 'dist/media/owner-lipsync/nn-relu')
  mkdirSync(distLip, { recursive: true })
  mkdirSync(LIP, { recursive: true })
  for (const tab of ['triptych', 'lesson', 'spec']) {
    const src = join(LIP, tab + '.webm')
    const keep = join(WORK, tab + '-audio.webm')
    copyFileSync(src, keep)
    const env = voiceEnvelope(keep, FPS)
    // Fill to a full chapter with closed mouth (0) so composite never clones
    // an open jaw over silence / chapter pad.
    const need = Math.round(CH * FPS)
    while (env.length < need) env.push(0)
    if (env.length > need) env.length = need
    const dir = join(WORK, 'face-' + tab)
    console.log('talk', tab, 'frames', env.length, 'peak', Math.max(...env).toFixed(2))
    await shootFace(send, env, dir)
    const mp4 = join(LIP, tab + '.mp4')
    encodeTalk(dir, env.length, keep, mp4)
    for (const [n, tag] of [[1, 'shut'], [20, 'open'], [45, 'mid'], [70, 'wide']]) {
      const srcF = join(dir, `f${String(n).padStart(4, '0')}.jpg`)
      if (existsSync(srcF)) copyFileSync(srcF, join(PROOF, `lip-${tab}-${tag}.jpg`))
    }
    copyFileSync(mp4, join(distLip, tab + '.mp4'))
    copyFileSync(mp4.replace(/\.mp4$/, '.webm'), join(distLip, tab + '.webm'))
    copyFileSync(mp4.replace(/\.mp4$/, '.webm'), join(LIP, tab + '.webm'))
    rmSync(dir, { recursive: true, force: true })
    console.log('talk', tab, ffprobe(mp4))
  }
  stitchWelcomeFromChapters()
}

const ALL_JOBS = [
  ['en', 'land', 1280, 720, 'tutorial-16x9'],
  ['en', 'port', 720, 1280, 'tutorial-9x16'],
  ['ru', 'land', 1280, 720, 'tutorial-16x9'],
  ['ru', 'port', 720, 1280, 'tutorial-9x16'],
]
const jobs = process.argv.includes('--ru-land')
  ? ALL_JOBS.filter((j) => j[0] === 'ru' && j[1] === 'land')
  : ALL_JOBS
const counts = {}

await withChrome(async (send) => {
  if (!process.argv.includes('--film-only')) await buildTalkingHeads(send)
  if (process.argv.includes('--lips')) return
  for (const [lang, aspect] of jobs) {
    const nframes = Math.round(TOTAL * FPS)
    const times = []
    for (let i = 0; i < nframes; i++) times.push(+(i / FPS).toFixed(4))
    const plate = join(WORK, `${lang}-${aspect}-plate.mp4`)
    const { stdin, closed } = startPlate(plate, nframes)
    await shoot(send, { lang, aspect, times, pipe: stdin, png: false })
    stdin.end()
    await closed
    console.log('plate', lang, aspect, nframes)
  }
})

if (process.argv.includes('--lips')) {
  console.log('LIPS_OK')
  process.exit(0)
}

for (const [lang, aspect, w, h, name] of jobs) {
  const plate = join(WORK, `${lang}-${aspect}-plate.mp4`)
  const destDir = lang === 'ru' ? join(OUT_PUBLIC, 'ru') : OUT_PUBLIC
  mkdirSync(destDir, { recursive: true })
  const mp4 = join(destDir, name + '.mp4')
  composite(plate, w, h, mp4)
  rmSync(plate, { force: true })
  ffmpeg([
    '-y', '-i', mp4, '-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-cpu-used', '8',
    '-row-mt', '1', '-deadline', 'realtime', '-c:a', 'libopus', '-b:a', '96k',
    join(destDir, name + '.webm'),
  ])
  ffmpeg(['-y', '-ss', '0.62', '-i', mp4, '-frames:v', '1', '-q:v', '3',
    join(destDir, name.replace('tutorial-', 'poster-') + '.jpg')])
  console.log(lang, name, ffprobe(mp4))
}

const files = [
  'tutorial-16x9.mp4', 'tutorial-16x9.webm', 'tutorial-9x16.mp4', 'tutorial-9x16.webm',
  'poster-16x9.jpg', 'poster-9x16.jpg',
]
mkdirSync(join(OUT_DIST, 'ru'), { recursive: true })
for (const f of files) {
  copyFileSync(join(OUT_PUBLIC, f), join(OUT_DIST, f))
  copyFileSync(join(OUT_PUBLIC, 'ru', f), join(OUT_DIST, 'ru', f))
}
for (const [ss, tag] of [[0.55, 'hook'], [1.55, 'part-b'], [3.7, 'lesson'], [7.05, 'spec'], [END_AT + 0.45, 'sting'], [TOTAL - 0.15, 'cta']]) {
  ffmpeg(['-y', '-ss', String(ss), '-i', join(OUT_PUBLIC, 'tutorial-16x9.mp4'), '-frames:v', '1', join(PROOF, `en-16x9-${tag}.png`)])
  ffmpeg(['-y', '-ss', String(ss), '-i', join(OUT_PUBLIC, 'tutorial-9x16.mp4'), '-frames:v', '1', join(PROOF, `en-9x16-${tag}.png`)])
  ffmpeg(['-y', '-ss', String(ss), '-i', join(OUT_PUBLIC, 'ru/tutorial-16x9.mp4'), '-frames:v', '1', join(PROOF, `ru-16x9-${tag}.png`)])
}
patchTemplates()
console.log('FILM_OK', TOTAL)
