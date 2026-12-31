// Small games used by class tasks and by the stations round the school. Each is
// (el, data, done) => { tick?(dt), key?(n) }; done(value) reports a 0..1 score or an answer.
import { h, fill, press } from '../ui/dom.js'
import { icon } from '../ui/icons.js'
import { pluck, sfx } from '../audio/audio.js'
import { MIX } from '../shared/rules.js'
import { makeQuestion } from '../shared/questions.js'

export const COL = { red: '#f2503b', blue: '#3f8efc', green: '#3dbb6b', yellow: '#ffc72e' }
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
const btn = (label, cls, fn, key) => press(h(`button.btn.${cls}`, key ? h('i.key', String(key)) : null, label), fn)
const clamp01 = (v) => Math.max(0, Math.min(1, v))

// Stop the marker in the green.
function timing(el, d, done, { rounds = 1, label = 'Now!', cls = 'gold', speed = 1.15 } = {}) {
  const pin = h('i.pin'), zone = h('i.zone'), perf = h('i.perfect')
  let t = 0, z = 0, w = 0.26, left = rounds, sum = 0, lock = 0
  const place = () => { z = 0.2 + Math.random() * 0.55; zone.style.cssText = `left:${z * 100}%;width:${w * 100}%`; perf.style.cssText = `left:${(z + w * 0.36) * 100}%;width:${w * 28}%` }
  const hit = () => {
    if (lock > 0 || !left) return
    const p = 0.5 - Math.cos(t * speed * 2.4) / 2, off = Math.abs(p - (z + w / 2)) / (w / 2)
    const s = off < 0.3 ? 1 : off < 1 ? 0.67 : off < 1.6 ? 0.34 : 0
    sum += s
    sfx(s > 0.6 ? 'right' : s ? 'tap' : 'wrong')
    lock = 0.35
    if (!--left) return setTimeout(() => done(clamp01(sum / rounds)), 260)
    setTimeout(place, 300)
  }
  place()
  fill(el, h('div.track', zone, perf, pin), btn(label, cls, hit, 1))
  return { tick(dt) { if (lock > 0) { lock -= dt; return } t += dt; pin.style.left = `${(0.5 - Math.cos(t * speed * 2.4) / 2) * 100}%` }, key: hit }
}

function mix(el, d, done) {
  const got = [], out = h('div.want'), want = d.want && h('div.want', d.want.map((c) => h('i', { style: `--d:${COL[c]}` })))
  const show = () => fill(out, [0, 1, 2].map((i) => h('i', { style: got[i] ? `--d:${COL[got[i]]}` : 'opacity:.4' })))
  const pick = (c) => { if (got.length > 2 || !c) return; got.push(c); sfx('bubbles', { rate: 0.8 + got.length * 0.2 }); show(); if (got.length === 3) setTimeout(() => done(got), 450) }
  show()
  fill(el, h('div.mini', want, h('div.cols', MIX.map((c, i) => press(h('button.drop', { style: `--d:${COL[c]};position:relative`, ariaLabel: c }, h('i.key', String(i + 1))), () => pick(c)))), out))
  return { key: (n) => pick(MIX[n - 1]) }
}

// Notes fall in three lanes; press each as it crosses the line.
function rhythm(el, d, done) {
  const r = rng(d.seed || 7), beats = d.beats || 16, gap = 0.62, lead = 1.6
  const notes = Array.from({ length: beats }, (_, i) => ({ t: lead + i * gap, l: Math.floor(r() * 3), hit: 0, el: null })).filter((_, i) => i % 4 !== 3 || r() < 0.6)
  const lanes = h('div.lanes', h('div'), h('div'), h('div'), h('i.hitl')), C = ['#ff6a55', '#ffc72e', '#4aa8e8'], scale = [60, 64, 67, 72, 76, 79]
  for (const n of notes) { n.el = h('i.nt', { style: `left:${n.l * 33.3}%;background:${C[n.l]};top:-30px` }); lanes.append(n.el) }
  let t = 0, good = 0, over = false
  const hit = (l) => {
    const n = notes.find((x) => !x.hit && x.l === l && Math.abs(x.t - t) < 0.2)
    if (!n) return sfx('tick')
    n.hit = Math.abs(n.t - t) < 0.1 ? 1 : 0.7
    good += n.hit
    n.el.style.transform = 'scale(1.5)'
    n.el.style.opacity = 0
    pluck(440 * 2 ** ((scale[(l + Math.floor(n.t)) % 6] - 69) / 12), 0.4)
  }
  fill(el, h('div.mini', lanes, h('div.pads', [0, 1, 2].map((i) => btn(['♪', '♫', '♬'][i], ['red', 'gold', 'blue'][i], () => hit(i), i + 1)))))
  return { tick(dt) { t += dt; const H = lanes.clientHeight - 30; for (const n of notes) if (!n.hit) n.el.style.top = `${((t - n.t) / lead + 1) * H}px`; if (!over && t > notes[notes.length - 1].t + 0.5) { over = true; done(clamp01((good / notes.length) * 1.05)) } }, key: (n) => n <= 3 && hit(n - 1) }
}

