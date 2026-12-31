// Windows the player opens: shop, skills, quests, rewards, collection, leaders. All prices are Cash;
// every button only asks the server, and the profile it sends back redraws the window.
import { h, fill, press, short } from './dom.js'
import { icon } from './icons.js'
import { sfx } from '../audio/audio.js'
import { itemPicture } from '../chars/portrait.js'
import * as E from '../shared/economy.js'

export function createWindows(layer, send, opts) {
  let P = null, tab = 'shop', slot = 'uniform', open = false, leaders = null, el = null, col = 'stickers', scroll = 0
  const TABS = { shop: ['Shop', 'shop'], skills: ['Upgrades', 'skill'], quests: ['Quests', 'scroll'], rewards: ['Rewards', 'gift'], collection: ['Collection', 'trophy'], leaders: ['Best', 'medal'], options: ['Options', 'clock'] }
  const lvl = (r) => E.levelOf(r === 'teacher' ? P.xpT : P.xpS)
  const best = () => Math.max(lvl('teacher').level, lvl('student').level)
  const ask = (m) => { sfx('tap'); send('shop', m) }
  const buy = (price, m, label) => { const ok = P.cash >= price; return press(h(`button.btn.${ok ? 'green' : 'grey'}`, { raw: icon('cash') }, label ?? short(price)), () => (ok ? ask(m) : (sfx('no'), opts.toast(`You need ${short(price - P.cash)} more Cash`, true)))) }
  const bar = (k) => h('div.bar', h('i', { style: `transform:scaleX(${Math.max(0, Math.min(1, k))})` }))

  const page = {
    shop() {
      const own = (i) => !i.price || P.owned.includes(i.id), on = (i) => (P.equipped[i.slot] ?? E.SLOT_DEFAULT[i.slot]) === i.id
      return [h('div.tabs', { style: 'padding:0' }, Object.entries(E.SLOT_NAMES).map(([id, n]) => press(h(`button.btn.blue${slot === id ? '.on' : ''}`, n), () => { slot = id; scroll = 0; draw() }))),
        h('div.grid', E.ITEMS.filter((i) => i.slot === slot).map((i) => { const locked = !own(i) && (P.prestige < i.prestige || (best() < i.level && !i.prestige)); return h(`div.it${own(i) ? '.own' : locked ? '.lock' : ''}`, itemPicture(i) ? h('img', { src: itemPicture(i), alt: '', draggable: false, style: `width:72px;height:72px;border-radius:16px;border:4px solid var(--navy);background:${i.slot === 'uniform' ? '#bfe9f7' : '#cfeee6'}` }) : h('div.sw', { style: `background:${i.color}` }), h('b', i.name), own(i) ? on(i) ? h('small', 'In use') : press(h('button.btn.blue', 'Use'), () => ask({ k: 'equip', id: i.id })) : locked ? h('small', i.prestige ? `School Year ${i.prestige + 1}` : `Reach level ${i.level}`) : buy(i.price, { k: 'buy', id: i.id })) }))]
    },
    skills() {
      const out = [h('div.sec', 'Permanent upgrades')]
      for (const id in E.UPGRADES) { const u = E.UPGRADES[id], t = P.upgrades[id] || 0; out.push(h('div.line', { raw: icon(u.icon) }, h('div.sp', u.name, h('small', u.text), h('div.pips', [0, 1, 2, 3, 4].map((i) => h(i < t ? 'i.on' : 'i')))), t >= E.UPGRADE_MAX ? h('b', 'Max') : buy(E.upgradePrice(id, t), { k: 'upgrade', id }))) }
      for (const role of ['teacher', 'student']) {
        const l = lvl(role); let used = 0
        for (const id in P.skills) if (E.SKILLS[id].role === role) used += P.skills[id]
        const pts = l.level - 1 - used
        out.push(h('div.sec', `${role === 'teacher' ? 'Teacher' : 'Student'} skills · level ${l.level} · ${pts} point${pts === 1 ? '' : 's'}`))
        for (const id in E.SKILLS) { const s = E.SKILLS[id]; if (s.role !== role) continue; const t = P.skills[id] || 0; out.push(h('div.line', { raw: icon(s.icon) }, h('div.sp', s.name, h('small', s.text), h('div.pips', Array.from({ length: E.SKILL_MAX }, (_, i) => h(i < t ? 'i.on' : 'i')))), t >= E.SKILL_MAX ? h('b', 'Max') : press(h(`button.btn.${pts > 0 ? 'purple' : 'grey'}`, '+1'), () => (pts > 0 ? ask({ k: 'skill', id }) : (sfx('no'), opts.toast('Level up to earn skill points', true)))))) }
      }
      const ready = lvl('teacher').level >= E.PRESTIGE.level && lvl('student').level >= E.PRESTIGE.level
      out.push(h('div.sec', 'New School Year'), h('div.line', { raw: icon('year') }, h('div.sp', `School Year ${P.prestige + 1}`, h('small', `Reach level ${E.PRESTIGE.level} as teacher and student. Levels, skills and upgrades start over; you keep every item and earn +${Math.round(E.PRESTIGE.cashBonus * 100)}% Cash and XP for good, and new items open.`)), press(h(`button.btn.${ready ? 'gold' : 'grey'}`, 'Start'), () => { if (!ready) return opts.toast(`Both roles need level ${E.PRESTIGE.level}`, true); confirm('Start a new School Year?', 'Levels, skills and upgrades reset. Items, stickers and Cash stay.', () => ask({ k: 'prestige' })) })))
      return out
    },
    quests() {
      const rows = (w) => P.quests.list.filter((q) => !!q.w === w).map((q) => { const d = (w ? E.QUESTS.weekly : E.QUESTS.daily).find((x) => x.id === q.id); if (!d) return null; const p = Math.min(q.p, d.n); return h('div.line', { raw: icon(q.done ? 'check' : 'scroll') }, h('div.sp', d.text.replace('{n}', d.n), h('small', `${Math.floor(p)} / ${d.n} · ${d.cash} Cash, ${d.xp} XP`), bar(p / d.n)), q.done ? h('b', 'Done') : p >= d.n ? press(h('button.btn.gold', 'Collect'), () => ask({ k: 'quest', id: q.id })) : null) })
      return [h('div.sec', 'Today'), rows(false), h('div.sec', 'This week'), rows(true)]
    },
    rewards() {
      const prize = (p) => [p.cash && `${p.cash} Cash`, p.stickers && `${p.stickers} sticker${p.stickers > 1 ? 's' : ''}`, p.perk && 'Free perk'].filter(Boolean).join(' + ')
      const left = opts.playSecs()
      return [h('div.sec', 'Daily reward'), h('div.grid', { style: 'grid-template-columns:repeat(auto-fill,minmax(104px,1fr))' }, E.DAILY.map((d, i) => { const got = P.daily.claimed.includes(i), can = i < P.daily.day && !got; return h(`div.it${got ? '.own' : can ? '' : '.lock'}`, h('b', `Day ${i + 1}`), { raw: icon(d.cash ? 'cash' : d.perk ? 'tag' : 'star') }, h('small', prize(d)), got ? { raw: icon('check') } : can ? press(h('button.btn.gold', 'Open'), () => ask({ k: 'daily', i })) : null) })),
        h('div.sec', 'Playtime gifts'), h('div.grid', { style: 'grid-template-columns:repeat(auto-fill,minmax(104px,1fr))' }, E.GIFTS.map((g, i) => { const got = P.gifts.claimed.includes(i), wait = g.min * 60 - left; return h(`div.it${got ? '.own' : wait <= 0 ? '' : '.lock'}`, h('b', `${g.min} min`), { raw: icon('gift') }, h('small', prize(g)), got ? { raw: icon('check') } : wait <= 0 ? press(h('button.btn.gold', 'Open'), () => ask({ k: 'gift', i })) : h('small', `in ${Math.ceil(wait / 60)} min`)) })), opts.videos?.(P) ?? null]
    },
    collection() {
      const sub = { stickers: 'Stickers', trophies: 'Trophies', mastery: 'Mastery', recipes: 'Recipes', yearbook: 'Yearbook' }
      const body = { stickers: () => Object.keys(E.STICKER_SETS).map((s) => [h('div.sec', `${s[0].toUpperCase()}${s.slice(1)}${P.sets.includes(s) ? ' ✓' : ` · ${E.STICKER_SET_CASH} Cash for the set`}`), h('div.grid', { style: 'grid-template-columns:repeat(auto-fill,minmax(86px,1fr))' }, E.STICKERS.filter((x) => x.set === s).map((x) => { const n = P.stickers[x.id] || 0; return h(`div.it${n ? '.own' : '.lock'}`, n ? h('div.sw', { style: `background:hsl(${(x.id.charCodeAt(0) * 47 + x.id.slice(-1) * 58) % 360} 80% 62%);display:grid;place-items:center;color:#fff;font-size:20px` }, x.name[0]) : { raw: icon('lock') }, h('small', n ? `${x.name}${n > 1 ? ` ×${n}` : ''}` : '???')) }))]),
        trophies: () => E.ACHIEVEMENTS.map((a) => { const v = Math.min(a.n, P.stats[a.stat] || 0), ok = P.achievements.includes(a.id); return h('div.line', { raw: icon(ok ? 'trophy' : 'lock') }, h('div.sp', a.name, h('small', `${a.text} · ${a.cash} Cash`), bar(v / a.n)), h('b', ok ? 'Won' : `${short(v)}/${short(a.n)}`)) }),
        mastery: () => Object.entries(E.SUBJECTS).map(([id, n]) => { const m = E.masteryOf(P.mastery[id] || 0); return h('div.line', { raw: icon({ sport: 'ball', cooking: 'lunch', english: 'book', geography: 'globe', history: 'castle', science: 'flask', art: 'palette' }[id] || id) }, h('div.sp', `${n} · level ${m.level}`, m.need ? [h('small', `Next: ${E.MASTERY_CASH(m.level + 1)} Cash`), bar(m.into / m.need)] : h('small', 'Mastered'))) }),
        recipes: () => [h('div.line', { raw: icon('flask') }, h('div.sp', `${P.recipes.length} of 8 recipes found`, h('small', 'Mix three colours at the Science Lab to discover them.'))), h('div.grid', P.recipes.map((r) => h('div.it.own', { raw: icon('flask') }, h('b', r))))],
        yearbook: () => [h('div.line', { raw: icon('book') }, h('div.sp', `${P.yearbook.length} pages`, h('small', 'Every second school day becomes a page.'))), h('div.grid', [...P.yearbook].reverse().map((y, i) => h('div.it.own', h('b', `Page ${P.yearbook.length - i}`), { raw: icon(y.r === 't' ? 'face_t' : 'face_s') }, h('span', `${y.t} : ${y.s} ${y.w ? '· won' : ''}`), h('small', `${y.p} points · star: ${y.m}`), h('small', new Date(y.d * 864e5).toLocaleDateString()))))] }
      return [h('div.tabs', { style: 'padding:0' }, Object.entries(sub).map(([id, n]) => press(h(`button.btn.blue${col === id ? '.on' : ''}`, n), () => { col = id; scroll = 0; draw() }))), body[col]()]
    },
    leaders() {
      if (!leaders) return h('p', { style: 'text-align:center' }, 'Loading...')
      const n = { wins: 'Most wins', catches: 'Sharpest teachers', chaos: 'Biggest troublemakers', playtime: 'Most time at school' }
      return h('div.grid', { style: 'grid-template-columns:repeat(auto-fill,minmax(230px,1fr))' }, Object.keys(n).map((k) => h('div.it', { style: 'justify-items:stretch;text-align:left;align-content:start' }, h('b', n[k]), leaders.boards[k].length ? leaders.boards[k].map((r, i) => h('div', { style: 'display:flex;gap:6px' }, h('span', `${i + 1}.`), h('span', { style: 'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }, r.name), h('b', k === 'playtime' ? `${(r.value / 3600).toFixed(1)} h` : short(r.value)))) : h('small', 'Nobody yet'), h('small', leaders.ranks[k] ? `You are number ${leaders.ranks[k]}` : 'Sign in and play to appear here'))))
    },
  }
  page.options = () => {
    const row = (ic, name, text, label, on, go) => h('div.line', { raw: icon(ic) }, h('div.sp', name, h('small', text)), press(h(`button.btn.${on ? 'green' : 'grey'}`, label), () => { sfx('tap'); go(); draw() }))
    const keys = [['Move', 'WASD'], ['Look', 'Mouse'], ['Run', 'Shift'], ['Jump / stand up', 'Space'], ['Use / drawer', 'E'], ['Note', 'R'], ['Paper', 'G'], ['Whistle', 'V'], ['Catch', 'F'], ['Answers', '1-4'], ['Perks', 'T, Y'], ['Camera', 'C'], ['This window', 'B']]
    return [opts.options().map((o) => row(o.icon, o.name, o.text, o.on ? 'On' : 'Off', o.on, o.toggle)), row('bulb', 'Tips', 'Show the tips for your role again', 'Show', true, () => { close(); opts.tips() }), h('div.sec', 'Keys'), h('div.grid', keys.map(([a, b]) => h('div.line', h('div.sp', a), h('b', b)))), h('small', { style: 'color:#5d5a86' }, 'Sound, graphics and camera speed are in the Bloxity menu.')]
  }
  function draw() {
    if (!open || !P) return
    if (!el) { el = h('div.win'); el.addEventListener('pointerdown', (e) => e.target === el && close()); layer.append(el) }
    const old = el.querySelector('.body')
    if (old) scroll = scroll === 0 && old.dataset.k !== tab + slot + col ? 0 : old.scrollTop
    const body = h('div.body', { 'data-k': tab + slot + col }, page[tab]())
    fill(el, h('div.card', { style: old ? 'animation:none' : '' }, h('header', { raw: icon(TABS[tab][1]) }, h('span', TABS[tab][0]), h('span.sp'), h('span.cash', { raw: icon('cash') }, short(P.cash)), press(h('button.btn.red', { ariaLabel: 'Close' }, { raw: icon('close') }), close)), h('div.tabs', Object.entries(TABS).map(([id, [n]]) => press(h(`button.btn.purple${tab === id ? '.on' : ''}`, n), () => show(id)))), body))
    body.scrollTop = scroll
  }
  function show(t) { sfx('open'); scroll = 0; tab = TABS[t] ? t : 'shop'; const was = open; open = true; if (tab === 'leaders') { leaders = null; send('leaders') } draw(); if (!was) opts.onToggle?.(true) }
  function close() { if (!open) return; open = false; el?.remove(); el = null; sfx('close'); opts.onToggle?.(false) }
  function confirm(title, text, yes) { const w = h('div.win', h('div.card', { style: 'width:min(420px,100%)' }, h('header', title), h('div.play', h('p', { style: 'margin:0;text-align:center' }, text), h('div.row', press(h('button.btn.grey', 'Not now'), () => w.remove()), press(h('button.btn.gold', 'Yes'), () => { w.remove(); yes() }))))); layer.append(w) }
  return {
    show, close, confirm, get open() { return open },
    profile(p) { P = p; draw() },
    leaders(m) { leaders = m; if (tab === 'leaders') draw() },
    // Something to collect right now?
    ready: () => !!P && { quests: P.quests.list.some((q) => { const d = (q.w ? E.QUESTS.weekly : E.QUESTS.daily).find((x) => x.id === q.id); return d && !q.done && q.p >= d.n }), rewards: P.daily.claimed.length < P.daily.day || E.GIFTS.some((g, i) => !P.gifts.claimed.includes(i) && opts.playSecs() >= g.min * 60), skills: ['teacher', 'student'].some((r) => { let u = 0; for (const id in P.skills) if (E.SKILLS[id].role === r) u += P.skills[id]; return lvl(r).level - 1 - u > 0 }) || Object.keys(E.UPGRADES).some((id) => (P.upgrades[id] || 0) < E.UPGRADE_MAX && P.cash >= E.upgradePrice(id, P.upgrades[id] || 0)) },
  }
}
