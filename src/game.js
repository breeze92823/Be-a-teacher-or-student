// The game on the client: turns room state into the HUD, input into requests, and server events
// into sound, particles and cutscenes. The server decides everything that counts.
import { Vector3 } from 'three'
import * as bloxity from './bloxity.js'
import { net, on, send, connect } from './net/net.js'
import { player, resetPlayer } from './player.js'
import * as cam from './camera.js'
import { inputState, isLocked, onKeys, requestLock, setLockAllowed } from './input.js'
import { isFirstPerson, setMode, toggleMode } from './modes.js'
import { createHud, confetti2d } from './ui/hud.js'
import { h, fill, press } from './ui/dom.js'
import { icon } from './ui/icons.js'
import { createPanels } from './ui/panels.js'
import { createWindows } from './ui/windows.js'
import { createScreens } from './ui/screens.js'
import { createTutorial } from './ui/tutorial.js'
import { createParticles } from './fx/particles.js'
import { createDynamics } from './world/dynamics.js'
import { ActorView, createActors } from './chars/actors.js'
import { createHands } from './chars/hands.js'
import { playEmote } from './chars/emotes.js'
import { ambience, hear, music, pluck, sfx } from './audio/audio.js'
import * as E from './shared/economy.js'
import { BUS_DOOR, PHONE, ROOMS, SEATS, TRACK, USABLES, clearSight, roomAt } from './shared/map.js'
import { ACTIONS, ACTIVITIES, CATCH, EVENTS, FOODS, PERIODS, PERKS, SWAP_PRICE, angleDiff, throwVelocity } from './shared/rules.js'

