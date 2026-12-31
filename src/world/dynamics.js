// Moving things: the school bus, karts, bikes, the football, the lost hamster, flying objects,
// the open desk drawer, target marks and the throwing arc.
import { BoxGeometry, Color, CylinderGeometry, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, RingGeometry, SphereGeometry } from 'three'
import { BUS, PROPS } from '../shared/map.js'
import { THROW, throwPoint } from '../shared/rules.js'
import { ITEM } from '../shared/economy.js'
import { item } from '../chars/held.js'
import { sfx } from '../audio/audio.js'
import { Batch } from './batch.js'
import { C, buildCar } from './props.js'

export function createDynamics(scene, paint, particles) {
  const make = (fn, cast = true) => { const b = new Batch(); fn(b); const m = b.build(paint, { cast }); m.matrixAutoUpdate = true; return m }
  // --- Bus: 9 m long, along X, door on the -Z side ---
  const bus = make((b) => {
    b.box(9.4, 2.3, 2.6, '#ffc224', 0, 0.55, 0, { r: 0.3 }); b.box(9.45, 0.16, 2.64, C.navy, 0, 1.15, 0, { r: 0.02 }); b.box(8.9, 0.3, 2.4, '#fff6e0', 0, 2.8, 0, { r: 0.14 })
    for (const z of [-1.31, 1.31]) for (let i = 0; i < 6; i++) if (z > 0 || i !== 4) b.box(1.1, 0.85, 0.05, '#9fdcf2', -3.6 + i * 1.32, 1.65, z, { r: 0.02 })
    b.box(0.06, 1, 2.1, '#9fdcf2', 4.7, 1.55, 0); b.box(1, 1.95, 0.06, '#7cc3de', 1.7, 0.6, -1.32); b.box(0.05, 1.95, 0.08, C.navy, 1.7, 0.6, -1.34)
    for (const x of [-3, 3.1]) for (const z of [-1.15, 1.15]) { b.cyl(0.52, 0.52, 0.34, '#262936', x, 0.52, z, { c: true, rx: Math.PI / 2, n: 18 }); b.cyl(0.26, 0.26, 0.37, C.steel, x, 0.52, z, { c: true, rx: Math.PI / 2 }) }
    for (const z of [-0.9, 0.9]) { b.ball(0.17, '#fff6c9', 4.72, 1, z, { n: 8 }); b.box(0.06, 0.2, 0.3, C.red, -4.72, 1, z) }
    b.box(0.1, 0.5, 0.5, C.red, 0.7, 1.4, -1.45, { r: 0.05 }); b.box(3, 0.34, 0.04, C.navy, -1.4, 2.5, -1.32, { r: 0.02 })
  })
  scene.add(bus)
  let busOn = false, busX = -90
  bus.position.set(busX, 0, BUS.z)
  // --- Riders ---
  const kart = (col, id) => make((b) => {
    b.box(1.15, 0.16, 1.9, C.navy, 0, 0.18, 0, { r: 0.06 }); b.box(1.05, 0.3, 0.75, col, 0, 0.26, 0.75, { r: 0.12 }); b.box(0.8, 0.5, 0.2, col, 0, 0.32, -0.55, { r: 0.08 }); b.box(0.7, 0.1, 0.6, C.dark, 0, 0.34, -0.2)
    for (const s of [-0.62, 0.62]) { b.box(0.22, 0.26, 1, col, s, 0.2, 0, { r: 0.08 }); for (const z of [-0.72, 0.72]) b.cyl(0.24, 0.24, 0.24, '#262936', s, 0.24, z, { c: true, rz: Math.PI / 2 }) }
    b.bar(0, 0.4, 0.5, 0, 0.78, 0.28, 0.03, C.steel); b.ring(0.17, 0.03, C.dark, 0, 0.8, 0.26, { rx: -0.6 })
    if (id === 'v_shark') b.cyl(0.01, 0.3, 0.6, col, 0, 0.7, -0.6, { n: 4 }); if (id === 'v_bee') for (const s of [-1, 1]) b.ball(0.35, '#ffffff', s * 0.6, 0.95, -0.5, { s: [1, 0.2, 0.6] }); if (id === 'v_rocket') for (const s of [-0.3, 0.3]) b.cyl(0.16, 0.1, 0.5, C.steel, s, 0.6, -0.85, { c: true, rx: Math.PI / 2 }); if (id === 'v_ufo') b.cyl(0.95, 1.1, 0.12, '#d5fff0', 0, 0.16, 0, { n: 20 }); if (id === 'v_taxi') b.box(0.5, 0.18, 0.24, '#fff', 0, 0.82, -0.62)
  })
  const bike = () => make((b) => { for (const z of [-0.55, 0.55]) b.ring(0.33, 0.045, C.dark, 0, 0.36, z, { ry: Math.PI / 2 }); b.bar(0, 0.36, -0.55, 0, 0.7, -0.15, 0.035, C.red); b.bar(0, 0.7, -0.15, 0, 0.75, 0.38, 0.035, C.red); b.bar(0, 0.36, 0.55, 0, 1, 0.36, 0.035, C.red); b.bar(0, 0.36, -0.55, 0, 0.4, 0, 0.03, C.red); b.bar(0, 0.4, 0, 0, 0.75, 0.38, 0.03, C.red); b.bar(-0.25, 1, 0.36, 0.25, 1, 0.36, 0.028, C.dark); b.box(0.17, 0.07, 0.28, C.dark, 0, 0.66, -0.16) })
  const rides = new Map() // actor id -> { kind, mesh }
  const rideKey = (s) => { const id = s.gear.split(',').find((g) => ITEM[g]?.slot === 'vehicle') || 'v_red'; return s.ride === 'kart' ? id : s.ride }
  const parked = PROPS.filter((p) => p.type === 'kart').map((p) => { const m = kart('#e8402f', 'v_red'); m.position.set(p.x, 0, p.z); m.rotation.y = p.yaw; scene.add(m); return m })
  // --- Ball and hamster ---
  const ball = make((b) => { b.ball(0.24, '#ffffff', 0, 0, 0, { n: 14 }); for (const [x, y, z] of [[0, 1, 0], [0, -1, 0], [0.9, 0.35, 0.3], [-0.9, 0.35, 0.3], [0.1, 0.35, -0.95], [0.5, -0.4, 0.8], [-0.6, -0.4, -0.7]]) b.ball(0.085, '#23233a', x * 0.18, y * 0.18, z * 0.18, { n: 6 }) })
  scene.add(ball)
  const pet = make((b) => { b.ball(0.2, '#e8a45c', 0, 0.18, 0, { s: [1, 0.9, 1.25] }); b.ball(0.14, '#e8a45c', 0, 0.28, 0.2); b.ball(0.12, '#fff3dc', 0, 0.14, 0.12); for (const s of [-1, 1]) { b.ball(0.05, '#c97b3c', s * 0.09, 0.4, 0.18, { n: 6 }); b.ball(0.022, '#1d1a44', s * 0.06, 0.31, 0.325, { n: 5 }) } b.ball(0.02, '#ff7fb2', 0, 0.27, 0.34, { n: 5 }) })
  pet.visible = false
  scene.add(pet)
  // --- Things the teacher tidies up ---
  const litter = make((b) => { b.ball(0.11, '#fffdf4', 0, 0.1, 0, { n: 6 }); b.ball(0.09, '#ffe7a8', 0.26, 0.08, 0.12, { n: 6 }); b.box(0.2, 0.02, 0.26, '#a9e5ff', -0.2, 0.01, 0.16, { ry: 0.5, r: 0 }); b.cyl(0.07, 0.06, 0.16, '#f2503b', -0.05, 0.05, -0.24, { rz: 1.5 }) }, false)
  const cones = make((b) => { for (const [x, z] of [[0, 0], [0.5, 0.2], [-0.35, 0.35]]) { b.box(0.36, 0.04, 0.36, '#ff7a1a', x, 0, z, { r: 0.01 }); b.cyl(0.03, 0.14, 0.44, '#ff7a1a', x, 0.03, z, { n: 10 }); b.cyl(0.075, 0.1, 0.1, '#ffffff', x, 0.2, z, { n: 10 }) } }, false)
  litter.visible = cones.visible = false
  scene.add(litter, cones)
  // --- Desk Dummy perk: a stuffed stand-in at the desk ---
  const dummies = []
  const dummy = () => make((b) => { b.ball(0.3, '#e8c79a', 0, 1.45, 0, { n: 10 }); b.box(0.62, 0.66, 0.36, '#fffdf4', 0, 0.55, 0, { r: 0.12 }); for (const s of [-1, 1]) { b.box(0.18, 0.5, 0.2, '#e8c79a', s * 0.42, 0.62, 0.12, { r: 0.07, rx: -0.7 }); b.box(0.2, 0.18, 0.5, '#e8c79a', s * 0.17, 0.5, 0.25, { r: 0.07 }); for (const q of [-0.8, 0.8]) b.box(0.13, 0.025, 0.03, '#33384d', s * 0.11, 1.49, 0.28, { c: true, rz: q, r: 0 }) } b.box(0.1, 0.4, 0.05, '#3f8efc', 0, 0.76, 0.19, { r: 0.02 }); b.box(0.2, 0.025, 0.03, '#33384d', 0, 1.36, 0.28, { r: 0 }); for (let i = 0; i < 7; i++) b.box(0.03, 0.2, 0.03, '#ffd35c', Math.sin(i) * 0.12, 1.7, Math.cos(i) * 0.12, { rz: Math.sin(i) * 0.7, rx: Math.cos(i) * 0.7, r: 0 }) })
  // --- Drawer with food, shown at your own desk ---
  const drawer = new Group(), foods = {}
  const makeBox = (col) => make((b) => { b.box(1.24, 0.03, 0.62, col, 0, 0, 0, { r: 0 }); for (const s of [-0.63, 0.63]) b.box(0.05, 0.2, 0.62, '#8a3f18', s, 0, 0); b.box(1.4, 0.24, 0.07, '#f2a45e', 0, -0.02, 0.33); b.box(0.36, 0.07, 0.07, '#ff7a3c', 0, 0.06, 0.39) }, false)
  let box = makeBox('#f2542f'), boxCol = '#f2542f'
  drawer.add(box)
  ;['burger', 'pizza', 'milk'].forEach((f, i) => { const m = item(f); m.position.set(-0.4 + i * 0.4, 0.03, 0); m.scale.setScalar(f === 'milk' ? 0.95 : 1.05); if (f === 'milk') m.rotation.set(-1.2, 0.5, 0); drawer.add(m); foods[f] = m })
  drawer.visible = false
  scene.add(drawer)
  let drawerK = 0, drawerWant = 0
  // Desk styles: a coloured top over the desk of every player who bought one.
  const skins = new InstancedMesh(new BoxGeometry(1.08, 0.03, 1.73), new MeshStandardMaterial({ roughness: 0.5 }), 16)
  skins.count = 0
  skins.frustumCulled = false
  scene.add(skins)
  let skinKey = ''
  const col = new Color()
  // --- Marks and arc ---
  const ring = new Mesh(new RingGeometry(0.62, 0.86, 28), new MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.85, side: DoubleSide, depthWrite: false }))
  ring.rotation.x = -Math.PI / 2
  const beam = new Mesh(new CylinderGeometry(0.7, 0.7, 3, 20, 1, true), new MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.22, side: DoubleSide, depthWrite: false }))
  const aimRing = ring.clone()
  aimRing.material = ring.material.clone()
  aimRing.material.color.set('#ff5a4f')
  ring.visible = beam.visible = aimRing.visible = false
  scene.add(ring, beam, aimRing)
  const arc = new InstancedMesh(new SphereGeometry(0.05, 8, 6), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 }), 26)
  arc.frustumCulled = false
  arc.visible = false
  scene.add(arc)
  const o = new Object3D(), p = { x: 0, y: 0, z: 0 }
  const flying = [], pool = {}
  let t = 0

  return {
    bus, ball, pet, foods, drawer,
    addDummy(id, seat, secs) { const m = dummy(); m.position.set(seat.x, 0, seat.z); m.rotation.y = seat.yaw; m.visible = false; scene.add(m); dummies.push({ id, m, left: secs }) },
    setBus(on) { busOn = on },
    get busHere() { return Math.abs(busX - BUS.x) < 0.5 },
    // Your drawer slides out toward your seat.
    setDrawer(on, seat, color = '#f2542f') { if (color !== boxCol) { boxCol = color; box.removeFromParent(); box.geometry.dispose(); box = makeBox(color); drawer.add(box) } drawerWant = on ? 1 : 0; if (on && seat) { drawer.position.set(seat.x - 0.52, 0.68, seat.z); drawer.rotation.y = Math.PI / 2; drawer.userData.x = seat.x } },
    throwIt(f) {
      const kind = f.basket ? 'basket' : f.food ? ['pizza', 'burger', 'tomato'][Math.floor(Math.random() * 3)] : ITEM[f.item] ? f.item : 'paper'
      const m = (pool[kind] ||= []).pop() || item(kind) || item('paper')
      scene.add(m)
      m.visible = true
      flying.push({ m, kind, f, t: 0, color: ITEM[f.item]?.color || '#ffffff' })
    },
    aim(from, v, hit) {
      arc.visible = !!from
      aimRing.visible = !!from
      if (!from) return
      let n = 0
      for (let k = 0.08; k < THROW.max && n < 26; k += 0.055) { throwPoint(from, v, k, p); if (p.y < 0.05) break; o.position.set(p.x, p.y, p.z); o.scale.setScalar(0.5 + n * 0.045); o.updateMatrix(); arc.setMatrixAt(n++, o.matrix) }
      arc.count = n
      arc.instanceMatrix.needsUpdate = true
      aimRing.position.set(hit ? hit.x : p.x, 0.05, hit ? hit.z : p.z)
    },
    tidy(kind, pos) { litter.visible = kind === 'litter'; cones.visible = kind === 'cones'; if (pos) (kind === 'cones' ? cones : litter).position.set(pos.x, 0.01, pos.z) },
    mark(pos) { ring.visible = beam.visible = !!pos; if (pos) { ring.position.set(pos.x, 0.05, pos.z); beam.position.set(pos.x, 1.5, pos.z) } },
    update(dt, state, actors, visible) {
      t += dt
      const k = 1 + Math.sin(t * 4) * 0.09
      ring.scale.setScalar(k); aimRing.scale.setScalar(0.6 * k)
      drawerK += (drawerWant - drawerK) * Math.min(1, dt * 12)
      drawer.visible = drawerK > 0.02
      if (drawer.visible) drawer.position.x = drawer.userData.x - 0.95 + drawerK * 0.52
      // The bus rolls in, waits, and leaves.
      const goal = busOn ? BUS.x + 12.3 : busX > -80 && busX < 120 ? 130 : -90
      if (Math.abs(goal - busX) > 0.05) { const v = Math.min(16, Math.max(1.2, Math.abs(goal - busX) * 0.9)); if (goal < busX) busX = -90; else busX = Math.min(goal, busX + v * dt); bus.position.y = Math.abs(Math.sin(t * 13)) * 0.03 }
      bus.position.x = busX
      bus.visible = busX > -88 && busX < 125 && (visible.has('yard') || visible.has('grounds'))
      for (const m of parked) m.visible = visible.has('yard')
      for (let i = flying.length - 1; i >= 0; i--) {
        const q = flying[i]
        q.t += dt
        throwPoint(q.f.from, q.f.v, Math.min(q.t, q.f.t), p)
        q.m.position.set(p.x, p.y, p.z)
        q.m.rotation.set(q.t * 9, q.t * 7, 0)
        if (Math.random() < 0.7) particles.trail(p.x, p.y, p.z, q.color)
        if (q.t < q.f.t) continue
        particles.puff(p.x, p.y, p.z, q.f.food ? '#ff8a5a' : q.color, 7)
        sfx(q.f.food || q.kind === 'tomato' ? 'splat' : 'hit', { at: p })
        q.m.removeFromParent()
        pool[q.kind].push(q.m)
        flying.splice(i, 1)
      }
      for (let i = dummies.length - 1; i >= 0; i--) { const q = dummies[i]; q.left -= dt; q.m.visible = (state?.actors?.get(q.id)?.seat ?? 0) < 0; if (q.left <= 0) { particles.puff(q.m.position.x, 1, q.m.position.z, '#ffe7a8', 10); q.m.removeFromParent(); q.m.geometry.dispose(); dummies.splice(i, 1) } }
      if (!state?.actors) return
      const bx = state.bx, by = state.by + 0.24, bz = state.bz, e = Math.min(1, dt * 12)
      const dx = (bx - ball.position.x) * e, dz = (bz - ball.position.z) * e
      ball.position.x += dx; ball.position.z += dz; ball.position.y += (by - ball.position.y) * e
      ball.rotation.x += dz * 4; ball.rotation.z -= dx * 4
      ball.visible = visible.has('playground')
      const pe = state.event.startsWith('pet:') ? state.event.slice(4).split(',').map(Number) : null
      pet.visible = !!pe
      if (pe) { pet.position.set(pe[0], Math.abs(Math.sin(t * 5)) * 0.08, pe[1]); pet.rotation.y = Math.sin(t * 0.8) * 2 }
      let k2 = ''
      state.actors.forEach((s) => { if (!s.bot && s.seat >= 0 && !s.det && s.gear) { const d = s.gear.split(',').find((g) => ITEM[g]?.slot === 'desk'); if (d && d !== 'd_wood') k2 += `${s.x},${s.z},${d};` } })
      if (k2 !== skinKey) {
        skinKey = k2
        const l = k2.split(';').filter(Boolean)
        l.forEach((q, i) => { const [x, z, d] = q.split(','); o.position.set(+x - 1, 0.965, +z); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); skins.setMatrixAt(i, o.matrix); skins.setColorAt(i, col.set(ITEM[d].color)) })
        skins.count = l.length
        skins.instanceMatrix.needsUpdate = true
        if (skins.instanceColor) skins.instanceColor.needsUpdate = true
      }
      state.actors.forEach((s, id) => {
        const key = s.ride ? rideKey(s) : '', r = rides.get(id)
        if ((r?.key || '') !== key) { r?.mesh.removeFromParent(); r?.mesh.geometry.dispose(); rides.delete(id); if (key) { const mesh = key === 'bike' ? bike() : key === 'car' ? make((b) => buildCar(b, '#e8402f')) : kart(ITEM[key]?.color || '#e8402f', key); scene.add(mesh); rides.set(id, { key, mesh }) } }
        const v = actors.get(id), q = rides.get(id)
        if (q && v) { q.mesh.position.copy(v.pos); q.mesh.rotation.y = v.yaw; q.mesh.visible = v.group.visible || id === state.me }
      })
    },
  }
}
