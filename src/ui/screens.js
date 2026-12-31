// Full-screen moments: the teacher roulette, the results, the connection notice.
import { h, fill, press, short } from './dom.js'
import { icon } from './icons.js'
import { sfx } from '../audio/audio.js'
import { portrait as picture } from '../chars/portrait.js'
import { SWAP_PRICE } from '../shared/rules.js'

export function createScreens(layer, send, fx) {
  let wheel = null, res = null, conn = null, timers = []
  const later = (fn, ms) => timers.push(setTimeout(fn, ms))
  const clear = () => { timers.forEach(clearTimeout); timers = [] }
  const face = (s) => { const url = s?.bot ? picture(s.look) : ''; return url ? h('img', { src: url, alt: '', style: 'width:100%;height:100%;display:block', draggable: false }) : { raw: icon(s?.role === 'teacher' ? 'face_t' : 'face_s') } }
  const portrait = (s) => h('div.pic', face(s))
  return {
    roulette(m, state, me, cash) {
      clear()
      wheel?.remove()
      const heads = m.ids.map((id) => { const s = state.actors.get(id); return h('div.head', { 'data-id': id }, portrait(s?.role === 'teacher' ? { role: 'student', bot: s.bot, look: s.look } : s), h('span', id === me ? 'YOU' : s?.name ?? '')) })
      const who = h('div.who.out'), bar = h('i'), swap = h('div')
      wheel = h('div.win', h('div.wheel', h('h1.out', "Who's the teacher?"), h('div.heads', heads), who, swap, h('div.time', bar)))
      layer.append(wheel)
      bar.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: m.secs * 1000, fill: 'forwards' })
      const target = m.ids.indexOf(m.teacher), steps = m.quick ? target + 1 : heads.length * 2 + target + 1
      let at = 0
      const hop = () => {
        heads.forEach((e, i) => e.classList.toggle('hit', i === at % heads.length))
        sfx('spin', { rate: 0.8 + (at / steps) * 0.7 })
        if (++at < steps) return later(hop, 55 + (at / steps) ** 3 * 230)
        const other0 = state.actors.get(m.teacher), mine = m.teacher === me, name = state.actors.get(m.teacher)?.name ?? ''
        who.textContent = mine ? "You're the teacher!" : `${name} is the teacher!`
        const pic = heads[target].querySelector('.pic')
        fill(pic, other0?.bot ? face(other0) : { raw: icon('face_t') })
        sfx('level')
        fx.confetti2d(wheel)
        const other = state.actors.get(m.teacher)
        if (mine || other?.bot) fill(swap, press(h('button.btn.red', h('span.out', mine ? 'Be a student' : 'Be the teacher'), { raw: icon('cash') }, h('span.out', { style: 'color:var(--gold)' }, String(SWAP_PRICE))), () => { if (cash() < SWAP_PRICE) return sfx('no'); send('swap', {}); fill(swap) }))
      }
      later(hop, 250)
    },
    endRoulette() { clear(); wheel?.remove(); wheel = null },
    results(m, me, onAgain) {
      res?.remove()
      const title = m.win === 'draw' ? "It's a draw!" : m.won ? 'You win!' : m.win === 'teacher' ? 'The teacher wins!' : 'The students win!'
      res = h('div.win', h('div.card.res', h('header', { raw: icon('trophy') }, h('span.sp', 'Home Time'), h('span', `${m.t} : ${m.s}`)), h('div.play', h('div.big.out', title), h('div.got', h('span', { raw: icon('cash') }, `+${short(m.cash)}`), h('span', { raw: icon('star') }, `+${short(m.xp)} XP`)), h('div', { style: 'overflow:auto;width:100%;max-height:44vh;touch-action:pan-y' }, h('table', h('tr', ['Name', 'Points', '', 'Chaos', 'Catches', 'Tasks', 'Grades'].map((t) => h('th', t))), m.rows.map((r) => h(`tr${r.id === me ? '.me' : ''}`, h('td', r.name), h('td', String(r.pts)), h('td', r.role === 'teacher' ? 'Teacher' : r.name === m.mvp ? 'Star' : ''), h('td', String(r.chaos)), h('td', String(r.catches)), h('td', String(r.tasks)), h('td', String(r.grades)))))), h('div.row', press(h('button.btn.green', 'Continue'), () => { this.endResults(); onAgain() })), fx.extra?.(m) ?? null)))
      layer.append(res)
      sfx(m.won ? 'goal' : 'news')
      if (m.won) fx.confetti2d(res)
    },
    endResults() { res?.remove(); res = null; fx.closed?.() },
    get resultsOpen() { return !!res },
    status(s, retry) {
      conn?.remove()
      conn = null
      if (s === 'online' || s === 'offline') return
      const t = { connecting: 'Opening the school gates...', retrying: 'Waking the school up...', dropped: 'Connection lost. Coming back...', failed: 'The school could not be reached.' }[s]
      conn = h('div.conn', t, s === 'failed' ? press(h('button.btn.green', 'Try again'), retry) : null)
      layer.append(conn)
    },
  }
}
