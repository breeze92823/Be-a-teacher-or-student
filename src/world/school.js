// Builds the whole school from shared/map.js. Each room is one Group of a few merged meshes
// (furniture + walls, floor, pin boards, contact shadows) that is hidden when it can't be seen.
import { BufferAttribute, BufferGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, Path, PlaneGeometry, Shape, ShapeGeometry, Color, IcosahedronGeometry } from 'three'
import { BOUNDS, BUS_DOOR, DOORS, DOOR_H, FENCE_PIECES, PITCH, PROPS, ROOMS, SOLIDS, WALL_H, WALL_LINES, WINDOWS, propBox, roomAt } from '../shared/map.js'
import { RAPIER, addFixed } from '../physics.js'
import { mulberry32 } from '../textures.js'
import { Batch } from './batch.js'
import { C, PROP } from './props.js'
import { chalkboard, checker, drawingsBoard, floorTexture, herringbone, softShadow, speckle } from './paint.js'

const STYLE = {
  c1: { wall: '#fbeccb', panel: '#23a592', trim: '#fffaf0', floor: 'wood' },
  c2: { wall: '#e8f1f0', panel: '#3f8fd0', trim: '#ffffff', floor: 'lab' },
  c3: { wall: '#fdeedd', panel: '#f08a5b', trim: '#fffaf0', floor: 'wood' },
  canteen: { wall: '#fff0cf', panel: '#f0654f', trim: '#fffaf0', floor: 'tile' },
  corridor: { wall: '#fbeccb', panel: '#2f9fb0', trim: '#fffaf0', floor: 'wood' },
  toilets: { wall: '#e3f4f2', panel: '#6cc9be', trim: '#ffffff', floor: 'lab' },
  staff: { wall: '#f7e3c4', panel: '#a35a34', trim: '#fff6e4', floor: 'wood' },
  hall: { wall: '#fbeccb', panel: '#23a592', trim: '#fffaf0', floor: 'wood' },
  principal: { wall: '#ecdcc0', panel: '#8d3f2b', trim: '#fff1d6', floor: 'wood' },
  detention: { wall: '#dfe0dd', panel: '#6b7a90', trim: '#f5f5f2', floor: 'lab' },
}
const WAINSCOT = 1.55
const BUNTING = ['#ff6a55', '#ffd040', '#6cc7ea', '#7fd99a']

// The four walls of a room, seen from inside: local +X runs along the wall, local +Z points inward.
function edges(r, inset) {
  const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2
  return [
    { x: cx, z: r.z0 + inset, yaw: 0, len: r.x1 - r.x0, axis: 'x', at: r.z0 },
    { x: cx, z: r.z1 - inset, yaw: Math.PI, len: r.x1 - r.x0, axis: 'x', at: r.z1 },
    { x: r.x0 + inset, z: cz, yaw: Math.PI / 2, len: r.z1 - r.z0, axis: 'z', at: r.x0 },
    { x: r.x1 - inset, z: cz, yaw: -Math.PI / 2, len: r.z1 - r.z0, axis: 'z', at: r.x1 },
  ]
}
const onEdge = (list, e) => list.filter((o) => o.axis === e.axis && Math.abs((e.axis === 'x' ? o.z : o.x) - e.at) < 0.01)
  .map((o) => ({ ...o, u: (o.x - e.x) * Math.cos(e.yaw) - (o.z - e.z) * Math.sin(e.yaw) })).filter((o) => Math.abs(o.u) < e.len / 2)

const WIN = { y0: 1.75, y1: 3.9 } // sill and where the arch starts
function windowPath(p, u, w) {
  const h = w / 2 - 0.1
  p.moveTo(u - h, WIN.y0); p.lineTo(u + h, WIN.y0); p.lineTo(u + h, WIN.y1)
  p.absellipse(u, WIN.y1, h, 1.05, 0, Math.PI, false); p.lineTo(u - h, WIN.y0)
}
function wallShape(e, doors, wins, h = WALL_H) {
  const s = new Shape()
  const L = e.len / 2
  s.moveTo(-L, 0)
  for (const d of [...doors].sort((a, b) => a.u - b.u)) {
    const w = d.w / 2
    s.lineTo(d.u - w, 0); s.lineTo(d.u - w, d.arch ? 3 : DOOR_H)
    if (d.arch) s.absellipse(d.u, 3, w, 1.5, Math.PI, 0, true)
    s.lineTo(d.u + w, d.arch ? 3 : DOOR_H); s.lineTo(d.u + w, 0)
  }
  s.lineTo(L, 0); s.lineTo(L, h); s.lineTo(-L, h); s.lineTo(-L, 0)
  for (const o of wins) { const p = new Path(); windowPath(p, o.u, o.w); s.holes.push(p) }
  return new ShapeGeometry(s, 10)
}