export function pattern(seed) {
  const r = rng(seed), cs = ['#f2503b', '#ffc72e', '#3f8efc', '#3dbb6b'].sort(() => r() - 0.5).slice(0, 2 + Math.floor(r() * 2)), half = Array.from({ length: 15 }, () => (r() < 0.55 ? cs[Math.floor(r() * cs.length)] : ''))
  return { cs, cells: Array.from({ length: 25 }, (_, i) => { const y = Math.floor(i / 5), x = i % 5; return half[y * 3 + (x > 2 ? 4 - x : x)] }) }
}
export const picture = (cells, small) => h(`div.px${small ? '.small' : ''}`, cells.map((c) => h('i', { style: c ? `--d:${c}` : '' })))
// Spoils a picture so a teacher can tell a good copy from a bad one.
export const spoiled = (cells, q, seed) => { const r = rng(seed + 9); return cells.map((c) => (r() > q ? ['', '#f2503b', '#8f5bd8', '#3dbb6b'][Math.floor(r() * 4)] : c)) }
function paint(el, d, done) {
  const { cs, cells } = pattern(d.seed || 3), mine = Array(25).fill('')
  let col = cs[0]
  const grid = h('div.px', mine.map((_, i) => h('i', { 'data-i': i })))
  const put = (e) => { const c = document.elementFromPoint(e.clientX, e.clientY), i = c?.dataset?.i; if (i === undefined || c.parentNode !== grid || mine[i] === col) return; mine[i] = col; c.style.setProperty('--d', col || '#fff'); sfx('tap', { v: 0.5 }) }
  let down = false
  grid.addEventListener('pointerdown', (e) => { down = true; e.preventDefault(); grid.releasePointerCapture?.(e.pointerId); const i = e.target.dataset.i; if (i !== undefined && mine[i] === col) { mine[i] = ''; e.target.style.setProperty('--d', '#fff') } else put(e) })
  grid.addEventListener('pointermove', (e) => down && put(e))
  for (const n of ['pointerup', 'pointercancel']) window.addEventListener(n, () => (down = false))
  const pal = h('div.pal', cs.map((c) => press(h('i', { style: `--d:${c}` }), (e) => { col = c; for (const k of pal.children) k.classList.toggle('on', k === e.currentTarget) })))
  pal.firstChild.classList.add('on')
  const finish = () => { let ok = 0; cells.forEach((c, i) => (ok += c === mine[i])); done(clamp01((ok / 25 - 0.4) / 0.6)) }
  fill(el, h('div.mini', h('div.cols', picture(cells, true), grid), pal, btn('Done', 'green', finish)))
  return { key: (n) => { if (cs[n - 1]) { col = cs[n - 1]; [...pal.children].forEach((k, i) => k.classList.toggle('on', i === n - 1)) } } }
}

// Turn the dial until the picture is sharp.
function focus(el, d, done) {
  const want = 0.2 + Math.random() * 0.6, pic = h('div', { style: 'font-size:84px' }, { raw: icon(['paw', 'snow', 'clover', 'eye'][Math.floor(Math.random() * 4)]) })
  const dial = h('input', { type: 'range', min: 0, max: 100, value: want > 0.5 ? 0 : 100, style: 'width:100%;height:44px;pointer-events:auto;touch-action:none' })
  const show = () => { pic.style.filter = `blur(${Math.abs(dial.value / 100 - want) * 26}px)` }
  dial.addEventListener('input', () => { show(); if (Math.random() < 0.2) sfx('tick') })
  show()
  fill(el, h('div.mini', pic, dial, btn('Look!', 'green', () => { const e = Math.abs(dial.value / 100 - want); done(e < 0.035 ? 1 : e < 0.09 ? 0.67 : e < 0.2 ? 0.34 : 0) }, 1)))
  return { key: (n) => { if (n === 1) el.querySelector('.btn').dispatchEvent(new PointerEvent('pointerdown')); else { dial.value = +dial.value + (n === 2 ? -4 : 4); show() } } }
}

// Turn the wires so the current reaches the lamp.
function circuit(el, d, done) {
  const want = [0, 1, 0, 1], cur = want.map(() => Math.floor(Math.random() * 4))
  if (cur.every((v, i) => v % 2 === want[i])) cur[0]++
  let turns = 0, over = false
  const cells = cur.map((_, i) => press(h('button.drop', { style: '--d:#fff;height:52px;position:relative' }, h('i.key', String(i + 1)), h('b', { style: 'display:block;width:44px;height:9px;background:#f2503b;margin:16px auto;border-radius:4px;transition:transform .12s' })), () => turn(i)))
  const lamp = h('div', { style: 'font-size:48px;filter:grayscale(1)' }, { raw: icon('bulb') })
  const show = () => cells.forEach((c, i) => (c.lastChild.style.transform = `rotate(${cur[i] * 90 + want[i] * 90}deg)`))
  function turn(i) { if (over || !cells[i]) return; cur[i]++; turns++; sfx('tap'); show(); if (cur.every((v, k) => (v + want[k]) % 2 === 0)) { over = true; lamp.style.filter = ''; sfx('level'); setTimeout(() => done(turns <= 5 ? 1 : 0.67), 500) } }
  cur.forEach((v, i) => { if ((v + want[i]) % 2 === 0 && i === 0) cur[i]++ })
  show()
  fill(el, h('div.mini', h('div.cols', cells, lamp)))
  return { key: (n) => turn(n - 1) }
}

