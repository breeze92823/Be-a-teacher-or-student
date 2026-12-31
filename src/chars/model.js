// Our own school characters for bots: blocky bodies on the same skeleton as the Bloxity rig, one
// skinned mesh each (one draw call) plus a small face quad whose picture is the expression.
import { Bone, BufferAttribute, CanvasTexture, Color, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Skeleton, SkinnedMesh, Sphere, SRGBColorSpace, Vector3 } from 'three'
import { PLAYER_DIMS, RIG_HEIGHT } from '../config.js'
import { Batch } from '../world/batch.js'
import { mulberry32 } from '../textures.js'

const BONES = [ // name, parent, position
  ['Rig1', null, 0, 0, 0], ['Spine1', 'Rig1', 0, 2.4, 0], ['Spine2', 'Spine1', 0, 1.8, 0], ['Neck_Offset', 'Spine2', 0, 0.6, 0], ['Neck1', 'Neck_Offset', 0, 0, 0],
  ['ArmL_Offset', 'Spine2', 1.78, 0.45, 0], ['ArmL1', 'ArmL_Offset', 0, 0, 0], ['ArmL2', 'ArmL1', 0, -1.1, 0], ['ArmR_Offset', 'Spine2', -1.78, 0.45, 0], ['ArmR1', 'ArmR_Offset', 0, 0, 0], ['ArmR2', 'ArmR1', 0, -1.1, 0],
  ['LegL_Offset', 'Rig1', 0.62, 2.4, 0], ['LegL1', 'LegL_Offset', 0, 0, 0], ['LegL2', 'LegL1', 0, -1.2, 0], ['LegR_Offset', 'Rig1', -0.62, 2.4, 0], ['LegR1', 'LegR_Offset', 0, 0, 0], ['LegR2', 'LegR1', 0, -1.2, 0],
]
const INDEX = Object.fromEntries(BONES.map((b, i) => [b[0], i]))
const REST = {}
for (const [n, p, x, y, z] of BONES) REST[n] = p ? [REST[p][0] + x, REST[p][1] + y, REST[p][2] + z] : [x, y, z]

const SKIN = ['#ffd9b0', '#f5c08d', '#d99a62', '#a5663a', '#75452a', '#ffe3c6']
const HAIR = ['#3a2015', '#7a4420', '#f0c040', '#d8421e', '#1b1c24', '#23389c', '#e07a2c', '#8a4fc0', '#2f8a5c']
const JACKET = ['#18a383', '#8a4fc0', '#f2b90f', '#2f63c8', '#e9503d', '#18a383', '#2f9ad0']
const TIE = ['#f0553a', '#ffc72e', '#1ba37f', '#2b4fc0']

let bodyMaterial = null, faceMaterial = null
const bodyCache = new Map()
export const EXPR = ['happy', 'smirk', 'sleepy', 'scared', 'angry', 'laugh', 'chew', 'wow']
const faceGeo = {}

