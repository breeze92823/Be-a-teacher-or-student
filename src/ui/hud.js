// The heads-up display: score, clock, timetable, hearts, meters, perks, action buttons, world
// tags. It only draws what game.js tells it; Bloxity's own areas are kept free (setReserved).
import './hud.css'
import { h, fill, press, mmss, short } from './dom.js'
import { icon } from './icons.js'
import { HEARTS, PERIODS, PERKS } from '../shared/rules.js'
import { Vector3 } from 'three'

const v3 = new Vector3()
export function createHud() {
  const ui = h('div', { id: 'ui' }), tags = h('div.tags'), hud = h('div.hud'), layer = h('div.layer'), cine = h('div.cine.gone')
  ui.append(tags, hud, cine, layer)
  document.body.append(ui)
  const el = {
    t: h('b', '0'), s: h('b', '0'), clock: h('div.clock', '0:00'), strip: h('div.strip'), banner: h('div.banner.gone'), perks: h('div.perks'), active: h('div.active'), acts: h('div.acts'),
    hearts: h('div.hearts'), sus: h('i'), chaos: h('i'), toasts: h('div.toasts'), cash: h('span', '0'), lvl: h('b'), lvlBar: h('i'), phone: h('div.phonebar.gone', { raw: icon('phone') }, 'The phone is ringing!'), dot: h('div.dot.gone'), hint: h('div.hint.out.gone'), star: h('button.btn.orange.starb', h('i.key', 'B'), { raw: icon('star') }, h('i.badge.gone', '!')), menu: h('div.menu'), lobby: h('div.lobby.gone'),
  }
  const scoreT = h('div.score', { raw: icon('face_t') }, el.t), scoreS = h('div.score.s', { raw: icon('face_s') }, el.s)
  const susBox = h('div.meter.sus', el.sus, { raw: icon('eye') }), chaosBox = h('div.meter', el.chaos, { raw: icon('chaos') }, h('b', '+1'))
  const vitals = h('div.vitals', susBox, el.hearts, chaosBox), wallet = h('div.wallet', { raw: icon('cash') }, el.cash), lvl = h('div.lvl', el.lvlBar, el.lvl)
  const top = h('div.top', h('div.row', scoreT, el.clock, scoreS), el.strip, el.banner)
  hud.append(top, wallet, lvl, el.perks, el.active, vitals, el.phone, el.acts, el.dot, el.hint, el.menu, el.lobby, el.star, el.toasts)
  let starGo = null
  press(el.star, () => starGo?.())
  const set = (e, k, v) => { if (e[`_${k}`] !== v) { e[`_${k}`] = v; if (k === 'text') e.textContent = v; else if (k === 'gone') e.classList.toggle('gone', v); else if (k === 'scale') e.style.transform = `scaleX(${v})`; else e.style.setProperty(k, v) } }
  let layout = '', table = '', hearts = '', perkKey = '', actKey = '', activeKey = '', menuKey = ''
  const actEls = new Map()

  function resize() {
    const w = innerWidth, H = innerHeight
    layout = w < 600 && H > w ? 'portrait' : H <= 500 ? 'short' : w < 940 ? 'tablet' : ''
    ui.classList.remove('portrait', 'short', 'tablet')
    if (layout) ui.classList.add(layout)
  }
  addEventListener('resize', resize)
  resize()

  // --- World tags -------------------------------------------------------------------------------
  const pool = new Map() // key -> { el, pos, y }
  function tag(key, cls, make) { let q = pool.get(key); if (!q) { q = { el: h(`div.tag.${cls}`), used: 0 }; make?.(q.el); tags.append(q.el); pool.set(key, q) } return q }
  const project = (cam, x, y, z) => { v3.set(x, y, z).project(cam); return v3.z < 1 && Math.abs(v3.x) < 1.15 && Math.abs(v3.y) < 1.2 ? [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight] : null }

  return {
    ui, hud, layer, tags, cine, el,
    get layout() { return layout },
    setReserved(areas) { let rb = 0, rt = 0; for (const a of areas) { if (a.left < 340) rb = Math.max(rb, a.top + a.height); if (a.id === 'toolbar') rt = a.top + a.height } ui.style.setProperty('--rb', `${Math.round(rb)}px`); ui.style.setProperty('--rt', `${Math.round(rt)}px`) },
    update(st, me, cls, info) {
      const play = st.phase === 'play'
      hud.classList.toggle('teacher', me.role === 'teacher')
      set(top, 'gone', !play); set(vitals, 'gone', !play); set(el.perks, 'gone', !play); set(wallet, 'gone', play); set(lvl, 'gone', play); set(el.menu, 'gone', play); set(el.active, 'gone', !play); set(el.star, 'gone', !play)
      if (play && cls) {
        set(el.t, 'text', String(cls.t)); set(el.s, 'text', String(cls.s)); set(el.clock, 'text', mmss(st.left)); el.clock.classList.toggle('hot', st.left <= 10)
        if (table !== cls.table) { table = cls.table; fill(el.strip, table.split(',').map((p) => h('div.per', { raw: icon(PERIODS[p]?.icon) }, h('b', PERIODS[p]?.name ?? p), h('i')))) }
        const total = PERIODS[table.split(',')[cls.idx]]?.secs || 100
        ;[...el.strip.children].forEach((e, i) => { e.classList.toggle('on', i === cls.idx); e.classList.toggle('next', i === cls.idx + 1); set(e.lastChild, '--p', i < cls.idx ? '1' : i > cls.idx ? '0' : (1 - Math.min(1, st.left / total)).toFixed(2)) })
        const student = me.role === 'student'
        set(el.hearts, 'gone', !student); set(susBox, 'gone', !student || me.sus < 3)
        if (student) { const k = `${me.hearts}`; if (k !== hearts) { hearts = k; fill(el.hearts, Array.from({ length: Math.max(HEARTS, me.hearts) }, (_, i) => h(i < me.hearts ? 'span' : 'span.lost', { raw: icon(i < me.hearts ? 'heart' : 'broken') }))) } set(el.sus, 'scale', (me.sus / 100).toFixed(2)); susBox.classList.toggle('hot', me.sus > 60) }
        set(el.chaos, 'scale', (cls.chaos / 100).toFixed(2))
        set(el.phone, 'gone', !cls.phone)
      } else set(el.phone, 'gone', true)
      if (info.banner) { set(el.banner, 'gone', false); const k = info.banner.join('|'); if (el.banner._k !== k) { el.banner._k = k; fill(el.banner, { raw: icon(info.banner[0]) }, info.banner[1]) } } else set(el.banner, 'gone', true)
    },
    star(note, go) { starGo = go; set(el.star.lastChild, 'gone', !note) },
    pop(side) { const e = side === 't' ? scoreT : scoreS; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop') },
    money(p, lv) { if (!p) return; set(el.cash, 'text', `$${short(p.cash)}`); set(el.lvl, 'text', `Level ${lv.level}`); set(el.lvlBar, 'scale', lv.need ? (lv.into / lv.need).toFixed(3) : '1') },
    // Action buttons: [{ id, key, label, icon, color, down, up, cd (0..1), hold (0..1), off }]
    actions(list) {
      const k = list.map((a) => `${a.id}${a.label}${a.key}`).join()
      if (k !== actKey) { actKey = k; actEls.clear(); fill(el.acts, list.map((a) => { const cd = h('i.cd'), ring = h('i.ring'), e = h(`button.btn.act.${a.color}`, h('i.key', a.key), { raw: icon(a.icon) }, h('span', a.label), cd, ring); const q = { e, cd, ring, a }; press(e, () => { e.classList.add('held'); q.a.down?.() }, () => { if (!e.classList.contains('held')) return; e.classList.remove('held'); q.a.up?.() }); actEls.set(a.id, q); return e })) }
      for (const a of list) { const q = actEls.get(a.id); q.a = a; set(q.cd, '--p', (a.cd || 0).toFixed(2)); set(q.ring, '--p', (a.hold || 0).toFixed(2)); set(q.ring, 'gone', !a.hold); q.e.classList.toggle('off', !!a.off) }
    },
    perks(ids, cash, price, free, buy) {
      const k = ids.map((i) => `${i}${price(i) <= cash || free}${free}`).join()
      if (k === perkKey) return
      perkKey = k
      fill(el.perks, ids.map((id, i) => press(h('button.perk', { title: PERKS[id].text }, h('i.key', i ? 'Y' : 'T'), { raw: icon({ rearview: 'mirror', seating: 'plan', quiet: 'quiet', coffee: 'coffee', dummy: 'dummy', double: 'double', heart: 'heartplus', sneakers: 'shoe' }[id]) }, h('b', PERKS[id].name), h(`span.price${free || price(id) <= cash ? '' : '.no'}`, { raw: icon('cash') }, free ? 'Free' : String(price(id)))), () => buy(id))))
    },
    active(list) { const k = list.map((x) => x[0]).join(); if (k !== activeKey) { activeKey = k; fill(el.active, list.map((x) => h('span', { raw: icon(x[1]) }))) } list.forEach((x, i) => set(el.active.children[i], '--p', x[2].toFixed(2))) },
    menu(items) { const k = JSON.stringify(items.map((i) => [i[0], i[3]])); if (k === menuKey) return; menuKey = k; fill(el.menu, items.map(([label, ic, color, note, go]) => press(h(`button.btn.${color}`, { raw: icon(ic) }, h('span.out', label), note ? h('i.badge', '!') : null), go))) },
    lobby(show, make) { set(el.lobby, 'gone', !show); if (show) make(el.lobby) },
    toast(text, bad, news) { const e = h(`div.toast${bad ? '.bad' : ''}${news ? '.news' : ''}`, news ? { raw: icon(news) } : null, h('span', text)); el.toasts.append(e); while (el.toasts.children.length > 4) el.toasts.firstChild.remove(); setTimeout(() => e.remove(), news ? 3600 : 2600) },
    crosshair(on, text) { set(el.dot, 'gone', !on); set(el.hint, 'gone', !text); if (text) set(el.hint, 'text', text) },
    // --- tags ---
    tag, project,
    show(key, cls, cam, x, y, z, build) { const p = project(cam, x, y, z); if (!p) return null; const q = tag(key, cls, build); q.used = 1; q.el.style.left = `${p[0].toFixed(1)}px`; q.el.style.top = `${p[1].toFixed(1)}px`; return q },
    // Arrow at the screen edge toward something out of view; `a` = angle from straight ahead (+ = left).
    guide(a, d) { if (!el.guide) { el.guide = h('div.guide.gone', h('i'), h('b')); hud.append(el.guide) } set(el.guide, 'gone', a === null); if (a === null) return; const left = a > 0, back = Math.abs(a) > 2.2; el.guide.classList.toggle('left', left); set(el.guide, '--a', `${Math.round((left ? 180 : 0) + (back ? (left ? -50 : 50) : 0))}deg`); set(el.guide.lastChild, 'text', `${Math.round(d)} m`) },
    flush() { for (const [k, q] of pool) { if (!q.used) { q.el.remove(); pool.delete(k) } q.used = 0 } },
    fly(cam, x, y, z, text, ic, color = '#fff') { const p = project(cam, x, y, z); if (!p) return; const e = h('div.tag.fly.out', { style: `left:${p[0]}px;top:${p[1]}px;color:${color}` }, ic ? { raw: icon(ic) } : null, text); tags.append(e); setTimeout(() => e.remove(), 1200) },
  }
}
// Paper confetti over a window, without touching the 3D scene.
export function confetti2d(host, calm) {
  if (calm) return
  const cols = ['#ff5a4f', '#ffc72e', '#4aa8e8', '#4fc06a', '#a878ea']
  for (let i = 0; i < 46; i++) { const e = h('i', { style: `position:absolute;left:50%;top:38%;width:${8 + Math.random() * 10}px;height:${6 + Math.random() * 6}px;border-radius:3px;background:${cols[i % 5]};pointer-events:none;z-index:3` }); host.append(e); const a = Math.random() * 6.28, d = 120 + Math.random() * innerWidth * 0.35; e.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d * 0.6 - 60}px) rotate(400deg)`, opacity: 1, offset: 0.6 }, { transform: `translate(${Math.cos(a) * d * 1.1}px,${Math.sin(a) * d * 0.6 + 260}px) rotate(900deg)`, opacity: 0 }], { duration: 1500 + Math.random() * 900, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => e.remove() }
}
