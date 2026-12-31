// The docked card: class tasks from the server and the minigame of a station.
import { h, fill, press } from './dom.js'
import { icon } from './icons.js'
import { MINIS, pattern, picture, spoiled } from '../games/minis.js'
import { sfx } from '../audio/audio.js'

export function createPanels(root, send) {
  const card = h('div.task.gone')
  root.append(card)
  let cur = null // { id, keys(n), tick(dt), left, secs, bar }
  const close = () => { card.className = 'task gone'; cur = null }
  const shell = (title, count, body, secs) => {
    const bar = secs ? h('i') : null
    card.className = 'task'
    fill(card, h('h3', h('span', title), count ? h('em', count) : null), body, bar && h('div.time', bar))
    return bar
  }
  const options = (list, pick, cls = 'teal') => {
    const bs = list.map((o, i) => press(h(`button.btn.${Array.isArray(cls) ? cls[i] : cls}`, h('i.key', String(i + 1)), o), () => go(i)))
    let used = false
    const go = (i) => { if (used || i >= list.length) return; used = true; sfx('tap'); bs[i].style.outline = '4px solid var(--gold)'; pick(i) }
    return { bs, key: (n) => go(n - 1) }
  }
  function task(v, counter) {
    if (v.kind === 'goto') { close(); return }
    const answer = (x) => { send('ans', { id: v.id, v: x }); if (cur?.id === v.id) cur.done = true }
    let title = v.title, keys = null, tick = null, body = h('div.in')
    if (v.kind === 'names') { const o = options(v.names, answer); body.classList.add('names'); fill(body, o.bs); keys = o.key }
    else if (v.kind === 'mark') { const o = options([{ raw: icon('check') }, { raw: icon('cross') }], answer, ['green', 'red']); fill(body, h('p.said', v.text), h('div.two', o.bs)); keys = o.key }
    else if (v.kind === 'judge') { const o = options([{ raw: icon('check') }, { raw: icon('cross') }], answer, ['green', 'red']); fill(body, h('p', v.q), h('p.said', v.a), h('div.two', o.bs)); keys = o.key }
    else if (v.kind === 'choice') { const o = options(v.food ? v.opts.map((t, i) => [{ raw: icon(['lunch', 'cash', 'drawer'][i]) }, t]).map(([a, t], i) => (i ? t : [a, t])) : v.opts, answer, v.sly ? 'red' : 'teal'); fill(body, o.bs); keys = o.key; if (v.quick) sfx('news') }
    else if (v.kind === 'answer') { const o = options(v.opts, answer, v.opts.map((_, i) => (i === v.silly ? 'orange' : 'teal'))); if (v.opts.every((t) => t.length < 17)) body.classList.add('names'); fill(body, o.bs); keys = o.key; card.peek = (i) => { if (o.bs[i]) o.bs[i].style.boxShadow = '0 0 0 5px var(--gold)' } }
    else if (v.kind === 'order') { const F = { burger: 'Burger', pizza: 'Pizza', milk: 'Milk' }, o = options(v.opts.map((f) => F[f]), answer); fill(body, h('p.said', `${F[v.want]}!`), o.bs); keys = o.key }
    else if (v.kind === 'rate') { const p = pattern(v.seed), o = options(['★', '★★', '★★★'], (i) => answer(i + 1), 'gold'); fill(body, h('div.cols', picture(p.cells, true), picture(spoiled(p.cells, 0.35 + v.quality * 0.65, v.seed), true)), h('p', 'How good is the copy?'), h('div', { style: 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px' }, o.bs)); keys = o.key }
    else if (MINIS[v.kind]) { const g = MINIS[v.kind](body, v, answer); keys = g.key; tick = g.tick; if (v.kind === 'lines') title = `Detention: line ${v.n + 1} of ${v.of}` }
    const bar = shell(title, counter, body, v.secs)
    cur = { id: v.id, keys, tick, left: v.secs, secs: v.secs, bar }
  }
  function activity(name, kind, data, done) {
    const body = h('div.in')
    const g = MINIS[kind]?.(body, data, (score) => { close(); done(score) })
    if (!g) return
    const x = press(h('button', { style: 'pointer-events:auto;font-size:18px' }, { raw: icon('close') }), () => { close(); done(null) })
    shell(name, null, body, 0)
    card.querySelector('h3').append(x)
    cur = { id: 'activity', keys: g.key, tick: g.tick, cancel: () => { close(); done(null) } }
  }
  return {
    card, task, activity, close,
    get open() { return !!cur },
    get isActivity() { return cur?.id === 'activity' },
    cancel() { cur?.cancel?.() },
    end() { if (cur && cur.id !== 'activity') close() },
    result(ok) { card.classList.add(ok ? 'ok' : 'bad'); sfx(ok ? 'right' : 'wrong') },
    peek: (i) => card.peek?.(i),
    key(n) { if (!cur || cur.done) return false; cur.keys?.(n); return !!cur?.keys },
    tick(dt) { if (!cur) return; cur.tick?.(dt); if (cur.bar) { cur.left -= dt; cur.bar.style.transform = `scaleX(${Math.max(0, cur.left / cur.secs)})`; if (cur.left < 2.5 && cur.left > 0 && Math.floor(cur.left * 2) !== cur.tock) { cur.tock = Math.floor(cur.left * 2); sfx('tick') } } },
  }
}