function faces() {
  const c = document.createElement('canvas')
  c.width = 1024; c.height = 512
  const g = c.getContext('2d')
  g.lineCap = 'round'
  EXPR.forEach((e, i) => {
    g.save()
    g.translate((i % 4) * 256 + 128, Math.floor(i / 4) * 256 + 128)
    const eye = (x, y, o = 1, px = 0, py = 0) => { g.fillStyle = '#fff'; g.strokeStyle = '#20131a'; g.lineWidth = 7; g.beginPath(); g.ellipse(x, y, 25, 33 * o, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#20131a'; g.beginPath(); g.arc(x + px, y + py, 14, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + px - 5, y + py - 6, 5, 0, 7); g.fill() }
    const line = (w, ...p) => { g.strokeStyle = '#20131a'; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); p.length === 6 ? g.quadraticCurveTo(...p.slice(2)) : g.lineTo(p[2], p[3]); g.stroke() }
    const brow = (d) => { line(10, -76, -58 + d, -32, -58 - d); line(10, 76, -58 + d, 32, -58 - d) }
    const mouth = (fn, fill = '#7a1f2b') => { g.fillStyle = fill; g.strokeStyle = '#20131a'; g.lineWidth = 7; g.beginPath(); fn(); g.closePath(); g.fill(); g.stroke() }
    if (e === 'happy') { eye(-52, -8); eye(52, -8); brow(4); line(9, -30, 58, 0, 82, 30, 58) }
    if (e === 'smirk') { eye(-52, -8, 0.8, 9); eye(52, -8, 0.8, 9); brow(-7); line(9, -26, 66, 14, 80, 40, 52) }
    if (e === 'sleepy') { line(10, -76, 0, -52, 14, -28, 0); line(10, 76, 0, 52, 14, 28, 0); g.fillStyle = '#7a1f2b'; g.beginPath(); g.ellipse(0, 66, 13, 16, 0, 0, 7); g.fill() }
    if (e === 'scared') { eye(-52, -10, 1.15, 0, 2); eye(52, -10, 1.15, 0, 2); brow(10); g.strokeStyle = '#20131a'; g.lineWidth = 9; g.beginPath(); g.moveTo(-42, 70); for (let k = 1; k <= 6; k++) g.lineTo(-42 + k * 14, 70 + (k % 2 ? -11 : 4)); g.stroke(); g.fillStyle = '#8fdcff'; g.beginPath(); g.ellipse(98, -44, 9, 15, 0.2, 0, 7); g.fill() }
    if (e === 'angry') { eye(-52, -6, 0.85); eye(52, -6, 0.85); brow(-16); line(10, -32, 74, 0, 52, 32, 74) }
    if (e === 'laugh') { line(10, -78, 4, -52, -32, -28, 4); line(10, 78, 4, 52, -32, 28, 4); mouth(() => { g.moveTo(-40, 44); g.lineTo(40, 44); g.quadraticCurveTo(0, 112, -40, 44) }) }
    if (e === 'chew') { eye(-52, -8); eye(52, -8); brow(6); mouth(() => g.ellipse(4, 66, 26, 12, 0.1, 0, 7), '#a33b46') }
    if (e === 'wow') { eye(-52, -10, 1.15); eye(52, -10, 1.15); brow(12); mouth(() => g.ellipse(0, 70, 17, 24, 0, 0, 7)) }
    g.fillStyle = 'rgba(255,90,90,.28)'
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 88, 42, 18, 11, 0, 0, 7); g.fill() }
    g.restore()
    const p = new PlaneGeometry(1.42, 1.42), uv = p.attributes.uv
    for (let k = 0; k < 4; k++) uv.setXY(k, ((i % 4) + uv.getX(k)) / 4, 1 - (Math.floor(i / 4) + 1 - uv.getY(k)) / 2)
    faceGeo[e] = p
  })
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return new MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.05, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
}