function dressWall(b, e, st, wins, doors) {
  b.at(e.x, 0, e.z, e.yaw)
  b.geo(wallShape(e, doors, wins), st.wall)
  // Panelled wainscot between the doors, crown moulding, window frames.
  const stops = [-e.len / 2, ...doors.sort((a, c) => a.u - c.u).flatMap((d) => [d.u - d.w / 2 - 0.16, d.u + d.w / 2 + 0.16]), e.len / 2]
  for (let i = 0; i < stops.length; i += 2) {
    const a = stops[i], z = stops[i + 1], w = z - a
    if (w < 0.1) continue
    b.box(w, WAINSCOT, 0.07, st.panel, (a + z) / 2, 0, 0.03, { r: 0 })
    b.box(w, 0.1, 0.16, st.panel, (a + z) / 2, WAINSCOT, 0.05, { r: 0.03 }); b.box(w, 0.2, 0.13, st.panel, (a + z) / 2, 0, 0.05, { r: 0.02 })
    const n = Math.max(1, Math.round(w / 1.9))
    const lighter = new Color(st.panel).offsetHSL(0, 0, 0.045)
    for (let k = 0; k < n; k++) b.box(w / n - 0.3, 0.95, 0.05, lighter, a + ((k + 0.5) * w) / n, 0.36, 0.06, { r: 0.022 })
  }
  b.box(e.len, 0.2, 0.2, st.trim, 0, WALL_H - 0.2, 0.08, { r: 0.05 }); b.box(e.len, 0.09, 0.1, st.trim, 0, WALL_H - 0.42, 0.04, { r: 0.02 })
  for (const o of wins) frame(b, o, st.trim)
  for (const d of doors) {
    if (d.arch) { b.geo(archRing(d.w / 2, 1.5), st.trim, d.u, 3, 0.02); for (const s of [-1, 1]) b.box(0.3, 3, 0.22, st.trim, d.u + s * (d.w / 2 + 0.1), 0, 0.02); continue }
    for (const s of [-1, 1]) b.box(0.2, DOOR_H, 0.36, st.trim, d.u + s * (d.w / 2 + 0.06), 0, -0.1)
    b.box(d.w + 0.5, 0.26, 0.4, st.trim, d.u, DOOR_H, -0.1)
  }
}
function archRing(rx, ry) {
  const s = new Shape()
  s.absellipse(0, 0, rx + 0.26, ry + 0.26, 0, Math.PI, false); s.absellipse(0, 0, rx, ry, Math.PI, 0, true)
  return new ShapeGeometry(s, 16)
}
function frame(b, o, col) {
  const h = o.w / 2 - 0.1
  for (const s of [-1, 1]) b.box(0.16, WIN.y1 - WIN.y0, 0.4, col, o.u + s * h, WIN.y0, -0.12)
  for (const f of [-0.33, 0.33]) b.box(0.08, WIN.y1 - WIN.y0 + 0.9, 0.1, col, o.u + f * h * 1.0, WIN.y0, -0.14)
  b.box(h * 2, 0.08, 0.1, col, o.u, 2.8, -0.14); b.box(h * 2, 0.08, 0.1, col, o.u, WIN.y1, -0.14)
  b.box(h * 2 + 0.6, 0.14, 0.62, col, o.u, WIN.y0 - 0.12, 0.04, { r: 0.05 })
  let px = h, py = WIN.y1
  for (let i = 1; i <= 8; i++) { const a = (i / 8) * Math.PI, x = Math.cos(a) * h, y = WIN.y1 + Math.sin(a) * 1.05; b.bar(o.u + px, py, -0.08, o.u + x, y, -0.08, 0.1, col, 6); px = x; py = y }
}

function ceiling(b, r, st, rand, fancy) {
  const w = r.x1 - r.x0, d = r.z1 - r.z0, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2
  const plane = new PlaneGeometry(w, d); plane.rotateX(Math.PI / 2)
  b.at(cx, 0, cz).geo(plane, new Color(st.wall).offsetHSL(0, 0, 0.03), 0, WALL_H, 0, { glow: 1.18 })
  const n = Math.max(2, Math.round(w / 5.5))
  for (let i = 0; i < n; i++) b.box(0.32, 0.3, d, C.woodDark, -w / 2 + ((i + 0.5) * w) / n, WALL_H - 0.3, 0, { r: 0.04 })
  // Bell lamps.
  const rows = d > 12 ? [-d / 4, d / 4] : [0]
  for (let i = 0; i < n - 1; i++) for (const z of rows) {
    const x = -w / 2 + ((i + 1) * w) / n
    b.cyl(0.03, 0.03, 0.55, C.yellow, x, WALL_H - 0.55, z, { n: 6 }); b.cyl(0.09, 0.36, 0.34, '#fff4d6', x, WALL_H - 0.88, z, { glow: 1.15 }); b.cyl(0.42, 0.42, 0.05, C.yellow, x, WALL_H - 0.92, z); b.ball(0.12, '#fff3b0', x, WALL_H - 0.93, z, { n: 8, glow: 1.9 })
  }
  if (!fancy) return
  for (const [z, ph] of [[-d / 2 + 2.6, 0], [d / 2 - 2.6, 2]]) {
    const flags = Math.round(w / 0.95)
    let px = -w / 2, py = WALL_H - 0.5
    for (let i = 1; i <= flags; i++) {
      const x = -w / 2 + (i * w) / flags, sag = Math.sin(((i / flags) * n * Math.PI) % Math.PI)
      const y = WALL_H - 0.45 - sag * 0.62
      b.bar(px, py, z, x, y, z, 0.012, '#ffffff', 4)
      b.cyl(0.001, 0.2, 0.38, BUNTING[(i + ph) % 4], (px + x) / 2, (py + y) / 2 - 0.24, z, { c: true, rx: Math.PI, n: 3, s: [1, 1, 0.08] })
      px = x; py = y
    }
  }
}

