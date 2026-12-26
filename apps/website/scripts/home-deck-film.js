// The slide stands in the middle of its frame, and a film of the deck: read into deck.html by home-chat-build.mjs.
// It runs inside the module of the lesson player and uses its names ($, K, law, plate, build, slides, dust, engine, deck_).
// ---- a drawing that came in the link: strokes of path data and nothing else, so a link cannot carry markup
function drawn_(p) {
  if (typeof p !== 'string' || p[0] !== '~' || p.length > 6000) return null
  const parts = p.slice(1).split('|').map((x) => [x[0] === '*', x.replace(/^\*/, '')]).filter(([, d]) => /^[Mm][MmLlHhVvCcSsQqTtAaZz0-9 .,eE+-]+$/.test(d)).slice(0, 30)
  if (!parts.length) return null
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), g = document.createElementNS('http://www.w3.org/2000/svg', 'g')
  s.style.cssText = 'position:absolute;width:120px;height:80px;visibility:hidden'; s.append(g)
  for (const [, d] of parts) { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', d); g.append(e) }
  document.body.append(s); const b = g.getBBox(); s.remove()
  // the drawing takes the box of the lessons' own: 560 high or 900 wide, with a line that the grains can follow
  const k = Math.min(560 / Math.max(b.height, 1), 900 / Math.max(b.width, 1)), W = 15, x = (v) => Math.round(v * 100) / 100
  return ['<g transform="translate(' + x(-b.x * k) + ' ' + x(-b.y * k) + ') scale(' + x(k) + ')" fill="none" stroke="var(--accent)" stroke-width="' + x(W / k) + '" stroke-linecap="round" stroke-linejoin="round">' + parts.map(([solid, d]) => '<path d="' + d + '"' + (solid ? ' fill="var(--accent)"' : '') + '/>').join('') + '</g>', '', [-W, -W, x(b.width * k + W), x(b.height * k + W)], []]
}

// ---- the middle: the player hangs a drawing from the top for the lessons; a slide by itself is centred and fills its frame
function middle(scenes) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  s.style.cssText = 'position:absolute;left:0;top:0;width:100px;height:100px;visibility:hidden;overflow:hidden'
  document.body.append(s)
  const out = scenes.map((x) => {
    const [, , W, H] = x.viewBox.split(' ').map(Number)
    s.setAttribute('viewBox', x.viewBox); s.innerHTML = '<g>' + (x.figure || '') + '</g><g>' + x.letters + '</g>'
    const [f, l] = [...s.children].map((g) => g.getBBox()), top = x.figure ? Math.min(f.y, l.y) : l.y, low = Math.max(l.y + l.height, x.figure ? f.y + f.height : 0)
    const left = Math.min(l.x, x.figure ? f.x : l.x), right = Math.max(l.x + l.width, x.figure ? f.x + f.width : 0), half = Math.max(W / 2 - left, right - W / 2)
    const k = Math.min(H * 0.8 / (low - top), W * 0.43 / half, 1.5), to = (inner) => inner && '<g transform="translate(' + W / 2 * (1 - k) + ' ' + (H / 2 - (top + low) / 2 * k) + ') scale(' + k + ')">' + inner + '</g>'
    return { ...x, figure: to(x.figure), letters: to(x.letters) }
  })
  s.remove()
  return out
}