const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function createGame({ scene, camera, school, calm: isCalm }) {
  const hud = createHud()
  const particles = createParticles(scene)
  const actors = createActors(scene, school)
  const dyn = createDynamics(scene, school.paint, particles)
  const panels = createPanels(hud.hud, send)
  scene.add(camera)
  const hands = createHands(camera)
  let P = null, giftAt = performance.now(), giftBase = 0
  const playSecs = () => giftBase + (performance.now() - giftAt) / 1000
  const windows = createWindows(hud.layer, send, { toast: hud.toast, playSecs, onToggle: (open) => { if (open) document.exitPointerLock?.(); adScreen() }, videos: (p) => videoPanel(p), options: () => api.options?.() ?? [], tips: () => { const m = me(); if (m) tutorial.start(m.role) } })
  const screens = createScreens(hud.layer, send, { confetti2d: (e) => confetti2d(e, isCalm()), closed: () => adScreen() })
  const tutorial = createTutorial(hud.hud, send)
  // Bloxity knows which screen is up, so its banners never cover play.
  const adScreen = () => bloxity.adScreen(windows.open ? 'panel' : screens.resultsOpen ? 'results' : st()?.phase === 'lobby' && !me()?.ride ? 'lobby' : '')

  const st = () => net.room?.state
  const me = () => st()?.actors?.get(net.id)
  const cls = () => { const m = me(); return m && st().classes[m.cls] }
  let mode = 'normal' // student hands: normal | drawer | note | paper
  let seat = -1, phase = '', period = '', held = null, eHold = null, lap = null, task = null, frozen = 0, now = 0, pref = 'any', readied = false, pick = null, target = null, picked = [], perkAt = 0, sayId = 0
  const cd = {}, active = {}, says = new Map()
  const cds = (k) => Math.max(0, Math.min(1, ((cd[k]?.[0] ?? 0) - now) / (cd[k]?.[1] ?? 1)))
  const cool = (k, s) => { cd[k] = [now + s, s] }
  const seated = () => { const c = cls(), t = c && PERIODS[c.table.split(',')[c.idx]]; return st()?.phase === 'play' && t && !t.free && !st().event.startsWith('fire') }
  const v3 = new Vector3()

  // --- Requests -----------------------------------------------------------------------------------
  const act = (k, x) => send('act', { k, ...x })
  function setHands(m) {
    if (mode === m) return
    if (mode === 'drawer') { dyn.setDrawer(false); cam.setView(cam.getYaw(), 0.25); sfx('drawer') }
    release()
    mode = m
    if (m === 'drawer') { const s = SEATS[me().room]?.[me().seat]; dyn.setDrawer(true, s, E.ITEM[P?.equipped.drawer]?.color); cam.setView(Math.PI / 2, 1.08); sfx('drawer') }
    if (m === 'note' || m === 'paper') sfx('page')
    dyn.aim(null)
  }
  function startEat() {
    if (!pick || held) return
    held = { k: 'eat', item: pick, t: 0, of: ACTIONS[pick].hold * (1 - (P?.skills.appetite || 0) * E.SKILLS.appetite.per) }
    act('eat', { item: pick })
  }
  function release() { if (held) { if (held.t < held.of - 0.12) act('stop'); held = null } }
  function passNote() { if (!target || cds('note') || held) return; held = { k: 'note', t: 0, of: ACTIONS.note.hold }; act('note', { to: target }) }
  function throwPaper() { if (cds('paper')) return; act('throw', { yaw: cam.getYaw() + Math.PI, pitch: -cam.getPitch() + 0.12 }); cool('paper', ACTIONS.paper.cd); setHands('normal'); tutorial.did('throw') }
  function whistle() { if (cds('whistle')) return; cool('whistle', ACTIONS.whistle.cd * (1 - (P?.skills.lungs || 0) * E.SKILLS.lungs.per)); act('whistle') }
  function catchIt() { if (target && !cds('catch')) { cool('catch', CATCH.cooldown); act('catch', { to: target }); tutorial.did('catch') } }

  // What E does right now, by importance.
  function interaction() {
    const m = me(), s = st()
    if (!m || frozen > now || m.det || windows.open) return null
    const p = player.position, c = cls(), play = s.phase === 'play'
    if (m.act === 'hide') return { id: 'out', label: 'Come out', at: p, run: () => act('unhide') }
    if (m.ride) {
      const u = USABLES.find((x) => x.use === 'park')
      if (m.ride === 'car' && near(p, u) < 1.3) return { id: 'parked', label: 'Park here', at: u, run: () => { send('useEnd', {}); act('off') } }
      return { id: 'off', label: 'Get off', at: p, y: 2.4, run: () => act('off') }
    }
    if (task?.kind === 'goto') { const q = markPos(task.mark); if (q && near(p, q) < 3.1) return { id: `g${task.id}`, label: task.label, hold: task.hold, at: q, run: () => { send('ans', { id: task.id, v: 1 }); sfx('task'); tutorial.did('task') } } }
    if (m.seat >= 0) return null
    if (s.event.startsWith('pet:')) { const [x, z] = s.event.slice(4).split(',').map(Number); if (near(p, { x, z }) < 2.4) return { id: 'pet', label: 'Pick up Biscuit', at: { x, z }, run: () => act('find') } }
    const ph = play && PHONE[c?.room]
    if (ph && near(p, ph) < 2.6) { if (m.role === 'teacher' && c.phone) return { id: 'phone', label: 'Answer the phone', hold: 0.5, at: ph, run: () => { act('answer') } }; if (m.role === 'student' && !c.phone && !cds('phone')) return { id: 'prank', label: 'Prank call', at: ph, run: () => { act('phone'); cool('phone', ACTIONS.phone.cd) } } }
    if (play && m.role === 'student' && seated()) { const q = SEATS[c.room]?.[mySeat()]; if (q && near(p, { x: q.ax, z: q.az }) < 2.4) return { id: 'sit', label: 'Sit down', at: q, run: () => act('sit') } }
    let best = null, bd = 2.1
    for (const u of USABLES) { const d = Math.min(near(p, { x: u.ax, z: u.az }), near(p, u)); if (d < bd) { bd = d; best = u } }
    if (!best || panels.isActivity) return null
    const a = ACTIVITIES[best.use]
    return { id: best.id, label: a.name, at: best, y: Math.max(1.2, Math.min(2.2, best.h + 0.3)), run: () => { if (a.kind === 'window') return windows.show(a.window); send('use', { id: best.id }); if (best.use === 'slide') slide(best); if (best.use === 'swing') swing() } }
  }
  // The seat number is private to the server; it is learnt from the first time we sit.
  let seatNo = -1
  const mySeat = () => { if (seatNo >= 0) return seatNo; const c = cls(), used = new Set(); st().actors.forEach((a) => { if (a.cls === me().cls && a.seat >= 0) used.add(a.seat) }); return [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => !used.has(i)).sort((a, b) => near(player.position, SEATS[c.room][a]) - near(player.position, SEATS[c.room][b]))[0] }
  const markPos = (m) => { if (!m) return null; if (m.includes(',')) { const [x, z] = m.split(',').map(Number); return { x, z } } const v = actors.get(m); return v ? { x: v.pos.x, z: v.pos.z } : null }
  function slide(u) { player.locked = true; let t = 0; const x = u.x; cam.direct(null); slideFn = (dt) => { t += dt; const k = Math.min(1, t / 1.5); resetPlayer({ x, y: k < 0.2 ? 1.9 : 1.9 * (1 - (k - 0.2) / 0.8), z: u.z - 1.2 + k * 3.7 }, 0); if (k >= 1) { player.locked = false; slideFn = null } } }
  let slideFn = null, paused = false
  // Swings: you really sit on the seat and go back and forth.
  function swing() {
    const u = USABLES.filter((x) => x.use === 'swing').sort((a, b) => near(player.position, a) - near(player.position, b))[0], back = { x: u.ax, y: 0.05, z: u.az }, saw = u.type === 'seesaw'
    let t = 0
    slideFn = (dt) => { t += dt; const a = Math.sin(t * 2.4) * Math.min(0.75, t * 0.5); player.locked = true; resetPlayer(saw ? { x: u.x + 1.3, y: 0.15 + Math.abs(Math.sin(t * 2)) * 0.5, z: u.z } : { x: u.x + 0.8, y: 0.02 + (1 - Math.cos(a)) * 2.2, z: u.z + Math.sin(a) * 2.2 }, saw ? -Math.PI / 2 : 0); if (t > 0.5 && me()?.act !== 'swing') { player.locked = false; slideFn = null; resetPlayer(back, Math.PI) } }
  }
  school.onDoor((d) => sfx('door', { at: d }))
  // The cook is scenery: no slot in the class, drawn here only.
  const cook = new ActorView('cook', scene), cookState = { bot: true, look: 130, role: 'npc', act: 'mix', seat: -1, ride: '', gear: '', x: 31, y: 0, z: -20, yaw: Math.PI }

  // --- Actions on the buttons / keys ----------------------------------------------------------------------
  function actionList() {
    const m = me(), s = st()
    if (!m || s.phase === 'roulette' || windows.open || frozen > now) return []
    const inter = document.body.classList.contains('touch-ui') ? interactNow : null
    const E1 = inter && { id: 'e', key: 'E', label: inter.label, icon: 'hand', color: 'gold', down: eDown, up: eUp, hold: eHold ? eHold.t / eHold.of : 0 }
    if (s.phase !== 'play') return E1 ? [E1] : []
    if (m.det) return [{ id: 'sneak', key: 'E', label: held?.k === 'sneak' ? 'Shh...' : 'Sneak out', icon: 'mask', color: st().watch ? 'grey' : 'purple', down: () => { held = { k: 'sneak', t: 0, of: 1.6 }; act('sneak') }, up: () => { if (held?.k === 'sneak') release() }, hold: held ? held.t / held.of : 0 }]
    if (m.role === 'teacher') return [E1, { id: 'catch', key: 'F', label: 'Catch!', icon: 'eye', color: 'red', down: catchIt, cd: cds('catch'), off: !target }].filter(Boolean)
    const wh = { id: 'v', key: 'V', label: 'Whistle', icon: 'whistle', color: 'green', down: whistle, cd: cds('whistle') }
    const away = { id: 'q', key: 'Q', label: 'Put away', icon: 'hand', color: 'grey', down: () => setHands('normal') }
    if (mode === 'drawer') return [{ id: 'e', key: 'E', label: 'Close', icon: 'drawer', color: 'teal', down: () => setHands('normal') }, { id: 'eat', key: '␣', label: 'Eat', icon: 'lunch', color: 'gold', down: startEat, up: release, hold: held ? held.t / held.of : 0, off: !pick }, wh]
    if (mode === 'note') return [{ id: 'r', key: 'R', label: 'Pass it!', icon: 'note', color: 'blue', down: passNote, up: release, cd: cds('note'), hold: held ? held.t / held.of : 0, off: !target }, away, wh]
    if (mode === 'paper') return [{ id: 'g', key: 'G', label: 'Throw!', icon: 'paper', color: 'orange', down: throwPaper, cd: cds('paper') }, away, wh]
    const c = cls(), k = c.table.split(',')[c.idx], extra = k === 'music' ? ['honk', 'Honk', 'music'] : k === 'art' ? ['splat', 'Splat', 'palette'] : null
    const peek = task?.peek && { id: 'peek', key: 'C', label: 'Peek', icon: 'eye', color: 'red', down: () => { held = { k: 'peek', t: 0, of: ACTIONS.peek.hold }; act('peek') }, up: release, hold: held?.k === 'peek' ? held.t / held.of : 0 }
    const list = [m.seat >= 0 ? { id: 'e', key: 'E', label: 'Drawer', icon: 'drawer', color: 'teal', down: () => setHands('drawer') } : E1, { id: 'r', key: 'R', label: 'Note', icon: 'note', color: 'blue', down: () => setHands('note'), cd: cds('note') }, { id: 'g', key: 'G', label: k === 'lunch' ? 'Food' : 'Paper', icon: k === 'lunch' ? 'lunch' : 'paper', color: 'orange', down: () => setHands('paper'), cd: cds('paper') }]
    if (m.seat >= 0) list.push({ id: 'space', key: 'Space', label: 'Stand up', icon: 'standup', color: 'purple', down: () => { act('stand'); sfx('chair') } })
    list.push(wh)
    if (peek) list.push(peek)
    if (extra) list.push({ id: 'x', key: 'C', label: extra[1], icon: extra[2], color: 'red', down: () => { if (!cds('x')) { act(extra[0]); cool('x', 5) } }, cd: cds('x') })
    return list.filter(Boolean)
  }
  let interactNow = null
  const eDown = () => { const i = interactNow; if (!i) return; if (i.hold) eHold = { id: i.id, t: 0, of: i.hold }; else i.run() }
  const eUp = () => { eHold = null }
  let list = []
  const CODE = { KeyE: 'e', KeyR: 'r', KeyG: 'g', KeyV: 'v', KeyQ: 'q', KeyF: 'catch', Space: 'space' }
  onKeys((code, down) => {
    if (code === 'Escape') return
    if (windows.open) { if (down && code === 'KeyB') windows.close(); return }
    if (down && /^(Digit|Numpad)[1-9]$/.test(code) && panels.key(+code.at(-1))) return
    if (down && code === 'KeyB') return windows.show('shop')
    if (down && code === 'KeyC' && !list.some((a) => a.key === 'C') && me()?.seat < 0) return toggleMode()
    if (down && (code === 'KeyT' || code === 'KeyY')) return buyPerk(picked[code === 'KeyT' ? 0 : 1])
    if (down && code === 'KeyJ' && st()?.phase === 'lobby') return ready()
    if (code === 'Mouse') { // the held thing in your hands, or a catch
      const id = mode === 'drawer' ? 'eat' : mode === 'note' ? 'r' : mode === 'paper' ? 'g' : me()?.role === 'teacher' ? 'catch' : ''
      const a = list.find((x) => x.id === id)
      return down ? a?.down?.() : a?.up?.()
    }
    const id = code === 'KeyC' ? list.find((a) => a.key === 'C')?.id : code === 'KeyE' && me()?.det ? 'sneak' : code === 'Space' && mode === 'drawer' ? 'eat' : CODE[code]
    const a = id && list.find((x) => x.id === id)
    if (a) return down ? a.down?.() : a.up?.()
    if (code === 'KeyE') down ? eDown() : eUp()
  })
  setLockAllowed(() => !windows.open && !screens.resultsOpen && phase !== 'roulette')

  // --- Perks ------------------------------------------------------------------------------------------------
  const perkPrice = (id) => Math.round(PERKS[id].price * (1 - (P?.upgrades.perks || 0) * E.UPGRADES.perks.per))
  function buyPerk(id) { if (!id || st()?.phase !== 'play') return; if (!P.freePerks && P.cash < perkPrice(id)) { sfx('no'); return hud.toast(`${PERKS[id].name} costs ${perkPrice(id)} Cash`, true) } send('perk', { id }); wantPerk = id }
  let wantPerk = ''
  function choosePerks(role) { const all = Object.keys(PERKS).filter((k) => PERKS[k].role === role && !(active[k]?.[0] > now)); picked = all.sort(() => Math.random() - 0.5).slice(0, 2); perkAt = now + 32 }

  // --- Lobby -------------------------------------------------------------------------------------------------
  const ready = () => { readied = !readied; send('ready', { v: readied }); sfx('tap') }
  function drawLobby(box) {
    const k = `${pref}${readied}${st().left}`
    if (box._k === k) return
    box._k = k
    const opt = (v, label, ic, color) => press(h(`button.btn.${color}${pref === v ? '.sel' : ''}`, { raw: icon(ic) }, label), () => { pref = v; send('pref', { v }); sfx('tap'); box._k = '' })
    fill(box, h('h2', st().left > 0 ? `Next school day in ${st().left} s` : 'Here we go!'), h('div.row', opt('teacher', 'Teacher', 'face_t', 'blue'), opt('any', 'Any', 'swap', 'grey'), opt('student', 'Student', 'face_s', 'red')), press(h(`button.btn.${readied ? 'grey' : 'green'}`, h('i.key', 'J'), readied ? 'Waiting...' : 'Ready!'), ready))
  }

  // --- Cutscenes ----------------------------------------------------------------------------------------------
  function catchScene(m) {
    const a = actors.get(m.a), t = actors.get(m.t)
    if (!a || !t || !st()?.actors.get(m.a)) return
    const mine = m.a === net.id, name = st().actors.get(m.a)?.name
    frozen = now + 2.6
    setHands('normal')
    // Staged like a film: the teacher right beside the student, face to face, camera in front.
    const seatPos = a.pos.clone(), seatedNow = st().actors.get(m.a)?.seat >= 0, face = seatedNow ? -Math.PI / 2 : a.yaw
    const fwd = new Vector3(Math.sin(face), 0, Math.cos(face)), side = new Vector3(0, 0, 1)
    if (Math.abs(fwd.z) > 0.7) side.set(1, 0, 0)
    const tp = seatPos.clone().addScaledVector(side, 1.45)
    const until = performance.now() + 2600
    a.force = { act: 'scared', face: 'scared', until, at: { x: seatPos.x, z: seatPos.z, yaw: Math.atan2(side.x, side.z) } }
    t.force = { act: 'point', face: 'angry', until, at: { x: tp.x, z: tp.z, yaw: Math.atan2(-side.x, -side.z) } }
    const bars = [h('div.bar1', h('h1.out', mine ? 'You were caught!' : `You caught ${name}!`)), h('div.bar2', h('p.out', `"${m.line}"`))]
    fill(hud.cine, h('div.speed'), bars)
    hud.cine.classList.remove('gone')
    hud.ui.classList.add('filming')
    sfx('caught')
    let q = 0, cut = false
    cam.direct((c, dt) => {
      q += dt
      if (q < 1.15 && !isCalm()) { // both, from the side
        const mid = v3.copy(seatPos).addScaledVector(side, 0.72)
        c.position.copy(mid).addScaledVector(fwd, 2.9 - q * 0.4)
        c.position.y = 1.72
        c.lookAt(mid.x, 1.32, mid.z)
      } else { // the face
        if (!cut) { cut = true; fill(bars[1], h('div.hs', Array.from({ length: 3 }, (_, i) => h('span', { raw: icon(i < m.hearts ? 'heart' : 'broken') })))); sfx('crack'); if (!isCalm()) bars[1].firstChild.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 260 }) }
        a.force.at.yaw = face
        c.position.copy(seatPos).addScaledVector(fwd, 1.75 - (q - 1.15) * 0.14)
        c.position.y = 1.72
        c.lookAt(seatPos.x, 1.5, seatPos.z)
      }
      if (q > 2.5) { cam.direct(null); hud.cine.classList.add('gone'); hud.ui.classList.remove('filming'); if (me()?.role === 'teacher') cam.setView(player.facing + Math.PI, 0.36) }
    })
  }

  // --- Server events ----------------------------------------------------------------------------------------------
  const posOf = (id) => actors.get(id)?.pos
  const mine = (id) => id === net.id
  const inClass = (id) => { const a = st()?.actors.get(id); return a && a.cls === me()?.cls }
  const EATS = { burger: 'munch', pizza: 'munch', milk: 'slurp' }
  const FX = {
    say(m) { says.set(m.a, { text: m.text, until: now + Math.min(4, 1.6 + m.text.length * 0.045), id: ++sayId }); if (inClass(m.a)) sfx('chatter', { at: posOf(m.a) }) },
    score(m) { if (m.c !== me()?.cls) return; hud.pop(m.side); sfx(m.side === 't' ? 'scoreT' : 'scoreS'); const good = (m.side === 't') === (me().role === 'teacher'); hud.toast({ period: 'Class work done! Teacher +' + m.n, catch: 'Caught! Teacher +' + m.n, chaos: 'Total chaos! Students +' + m.n }[m.why], !good) },
    chaos(m) { const p = posOf(m.a); if (!p) return; actors.get(m.a).pop(0.6); if (mine(m.a) && m.n > 0) hud.fly(camera, p.x, 2, p.z, `+${m.n}`, 'chaos', '#ffc27a'); if (EATS[m.kind]) { sfx('gulp', { at: p }); particles.crumbs(p.x, 1.4, p.z); if (mine(m.a)) { tutorial.did('eat'); sfx('star') } } },
    stars(m) { const p = posOf(m.a); if (!p || m.n < 1) return; actors.get(m.a).pop(0.7); if (mine(m.a)) { hud.fly(camera, p.x, 2.2, p.z, '★'.repeat(m.n), null, '#ffd23f'); sfx('star') } },
    whistle(m) { const p = posOf(m.a); if (p) { sfx('whistle', { at: p }); particles.puff(p.x, 1.6, p.z, '#dff1ff', 5, 0.7) } },
    throw(m) { dyn.throwIt(m); sfx('throw', { at: posOf(m.a) }); if (mine(m.hit)) setTimeout(() => cam.shake(0.35), m.t * 1000) },
    note(m) { const p = posOf(m.a), q = posOf(m.b); if (!p || !q) return; sfx('note', { at: p }); for (let i = 0; i <= 6; i++) setTimeout(() => particles.trail(p.x + (q.x - p.x) * i / 6, 1.1 + Math.sin(i / 6 * 3.14) * 0.7, p.z + (q.z - p.z) * i / 6, '#ff8aa0'), i * 45); if (mine(m.a)) { tutorial.did('note'); cool('note', ACTIONS.note.cd); setHands('normal') } if (mine(m.b)) hud.toast(`${st().actors.get(m.a)?.name} passed you a note!`) },
    catch(m) { const p = posOf(m.a); if (mine(m.a) || mine(m.t)) return catchScene(m); const until = performance.now() + 1800; const a = actors.get(m.a), t = actors.get(m.t); if (a) a.force = { act: 'scared', face: 'scared', until }; if (t) t.force = { act: 'point', face: 'angry', until }; if (inClass(m.a)) { sfx('gasp', { at: p }); hud.toast(`${st().actors.get(m.a)?.name} was caught!`, me().role === 'student') } },
    wrong(m) { if (mine(m.t)) { cam.shake(0.25); hud.toast('Wrong! The class is giggling.', true); sfx('wrong') } const p = posOf(m.a); if (p && inClass(m.a)) sfx('laugh', { at: p }) },
    detention(m) { if (mine(m.a)) { hud.toast('Detention! Write your lines, or sneak out when the principal looks away.', true); cam.setView(Math.PI / 2, 0.15) } },
    free(m) { if (mine(m.a)) { sfx('free'); hud.toast(m.sneaked ? 'You sneaked out! Back to class.' : 'You are free! Hearts are back.') } },
    honk(m) { sfx('honk', { at: posOf(m.a) }) }, splat(m) { const p = posOf(m.a); if (p) { sfx('splat', { at: p }); particles.puff(p.x, 1.2, p.z, ['#f2503b', '#3f8efc', '#ffc72e'][Math.floor(Math.random() * 3)], 12, 1.4) } },
    mixed(m) { const p = posOf(m.a); if (p) { sfx('bubbles', { at: p }); particles.bubbles(p.x + Math.sin(actors.get(m.a).yaw) * 0.8, 1.2, p.z + Math.cos(actors.get(m.a).yaw) * 0.8); if (mine(m.a)) hud.toast(m.cook ? 'Delicious!' : `${m.name}!`) } },
    boom(m) { const p = posOf(m.a); if (!p) return; const y = actors.get(m.a).yaw; particles.boom(p.x + Math.sin(y) * 0.8, 1.1, p.z + Math.cos(y) * 0.8); sfx('boom', { at: p }); actors.get(m.a).force = { act: 'scared', face: 'wow', until: performance.now() + 900 }; if (near(p, player.position) < 9) cam.shake(mine(m.a) ? 0.5 : 0.2) },
    ring(m) { if (m.room === cls()?.room) ringing = now + 1 }, hello(m) { sfx('bell', { at: posOf(m.a) }) },
    kick(m) { sfx('kick', { at: posOf(m.a) }) }, goal(m) { const x = m.side ? 88 : 58; particles.confetti(x, 1.4, -16, 60); sfx('goal', { at: { x, z: -16 } }); if (st().actors.get(m.a) && near(player.position, { x, z: -16 }) < 45) hud.toast(`GOAL! ${st().actors.get(m.a).name} scores!`) },
    perk(m) { const p = posOf(m.a); if (p) { particles.confetti(p.x, 1.2, p.z, 18, ['#ffc72e', '#fff3c0']); sfx('perk', { at: p }) } actors.get(m.a)?.pop(); if (m.id === 'dummy') { const a = st().actors.get(m.a), c = st().classes[a.cls], q = a.seat >= 0 ? SEATS[a.room]?.[a.seat] : mine(m.a) ? SEATS[c.room]?.[mySeat()] : null; if (q) dyn.addDummy(m.a, q, PERKS.dummy.secs) } if (mine(m.a)) { active[m.id] = [now + PERKS[m.id].secs, PERKS[m.id].secs]; choosePerks(me().role) } },
    hide(m) { sfx('door', { at: posOf(m.a) }) }, used(m) { sfx({ coffee: 'slurp', cookies: 'munch', bell: 'schoolbell', wash: 'splash', menu: 'munch', announce: 'news' }[m.use] || 'tap', { at: posOf(m.a) }) },
    announce(m) { sfx('bell'); hud.toast(`📢 ${m.text}`) }, finish(m) { const p = posOf(m.a); if (p) { particles.confetti(p.x, 1.4, p.z, 24); sfx('news', { at: p }) } },
    bus(m) { dyn.setBus(m.on); if (m.on) sfx('busHorn', { at: BUS_DOOR }) }, boarded(m) { const p = posOf(m.a); if (p) { sfx('door', { at: p }); particles.confetti(p.x, 1.2, p.z, 16) } },
    event(m) { const e = EVENTS[m.id]; hud.toast(`${e.name}: ${e.text}`, false, e.icon); sfx(m.id === 'fire' ? 'alarm' : 'news'); if (m.id === 'fire') { setHands('normal'); panels.end(); task = null } }, eventEnd() { sfx('schoolbell'); hud.toast('All clear. Back to class!') },
    found(m) { hud.toast(`${st().actors.get(m.a)?.name} found Biscuit!`, false, 'paw'); const p = posOf(m.a); if (p) particles.confetti(p.x, 1.2, p.z, 40) },
    mark(m) { const p = posOf(m.a); if (p) particles.puff(p.x, 2.2, p.z, m.ok ? '#6be07c' : '#ff7a6e', 6, 0.8) }, song(m) { if (m.c !== me()?.cls) return; const scale = [48, 52, 55, 60, 64, 67]; for (let i = 0; i < 26; i++) setTimeout(() => { if (period === 'music') pluck(440 * 2 ** ((scale[(m.seed >> (i % 9)) % 6] + (i % 4 ? 12 : 0) - 69) / 12), i % 4 ? 0.12 : 0.2, i % 4 ? 'triangle' : 'sine') }, 1600 + i * 620) },
    emote(m) { const v = actors.get(m.a); if (v) void playEmote(v, m.id) },
  }
  let ringing = 0
  on('fx', (m) => FX[m.k]?.(m))
  on('status', (s) => { screens.status(s, () => connect()); if (s !== 'online') { panels.close(); task = null } })
  on('welcome', () => { send('pref', { v: pref }); phase = '' })
  on('profile', (p) => { P = p; if (Math.abs(p.gifts.secs - playSecs()) > 8 || !giftBase) { giftBase = p.gifts.secs; giftAt = performance.now() } api.profile = p; windows.profile(p); player.boost = 1 + (me()?.role === 'teacher' ? (p.skills.stride || 0) * E.SKILLS.stride.per : 0) + (p.upgrades.shoes || 0) * E.UPGRADES.shoes.per })
  on('task', (t) => { task = t; if (t.kind === 'goto') { panels.end(); sfx('task') } else { panels.task(t, counter()); if (mode === 'drawer' && t.quick) setHands('normal') } })
  on('taskEnd', () => { task = null; panels.end() })
  on('judge', (m) => { panels.result(m.ok); if (m.ok && me()?.role === 'teacher') chalk(); if (m.ok) tutorial.did('task') })
  on('peek', (m) => panels.peek(m.v))
  on('lap', (m) => { lap = m.i < 0 ? null : m.i; sfx(m.i > 0 ? 'right' : 'news') })
  on('correct', (m) => { resetPlayer({ x: m.x, y: 0.05, z: m.z }, m.yaw ?? player.facing); if (m.yaw !== undefined) cam.setView(m.yaw + Math.PI, 0.2) })
  on('roulette', (m) => { document.exitPointerLock?.(); windows.close(); panels.close(); setTimeout(() => { if (st()?.phase === 'roulette') screens.roulette(m, st(), net.id, () => P?.cash ?? 0) }, 120) })
  on('results', (m) => { frozen = 0; cam.direct(null); hud.cine.classList.add('gone'); hud.ui.classList.remove('filming'); document.exitPointerLock?.(); panels.close(); windows.close(); tutorial.stop(); screens.results(m, net.id, () => {}); adScreen(); api.onResults?.(m) })
  on('toast', (m) => hud.toast(m.text, m.bad))
  on('reply', (m) => { if (!m.no) { if (m.what === 'buy' || m.what === 'upgrade') sfx('cash'); else if (['quest', 'daily', 'gift', 'skill', 'prestige'].includes(m.what)) sfx('level'); return } sfx('no'); const t = { cash: 'Not enough Cash', level: 'Your level is too low', points: 'No skill points left', active: 'Already in use', late: 'Too late to switch', taken: 'That role is taken', prestige: 'Needs a new School Year', cooldown: 'Try again later', off: 'Not available right now', refused: 'That video could not be confirmed, so there is no reward this time' }[m.no]; if (t) hud.toast(t, true) })
  on('reward', (m) => { const p = player.position; if (m.cash) { hud.fly(camera, p.x, 1.5, p.z, `+${m.cash}`, 'cash', '#ffe27a'); sfx('cash') } if (!m.cash && !m.xp) return; if (!['grade', 'task', 'chaos bar', 'phone', 'catch', 'period'].includes(m.why)) hud.toast(`${m.why}: +${m.cash} Cash, +${m.xp} XP`) })
  on('news', (n) => { const t = { level: () => [`${n.role === 'teacher' ? 'Teacher' : 'Student'} level ${n.level}! +${n.cash} Cash`, 'star'], mastery: () => [`${E.SUBJECTS[n.subject]} mastery ${n.level}! +${n.cash} Cash`, 'medal'], quest: () => [`Quest done: ${n.text}`, 'scroll'], achievement: () => [`${n.name}! +${n.cash} Cash`, 'trophy'], sticker: () => [n.fresh ? `New sticker: ${n.name}` : `Sticker: ${n.name} (+${n.cash} Cash)`, 'star'], set: () => [`Sticker set complete! +${n.cash} Cash`, 'trophy'], page: () => [`Yearbook page ${n.n}! +${n.cash} Cash`, 'book'], recipe: () => [`New recipe: ${n.name}! +${n.cash} Cash`, 'flask'], prestige: () => [`Welcome to School Year ${n.n + 1}!`, 'year'] }[n.k]?.(); if (!t) return; hud.toast(t[0], false, t[1]); sfx(n.k === 'level' || n.k === 'prestige' ? 'level' : 'news'); if (n.k === 'level') { const p = player.position; particles.confetti(p.x, 1.6, p.z, 40) } })
  // Live events from the Bloxity dashboard (the server applies them; this only shows them).
  let liveNow = { cash: 1, xp: 1, snow: false, events: [] }
  on('live', (m) => { const was = liveNow.events.map((e) => e.id).join(); liveNow = m; for (const e of m.events) if (!was.includes(e.id)) hud.toast(`${e.emoji} ${e.name}`, false, 'star') })
  // Friends of the player get a Bloxity toast for people in the room.
  const known = new Set()
  let firstLook = true
  function greet(s) { const now2 = new Set(); s.actors.forEach((a, id) => { if (!a.bot && id !== net.id && a.name) { now2.add(a.sid); if (!known.has(a.sid)) bloxity.announcePlayer(a.name, firstLook) } }); known.clear(); for (const k of now2) known.add(k); firstLook = false }
  bloxity.onEmote((id) => { if (seat < 0) send('emote', { id }) })
  bloxity.onChat((m) => { let who = m.isLocalPlayer ? net.id : ''; if (!who) st()?.actors.forEach((a, id) => { if (a.uid && a.uid === String(m.userId).replace(/^legion_/, '')) who = id }); if (!who) return; const b = bloxity.bubble(m); says.set(who, { text: b.text, until: now + b.secs, id: ++sayId }) })
  // Rewarded videos: only offered inside Bloxity, only paid by the server.
  const VIDEOS = [{ id: 'cash-boost', name: 'Lunch Money', text: 'Get 120 Cash', videos: 1, icon: 'cash' }, { id: 'free-perk', name: 'Free Perk', text: 'Your next match perk is free', videos: 1, icon: 'tag', best: true }, { id: 'sticker-pack', name: 'Sticker Pack', text: 'Three random stickers', videos: 2, icon: 'star' }]
  let videoCfg = null, watching = false
  function videoPanel(p) {
    if (!bloxity.videosAvailable()) return null
    void bloxity.videoConfig().then((c) => { videoCfg = c })
    if (videoCfg?.enabled === false) return null
    const rows = VIDEOS.map((v) => ({ ...v, ...videoCfg?.items?.find((i) => i.id === v.id), text: v.text })).filter((v) => v.enabled !== false)
    return [h('div.sec', 'Watch and get'), h('div.grid', rows.map((v) => h('div.it', { raw: icon(v.icon) }, h('b', v.name, v.best ? ' · Best' : ''), h('small', v.text), press(h('button.btn.blue', { raw: icon('video') }, v.videos > 1 ? `${p.videos?.[v.id] || 0}/${v.videos}` : 'Watch'), async () => { if (watching) return; watching = true; const r = await bloxity.watchVideo(v.id); watching = false; if (r.status === 'completed' && r.rewardToken) send('video', { id: v.id, token: r.rewardToken }); else if (r.status === 'denied') hud.toast('Try again in a little while', true); else if (r.status === 'no-fill') hud.toast('No video right now', true) }))))]
  }
  on('leaders', (m) => windows.leaders(m))
  on('activity', (m) => { if (m.kind === 'race') return; const a = ACTIVITIES[m.type]; document.exitPointerLock?.(); panels.activity(a.name, a.kind, { seed: m.seed, beats: 18 }, (v) => { if (v === null) return send('useEnd', { cancel: 1 }); send('useEnd', Array.isArray(v) ? { mix: v } : { score: v }); if (!Array.isArray(v)) sportShow(m.id, v) }) })
  // Chalk dust from the board when the teacher gets something right.
  function chalk() { const r = cls()?.room, b = ROOMS[r]; if (b && !b.outdoor) for (let i = 0; i < 3; i++) particles.puff(b.x0 + 0.6, 2.2 + Math.random(), (b.z0 + b.z1) / 2 + (Math.random() - 0.5) * 5, '#ffffff', 4, 0.8) }
  const counter = () => { const m = me(), c = cls(); return m?.role === 'teacher' && c?.max ? `${Math.min(c.n, c.max)}/${c.max}` : '' }

  // --- Every frame --------------------------------------------------------------------------------------------------------
  let giftCheck = 0, gifted = false
  let greetAt = 0, wasGround = true, fell = 0
  let poseAt = 0, stepAt = 0, tensionAt = 0, wasCar = 0
  const api = {
    hud, actors, dyn, particles, windows, screens, panels, tutorial, send, state: st, me, profile: null, get phase() { return phase }, get mode() { return mode },
    act, setHands, fxTest: (m) => FX[m.k]?.(m),
    update(dt) {
      now += dt
      particles.update(dt)
      const s = st(), m = me()
      const p = player.renderPosition
      hear(camera.position.x, camera.position.z, cam.getYaw())
      if (!s?.classes || !m) { actors.update(dt, now, s, net.id, { ...p, yaw: player.facing, speed: 0, grounded: true, vy: 0 }, camera, false, 1); return }
      if (s.phase !== phase) onPhase(s.phase)
      if (s.phase === 'play') for (const r of ['c1', 'c2', 'c3']) { const o = s.classes.find((q) => q.room === r); if (o) school.tint(r, o.decor && o.decor !== 'r_classic' ? E.ITEM[o.decor]?.color : '') }
      const c = cls(), k = s.phase === 'play' ? c.table.split(',')[c.idx] : ''
      if (k !== period) { period = k; onPeriod(k, c) }
      // Sitting down and standing up is the server's call; the camera follows.
      if (m.seat !== seat) {
        const was = seat
        seat = m.seat
        setHands('normal')
        if (seat >= 0) { if (!m.det) seatNo = seat; sfx('chair'); setMode('player'); cam.setView(Math.PI / 2, 0.12) } else if (was >= 0) { setMode('character'); cam.setView(player.facing + Math.PI, 0.36) }
      }
      if (slideFn) slideFn(dt)
      else player.locked = paused || seat >= 0 || m.act === 'hide' || frozen > now || s.phase === 'roulette' || m.act === 'swing'
      player.ride = m.ride
      if (m.ride && isFirstPerson()) setMode('character')
      if (panels.isActivity) player.locked = true
      document.body.classList.toggle('no-walk', seat >= 0 || !!m.ride || s.phase === 'roulette')
      document.body.classList.toggle('in-lobby', s.phase === 'lobby')
      if (now > poseAt) { poseAt = now + 0.1; send('pose', { x: player.position.x, y: player.position.y, z: player.position.z, yaw: seat >= 0 ? cam.getYaw() + Math.PI : player.facing }) }

      const speed = Math.hypot(player.velocity.x, player.velocity.z)
      // While seated the body keeps facing the desk.
      const yaw = seat >= 0 ? -Math.PI / 2 : player.facing
      const shown = !isFirstPerson() || cam.directed()
      actors.update(dt, now, s, net.id, { ...p, yaw, speed, grounded: player.grounded, vy: player.velocity.y, hidden: m.act === 'hide' }, camera, !shown, 1)
      dyn.update(dt, s, actors, school.visible)
      cook.sync(cookState)
      cookState.act = now % 14 < 9 ? 'mix' : 'wave'
      cook.pos.set(cookState.x, 0, cookState.z)
      cook.yaw = now % 14 < 9 ? Math.PI : 0
      cook.update(dt, cookState, camera.position, !school.visible.has('canteen'), 1)
      hands.update(dt, isFirstPerson() && !cam.directed() && !windows.open ? (held?.k === 'eat' ? held.item : mode === 'note' || mode === 'paper' ? mode : '') : '')
      if (player.grounded !== wasGround) { wasGround = player.grounded; if (wasGround) { if (fell < -4) { sfx('land'); actors.get(net.id)?.pop(Math.min(1.2, -fell / 8)); particles.dust(p.x, p.z); particles.dust(p.x, p.z) } } else if (player.velocity.y > 3) sfx('jump') }
      fell = player.grounded ? 0 : player.velocity.y
      for (const [id, v] of actors.views) if (s.actors.get(id)?.act === 'sleep' && Math.random() < dt * 0.5) { v.pos && hud.fly(camera, v.pos.x + 0.3, 2.1, v.pos.z, 'z', null, '#bfe4ff') }
      if (speed > 2 && player.grounded && !m.ride && now > stepAt) { stepAt = now + 2.1 / speed; sfx('step'); if (speed > 6.5) particles.dust(p.x, p.z) }
      if (m.ride && speed > 1 && now > stepAt) { stepAt = now + 0.13; if (m.ride !== 'bike') sfx('engine', { rate: 0.8 + speed * 0.07 }) }
      if (now > greetAt) { greetAt = now + 1.5; greet(s) }
      if ((s.event === 'snow' || liveNow.snow) && !isCalm()) particles.snow(p.x, 0, p.z)

      if (held) { held.t += dt; if (held.t >= held.of) held = null; else if (held.k === 'eat' && Math.floor(held.t * 3) !== held.n) { held.n = Math.floor(held.t * 3); sfx(EATS[held.item]); particles.crumbs(p.x - 0.5, 1.4, p.z) } }
      const ear = near(p, PHONE[c.room] || { x: 999, z: 999 }) < 24
      if (c.phone && ear && now > ringing) { ringing = now + 1.6; sfx('ring', { at: PHONE[c.room] }) }
      if (m.role === 'student' && m.sus > 45 && now > tensionAt) { tensionAt = now + 1.05 - m.sus * 0.006; sfx('tension', { rate: 1 + m.sus / 160 }) }

      aim(m, s, c)
      interactNow = interaction()
      if (eHold) { if (interactNow?.id !== eHold.id) eHold = null; else { eHold.t += dt; if (eHold.t >= eHold.of) { eHold = null; interactNow.run() } } }
      list = actionList()
      hud.actions(list)
      document.body.classList.toggle('one-row', list.length < 4)
      drawTags(m, s, c)
      panels.tick(dt)
      tutorial.tick(dt)
      const hint = m.det ? (s.watch ? 'The principal is watching...' : 'Now! Sneak out!') : lap !== null ? `Run! Checkpoint ${lap + 1} of ${TRACK.length}` : task?.kind === 'goto' ? task.title : s.event ? EVENTS[s.event.split(':')[0]]?.text : seated() && seat < 0 && m.role === 'student' ? `Class is in ${roomName(c.room)}. Sit at your desk!` : ''
      hud.update(s, m, c, { banner: hint ? [m.det ? 'eye' : lap !== null ? 'run' : task?.kind === 'goto' ? 'eye' : s.event ? EVENTS[s.event.split(':')[0]]?.icon : 'door', hint] : null })
      if (P && now > giftCheck) { giftCheck = now + 2; const r = windows.ready(); hud.star(r.rewards || r.quests, () => windows.show(r.rewards ? 'rewards' : 'shop')); if (r.rewards && !gifted) hud.toast('A gift is ready!', false, 'gift'); gifted = r.rewards }
      if (P) hud.money(P, E.levelOf(Math.max(P.xpT, P.xpS)))
      if (s.phase === 'play' && P) {
        if (now > perkAt || !picked.length || PERKS[picked[0]].role !== m.role) choosePerks(m.role)
        hud.perks(picked, P.cash, perkPrice, P.freePerks > 0, buyPerk)
        hud.active(Object.entries(active).filter(([, a]) => a[0] > now).map(([id, a]) => [id, { rearview: 'mirror', seating: 'plan', quiet: 'quiet', coffee: 'coffee', dummy: 'dummy', double: 'double', sneakers: 'shoe', heart: 'heartplus' }[id], (a[0] - now) / a[1]]))
        const e = panels.card.querySelector('h3 em')
        if (e && m.role === 'teacher') e.textContent = counter()
      } else if (P) {
        const r = windows.ready()
        if (panels.open) hud.menu([])
        else hud.menu([['Rewards', 'gift', 'orange', r.rewards, () => windows.show('rewards')], ['Shop', 'shop', 'red', false, () => windows.show('shop')], ['Upgrades', 'skill', 'green', r.skills, () => windows.show('skills')], ['Quests', 'scroll', 'blue', r.quests, () => windows.show('quests')]])
      }
      hud.lobby(s.phase === 'lobby' && !windows.open && !panels.open, drawLobby)
      ambience(performance.now(), roomAt(p.x, p.z) === 'playground' || roomAt(p.x, p.z) === 'yard', s.phase === 'play')
      wasCar = m.ride
    },
    rearView: () => active.rearview?.[0] > now && me()?.role === 'teacher' && frozen < now,
    adBreak(on) { paused = on; if (on) { release(); eHold = null; document.exitPointerLock?.(); windows.close() } },
    get busy() { return windows.open || screens.resultsOpen },
  }
  // A visible throw at the hoop and a real leap into the sand for the two timing sports.
  function sportShow(id, score) {
    const u = USABLES.find((x) => x.id === id), p = player.position
    if (u?.use === 'hoops') { const T = 0.95, end = { x: u.x + (score > 0.6 ? 0 : 0.7), y: 3.1, z: u.z + 0.75 }, from = { x: p.x, y: 1.9, z: p.z }; dyn.throwIt({ from, t: T, basket: true, v: { x: (end.x - from.x) / T, y: (end.y - from.y + 6.5 * T * T) / T, z: (end.z - from.z) / T } }); sfx('throw'); const v = actors.get(net.id); if (v) v.force = { act: 'throw', until: performance.now() + 500 }; if (score > 0.6) setTimeout(() => { sfx('goal'); particles.confetti(u.x, 3, u.z + 0.8, 36) }, T * 1000) }
    if (u?.use === 'longjump') { const from = { x: u.x + 5, z: u.z }, far = 2 + score * 5.5; let t = 0; sfx('jump'); slideFn = (dt) => { t += dt; const run = Math.min(1, t / 0.6), fly = Math.max(0, Math.min(1, (t - 0.6) / 0.75)); player.locked = true; resetPlayer({ x: u.x + (from.x - u.x) * run + far * fly, y: Math.sin(fly * Math.PI) * (0.7 + score * 0.9), z: u.z }, Math.PI / 2); if (fly >= 1) { player.locked = false; slideFn = null; sfx('land'); actors.get(net.id)?.pop(1.2); particles.puff(player.position.x, 0.2, player.position.z, '#f4d58a', 14, 1.2); hud.toast(`${(far + 0.4).toFixed(2)} m!`) } } }
  }
  const roomName = (r) => ({ c1: 'Classroom 1', c2: 'the Science Lab', c3: 'Art & Music' })[r] || r
  void wasCar

  // Who you are looking at, and what your hands are pointing at.
  function aim(m, s, c) {
    target = null
    pick = null
    dyn.aim(null)
    if (s.phase !== 'play' || frozen > now || windows.open) return hud.crosshair(false)
    const yaw = cam.getYaw() + Math.PI, p = player.position
    const teacher = m.role === 'teacher'
    if (teacher || mode === 'note') {
      let best = teacher ? 0.5 : 0.42
      const range = teacher ? CATCH.range : ACTIONS.note.range * (1 + (P?.skills.whisper || 0) * E.SKILLS.whisper.per)
      s.actors.forEach((a, id) => { if (id === net.id || a.cls !== m.cls || a.role !== 'student' || a.det) return; const v = actors.get(id); if (!v) return; const d = near(p, v.pos); if (d > range || d < 0.1) return; const off = Math.abs(angleDiff(Math.atan2(v.pos.x - p.x, v.pos.z - p.z), yaw)) + d * 0.012; if (off < best) { best = off; target = id } })
      const v = target && actors.get(target)
      if (v) { const q = hud.show('target', 'mark', camera, v.pos.x, 2.35, v.pos.z, (e) => e.append(h('b', teacher ? '!' : '♥'))); if (q) q.el.style.opacity = 0.9 }
    }
    if (mode === 'drawer') {
      // Look left and right along the drawer.
      const off = angleDiff(cam.getYaw(), Math.PI / 2)
      cam.setView(Math.PI / 2 + Math.max(-0.5, Math.min(0.5, off)), Math.max(0.95, Math.min(1.2, cam.getPitch())))
      pick = held?.item ?? FOODS[off > 0.13 ? 0 : off < -0.13 ? 2 : 1]
      for (const f of FOODS) { const g = dyn.foods[f], k = f === pick ? 1.25 : 1; g.scale.setScalar(g.scale.x + (k - g.scale.x) * 0.25) }
      return hud.crosshair(true, `Hold: ${pick[0].toUpperCase()}${pick.slice(1)}  +${ACTIONS[pick].chaos} chaos`)
    }
    if (mode === 'paper') {
      const from = { x: p.x, y: p.y + 1.45, z: p.z }, v = throwVelocity(yaw, -cam.getPitch() + 0.12)
      dyn.aim(from, v)
      return hud.crosshair(isFirstPerson(), document.body.classList.contains('touch-ui') ? 'Drag to aim' : 'Click to throw!')
    }
    if (mode === 'note') return hud.crosshair(isFirstPerson(), target ? `Pass it to ${s.actors.get(target).name}` : 'Look at a classmate')
    hud.crosshair(isFirstPerson() && isLocked())
  }
  function drawTags(m, s, c) {
    const p = player.position, play = s.phase === 'play', plan = active.seating?.[0] > now
    s.actors.forEach((a, id) => {
      const v = actors.get(id)
      if (!v || !v.group.visible || (id === net.id && isFirstPerson())) return
      const d = near(camera.position, v.pos), y = v.pos.y + 2.05
      if ((d < (play ? (plan && a.cls === m.cls ? 30 : 9) : 16) && (id === net.id || clearSight(camera.position.x, camera.position.z, v.pos.x, v.pos.z))) || id === target) {
        const q = hud.show(`n${id}`, 'name', camera, v.pos.x, y, v.pos.z)
        if (q) { const t = `${a.off ? '💤 ' : ''}${a.name}${plan && a.cls === m.cls && a.sus > 25 ? ' ⚠' : ''}`; if (q.text !== t) { q.text = t; q.el.textContent = t; q.el.classList.toggle('t', a.role === 'teacher' || a.role === 'npc'); q.el.classList.toggle('me', id === net.id) } }
      }
      const w = says.get(id)
      if (w) { if (w.until < now) says.delete(id); else if (d < 24) { const q = hud.show(`s${w.id}`, 'say', camera, v.pos.x, y + 0.1, v.pos.z, (e) => { e.textContent = w.text }); void q } }
    })
    const mk = task?.kind === 'goto' ? markPos(task.mark) : lap !== null ? TRACK[lap] : s.event === 'fire' && s.phase === 'play' ? { x: 8, z: 38 } : m.role === 'student' && seated() && seat < 0 && !m.det ? SEATS[c.room]?.[mySeat()] : null
    dyn.mark(mk)
    const spot = task?.kind === 'goto' && task.mark.includes(',') && (task.label === 'Collect' ? 'cones' : task.label === 'Tidy up' ? 'litter' : '')
    dyn.tidy(spot || '', spot ? markPos(task.mark) : null)
    if (mk && !(interactNow && near(mk, interactNow.at) < 1)) {
      const d = near(p, mk), seen = hud.project(camera, mk.x, 2.7, mk.z), inside = seen && seen[0] > 40 && seen[0] < innerWidth - 40 && seen[1] > 40 && seen[1] < innerHeight - 40
      if (inside) { const q = hud.show('mark', 'mark', camera, mk.x, 2.7, mk.z, (e) => e.append(h('b'))); if (q) { const t = d > 14 ? `▼ ${Math.round(d)} m` : task?.kind === 'goto' && m.role === 'teacher' ? '?' : '▼'; if (q.text !== t) { q.text = t; q.el.firstChild.textContent = t } } }
      else hud.guide(angleDiff(Math.atan2(mk.x - camera.position.x, mk.z - camera.position.z), cam.getYaw() + Math.PI), d)
    } else hud.guide(null)
    if (!mk) hud.guide(null)
    if (interactNow) { const i = interactNow, touch = document.body.classList.contains('touch-ui'); const q = hud.show(`i${i.id}`, 'prompt', camera, i.at.x, i.y ?? 1.9, i.at.z, (e) => e.append(h('div.ring', h('b', 'E')), h('div.out', i.hold ? h('small', 'Hold') : null, i.label))); if (q) q.el.firstChild.style.setProperty('--p', eHold ? (eHold.t / eHold.of).toFixed(2) : 0); void touch }
    hud.flush()
  }
  function onPhase(ph) {
    phase = ph
    readied = false
    task = null
    lap = null
    panels.close()
    setHands('normal')
    if (ph !== 'roulette') screens.endRoulette()
    if (ph !== 'results') screens.endResults()
    if (ph === 'lobby') { music('lobby'); seatNo = -1; for (const k in active) delete active[k]; send('pref', { v: pref }) }
    if (ph === 'results') music('results')
    if (ph === 'play') { sfx('schoolbell'); seatNo = -1; picked = []; for (const k in active) delete active[k]; const m = me(); if (P && !P.tutorial[m.role]) setTimeout(() => tutorial.start(m.role), 1500); if (m.role === 'teacher') cam.setView(-Math.PI / 2 + 0, 0.36); bloxity.gameplay(true) } else bloxity.gameplay(false)
    adScreen()
  }
  function onPeriod(k, c) {
    lap = null
    if (!k) return
    if (c.idx) sfx('schoolbell')
    hud.toast(PERIODS[k].name, false, PERIODS[k].icon)
    music(k === 'test' || k === 'principal' ? 'tension' : k === 'pe' ? 'sports' : k === 'recess' || k === 'lunch' || k === 'home' ? 'break' : k === 'music' ? '' : 'class')
    drawBoards()
  }
  const boardIcons = new Map()
  const boardIcon = (name) => { let im = boardIcons.get(name); if (!im) { im = new Image(); im.src = `data:image/svg+xml,${encodeURIComponent(icon(name).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" '))}`; im.onload = () => { clearTimeout(boardTimer); boardTimer = setTimeout(drawBoards, 60) }; boardIcons.set(name, im) } return im }
  let boardTimer = 0
  // The blackboards show today's timetable.
  function drawBoards() {
    const s = st()
    if (!s || s.phase !== 'play') return
    for (const c of s.classes) {
      const b = school.boards[c.room]
      if (!b) continue
      const list2 = c.table.split(',')
      b.draw((g, w, hh) => {
        g.fillStyle = '#fff3b8'; g.textAlign = 'center'; g.font = '600 54px Fredoka, sans-serif'; g.fillText('Today at school', w / 2, 78)
        list2.forEach((k, i) => { const x = 84 + i * ((w - 168) / 6), on2 = i === c.idx; g.fillStyle = i < c.idx ? 'rgba(255,255,255,.42)' : '#ffffff'; g.font = `600 ${on2 ? 32 : 25}px Fredoka, sans-serif`; g.fillText(PERIODS[k].name, x, 300); g.font = '600 60px Fredoka, sans-serif'; const im = boardIcon(PERIODS[k].icon); if (im.complete && im.naturalWidth) { g.globalAlpha = i < c.idx ? 0.45 : 1; const z = on2 ? 104 : 84; g.drawImage(im, x - z / 2, 196 - z / 2, z, z); g.globalAlpha = 1 }; if (on2) { g.strokeStyle = '#ffe14d'; g.lineWidth = 7; g.beginPath(); g.ellipse(x, 198, 70, 68, -0.1, 0, 6.6); g.stroke() } })
        g.fillStyle = '#a9e5ff'; g.font = '500 30px Fredoka, sans-serif'; g.fillText(PERIODS[list2[c.idx]].subject === 'maths' ? '7 × 8 = 56    ½ + ½ = 1' : 'Be kind. Work hard. No flying socks.', w / 2, hh - 44)
      })
    }
    const d = school.boards.detention
    if (d && !d.done) { d.done = true; d.draw((g) => { g.fillStyle = '#fff'; g.font = '500 44px Fredoka, sans-serif'; for (let i = 0; i < 6; i++) g.fillText('I will not throw socks in class.', 60, 80 + i * 62) }) }
  }
  void EVENTS; void SWAP_PRICE; void requestLock
  return api
}
