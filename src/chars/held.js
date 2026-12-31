// Things characters hold or wear. Each is one small merged mesh, built once and shared.
import { Mesh, MeshStandardMaterial } from 'three'
import { Batch } from '../world/batch.js'
import { ITEM } from '../shared/economy.js'

const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.65 })
const cache = {}
// Metres; y up. Foods are also used big in the desk drawer.
export const MAKE = {
  burger: (b) => b.cyl(0.13, 0.14, 0.045, '#d98a3a', 0, 0, 0).cyl(0.165, 0.165, 0.02, '#58c04a', 0, 0.045, 0).cyl(0.14, 0.14, 0.04, '#7a3d1e', 0, 0.065, 0).box(0.25, 0.012, 0.25, '#ffcb3d', 0, 0.105, 0, { r: 0, ry: 0.5 }).ball(0.15, '#e8974a', 0, 0.12, 0, { s: [1, 0.62, 1] }).ball(0.014, '#fff0c8', 0.05, 0.21, 0.03, { n: 5 }).ball(0.014, '#fff0c8', -0.05, 0.207, 0.04, { n: 5 }).ball(0.014, '#fff0c8', 0, 0.212, -0.05, { n: 5 }),
  pizza: (b) => { b.cyl(0.2, 0.2, 0.03, '#e9a94c', 0, 0, 0, { n: 20 }).cyl(0.17, 0.17, 0.036, '#ffd35c', 0, 0, 0, { n: 20 }); for (let i = 0; i < 6; i++) b.cyl(0.035, 0.035, 0.045, '#d8432b', Math.sin(i * 1.047) * 0.11, 0, Math.cos(i * 1.047) * 0.11, { n: 8 }); b.cyl(0.035, 0.035, 0.045, '#d8432b', 0, 0, 0, { n: 8 }) },
  milk: (b) => b.box(0.17, 0.2, 0.17, '#ffffff', 0, 0, 0, { r: 0.012 }).box(0.174, 0.08, 0.174, '#2f6fe0', 0, 0.06, 0, { r: 0.01 }).cyl(0.02, 0.12, 0.09, '#2f6fe0', 0, 0.2, 0, { n: 4, ry: 0.785 }).bar(0.03, 0.22, 0, 0.08, 0.38, 0, 0.012, '#ff5a4f', 6),
  note: (b) => b.box(0.24, 0.16, 0.012, '#fff8e6', 0, 0, 0, { r: 0 }).ball(0.035, '#f03a3a', -0.022, 0.09, 0.01, { n: 7, s: [1, 1, 0.3] }).ball(0.035, '#f03a3a', 0.022, 0.09, 0.01, { n: 7, s: [1, 1, 0.3] }).box(0.05, 0.05, 0.012, '#f03a3a', 0, 0.04, 0.01, { rz: 0.785, r: 0 }),
  paper: (b) => b.geo(rock(), '#ffffff', 0, 0.06, 0, { s: [0.085, 0.085, 0.085] }),
  whistle: (b) => b.cyl(0.045, 0.045, 0.05, '#c9d4e0', 0, 0, 0, { rx: 1.57 }).box(0.09, 0.03, 0.05, '#c9d4e0', 0.06, 0.03, 0),
  pencil: (b) => b.cyl(0.018, 0.018, 0.2, '#ffc72e', 0, 0, 0, { n: 6 }).cyl(0.018, 0.002, 0.04, '#f5d3a0', 0, -0.04, 0, { n: 6 }).cyl(0.02, 0.02, 0.03, '#ff7fb2', 0, 0.2, 0, { n: 6 }),
  brush: (b) => b.cyl(0.013, 0.018, 0.24, '#b45a24', 0, 0, 0, { n: 6 }).ball(0.035, '#f03a6a', 0, -0.02, 0, { n: 6, s: [1, 1.5, 1] }),
  clipboard: (b) => b.box(0.3, 0.4, 0.02, '#b45a24', 0, 0, 0, { r: 0.008 }).box(0.25, 0.32, 0.01, '#fffdf4', 0, 0.02, 0.013, { r: 0 }).box(0.12, 0.05, 0.03, '#d5dde6', 0, 0.36, 0.01),
  flask: (b) => b.cyl(0.03, 0.09, 0.13, '#4ad07a', 0, 0, 0).cyl(0.03, 0.03, 0.08, '#dff4ff', 0, 0.13, 0),
  phone: (b) => b.box(0.06, 0.26, 0.06, '#e0281f', 0, 0, 0, { r: 0.02 }),
  plane: (b) => b.box(0.02, 0.04, 0.3, '#ffffff', 0, 0, 0, { r: 0 }).box(0.24, 0.01, 0.28, '#dff1ff', 0, 0.04, 0, { r: 0 }),
  sock: (b) => b.box(0.09, 0.2, 0.09, '#8fd6bd', 0, 0.04, 0, { r: 0.03 }).box(0.09, 0.08, 0.18, '#8fd6bd', 0, 0, 0.05, { r: 0.03 }).box(0.095, 0.04, 0.095, '#f0553a', 0, 0.2, 0),
  tomato: (b) => b.ball(0.1, '#e8402f', 0, 0.09, 0).cyl(0.01, 0.04, 0.03, '#2f9a4c', 0, 0.17, 0, { n: 5 }),
  bubble: (b) => b.ball(0.12, '#8fd9ff', 0, 0.1, 0).ball(0.03, '#ffffff', 0.05, 0.16, 0.06),
  basket: (b) => { b.ball(0.15, '#ff8a2e', 0, 0, 0, { n: 12 }); b.ring(0.15, 0.008, '#3a2015', 0, 0, 0); b.ring(0.15, 0.008, '#3a2015', 0, 0, 0, { ry: 1.57 }) },
  jelly: (b) => b.box(0.18, 0.16, 0.18, '#ff5fa8', 0, 0, 0, { r: 0.04 }),
  duck: (b) => b.ball(0.1, '#ffd23f', 0, 0.08, 0, { s: [1, 0.8, 1.2] }).ball(0.065, '#ffd23f', 0, 0.18, 0.06).box(0.05, 0.02, 0.05, '#ff8a2e', 0, 0.16, 0.13),
  star: (b) => { for (let i = 0; i < 5; i++) b.cyl(0.005, 0.045, 0.12, '#fff08a', Math.sin(i * 1.257) * 0.07, 0.1 + Math.cos(i * 1.257) * 0.07, 0, { c: true, n: 4, rz: -i * 1.257, glow: 1.5 }); b.ball(0.06, '#fff08a', 0, 0.1, 0, { n: 6, s: [1, 1, 0.6], glow: 1.5 }) },
  comet: (b) => b.ball(0.09, '#7ae0ff', 0, 0.09, 0, { glow: 1.6 }).cyl(0.01, 0.07, 0.22, '#ffffff', 0, 0.09, -0.14, { c: true, rx: -1.57, glow: 1.4 }),
  ruler: (b) => b.box(0.05, 0.42, 0.012, '#d99a5b', 0, 0, 0, { r: 0 }), apple: (b) => b.ball(0.09, '#f2503b', 0, 0.09, 0).box(0.012, 0.05, 0.012, '#2f9a4c', 0, 0.17, 0, { r: 0 }), lollipop: (b) => b.cyl(0.012, 0.012, 0.26, '#fff', 0, 0, 0, { n: 6 }).cyl(0.11, 0.11, 0.03, '#ff7fb2', 0, 0.34, 0, { c: true, rx: 1.57 }).ring(0.06, 0.012, '#ffffff', 0, 0.34, 0.015),
  globe: (b) => b.ball(0.11, '#4aa8e8', 0, 0.17, 0).ball(0.05, '#5cc46a', 0.05, 0.2, 0.07, { n: 6 }).cyl(0.05, 0.07, 0.04, '#b45a24', 0, 0, 0), trumpet: (b) => b.cyl(0.02, 0.02, 0.32, '#e8b62e', 0, 0.05, 0, { rx: 1.57, c: true }).cyl(0.03, 0.09, 0.1, '#e8b62e', 0, 0.05, 0.2, { c: true, rx: -1.57 }), bear: (b) => b.ball(0.1, '#a86b3c', 0, 0.09, 0).ball(0.075, '#a86b3c', 0, 0.23, 0).ball(0.03, '#a86b3c', 0.06, 0.29, 0, { n: 6 }).ball(0.03, '#a86b3c', -0.06, 0.29, 0, { n: 6 }).ball(0.03, '#f0cfa0', 0, 0.22, 0.065, { n: 6 }),
  wand: (b) => { b.cyl(0.014, 0.018, 0.34, '#8f5bd8', 0, 0, 0, { n: 6 }); b.ball(0.05, '#ffe27a', 0, 0.38, 0, { n: 7, glow: 1.7 }) }, torch: (b) => b.cyl(0.05, 0.025, 0.28, '#e8b62e', 0, 0, 0).ball(0.08, '#ff8a2e', 0, 0.34, 0, { s: [0.8, 1.5, 0.8], glow: 1.8 }),
  // Uniform pieces, in rig units on Spine2 (chest). They sit over the avatar without covering it.
  u_tie: (b, c) => b.box(0.34, 0.26, 0.2, c, 0, 0.3, 0.86, { r: 0.06 }).box(0.32, 1.1, 0.14, c, 0, -0.86, 0.86, { r: 0.05 }),
  u_rainbow: (b) => { b.box(0.34, 0.26, 0.2, '#ff5a4f', 0, 0.3, 0.86, { r: 0.06 }); ['#ff9f1c', '#ffd23f', '#3bb273', '#3f8efc', '#8e5bd6'].forEach((c, i) => b.box(0.32, 0.22, 0.14, c, 0, 0.06 - i * 0.22, 0.86, { r: 0.02 })) },
  u_bow: (b, c) => b.box(0.24, 0.24, 0.22, c, 0, 0.28, 0.88, { r: 0.08 }).box(0.44, 0.42, 0.16, c, 0.36, 0.2, 0.86, { r: 0.1, rz: 0.25 }).box(0.44, 0.42, 0.16, c, -0.36, 0.2, 0.86, { r: 0.1, rz: -0.25 }),
  u_sash: (b, c) => b.box(0.5, 3.1, 0.1, c, 0, -2, 0.84, { rz: 0.8, r: 0.03 }).box(0.5, 3.1, 0.1, c, 0, -2, -0.84, { rz: -0.8, r: 0.03 }).ball(0.24, '#ffffff', 0.55, -0.1, 0.92, { n: 7, s: [1, 1, 0.3] }),
  u_scarf: (b, c) => b.ring(0.78, 0.24, c, 0, 0.5, 0, { rx: 1.57, s: [1.1, 1, 1] }).box(0.4, 1.4, 0.16, c, 0.45, -0.8, 0.9, { r: 0.05 }).box(0.42, 0.2, 0.18, '#ffffff', 0.45, -0.5, 0.9, { r: 0.02 }),
  u_cape: (b, c) => b.box(2.7, 0.24, 0.4, c, 0, 0.42, -0.7, { r: 0.1 }).box(2.6, 3.2, 0.12, c, 0, -2.7, -1.04, { r: 0.05, rx: 0.08 }).ball(0.42, '#ffd23f', 0, -1.1, -1.14, { n: 8, s: [1, 1, 0.2] }),
}
import { IcosahedronGeometry } from 'three'
function rock() { const g = new IcosahedronGeometry(1, 1).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.82 + 0.3 * Math.abs(Math.sin(p.getX(i) * 7 + p.getY(i) * 11 + p.getZ(i) * 5)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k) } g.computeVertexNormals(); return g }

export function item(kind, color) {
  const key = kind + (color || '')
  if (!(key in cache)) { const b = new Batch(); MAKE[kind]?.(b, color); cache[key] = b.geometry() }
  if (!cache[key]) return null
  const m = new Mesh(cache[key], mat)
  m.castShadow = false
  return m
}
export function uniformPiece(id) {
  const i = ITEM[id]
  if (!i) return null
  const kind = id === 'tie_rainbow' ? 'u_rainbow' : { tie: 'u_tie', bow: 'u_bow', sash: 'u_sash', scarf: 'u_scarf', cape: 'u_cape' }[id.split('_')[0]]
  return item(kind, i.color)
}
export const HELD = { write: 'pencil', paint: 'brush', mix: 'flask', note: 'note', aim: 'paper', whistle: 'whistle', phone: 'phone', inspect: 'pencil' }