function hair(b, style, col, r) {
  const dark = new Color(col).multiplyScalar(0.86)
  const cap = (h = 0.62) => b.box(1.84, h, 1.74, col, 0, 6.02, -0.02, { r: 0.24 })
  const back = (h) => b.box(1.8, h, 0.5, dark, 0, 6.3 - h, -0.72, { r: 0.18 })
  const fringe = () => { for (let i = 0; i < 4; i++) b.box(0.48, 0.42 + (i % 2) * 0.12, 0.28, col, -0.66 + i * 0.44, 5.86 - (i % 2) * 0.1, 0.78, { r: 0.1, rz: 0.12 - i * 0.08 }) }
  const spike = (x, y, z, rz, rx = 0, s = 1) => b.cyl(0.02, 0.32 * s, 0.85 * s, col, x, y, z, { c: true, n: 6, rz, rx })
  if (style === 0) { cap(); back(0.9); fringe(); for (let i = 0; i < 3; i++) spike(-0.4 + i * 0.42, 6.85, 0.25 - i * 0.2, 0.3 - i * 0.3, 0.3) }
  else if (style === 1) { cap(0.7); back(2.5); fringe(); for (const s of [-1, 1]) b.box(0.34, 1.9, 0.7, col, s * 0.86, 4.6, -0.3, { r: 0.14 }) }
  else if (style === 2) { cap(0.7); back(1.1); fringe(); b.ball(0.48, col, 0, 7.05, -0.35, { n: 8 }); b.ring(0.32, 0.09, '#e8402f', 0, 6.72, -0.3, { rx: 1.5 }) }
  else if (style === 3) { cap(); back(1); fringe(); b.box(0.44, 1.5, 0.4, col, 0.1, 4.9, -1.12, { r: 0.18, rx: 0.3 }); b.ball(0.2, '#ffc72e', 0, 6.2, -1.02, { n: 6 }) }
  else if (style === 4) { cap(0.5); for (let i = 0; i < 7; i++) spike(Math.sin(i * 0.9) * 0.62, 6.78, Math.cos(i * 0.9) * 0.5, -Math.sin(i * 0.9) * 0.8, Math.cos(i * 0.9) * 0.6, 1.1); back(0.8) }
  else if (style === 5) { cap(0.66); back(1.3); b.box(1.86, 0.16, 1.78, r() < 0.5 ? '#23233a' : '#ff7fb2', 0, 6.14, 0, { r: 0.06 }); fringe(); for (const s of [-1, 1]) b.box(0.3, 1.2, 0.6, col, s * 0.86, 5.1, -0.2, { r: 0.13 }) }
  else if (style === 6) { for (let i = 0; i < 14; i++) { const a = i * 0.9; b.ball(0.42, i % 2 ? col : dark, Math.sin(a) * 0.68, 6.35 + (i % 3) * 0.17, Math.cos(a) * 0.62 - 0.12, { n: 7 }) } }
  else { cap(0.56); back(0.7); b.box(1.5, 0.42, 0.7, col, 0.18, 6.45, 0.62, { r: 0.2, rz: 0.12, rx: -0.2 }) }
}