const sorter = (list, labels, cls) => (el, d, done) => {
  const items = [...list].sort(() => Math.random() - 0.5).slice(0, 6)
  let i = 0, ok = 0
  const p = h('p', { style: 'font-size:24px' })
  const show = () => { p.textContent = items[i][0] }
  const go = (v) => { if (i >= items.length) return; const right = items[i][1] === v; ok += right; sfx(right ? 'right' : 'wrong'); if (++i >= items.length) return setTimeout(() => done(ok / items.length), 200); show() }
  show()
  fill(el, p, h('div.two', labels.map((l, k) => btn(l, cls[k], () => go(k), k + 1))))
  return { key: (n) => n < 3 && go(n - 1) }
}
const sort = sorter([['Iron nail', 0], ['Wooden spoon', 1], ['Paper clip', 0], ['Rubber duck', 1], ['Steel key', 0], ['Glass marble', 1], ['Tin can', 0], ['Pencil', 1], ['Fridge door', 0], ['Banana', 1], ['Scissors', 0], ['Sock', 1]], ['Sticks', 'Falls off'], ['red', 'grey'])
const marking = (el, d, done) => sorter(Array.from({ length: 8 }, () => { const q = makeQuestion('maths', Math.random, 8), good = Math.random() < 0.5; return [`${q.q.replace('?', '')}${good ? q.a : q.wrong[0]}`, good ? 0 : 1] }), [{ raw: icon('check') }, { raw: icon('cross') }], ['green', 'red'])(el, d, done)

// Rub the mud away.
function scrub(el, d, done) {
  const N = 28, spots = Array.from({ length: N }, () => h('i', { style: `position:absolute;left:${Math.random() * 88}%;top:${Math.random() * 78}%;width:34px;height:30px;border-radius:50%;background:#8a5a30;pointer-events:none` }))
  const pad = h('div', { style: 'position:relative;width:100%;height:150px;border-radius:16px;border:4px solid var(--navy);background:linear-gradient(#6bb1ff,#2f73dc);touch-action:none;pointer-events:auto;overflow:hidden' }, spots)
  let left = N, t = 0
  const wipe = (x, y) => { for (const s of spots) { if (s.gone) continue; const r = s.getBoundingClientRect(); if (Math.hypot(r.left + 17 - x, r.top + 15 - y) < 34) { s.gone = true; s.style.opacity = 0; left--; sfx('splash', { v: 0.6 }) } } if (left <= 0 && t >= 0) { const s = t < 9 ? 1 : 0.67; t = -1e9; setTimeout(() => done(s), 250) } }
  pad.addEventListener('pointermove', (e) => (e.pointerType === 'mouse' || e.buttons) && wipe(e.clientX, e.clientY))
  pad.addEventListener('pointerdown', (e) => wipe(e.clientX, e.clientY))
  fill(el, h('div.mini', pad, btn('Scrub', 'blue', () => { const s = spots.filter((x) => !x.gone); for (const k of s.slice(0, 2)) { const r = k.getBoundingClientRect(); wipe(r.left + 17, r.top + 15) } }, 1)))
  return { tick: (dt) => (t += dt), key: () => el.querySelector('.btn').dispatchEvent(new PointerEvent('pointerdown')) }
}

// Tap everything into the bag.
function pack(el, d, done) {
  const things = ['book', 'marking', 'lunch', 'palette', 'ball'].sort(() => Math.random() - 0.5).slice(0, d.n || 3)
  let left = things.length
  const take = (b) => { if (!b || b.disabled) return; b.disabled = true; b.style.opacity = 0.25; sfx('note'); if (!--left) setTimeout(() => done(1), 200) }
  const bs = things.map((t, i) => { const b = h('button.btn.gold', h('i.key', String(i + 1)), h('span', { style: 'font-size:38px' }, { raw: icon(t) })); return press(b, () => take(b)) })
  fill(el, h('div.cols', bs))
  return { key: (n) => take(bs[n - 1]) }
}
const lines = (el, d, done) => { const text = ['I will not throw socks.', 'I will not feed the globe.', 'I will not juggle glue.', 'Pizza is not a bookmark.', 'I will not sing in maths.', 'Desks are not boats.'][(d.n || 0) % 6]; const g = h('div.mini'); fill(el, h('p', `“${text}”`), g); return timing(g, d, (s) => done(s > 0.3 ? 1 : 0), { label: 'Write', cls: 'blue', speed: 1 }) }

export const MINIS = { timing: (e, d, f) => timing(e, d, f, { rounds: 3 }), mix, rhythm, paint, focus, circuit, sort, marking, scrub, pack, lines }
