// Development only (imported from the console): checks the HUD layout on the current screen.
// `await (await import('/src/audit.js')).audit()` -> a list of problems.
const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height } }
const hit = (a, b, slack = 3) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > slack && Math.min(a.b, b.b) - Math.max(a.t, b.t) > slack
export function audit() {
  const W = innerWidth, H = innerHeight, out = []
  const parts = {}
  const add = (n, sel) => document.querySelectorAll(sel).forEach((e, i) => { const s = getComputedStyle(e), b = box(e); if (e.closest('.gone') || s.visibility === 'hidden' || b.w < 2 || b.h < 2) return; parts[`${n}${i || ''}`] = b })
  add('score', '.top .row'); add('strip', '.top .strip'); add('banner', '.top .banner'); add('task', '.task'); add('perks', '.perks'); add('acts', '.acts'); add('hearts', '.hearts'); add('chaos', '.vitals .meter:last-child'); add('star', '.starb'); add('wallet', '.wallet'); add('level', '.lvl'); add('menu', '.menu'); add('lobby', '.lobby'); add('walk', '.touch-cluster'); add('phone', '.phonebar')
  const css = getComputedStyle(document.getElementById('ui')), rb = parseFloat(css.getPropertyValue('--rb')) || 0, rt = parseFloat(css.getPropertyValue('--rt')) || 0
  const compact = W < 640 || H <= 500, reserved = { toolbar: { l: 0, t: 0, r: W < 480 ? W : 330, b: rt }, chat: { l: 0, t: rt, r: compact ? Math.min(W * 0.7, 260) + 8 : Math.min(W * 0.8, 360) + 8, b: rb } }
  const centre = { l: W * 0.36, r: W * 0.64, t: H * 0.4, b: H * 0.6 }
  const names = Object.keys(parts)
  for (const n of names) {
    const p = parts[n]
    if (p.l < -2 || p.t < -2 || p.r > W + 2 || p.b > H + 2) out.push(`${n} leaves the screen (${[p.l, p.t, p.r, p.b].map(Math.round)})`)
    for (const k in reserved) if (hit(p, reserved[k])) out.push(`${n} is in Bloxity's ${k}`)
    if (n !== 'lobby' && hit(p, centre)) out.push(`${n} covers the centre`)
    for (const m of names) if (m > n && hit(p, parts[m])) out.push(`${n} overlaps ${m}`)
  }
  if (document.body.classList.contains('touch-ui')) document.querySelectorAll('#ui button, .touch-btn').forEach((e) => { const b = box(e); if (b.w > 1 && !e.closest('.gone') && getComputedStyle(e).display !== 'none' && (b.w < 43 || b.h < 43)) out.push(`button "${e.textContent.slice(0, 14)}" is ${Math.round(b.w)}x${Math.round(b.h)}`) })
  return out
}

// Autopilot for long sessions: plays match after match and samples memory once a minute.
// `(await import('/src/audit.js')).soak(__game)`; results collect in window.soakLog.
export function soak(g, role = 'any') {
  const log = (window.soakLog = []), errors = (window.soakErrors = []), start = performance.now()
  addEventListener('error', (e) => errors.push(e.message))
  addEventListener('unhandledrejection', (e) => errors.push(String(e.reason)))
  const send = (t, m) => g.net.room?.send(t, m), pick = (l) => l[Math.floor(Math.random() * l.length)]
  let task = null, phase = '', matches = 0, fps = []
  g.net.room.onMessage('*', (t, m) => { if (t === 'task') task = { ...m, at: performance.now() }; if (t === 'taskEnd') task = null })
  setInterval(() => {
    const s = g.net.room?.state, me = s?.actors?.get(g.net.id)
    if (!me) return
    fps.push(g.debug.stats.fps)
    if (s.phase !== phase) { phase = s.phase; if (phase === 'results') matches++; if (phase === 'lobby') { send('pref', { v: role }); send('ready', { v: true }) } }
    if (phase !== 'play') { if (Math.random() < 0.2) { g.game.windows.show(pick(['shop', 'quests', 'rewards', 'collection', 'skills'])); setTimeout(() => g.game.windows.close(), 900) } return }
    if (s.classes[me.cls].idx >= 3 && s.left < 60) { send('dev', { k: 'end' }); return } // short days: more match changes
    if (task && performance.now() - task.at > 1200) {
      if (task.kind === 'goto') { const m = task.mark, a = m.includes(',') ? null : s.actors.get(m), [x, z] = a ? [a.x + 1.2, a.z + 1.2] : m.split(',').map(Number); send('dev', { k: 'tp', x, z, yaw: 0 }); const id = task.id; setTimeout(() => send('ans', { id, v: 1 }), 500) } else send('ans', { id: task.id, v: task.kind === 'mix' ? [pick(['red', 'blue']), 'red', 'yellow'] : ['paint', 'rhythm'].includes(task.kind) ? Math.random() : task.kind === 'lines' || task.kind === 'pack' ? 1 : Math.floor(Math.random() * 2) })
      task = null
    } else if (Math.random() < 0.35) send('act', pick([{ k: 'sit' }, { k: 'eat', item: pick(['burger', 'pizza', 'milk']) }, { k: 'throw', yaw: Math.random() * 6.3, pitch: 0.2 }, { k: 'whistle' }, { k: 'honk' }, { k: 'splat' }, { k: 'catch', to: `a${Math.floor(Math.random() * 16)}` }]))
  }, 1000)
  const sample = () => { const i = g.renderer.info; log.push({ min: +((performance.now() - start) / 60000).toFixed(1), heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0, geo: i.memory.geometries, tex: i.memory.textures, dom: document.querySelectorAll('*').length, fps: fps.length ? Math.round(fps.reduce((a, b) => a + b, 0) / fps.length) : 0, minFps: fps.length ? Math.min(...fps) : 0, calls: g.debug.stats.calls, matches, bodies: g.scene.children.length }); fps = [] }
  sample()
  setInterval(sample, 60000)
}