// look: 0-19 students, 100-105 teachers, 120 the principal, 130 the cook.
function describe(look) {
  const r = mulberry32(look * 977 + 5)
  for (let i = 0; i < 3; i++) r()
  const grown = look >= 100
  return { r, grown, skin: SKIN[Math.floor(r() * 6)], hair: HAIR[grown ? [0, 1, 4, 0, 1, 6][look % 6] : (look * 5 + 3) % 9], style: grown ? [0, 1, 7, 2, 7, 5][look % 6] : look % 8, jacket: look === 120 ? '#4b2a63' : grown ? ['#4d8a3a', '#b8485f', '#3d6fae', '#8a5fb0', '#a8662c', '#2f8f8a'][look % 6] : JACKET[look % 7], tie: TIE[(look * 3) % 4], glasses: grown ? look % 2 === 0 : look % 5 === 2, beard: look === 100 || look === 102 || look === 120, trousers: grown ? '#6b3d24' : '#202a52' }
}
function body(look) {
  let g = bodyCache.get(look)
  if (g) return g
  const d = describe(look), { r, skin, jacket } = d
  const sets = []
  const part = (bone, fn) => { const b = new Batch(); fn(b); sets.push([INDEX[bone], b.geometry()]) }
  const dark = new Color(jacket).multiplyScalar(0.85)
  part('Spine1', (b) => { b.box(2.5, 1.3, 1.34, jacket, 0, 2.3, 0, { r: 0.2 }); b.box(2.56, 0.2, 1.4, d.trousers, 0, 2.28, 0, { r: 0.08 }) })
  part('Spine2', (b) => {
    b.box(2.56, 1.42, 1.38, jacket, 0, 3.42, 0, { r: 0.22 })
    b.box(1.12, 1.1, 0.1, '#ffffff', 0, 3.72, 0.66, { r: 0.04 }); for (const s of [-1, 1]) { b.box(0.5, 1.35, 0.16, dark, s * 0.62, 3.5, 0.68, { r: 0.05, rz: s * -0.34 }); b.box(0.44, 0.24, 0.22, '#ffffff', s * 0.3, 4.62, 0.62, { r: 0.06, rz: s * 0.5 }) }
    b.box(0.26, 0.2, 0.16, d.tie, 0, 4.42, 0.74, { r: 0.05 }); b.box(0.24, 0.78, 0.1, d.tie, 0, 3.66, 0.74, { r: 0.04 }); if (!d.grown) for (let i = 0; i < 2; i++) b.box(0.25, 0.08, 0.12, '#ffffff', 0, 3.86 + i * 0.24, 0.75, { r: 0, rz: 0.4 })
    if (!d.grown) { b.box(0.42, 0.5, 0.08, '#1d1a44', 0.78, 3.5, 0.72, { r: 0.05 }); b.ball(0.13, '#ffc72e', 0.78, 3.76, 0.78, { n: 6, s: [1, 1, 0.4] }) }
    b.cyl(0.46, 0.5, 0.36, skin, 0, 4.66, 0, { n: 12 })
  })
  for (const [s, S] of [[1, 'L'], [-1, 'R']]) {
    part(`Arm${S}1`, (b) => b.box(0.98, 1.42, 1.02, jacket, s * 1.78, 3.42, 0, { r: 0.24 }))
    part(`Arm${S}2`, (b) => { b.box(0.94, 0.72, 0.98, jacket, s * 1.78, 2.92, 0, { r: 0.18 }); b.box(0.98, 0.18, 1.02, '#ffffff', s * 1.78, 2.82, 0, { r: 0.07 }); b.box(0.82, 0.62, 0.86, skin, s * 1.78, 2.3, 0, { r: 0.24 }) })
    part(`Leg${S}1`, (b) => b.box(1.16, 1.36, 1.14, d.trousers, s * 0.62, 1.1, 0, { r: 0.18 }))
    part(`Leg${S}2`, (b) => { b.box(1.08, 0.95, 1.06, d.trousers, s * 0.62, 0.32, 0, { r: 0.14 }); b.box(1.16, 0.42, 1.46, d.grown ? '#2c1a14' : '#23233a', s * 0.62, 0, 0.14, { r: 0.16 }); b.box(1.18, 0.1, 1.48, '#ffffff', s * 0.62, 0, 0.14, { r: 0.04 }) })
  }
  part('Neck1', (b) => {
    b.box(1.66, 1.62, 1.54, skin, 0, 4.86, 0, { r: 0.42 })
    for (const s of [-1, 1]) b.ball(0.2, skin, s * 0.86, 5.6, 0, { n: 7, s: [0.5, 1, 0.8] })
    hair(b, d.style, look === 120 ? '#c9ccd6' : d.hair, r)
    if (d.beard) { b.box(1.4, 0.5, 0.3, look === 120 ? '#e4e6ec' : d.hair, 0, 4.82, 0.7, { r: 0.14 }); for (const s of [-1, 1]) b.box(0.26, 0.9, 0.7, look === 120 ? '#e4e6ec' : d.hair, s * 0.76, 4.9, 0.42, { r: 0.1 }) }
    if (d.glasses) { for (const s of [-1, 1]) b.ring(0.29, 0.055, d.grown ? '#17a3a0' : '#23233a', s * 0.37, 5.74, 0.84); b.box(0.2, 0.07, 0.07, d.grown ? '#17a3a0' : '#23233a', 0, 5.74, 0.86, { r: 0 }) }
    if (look === 130) b.cyl(0.95, 0.8, 0.9, '#ffffff', 0, 6.4, 0).cyl(1.05, 1.05, 0.4, '#ffffff', 0, 7.2, 0)
  })
  g = weld(sets)
  bodyCache.set(look, g)
  return g
}
// Joins per-bone pieces into one skinned geometry.
function weld(sets) {
  const n = sets.reduce((k, [, g]) => k + g.attributes.position.count, 0)
  const geo = sets[0][1].clone()
  for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3]]) { const a = new Float32Array(n * size); let at = 0; for (const [, g] of sets) { a.set(g.attributes[name].array, at); at += g.attributes[name].array.length } geo.setAttribute(name, new BufferAttribute(a, size)) }
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4)
  let v = 0
  for (const [bone, g] of sets) for (let i = 0; i < g.attributes.position.count; i++, v++) { si[v * 4] = bone; sw[v * 4] = 1 }
  geo.setAttribute('skinIndex', new BufferAttribute(si, 4))
  geo.setAttribute('skinWeight', new BufferAttribute(sw, 4))
  geo.boundingSphere = new Sphere(new Vector3(0, 3.4, 0), 5.5)
  return geo
}