export function buildSchool(scene) {
  const paint = new MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 })
  const floors = {
    wood: new MeshStandardMaterial({ map: floorTexture(herringbone(['#f0a94c', '#e99a3c', '#f5b75f', '#dd8a31']), 3.6), roughness: 0.55 }),
    lab: new MeshStandardMaterial({ map: floorTexture(checker('#f4f7f4', '#a9dcd6'), 2.4), roughness: 0.4 }),
    tile: new MeshStandardMaterial({ map: floorTexture(checker('#fff6e2', '#f6b36b'), 2.4), roughness: 0.4 }),
    grass: new MeshStandardMaterial({ map: floorTexture(speckle('#6cc04f', ['#5aae42', '#82d161', '#4f9f3b'], 1400), 9), roughness: 1 }),
    tarmac: new MeshStandardMaterial({ map: floorTexture(speckle('#737c8c', ['#667081', '#828b9b', '#5e6878'], 1600), 7), roughness: 0.95 }),
  }
  const drawings = new MeshStandardMaterial({ map: drawingsBoard(), roughness: 0.9 })
  const contact = new MeshBasicMaterial({ map: softShadow(), color: '#3a1804', transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  const groups = {}
  // Classroom styles recolour the wall panels: remember which vertices those are.
  const tintable = {}
  function findPanels(geometry, hex) {
    const col = geometry.attributes.color, base = new Color(hex), light = new Color(hex).offsetHSL(0, 0, 0.045), at = []
    const same = (i, c) => Math.abs(col.getX(i) - c.r) < 0.002 && Math.abs(col.getY(i) - c.g) < 0.002 && Math.abs(col.getZ(i) - c.b) < 0.002
    for (let i = 0; i < col.count; i++) if (same(i, base)) at.push(i); else if (same(i, light)) at.push(-i)
    return { col, at, hex, now: hex }
  }
  function tint(id, hex) {
    const t = tintable[id]
    hex ||= t?.hex
    if (!t || t.now === hex) return
    t.now = hex
    const a = new Color(hex), b = new Color(hex).offsetHSL(0, 0, 0.045)
    for (const i of t.at) { const c = i < 0 ? b : a; t.col.setXYZ(Math.abs(i), c.r, c.g, c.b) }
    t.col.needsUpdate = true
  }
  const boards = {}
  const root = new Group()
  scene.add(root)
  const rand = mulberry32(77)

  function floorMesh(x0, z0, x1, z1, mat, y = 0) {
    const g = new PlaneGeometry(x1 - x0, z1 - z0)
    g.rotateX(-Math.PI / 2)
    const uv = g.attributes.uv
    const pos = g.attributes.position
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) + (x0 + x1) / 2, pos.getZ(i) + (z0 + z1) / 2)
    const m = new Mesh(g, mat)
    m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2)
    m.receiveShadow = true
    return m
  }
  // Soft dark patches under furniture, merged into one mesh.
  function contacts(list) {
    if (!list.length) return null
    const pos = new Float32Array(list.length * 18), uv = new Float32Array(list.length * 12)
    list.forEach((s, i) => {
      const [x0, z0, x1, z1] = [s.x0 - 0.35, s.z0 - 0.35, s.x1 + 0.35, s.z1 + 0.35]
      pos.set([x0, 0.012, z0, x0, 0.012, z1, x1, 0.012, z1, x0, 0.012, z0, x1, 0.012, z1, x1, 0.012, z0], i * 18)
      uv.set([0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0], i * 12)
    })
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(pos, 3))
    g.setAttribute('uv', new BufferAttribute(uv, 2))
    const m = new Mesh(g, contact)
    m.renderOrder = 1
    return m
  }
  function addProps(id, group, solidCast) {
    const b = new Batch()
    const shadows = []
    for (const p of PROPS) {
      if (p.room !== id) continue
      b.at(p.x, 0, p.z, p.yaw)
      PROP[p.type](b, p)
      if (p.half[0] > 0 && p.type !== 'notice') shadows.push(propBox(p))
      if (p.type === 'desk' || p.type === 'bench') shadows.push({ x0: p.x + 0.7, z0: p.z - 0.4, x1: p.x + 1.4, z1: p.z + 0.4 })
    }
    const mesh = b.build(paint)
    if (mesh) group.add(mesh)
    const s = contacts(shadows)
    if (s) group.add(s)
    return mesh
  }

  // --- Rooms -----------------------------------------------------------------------------
  // The lobby's rooms are built at once; the others follow one per frame (update), or the moment
  // somebody could see them.
  const later = new Map()
  const freeze = (g) => g.traverse((m) => { if (m.isMesh) { m.updateMatrix(); m.matrixAutoUpdate = false } })
  const need = (id) => { const make = later.get(id); if (!make) return; later.delete(id); make(); freeze(groups[id]) }
  for (const id in ROOMS) if (!ROOMS[id].outdoor) { if (['hall', 'corridor', 'c1'].includes(id)) buildRoom(id); else later.set(id, () => buildRoom(id)) }
  function buildRoom(id) {
    const r = ROOMS[id]
    const st = STYLE[id]
    const g = (groups[id] = new Group())
    root.add(g)
    g.add(floorMesh(r.x0, r.z0, r.x1, r.z1, floors[st.floor]))
    const b = new Batch()
    for (const e of edges(r, 0.16)) dressWall(b, e, st, onEdge(WINDOWS, e), onEdge(DOORS, e))
    ceiling(b, r, st, rand, id !== 'toilets' && id !== 'detention')
    const cz = (r.z0 + r.z1) / 2
    const pins = [] // drawing boards: x, y, z, yaw, w, h
    const isClass = id[0] === 'c' && id.length === 2
    if (isClass || id === 'detention') {
      // Blackboard on the west wall.
      const H = 3.2, W = 7.2
      b.at(r.x0 + 0.24, 0, cz, Math.PI / 2)
      for (const y of [1.55, 1.55 + H]) b.box(W + 0.5, 0.2, 0.16, C.woodDark, 0, y - 0.1, 0.02)
      for (const x of [-1, 1]) { b.box(0.2, H + 0.2, 0.16, C.woodDark, x * (W / 2 + 0.1), 1.5, 0.02); for (const y of [1.5, 1.5 + H]) b.box(0.42, 0.42, 0.2, C.yellow, x * (W / 2 + 0.1), y - 0.12, 0.02, { r: 0.06 }) }
      b.box(W * 0.6, 0.07, 0.24, C.woodDark, 0, 1.36, 0.14); b.box(0.3, 0.12, 0.14, C.cream, 0.6, 1.43, 0.16); for (let i = 0; i < 4; i++) b.box(0.13, 0.04, 0.04, ['#fff', C.yellow, C.pink, '#a9e5ff'][i], -0.8 + i * 0.2, 1.43, 0.16)
      const board = (boards[id] = chalkboard())
      const m = new Mesh(new PlaneGeometry(W, H), new MeshStandardMaterial({ map: board.tex, roughness: 0.95 }))
      m.position.set(r.x0 + 0.26, 1.55 + H / 2, cz)
      m.rotation.y = Math.PI / 2
      g.add(m)
      // Clock.
      b.at(r.x0 + 0.24, 0, cz + 5.2, Math.PI / 2).box(0.8, 1.05, 0.16, C.walnut, 0, 3, 0, { r: 0.1 }).cyl(0.3, 0.3, 0.06, C.cream, 0, 3.56, 0.1, { c: true, rx: Math.PI / 2, n: 20 }).bar(0, 3.56, 0.15, 0, 3.76, 0.15, 0.018, C.dark, 5).bar(0, 3.56, 0.15, 0.13, 3.5, 0.15, 0.018, C.dark, 5)
    }
    if (isClass) {
      // Rug, coat hooks with bags, drawings.
      b.at(r.x0 + 6.6, 0, cz).box(3.6, 0.03, 7, '#f0593c', 0, 0, 0, { r: 0 }).box(3.2, 0.035, 6.6, '#fff0d2', 0, 0, 0, { r: 0 }).box(2.96, 0.04, 6.36, '#6fc3dd', 0, 0, 0, { r: 0 })
      b.at(r.x1 - 0.24, 0, cz + 6, -Math.PI / 2).box(3.4, 0.24, 0.1, C.woodDark, 0, 2.1, 0)
      for (let i = 0; i < 4; i++) { const x = -1.3 + i * 0.86; b.ball(0.08, C.yellow, x, 2.22, 0.1, { n: 6 }); if (i !== 2) { b.box(0.44, 0.52, 0.24, C.red, x, 1.62, 0.14, { r: 0.1 }); b.ball(0.08, C.yellow, x, 1.86, 0.28, { n: 6, s: [1, 1, 0.4] }) } }
      pins.push([r.x1 - 0.3, 3.7, cz - 4.4, -Math.PI / 2, 3.6, 2], [r.x0 + 8, 3.5, r.z1 - 0.3, Math.PI, 4.2, 2.4])
    } else if (id === 'corridor') pins.push([-6.2, 3.2, -3.7, 0, 3.4, 1.9], [-27, 3.3, 3.7, Math.PI, 3.4, 1.9], [23, 3.2, -3.7, 0, 3, 1.8])
    else if (id === 'canteen') pins.push([24, 3.5, r.z1 - 0.3, Math.PI, 3, 1.8])
    else if (id === 'hall') pins.push([9.7, 3.3, 12.5, -Math.PI / 2, 4.2, 2.4])
    else if (id === 'staff') b.at(-19, 0, 11).cyl(3, 3, 0.03, '#e8574a', 0, 0, 0, { n: 28 }).cyl(2.6, 2.6, 0.035, '#ffd9a0', 0, 0, 0, { n: 28 })
    else if (id === 'principal') b.at(17, 0, 10).box(9, 0.03, 5, '#7a2a30', 0, 0, 0, { r: 0 }).box(8.4, 0.035, 4.4, '#c04a45', 0, 0, 0, { r: 0 })
    if (id === 'hall') b.at(-1, 0, 11).box(6, 0.03, 9, '#e25a45', 0, 0, 0, { r: 0 }).box(5.4, 0.035, 8.4, '#ffd9a0', 0, 0, 0, { r: 0 }).box(5, 0.04, 8, '#4aa8c8', 0, 0, 0, { r: 0 })
    for (const [x, y, z, yaw, w, h] of pins) {
      b.at(x, 0, z, yaw)
      b.box(w + 0.3, 0.16, 0.12, C.woodDark, 0, y - h / 2 - 0.12, 0); b.box(w + 0.3, 0.16, 0.12, C.woodDark, 0, y + h / 2 - 0.04, 0); for (const s of [-1, 1]) b.box(0.16, h + 0.1, 0.12, C.woodDark, s * (w / 2 + 0.07), y - h / 2 - 0.05, 0)
    }
    if (pins.length) {
      const list = pins.map(([x, y, z, yaw, w, h]) => { const p = new PlaneGeometry(w, h); p.rotateY(yaw); p.translate(x + Math.sin(yaw) * 0.03, y, z + Math.cos(yaw) * 0.03); return p })
      const merged = new BufferGeometry()
      for (const n of ['position', 'normal', 'uv']) { const s = list[0].attributes[n].itemSize; const a = new Float32Array(list.length * 6 * s); list.forEach((p, i) => a.set(p.toNonIndexed().attributes[n].array, i * 6 * s)); merged.setAttribute(n, new BufferAttribute(a, s)) }
      g.add(new Mesh(merged, drawings))
    }
    const walls = b.build(paint, { cast: false })
    g.add(walls)
    if (isClass) tintable[id] = findPanels(walls.geometry, st.panel)
    addProps(id, g)
  }

  // --- Outdoors -----------------------------------------------------------------------------
  const grounds = (groups.grounds = new Group())
  root.add(grounds)
  grounds.add(floorMesh(-150, -130, 210, 160, floors.grass, -0.05))
  {
    const b = new Batch()
    const hills = new IcosahedronGeometry(1, 2)
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + rand() * 0.1, d = 128 + rand() * 40, s = 20 + rand() * 22; b.at().geo(hills, i % 2 ? '#74c25a' : '#8bd06d', 30 + Math.cos(a) * d * 1.15, -s * 0.35, 14 + Math.sin(a) * d, { s: [s, s * 0.75, s] }) }
    for (let i = 0; i < 60; i++) {
      const a = rand() * 6.283, d = 82 + rand() * 34
      const x = 30 + Math.cos(a) * d * 1.2, z = 14 + Math.sin(a) * d
      if (x > BOUNDS.x0 - 4 && x < BOUNDS.x1 + 4 && z > BOUNDS.z0 - 6 && z < BOUNDS.z1 + 6) continue
      b.at(x, 0, z, rand() * 6); PROP.tree(b, { x })
    }
    for (const x of [-38, -22, -7, 8, 24, 40]) b.at(x, 0, -29, x), PROP.tree(b, { x })
    grounds.add(b.build(paint, { cast: false }))
  }
  // Building shell: outside walls and roof, only drawn when looking from outdoors.
  {
    const g = (groups.shell = new Group())
    root.add(g)
    const b = new Batch()
    const whole = { x0: -44, x1: 50, z0: -22, z1: 18 }
    for (const e of edges(whole, -0.18)) {
      e.yaw += Math.PI
      const doors = onEdge(DOORS, e), wins = onEdge(WINDOWS, e)
      b.at(e.x, 0, e.z, e.yaw)
      b.geo(wallShape(e, doors, wins, WALL_H + 0.6), '#ffe2ae')
      b.box(e.len + 0.5, 0.7, 0.2, '#c9674a', 0, 0, 0, { r: 0 })
      for (const d of doors) b.box(d.w + 0.1, 0.72, 0.24, '#ffe2ae', d.u, -0.71, 0, { r: 0 })
      for (const o of wins) frame(b, o, '#ffffff')
      for (const d of doors) { for (const s of [-1, 1]) b.box(0.36, DOOR_H + 0.1, 0.4, '#ffffff', d.u + s * (d.w / 2 + 0.2), 0, 0.02); b.box(d.w + 1.6, 0.4, 1.8, '#e0563f', d.u, DOOR_H + 0.12, 0.7, { r: 0.1 }) }
      b.box(e.len + 1.4, 0.35, 0.8, '#ffffff', 0, WALL_H + 0.45, 0.15, { r: 0.06 })
    }
    // Hipped roof and a bell tower.
    const roof = new BufferGeometry()
    const [X0, X1, Z0, Z1, Y, T] = [-45, 51, -23, 19, WALL_H + 0.75, WALL_H + 7]
    const q = (a, b2, c, d) => [...a, ...b2, ...c, ...a, ...c, ...d]
    const A = [X0, Y, Z1], B = [X1, Y, Z1], D = [X0, Y, Z0], F = [X1, Y, Z0], R0 = [X0 + 16, T, -2], R1 = [X1 - 16, T, -2]
    roof.setAttribute('position', new BufferAttribute(new Float32Array([...q(A, B, R1, R0), ...q(F, D, R0, R1), ...B, ...F, ...R1, ...D, ...A, ...R0]), 3))
    roof.computeVertexNormals()
    b.at().geo(roof, '#e2654a')
    b.at(-1, WALL_H, 12).box(5, 6.4, 5, '#ffe2ae', 0, 0, 0, { r: 0 }).cyl(0.2, 4.2, 3.4, '#2c9c8b', 0, 6.4, 0, { n: 4, ry: Math.PI / 4 }).box(5.4, 0.3, 5.4, '#fff', 0, 6.3, 0).cyl(1.1, 1.1, 0.2, '#fff', 0, 4.6, 2.5, { c: true, rx: Math.PI / 2, n: 24 }).bar(0, 4.6, 2.64, 0, 5.4, 2.64, 0.06, C.navy).bar(0, 4.6, 2.64, 0.5, 4.4, 2.64, 0.06, C.navy).ball(0.3, C.yellow, 0, 9.9, 0)
    g.add(b.build(paint, { cast: false }))
  }
  // Playground.
  later.set('playground', () => {
    const g = (groups.playground = new Group()), r = ROOMS.playground
    root.add(g)
    g.add(floorMesh(r.x0, -4, 76, 34, floors.tarmac, 0), floorMesh(91, -34, r.x1, -4, floors.tarmac, 0))
    const b = new Batch()
    const line = (x0, z0, x1, z1, c = '#ffffff', t = 0.12) => b.at().box(Math.abs(x1 - x0) + t, 0.012, Math.abs(z1 - z0) + t, c, (x0 + x1) / 2, 0.006, (z0 + z1) / 2, { r: 0 })
    const { x0, x1, z0, z1 } = PITCH, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
    for (let i = 0; i < 6; i++) b.at().box((x1 - x0) / 6, 0.008, z1 - z0, i % 2 ? '#62b848' : '#74ca57', x0 + ((i + 0.5) * (x1 - x0)) / 6, 0, cz, { r: 0 })
    line(x0, z0, x1, z0); line(x0, z1, x1, z1); line(x0, z0, x0, z1); line(x1, z0, x1, z1); line(cx, z0, cx, z1)
    for (const [x, s] of [[x0, 1], [x1, -1]]) { line(x, cz - 5, x + s * 4, cz - 5); line(x, cz + 5, x + s * 4, cz + 5); line(x + s * 4, cz - 5, x + s * 4, cz + 5) }
    b.at(cx, 0.016, cz).ring(3, 0.06, '#ffffff', 0, 0, 0, { rx: Math.PI / 2, s: [1, 1, 0.1] })
    for (const x of [96, 104]) { line(x - 3.4, -29, x + 3.4, -29); line(x - 1.8, -29, x - 1.8, -24, '#ffd23f'); line(x + 1.8, -29, x + 1.8, -24, '#ffd23f'); line(x - 1.8, -24, x + 1.8, -24, '#ffd23f') }
    for (let i = 0; i < 8; i++) { b.at(66 + (i % 2) * 0.0, 0, 27 + i * 0.75).box(0.7, 0.014, 0.7, ['#ff6a55', '#ffd040', '#6cc7ea', '#7fd99a'][i % 4], (i % 3 === 1 ? 0.38 : 0), 0, 0, { r: 0 }) }
    for (let i = 0; i < 4; i++) line(55, 0.4 + i * 1.1, 76, 0.4 + i * 1.1, '#ffffff', 0.08)
    fences(b, (f) => f.x0 >= 50 && f.x1 <= 113 && f.z1 <= 35 && !(f.x0 === 50 && f.z0 >= 30))
    g.add(b.build(paint, { cast: false }))
    addProps('playground', g)
  })
  // Vehicle park.
  later.set('yard', () => {
    const g = (groups.yard = new Group())
    root.add(g)
    g.add(floorMesh(-50, 46, 50, 62, floors.tarmac, 0), floorMesh(-50, 19.5, -21, 46, floors.tarmac, 0), floorMesh(20, 24, 50, 46, floors.tarmac, 0))
    const b = new Batch()
    b.at().box(8, 0.012, 30, '#f4dcae', -1, 0, 33, { r: 0 }).box(30, 0.012, 5, '#f4dcae', 35, 0.001, 21.4, { r: 0 }).box(62, 0.012, 3, '#f4dcae', 1, 0.002, 44.5, { r: 0 })
    b.box(4, 0.012, 9, '#f4dcae', 50, 0.003, 26, { r: 0 })
    for (let x = -47; x < 50; x += 5) b.box(2.4, 0.012, 0.2, '#ffffff', x, 0.004, 57.6, { r: 0 })
    for (let i = 0; i < 6; i++) b.box(0.7, 0.012, 2.4, '#ffffff', -4 + i * 1.2, 0.004, 47.5, { r: 0 })
    for (const x of [-46.5, -41.5, -36.5, -31.5, -26.5, -21.5]) b.box(0.12, 0.012, 5, '#ffffff', x, 0.004, 24, { r: 0 })
    b.box(9, 0.012, 3.2, C.yellow, -10, 0.004, 52, { r: 0 })
    for (const [x, z] of [[-6.5, 20.5], [4.5, 20.5], [-6.5, 27], [4.5, 27], [-6.5, 34], [4.5, 34]]) {
      b.at(x, 0, z).box(1.8, 0.35, 1.2, '#c9674a', 0, 0, 0)
      for (let i = 0; i < 6; i++) b.ball(0.3, i % 2 ? '#4db553' : '#3f9e45', -0.6 + (i % 3) * 0.6, 0.45, (i % 2) * 0.4 - 0.2, { n: 6 }), b.ball(0.11, [C.pink, C.yellow, C.red, '#fff'][i % 4], -0.6 + (i % 3) * 0.6, 0.74, (i % 2) * 0.4 - 0.1, { n: 6 })
    }
    fences(b, (f) => f.x1 <= 50.1 && f.z0 >= 17.9)
    g.add(b.build(paint, { cast: false }))
    addProps('yard', g)
  })
  function fences(b, pick) {
    b.at()
    for (const f of FENCE_PIECES.filter(pick)) {
      const len = Math.hypot(f.x1 - f.x0, f.z1 - f.z0), n = Math.round(len / 1.4), alongX = f.z0 === f.z1
      for (const y of [0.4, 0.95]) b.box(alongX ? len : 0.08, 0.12, alongX ? 0.08 : len, '#fff6e0', (f.x0 + f.x1) / 2, y, (f.z0 + f.z1) / 2, { r: 0 })
      for (let i = 0; i <= n; i++) b.box(0.2, 1.3, 0.2, i % 4 ? '#fff6e0' : '#23a592', f.x0 + ((f.x1 - f.x0) * i) / n, 0, f.z0 + ((f.z1 - f.z0) * i) / n, { r: 0 })
    }
  }

  // --- Doors: every leaf is one instance ---------------------------------------------------------
  const leaves = []
  for (const d of DOORS) {
    if (d.arch) continue
    const base = d.axis === 'x' ? 0 : Math.PI / 2
    if (d.double) for (const s of [-1, 1]) leaves.push({ d, w: d.w / 2, side: s, base })
    else leaves.push({ d, w: d.w, side: -1, base })
    d.open = 0
  }
  const DOOR_COLOR = { c1: '#ffffff', c2: '#a6d4ff', c3: '#ffc49b', canteen: '#ff9c8c', toilets: '#bff3ec', staff: '#e0a27c', principal: '#d98068', detention: '#b9c3d3', front: '#ffffff', east: '#ffffff' }
  const db = new Batch()
  db.box(1, DOOR_H - 0.05, 0.12, '#27ab95', 0.5, 0.02, 0, { r: 0.03 })
  for (const z of [-0.07, 0.07]) { db.box(0.74, 1.1, 0.03, '#1f907e', 0.5, 0.24, z); db.cyl(0.27, 0.27, 0.05, '#ffe9bb', 0.5, 2.15, z, { c: true, rx: Math.PI / 2, n: 20 }); db.cyl(0.2, 0.2, 0.06, '#8fd3ec', 0.5, 2.15, z, { c: true, rx: Math.PI / 2, n: 20 }); db.box(0.4, 0.04, 0.07, '#ffe9bb', 0.5, 2.13, z); db.box(0.04, 0.4, 0.07, '#ffe9bb', 0.5, 1.95, z); db.ball(0.07, C.yellow, 0.9, 1.45, z * 1.5, { n: 8 }) }
  const doorMesh = new InstancedMesh(db.geometry(), paint, leaves.length)
  doorMesh.frustumCulled = false
  doorMesh.castShadow = false
  const o = new Object3D()
  leaves.forEach((l, i) => doorMesh.setColorAt(i, new Color(DOOR_COLOR[l.d.id])))
  root.add(doorMesh)
  function placeDoor(l, i) {
    const { d } = l
    const hinge = (l.d.double ? l.side * d.w : -d.w) / 2
    o.position.set(d.x + (d.axis === 'x' ? hinge : 0), 0, d.z + (d.axis === 'x' ? 0 : -hinge))
    o.rotation.y = l.base + (l.side > 0 ? Math.PI : 0) + d.open * d.dir * (l.side > 0 ? -1 : 1) * 1.75
    o.scale.set(l.w, 1, 1)
    o.updateMatrix()
    doorMesh.setMatrixAt(i, o.matrix)
  }
  for (const d of DOORS) d.dir = 1
  leaves.forEach(placeDoor)

  // --- Colliders -------------------------------------------------------------------------------------
  addFixed(RAPIER.ColliderDesc.cuboid(150, 0.5, 130), { x: 30, y: -0.5, z: 14 }, null, { friction: 0.9 })
  for (const s of SOLIDS) addFixed(RAPIER.ColliderDesc.cuboid((s.x1 - s.x0) / 2, s.h / 2, (s.z1 - s.z0) / 2), { x: (s.x0 + s.x1) / 2, y: s.h / 2, z: (s.z0 + s.z1) / 2 })
  for (const d of DOORS) if (!d.arch) addFixed(RAPIER.ColliderDesc.cuboid(d.axis === 'x' ? d.w / 2 : 0.15, (WALL_H - DOOR_H) / 2, d.axis === 'x' ? 0.15 : d.w / 2), { x: d.x, y: (WALL_H + DOOR_H) / 2, z: d.z })
  addFixed(RAPIER.ColliderDesc.cuboid(47, 0.1, 20), { x: 3, y: WALL_H + 0.1, z: -2 })
  // Invisible height for the outdoor fences so nobody jumps out.
  for (const f of FENCE_PIECES) addFixed(RAPIER.ColliderDesc.cuboid(Math.max(0.16, (f.x1 - f.x0) / 2), 4, Math.max(0.16, (f.z1 - f.z0) / 2)), { x: (f.x0 + f.x1) / 2, y: 4, z: (f.z0 + f.z1) / 2 })
  root.traverse((m) => { if (m.isMesh && !m.isInstancedMesh) { m.updateMatrix(); m.matrixAutoUpdate = false } })

  // --- Per frame: doors and room hiding -----------------------------------------------------------------
  const visible = new Set()
  const doorListeners = []
  // `movers`: [{ x, z }] everyone who can open a door.
  function update(dt, camera, focus, movers) {
    let moved = false
    leaves.forEach((l) => { l.d.want = 0 })
    for (const d of DOORS) {
      if (d.arch) continue
      let near = 0
      for (const m of movers) {
        const dx = m.x - d.x, dz = m.z - d.z
        const across = d.axis === 'x' ? dz : dx, along = d.axis === 'x' ? dx : dz
        if (Math.abs(across) < 2.4 && Math.abs(along) < d.w / 2 + 0.5) { near = 1; if (d.open < 0.02) d.dir = (across > 0 ? 1 : -1) * (d.axis === 'x' ? 1 : -1) }
      }
      if (near && d.open === 0) for (const fn of doorListeners) fn(d)
      const next = near ? Math.min(1, d.open + dt * 4) : Math.max(0, d.open - dt * 2.2)
      if (next !== d.open) { d.open = next; moved = true }
    }
    if (moved) { leaves.forEach(placeDoor); doorMesh.instanceMatrix.needsUpdate = true }

    if (later.size) need(later.keys().next().value)
    visible.clear()
    for (const at of [camera.position, focus]) {
      const id = roomAt(at.x, at.z)
      visible.add(id)
      const r = ROOMS[id]
      if (!r) { visible.add('playground'); visible.add('yard'); visible.add('shell'); visible.add('grounds'); continue }
      visible.add('grounds')
      if (r.outdoor) for (const n of r.near) visible.add(n)
      for (const d of DOORS) {
        const horizontal = d.axis === 'x'
        const sideA = roomAt(d.x - (horizontal ? 0 : 1), d.z - (horizontal ? 1 : 0)), sideB = roomAt(d.x + (horizontal ? 0 : 1), d.z + (horizontal ? 1 : 0))
        if (sideA !== id && sideB !== id) continue
        const other = sideA === id ? sideB : sideA
        if (d.arch || d.open > 0.01) { visible.add(other); if (other === 'corridor') { visible.add('hall') } if (ROOMS[other].outdoor) visible.add('grounds') }
      }
      if (WINDOWS.length && !r.outdoor) { if (r.z1 === 18 && Math.abs(at.z - 11) < 8) visible.add('yard'); if (r.x1 === 50) visible.add('playground') }
    }
    for (const id of visible) if (later.size) need(id)
    for (const id in groups) groups[id].visible = visible.has(id)
  }
  return { groups, boards, tint, get waiting() { return later.size }, update, paint, visible, onDoor: (fn) => doorListeners.push(fn), root, contact }
}