// ---- an MP4 around H.264 frames: one track, no sound, the index first so that a network can start it at once
function mp4(frames, { w, h, fps, head }) {
  const u8 = (...x) => Uint8Array.from(x), u16 = (...x) => u8(...x.flatMap((v) => [v >>> 8 & 255, v & 255])), u32 = (...x) => u8(...x.flatMap((v) => [v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255])), txt = (s) => new TextEncoder().encode(s)
  const join = (list) => { const out = new Uint8Array(list.reduce((s, x) => s + x.length, 0)); let at = 0; for (const x of list) { out.set(x, at); at += x.length } return out }
  const box = (name, ...parts) => { const body = join(parts); return join([u32(body.length + 8), txt(name), body]) }
  const TICK = 512, SCALE = fps * TICK, N = frames.length, long = N * TICK, unity = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000), shift = frames.map((f, i) => Math.round(f.at * SCALE / 1e6) - i * TICK), keys = frames.flatMap((f, i) => (f.key ? [i + 1] : []))
  const table = new Uint8Array(N * 4), v = new DataView(table.buffer); frames.forEach((f, i) => v.setUint32(i * 4, f.data.length))
  const ftyp = box('ftyp', txt('isom'), u32(0x200), txt('isomiso2avc1mp41'))
  const moov = (start) => box('moov', box('mvhd', u32(0, 0, 0, SCALE, long, 0x10000), u16(0x100, 0), u32(0, 0), unity, u32(0, 0, 0, 0, 0, 0, 2)),
    box('trak', box('tkhd', u32(3, 0, 0, 1, 0, long, 0, 0), u16(0, 0, 0, 0), unity, u32(w * 65536, h * 65536)),
      box('mdia', box('mdhd', u32(0, 0, 0, SCALE, long), u16(0x55c4, 0)), box('hdlr', u32(0, 0), txt('vide'), u32(0, 0, 0), txt('T27\0')),
        box('minf', box('vmhd', u32(1, 0, 0)), box('dinf', box('dref', u32(0, 1), box('url ', u32(1)))),
          box('stbl', box('stsd', u32(0, 1), box('avc1', u32(0), u16(0, 1), u32(0, 0, 0, 0), u16(w, h), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 0xffff), box('avcC', head))),
            box('stts', u32(0, 1, N, TICK)), box('stss', u32(0, keys.length, ...keys)), ...(shift.some(Boolean) ? [box('ctts', u32(0x1000000, N, ...shift.flatMap((x) => [1, x])))] : []),
            box('stsc', u32(0, 1, 1, N, 1)), box('stsz', u32(0, 0, N), table), box('stco', u32(0, 1, start)))))))
  const size = frames.reduce((s, f) => s + f.data.length, 0), start = ftyp.length + moov(0).length + 8
  return new Blob([ftyp, moov(start), u32(size + 8), txt('mdat'), ...frames.map((f) => f.data)], { type: 'video/mp4' })
}

// ---- the film: the clock of the dust is moved by hand, so no frame is lost on a slow computer
const FPS = 30, MOVE = 1.5, OPEN = 4.2, CLOSE = 1.6
const calmly = (x) => x * x * x * (x * (x * 6 - 15) + 10), soon = () => new Promise((done) => { const c = new MessageChannel(); c.port1.onmessage = done; c.port2.postMessage(0) })
const stay = (row, i) => (i ? Math.min(8, Math.max(2.6, (row.h + ' ' + row.t).split(/\s+/).length * 0.32 + 0.6)) : OPEN)
async function film(kind, [w, h], tell) {
  if (!dust) throw new Error('WebGL 2')
  const e = engine(), canvas = document.querySelector('.t27-dust-board'), rows_ = deck_.rows, step = 1000 / FPS
  e.film(true)
  if (kind === 'images') {
    const files = []
    for (let i = 0; i < rows_.length; i++) {
      dust.at(i, true); for (let k = 0; k < FPS * 4; k++) { e.frame(step, k % 20 === 0); if (k % 20 === 0) await soon() }
      e.frame(0, true); files.push({ name: '-' + String(i + 1).padStart(2, '0') + '.png', blob: await new Promise((done) => canvas.toBlob(done, 'image/png')) })
      tell((i + 1) / rows_.length)
    }
    return files
  }
  const base = { width: w, height: h, framerate: FPS, bitrate: 9e6, avc: { format: 'avc' }, latencyMode: 'quality' }
  let config = null
  if (window.VideoEncoder) for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42002a']) { const c = { ...base, codec }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) { config = c; break } } catch (x) { /* the next profile */ } }
  if (!config) throw new Error('codec')
  const frames = []; let head = null, broken = null
  const coder = new VideoEncoder({ error: (x) => { broken = x }, output: (chunk, meta) => { if (meta?.decoderConfig?.description) { const d = meta.decoderConfig.description; head = new Uint8Array(d.buffer ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0)) } const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data); frames.push({ data, at: chunk.timestamp, key: chunk.type === 'key' }) } })
  coder.configure(config)
  // where the deck is at each moment: it rests on a slide, then moves to the next
  const path = []; rows_.forEach((r, i) => { for (let k = 0; k < stay(r, i) * FPS; k++) path.push(i); if (i < rows_.length - 1) for (let k = 1; k < MOVE * FPS; k++) path.push(i + calmly(k / (MOVE * FPS))) }); for (let k = 0; k < CLOSE * FPS; k++) path.push(rows_.length - 1)
  dust.at(0, true); e.scatter(false)
  for (let k = 0; k < path.length; k++) {
    dust.at(path[k]); e.frame(step, true)
    const f = new VideoFrame(canvas, { timestamp: Math.round(k * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); coder.encode(f, { keyFrame: k % (FPS * 2) === 0 }); f.close()
    if (broken) throw broken
    while (coder.encodeQueueSize > 3) await soon()
    if (k % 4 === 0) { tell(k / path.length); await soon() }
  }
  await coder.flush(); coder.close()
  if (!head) throw new Error('codec')
  return [{ name: '.mp4', blob: mp4(frames, { w, h, fps: FPS, head }) }]
}