export function buildBot(look) {
  bodyMaterial ||= new MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })
  faceMaterial ||= faces()
  const root = new Group()
  const bones = BONES.map(([name, , x, y, z]) => { const b = new Bone(); b.name = name; b.position.set(x, y, z); return b })
  BONES.forEach(([, p], i) => (p ? bones[INDEX[p]] : root).add(bones[i]))
  const mesh = new SkinnedMesh(body(look), bodyMaterial)
  mesh.castShadow = true
  root.add(mesh)
  root.updateMatrixWorld(true)
  mesh.bind(new Skeleton(bones))
  mesh.computeBoundingSphere = () => {}
  mesh.boundingSphere = mesh.geometry.boundingSphere
  const face = new Mesh(faceGeo.happy, faceMaterial)
  face.position.set(0, 0.86, 0.785)
  bones[INDEX.Neck1].add(face)
  root.nodes = Object.fromEntries(bones.map((b) => [b.name, b]))
  root.scale.setScalar(PLAYER_DIMS.height / RIG_HEIGHT)
  root.setFace = (e) => { if (faceGeo[e] && face.geometry !== faceGeo[e]) face.geometry = faceGeo[e] }
  root.body = mesh
  root.isBot = true
  return root
}

// Bloxity avatars arrive as six skinned meshes sharing one material: join them into one.
export function mergeAvatar(root) {
  const parts = []
  root.traverse((o) => { if (o.isSkinnedMesh) parts.push(o) })
  if (parts.length < 2 || parts.some((p) => p.material !== parts[0].material || p.skeleton.bones.length !== parts[0].skeleton.bones.length)) return
  const names = ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']
  if (parts.some((p) => names.some((n) => !p.geometry.attributes[n]))) return
  // Each part may order its bones differently.
  const order = new Map(parts[0].skeleton.bones.map((b, i) => [b.name, i]))
  const geos = parts.map((p) => (p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone()))
  const n = geos.reduce((k, g) => k + g.attributes.position.count, 0)
  const out = geos[0].clone()
  for (const name of names) {
    const size = out.attributes[name].itemSize, a = name === 'skinIndex' ? new Uint16Array(n * size) : new Float32Array(n * size)
    let at = 0
    geos.forEach((g, k) => { const src = g.attributes[name]; for (let i = 0; i < src.count; i++) for (let c = 0; c < size; c++) { const v = src.getComponent(i, c); a[at++] = name === 'skinIndex' ? order.get(parts[k].skeleton.bones[v]?.name) ?? v : v } })
    out.setAttribute(name, new BufferAttribute(a, size))
  }
  out.boundingSphere = new Sphere(new Vector3(0, 3.4, 0), 6)
  const mesh = new SkinnedMesh(out, parts[0].material)
  mesh.castShadow = true
  mesh.bind(parts[0].skeleton, parts[0].bindMatrix)
  mesh.boundingSphere = out.boundingSphere
  mesh.computeBoundingSphere = () => {}
  parts[0].parent.add(mesh)
  for (const p of parts) p.removeFromParent()
  geos.forEach((g) => g.dispose())
  root.body = mesh
}
