// Models of every prop in shared/map.js, drawn into a Batch in local space:
// the front (where a user stands) is +Z, y = 0 is the floor.
export const C = {
  wood: '#f2a45e', woodDark: '#b45a24', walnut: '#8a3f18', pale: '#ffd9a0', frame: '#8edabf', teal: '#1fa08c', tealDark: '#15796c', cream: '#fff1d2', white: '#fdfbf4',
  red: '#f2503b', yellow: '#ffc72e', blue: '#4aa8e8', green: '#37b36b', navy: '#1d1a44', grey: '#9aa7b8', steel: '#d5dde6', dark: '#33384d', purple: '#8f5bd8', pink: '#ff7fb2', leaf: '#2f9a4c', leaf2: '#4fc06a',
}
const chair = (b, x, z, ry = 0) => {
  const c = Math.cos(ry), s = Math.sin(ry)
  const P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c]
  const at = (w, h, d, col, lx, y, lz, o = {}) => { const [X, Z] = P(lx, lz); b.box(w, h, d, col, X, y, Z, { ry, r: 0.06, ...o }) }
  at(0.72, 0.09, 0.66, C.pale, 0, 0.46, 0)
  at(0.72, 0.42, 0.09, C.pale, 0, 0.86, 0.34)
  for (const sx of [-0.3, 0.3]) {
    const [ax, az] = P(sx, -0.26), [bx, bz] = P(sx, 0.3), [cx, cz] = P(sx, 0.36)
    b.bar(ax, 0, az, ax, 0.46, az, 0.032, C.frame); b.bar(bx, 0, bz, bx, 0.5, bz, 0.032, C.frame); b.bar(bx, 0.5, bz, cx, 1.2, cz, 0.032, C.frame)
    b.bar(ax, 0.06, az, bx, 0.06, bz, 0.028, C.frame)
    b.ball(0.05, C.dark, ax, 0.04, az, { n: 6 }); b.ball(0.05, C.dark, bx, 0.04, bz, { n: 6 })
  }
}
const backpack = (b, x, z, ry = 0, y = 0, k = 1) => {
  b.box(0.42 * k, 0.5 * k, 0.26 * k, C.red, x, y, z, { ry, r: 0.1 * k })
  b.box(0.34 * k, 0.24 * k, 0.12 * k, '#ff7363', x + Math.sin(ry) * 0.15 * k, y + 0.05 * k, z + Math.cos(ry) * 0.15 * k, { ry, r: 0.05 * k })
  b.ball(0.07 * k, C.yellow, x + Math.sin(ry) * 0.215 * k, y + 0.18 * k, z + Math.cos(ry) * 0.215 * k, { n: 6, s: [1, 1, 0.5] })
  b.ring(0.08 * k, 0.018 * k, C.frame, x, y + 0.52 * k, z, { ry })
}
const books = (b, w, x, y, z, seed = 0) => {
  const cols = [C.green, C.blue, C.yellow, C.purple, C.red, C.teal]
  let at = x - w / 2, i = seed
  while (at < x + w / 2 - 0.06) {
    const t = 0.07 + ((i * 7) % 5) * 0.012, h = 0.3 + ((i * 5) % 4) * 0.035
    b.box(t, h, 0.2, cols[(i * 3 + seed) % 6], at + t / 2, y, z, { r: 0.01, rz: i % 6 === 5 ? 0.18 : 0 })
    at += t + 0.008 + (i % 6 === 5 ? 0.08 : 0); i++
  }
}
const plank = (b, w, d, col, y, h = 0.1, r = 0.04) => b.box(w, h, d, col, 0, y, 0, { r })
const legs = (b, w, d, h, col, r = 0.045) => { for (const x of [-w, w]) for (const z of [-d, d]) b.cyl(r, r, h, col, x, 0, z, { n: 8 }) }
const wheel = (b, r, w, x, y, z, ry = 0) => { b.cyl(r, r, w, '#2a2d3a', x, y, z, { c: true, rz: Math.PI / 2, ry, n: 16 }); b.cyl(r * 0.5, r * 0.5, w * 1.1, C.steel, x, y, z, { c: true, rz: Math.PI / 2, ry, n: 10 }) }
const instrumentStand = (b) => { b.box(1.2, 0.04, 0.8, C.purple, 0, 0, 0) }

export function buildCar(b, col, x = 0, z = 0, ry = 0) {
  const o = { ry }, f = (lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)]
  b.box(1.9, 0.6, 3.9, col, x, 0.35, z, { ...o, r: 0.2 })
  const [cx, cz] = f(0, -0.15)
  b.box(1.6, 0.62, 2, C.navy, cx, 0.88, cz, { ...o, r: 0.24 })
  b.box(1.66, 0.12, 1.7, col, cx, 1.42, cz, { ...o, r: 0.06 })
  for (const sx of [-0.92, 0.92]) for (const sz of [-1.2, 1.2]) { const [wx, wz] = f(sx, sz); wheel(b, 0.36, 0.26, wx, 0.36, wz, ry) }
  for (const sx of [-0.62, 0.62]) { const [a, c] = f(sx, 1.93), [d, e] = f(sx, -1.93); b.ball(0.15, '#fff6c9', a, 0.68, c, { n: 8, s: [1, 1, 0.5] }); b.box(0.3, 0.14, 0.08, C.red, d, 0.62, e, { ry }) }
  const [px, pz] = f(0, 1.97)
  b.box(0.6, 0.16, 0.05, C.white, px, 0.42, pz, { ry, r: 0.02 })
}

export const PROP = {
  // Student desk (front +Z = away from the student); chair behind it, bag beside it.
  desk(b, p) {
    plank(b, 1.7, 1.05, C.wood, 0.86, 0.1, 0.05)
    b.box(1.5, 0.26, 0.86, '#ee9650', 0, 0.62, 0, { r: 0.05 })
    b.box(0.24, 0.07, 0.06, C.red, 0, 0.72, -0.46, { r: 0.03 })
    for (const x of [-0.72, 0.72]) {
      b.bar(x, 0, -0.4, x * 0.96, 0.66, -0.36, 0.045, C.frame); b.bar(x, 0, 0.4, x * 0.96, 0.66, 0.36, 0.045, C.frame); b.bar(x, 0.14, -0.4, x, 0.14, 0.4, 0.035, C.frame)
      b.ball(0.07, C.dark, x, 0.05, -0.4, { n: 6 }); b.ball(0.07, C.dark, x, 0.05, 0.4, { n: 6 })
    }
    chair(b, 0, -1.02, Math.PI)
    if (p.room !== 'detention') backpack(b, 0.98, -0.1, 0.5 + (p.seat % 3) * 0.7)
  },
  bench(b, p) {
    plank(b, 1.7, 1.05, '#e9eef2', 0.86, 0.1, 0.03)
    b.box(1.5, 0.62, 0.7, C.teal, 0, 0.24, 0.05, { r: 0.04 }); b.box(1.6, 0.1, 0.8, C.dark, 0, 0, 0.05)
    b.cyl(0.07, 0.11, 0.2, [C.blue, C.green, C.pink][p.seat % 3], 0.55, 0.96, 0.25, { n: 10 }); b.cyl(0.035, 0.035, 0.12, '#dff4ff', 0.55, 1.15, 0.25, { n: 8 })
    chair(b, 0, -1.02, Math.PI)
  },
  teacherDesk(b, p) {
    plank(b, 3, 1.4, '#c4682b', 0.92, 0.12, 0.05)
    for (const x of [-1.05, 1.05]) {
      b.box(0.78, 0.88, 1.16, C.woodDark, x, 0.05, 0, { r: 0.04 })
      for (let i = 0; i < 3; i++) { b.box(0.64, 0.22, 0.05, '#c4682b', x, 0.14 + i * 0.26, -0.59, { r: 0.02 }); b.ball(0.05, C.yellow, x, 0.25 + i * 0.26, -0.64, { n: 6 }) }
    }
    b.box(1.5, 0.5, 0.08, C.woodDark, 0, 0.42, 0.45); b.box(1.5, 0.03, 0.85, '#b8321f', 0.1, 1.04, 0, { r: 0.012 })
    books(b, 0.01, 0, 1.04, 0)
    for (let i = 0; i < 3; i++) b.box(0.55 - i * 0.05, 0.1, 0.4, [C.green, C.red, C.green][i], -1.1, 1.04 + i * 0.1, 0.1, { ry: i * 0.2, r: 0.02 })
    b.ball(0.13, C.red, -1.1, 1.46, 0.1, { n: 8 }); b.box(0.03, 0.1, 0.03, C.leaf, -1.1, 1.56, 0.1)
    if (p.room !== 'detention') { b.box(0.62, 0.26, 0.4, C.purple, 1.05, 1.04, 0.12, { ry: -0.3, r: 0.06 }); b.box(0.5, 0.1, 0.3, C.yellow, 1.05, 1.29, 0.12, { ry: -0.3 }); b.ring(0.1, 0.025, C.white, 1.05, 1.4, 0.12, { ry: -0.3 }) }
    b.box(0.86, 0.12, 0.8, C.red, 0, 0.5, -1.35, { r: 0.05 }); b.box(0.9, 0.9, 0.14, C.red, 0, 0.62, -1.76, { r: 0.07 }); legs(b, 0.36, 0, 0, C.woodDark)
    for (const x of [-0.4, 0.4]) for (const z of [-1.05, -1.7]) b.cyl(0.05, 0.04, 0.5, C.pale, x, 0, z, { n: 8 })
  },
  shelf(b, p) {
    b.box(2.6, 2.3, 0.1, C.walnut, 0, 0.1, -0.28, { r: 0.02 }); b.box(2.7, 0.16, 0.74, C.walnut, 0, 0, 0)
    for (const s of [-0.87, 0, 0.87]) {
      b.cyl(0.43, 0.43, 0.68, C.walnut, s, 2.38, -0.02, { c: true, rx: Math.PI / 2, n: 18 }); b.cyl(0.34, 0.34, 0.7, '#5f2a10', s, 2.36, 0, { c: true, rx: Math.PI / 2, n: 18 })
      for (let i = 0; i < 4; i++) { b.box(0.8, 0.07, 0.62, C.woodDark, s, 0.16 + i * 0.58, 0, { r: 0.02 }); books(b, 0.62, s, 0.23 + i * 0.58, 0.05, i * 3 + Math.round(s * 4) + 6) }
    }
    for (const s of [-1.31, -0.435, 0.435, 1.31]) b.box(0.09, 2.36, 0.66, C.woodDark, s, 0.08, 0, { r: 0.03 })
  },
  cabinet(b) {
    b.box(1.5, 1.95, 0.8, '#1f9a5c', 0, 0.12, 0, { r: 0.05 }); b.box(1.64, 0.14, 0.92, '#2bb571', 0, 2.04, 0)
    for (const x of [-0.36, 0.36]) { b.box(0.64, 1.7, 0.05, '#27ab69', x, 0.24, 0.4); b.box(0.46, 1.4, 0.04, '#1f9a5c', x, 0.4, 0.43); b.ball(0.05, C.yellow, x * 0.3, 1.1, 0.46, { n: 6 }) }
    b.box(0.8, 0.42, 0.55, '#eab062', 0, 2.18, 0); b.cyl(0.08, 0.08, 1.7, C.white, 0, 2.7, 0, { c: true, rz: Math.PI / 2 })
  },
  plant(b) {
    b.cyl(0.34, 0.24, 0.5, '#d9552b', 0, 0, 0); b.cyl(0.37, 0.37, 0.1, '#ef6d3c', 0, 0.46, 0); b.cyl(0.3, 0.3, 0.02, '#5b3418', 0, 0.55, 0)
    for (let i = 0; i < 9; i++) { const a = i * 0.7; b.ball(0.5, i % 2 ? C.leaf : C.leaf2, Math.sin(a) * 0.17, 0.95 + (i % 3) * 0.1, Math.cos(a) * 0.17, { n: 6, s: [0.2, 1 - (i % 3) * 0.12, 0.09], ry: a, rx: 0.42 }) }
  },
  cart(b) {
    for (const y of [0.3, 0.95]) b.box(1.4, 0.08, 0.85, C.woodDark, 0, y, 0)
    for (const x of [-0.6, 0.6]) for (const z of [-0.34, 0.34]) { b.cyl(0.03, 0.03, 0.95, C.steel, x, 0.1, z, { n: 8 }); b.ball(0.08, C.dark, x, 0.08, z, { n: 8 }) }
    b.box(0.8, 0.24, 0.55, C.white, -0.1, 1.03, 0); b.bar(0.2, 1.25, 0, 0.2, 1.75, 0, 0.04, C.steel); b.cyl(0.15, 0.18, 0.4, C.white, 0.05, 1.78, 0, { c: true, rz: Math.PI / 2 }); b.cyl(0.12, 0.12, 0.03, C.navy, -0.16, 1.78, 0, { c: true, rz: Math.PI / 2 })
  },
  phoneTable(b) {
    plank(b, 1.1, 0.85, C.wood, 0.74, 0.1); legs(b, 0.45, 0.32, 0.74, C.frame)
    b.box(0.5, 0.18, 0.4, '#e0281f', 0, 0.84, 0, { r: 0.06 }); b.cyl(0.12, 0.13, 0.06, C.white, 0, 1.0, 0.08, { rx: 0.4 })
    b.box(0.62, 0.1, 0.14, '#ff4b3e', 0, 1.06, -0.08, { r: 0.05 }); for (const x of [-0.27, 0.27]) b.ball(0.1, '#ff4b3e', x, 1.05, -0.08, { n: 8 })
  },
  chem(b) {
    plank(b, 2.8, 1, '#e9eef2', 0.88, 0.1); b.box(2.6, 0.88, 0.8, C.teal, 0, 0, 0)
    for (const x of [-0.85, 0, 0.85]) b.box(0.7, 0.6, 0.04, C.tealDark, x, 0.14, 0.41)
    ;[C.red, C.blue, C.green, C.yellow, C.purple].forEach((c, i) => { const x = -1.1 + i * 0.55; b.cyl(0.05, 0.17, 0.3, c, x, 0.98, -0.1); b.cyl(0.05, 0.05, 0.16, '#e6f7ff', x, 1.26, -0.1, { n: 8 }) })
    b.cyl(0.26, 0.2, 0.3, C.dark, 0, 0.98, 0.28)
  },
  volcano(b) {
    plank(b, 1.6, 1.2, C.wood, 0.72, 0.1); legs(b, 0.66, 0.45, 0.72, C.frame)
    b.cyl(0.16, 0.6, 0.75, '#8a5331', 0, 0.82, 0, { n: 9 }); b.cyl(0.17, 0.2, 0.12, C.red, 0, 1.5, 0, { n: 9 }); b.ball(0.15, '#ff9a2e', 0, 1.58, 0, { n: 8, glow: 1.6 })
    for (let i = 0; i < 4; i++) b.ball(0.14, C.leaf2, Math.sin(i * 1.7) * 0.62, 0.86, Math.cos(i * 1.7) * 0.42, { n: 6 })
  },
  circuit(b) {
    plank(b, 1.6, 1, C.wood, 0.78, 0.1); legs(b, 0.66, 0.38, 0.78, C.frame)
    b.box(0.34, 0.16, 0.2, C.dark, -0.5, 0.88, 0); b.box(0.12, 0.17, 0.21, C.yellow, -0.36, 0.88, 0)
    b.bar(-0.3, 0.92, 0.1, 0.35, 0.92, 0.2, 0.02, C.red); b.bar(-0.6, 0.92, 0.1, 0.35, 0.92, 0.3, 0.02, C.blue)
    b.cyl(0.09, 0.09, 0.1, C.steel, 0.45, 0.88, 0.1); b.ball(0.13, '#fff3a8', 0.45, 1.08, 0.1, { glow: 1.5 })
  },
  magnet(b) {
    plank(b, 1.6, 1, C.wood, 0.78, 0.1); legs(b, 0.66, 0.38, 0.78, C.frame)
    b.ring(0.22, 0.08, C.red, 0, 1.12, 0, { arc: Math.PI }); for (const x of [-0.22, 0.22]) { b.cyl(0.08, 0.08, 0.13, C.red, x, 0.99, 0); b.cyl(0.08, 0.08, 0.1, C.steel, x, 0.9, 0) }
    for (let i = 0; i < 7; i++) b.ball(0.05, C.grey, -0.6 + i * 0.2, 0.92, 0.32, { n: 6 })
  },
  microscope(b) {
    plank(b, 1.6, 1, C.wood, 0.78, 0.1); legs(b, 0.66, 0.38, 0.78, C.frame)
    b.box(0.42, 0.06, 0.5, C.dark, 0, 0.88, 0); b.bar(0, 0.9, -0.2, 0, 1.4, -0.12, 0.05, C.white); b.cyl(0.08, 0.08, 0.5, C.white, 0, 1.36, 0.06, { c: true, rx: 0.35 }); b.cyl(0.05, 0.05, 0.12, C.dark, 0, 1.62, 0.16, { c: true, rx: 0.35 }); b.box(0.32, 0.04, 0.3, C.steel, 0, 1.06, 0)
  },
  easel(b) {
    for (const x of [-0.4, 0.4]) b.bar(x, 0, 0.2, x * 0.3, 1.8, -0.1, 0.035, C.wood); b.bar(0, 0, -0.5, 0, 1.7, -0.1, 0.035, C.wood)
    b.box(0.95, 0.95, 0.05, C.white, 0, 0.78, 0.08, { rx: -0.14 }); b.box(1, 0.06, 0.14, C.woodDark, 0, 0.72, 0.16)
    ;[C.red, C.yellow, C.blue, C.green].forEach((c, i) => b.ball(0.1, c, -0.24 + (i % 2) * 0.42, 1.1 + (i >> 1) * 0.34, 0.12 - (i >> 1) * 0.05, { n: 8, s: [1, 1, 0.3] }))
  },
  piano(b) {
    b.box(2, 1.2, 0.6, '#3a2233', 0, 0.12, -0.15, { r: 0.06 }); b.box(2, 0.12, 0.42, '#3a2233', 0, 0.7, 0.3); b.box(1.8, 0.05, 0.3, C.white, 0, 0.81, 0.32, { r: 0.01 })
    for (let i = 0; i < 12; i++) if (i % 4 !== 3) b.box(0.07, 0.05, 0.18, C.dark, -0.8 + i * 0.145, 0.85, 0.26, { r: 0.01 })
    for (const x of [-0.9, 0.9]) b.cyl(0.05, 0.04, 0.7, '#3a2233', x, 0, 0.42)
    b.box(0.6, 0.4, 0.05, C.white, 0, 1.3, -0.1, { rx: -0.2 })
  },
  drums(b) {
    instrumentStand(b)
    b.cyl(0.42, 0.42, 0.4, C.red, 0, 0.45, 0, { c: true, rx: Math.PI / 2 }); b.cyl(0.4, 0.4, 0.42, C.white, 0, 0.45, 0, { c: true, rx: Math.PI / 2 })
    for (const x of [-0.45, 0.45]) { b.cyl(0.24, 0.24, 0.26, C.red, x, 0.8, 0.12); b.cyl(0.235, 0.235, 0.28, C.white, x, 0.8, 0.12) }
    for (const x of [-0.8, 0.8]) { b.cyl(0.02, 0.02, 1.2, C.steel, x, 0, -0.2, { n: 6 }); b.cyl(0.26, 0.28, 0.03, C.yellow, x, 1.2, -0.2, { rz: x * 0.2 }) }
  },
  xylophone(b) {
    legs(b, 0.62, 0.24, 0.8, C.woodDark); [C.red, '#ff9f1c', C.yellow, C.green, C.blue, C.purple, C.pink].forEach((c, i) => b.box(0.17, 0.06, 0.74 - i * 0.06, c, -0.63 + i * 0.21, 0.82, 0, { r: 0.02 }))
  },
  guitar(b) {
    b.box(0.7, 0.08, 0.5, C.woodDark, 0, 0, 0); b.ball(0.32, '#d8772e', 0, 0.45, 0, { s: [1, 1, 0.3] }); b.ball(0.24, '#d8772e', 0, 0.82, -0.03, { s: [1, 1, 0.36] }); b.cyl(0.1, 0.1, 0.03, C.dark, 0, 0.6, 0.09, { c: true, rx: Math.PI / 2 }); b.box(0.09, 0.75, 0.05, C.walnut, 0, 0.95, -0.04)
  },
  counter(b) {
    b.box(18, 0.95, 0.9, C.red, 0, 0, 0, { r: 0.04 }); plank(b, 18.2, 1.1, C.white, 0.95, 0.12)
    for (let i = 0; i < 12; i++) b.box(0.7, 0.62, 0.05, i % 2 ? '#ff8b6f' : C.cream, -8.2 + i * 1.49, 0.16, 0.46)
    for (let i = 0; i < 5; i++) {
      const x = -6 + i * 3
      b.box(1.5, 0.08, 0.7, C.steel, x, 1.07, 0)
      if (i % 3 === 0) for (const d of [-0.4, 0.1, 0.5]) { b.ball(0.16, '#e98b34', x + d, 1.24, 0, { n: 8, s: [1, 0.7, 1] }); b.cyl(0.17, 0.17, 0.04, C.leaf2, x + d, 1.16, 0) }
      else if (i % 3 === 1) for (const d of [-0.4, 0.4]) { b.cyl(0.28, 0.28, 0.05, '#ffcf5c', x + d, 1.15, 0); b.cyl(0.08, 0.08, 0.02, C.red, x + d, 1.2, 0.05) }
      else for (const d of [-0.45, -0.1, 0.25, 0.55]) b.box(0.18, 0.3, 0.18, C.blue, x + d, 1.15, 0, { r: 0.03 })
    }
  },
  stove(b) {
    b.box(1.6, 0.95, 0.95, C.steel, 0, 0, 0); b.box(1.2, 0.5, 0.05, C.navy, 0, 0.2, 0.47); for (const x of [-0.4, 0.4]) { b.cyl(0.24, 0.24, 0.03, C.dark, x, 0.95, 0); b.ball(0.05, C.red, x, 0.82, 0.5, { n: 6 }) }
    b.cyl(0.27, 0.22, 0.24, C.red, -0.4, 0.98, 0); b.cyl(0.24, 0.2, 0.08, C.dark, 0.4, 0.98, 0); b.bar(0.4, 1.03, 0.2, 0.5, 1.05, 0.6, 0.03, C.dark)
    b.box(1.5, 0.6, 0.7, C.grey, 0, 2.6, -0.1, { r: 0.1 })
  },
  fridge(b) { b.box(1.2, 2.3, 0.95, '#dff0f7', 0, 0, 0, { r: 0.1 }); b.box(1.1, 0.03, 0.03, C.grey, 0, 1.5, 0.48); b.bar(-0.42, 0.9, 0.52, -0.42, 1.4, 0.52, 0.03, C.grey); b.box(0.25, 0.25, 0.02, C.yellow, 0.2, 1.8, 0.49, { rz: 0.15 }) },
  table(b) {
    plank(b, 4, 1.1, C.wood, 0.86, 0.1, 0.05); for (const x of [-1.5, 1.5]) { b.box(0.12, 0.86, 0.7, C.frame, x, 0, 0) }
    for (const z of [-1.05, 1.05]) { b.box(3.8, 0.1, 0.5, C.red, 0, 0.46, z, { r: 0.05 }); for (const x of [-1.5, 1.5]) b.box(0.1, 0.46, 0.4, C.frame, x, 0, z) }
  },
  lockers(b, p) {
    const cols = ['#ea5648', '#38a9c9', '#f2b632']
    for (let i = 0; i < 4; i++) {
      const x = -1.2 + i * 0.8, c = cols[(i + Math.abs(Math.round(p.x))) % 3]
      b.box(0.78, 2.2, 0.62, c, x, 0.06, 0, { r: 0.05 }); for (let k = 0; k < 3; k++) b.box(0.4, 0.035, 0.03, C.navy, x, 1.75 + k * 0.1, 0.32, { r: 0 }); b.ball(0.05, C.yellow, x + 0.26, 1.15, 0.34, { n: 6 })
    }
    b.box(3.2, 0.08, 0.6, C.navy, 0, 0, 0)
  },
  hideLocker(b) { b.box(1, 2.26, 0.66, C.purple, 0, 0.04, 0, { r: 0.06 }); b.box(0.8, 1.9, 0.04, '#a478ea', 0, 0.2, 0.33); for (const x of [-0.17, 0.17]) { b.ball(0.1, C.white, x, 1.65, 0.36, { n: 8, s: [1, 1, 0.4] }); b.ball(0.05, C.dark, x, 1.65, 0.4, { n: 6 }) } b.ring(0.14, 0.02, C.white, 0, 1.42, 0.36, { arc: Math.PI, rz: Math.PI }) },
  notice(b, p) {
    b.box(2.6, 1.6, 0.1, C.walnut, 0, 1.4, 0); b.box(2.36, 1.36, 0.04, p.use === 'quests' ? '#2f6fd6' : '#d49352', 0, 1.52, 0.06)
    ;[[-0.8, 0.3, C.yellow], [0, 0.35, C.white], [0.75, 0.25, C.pink], [-0.5, -0.32, C.white], [0.4, -0.3, '#a9e5ff'], [0.95, -0.38, C.yellow]].forEach(([x, y, c], i) => { b.box(0.52, 0.44, 0.02, c, x, 2.0 + y, 0.1, { rz: (i % 3 - 1) * 0.08, r: 0 }); b.ball(0.04, C.red, x, 2.4 + y, 0.12, { n: 6 }) })
  },
  bin(b) { b.cyl(0.32, 0.25, 0.8, C.teal, 0, 0, 0); b.cyl(0.35, 0.35, 0.09, C.frame, 0, 0.8, 0); b.ball(0.13, C.white, 0.05, 0.92, 0, { n: 6 }) },
  seat(b) { b.box(2.2, 0.1, 0.55, C.wood, 0, 0.45, 0, { r: 0.05 }); b.box(2.2, 0.35, 0.08, C.wood, 0, 0.75, -0.24, { r: 0.04 }); for (const x of [-0.85, 0.85]) { b.box(0.1, 0.45, 0.45, C.frame, x, 0, 0); b.bar(x, 0.45, -0.24, x, 0.9, -0.26, 0.04, C.frame) } },
  cubicle(b) { for (const x of [-0.95, 0.95]) b.box(0.08, 2.1, 1.6, '#5ec4b2', x, 0.15, 0); b.box(1.5, 1.8, 0.07, '#ffd166', 0, 0.25, 0.8, { r: 0.03 }); b.ball(0.06, C.dark, 0.55, 1.1, 0.86, { n: 6 }); b.box(0.5, 0.42, 0.65, C.white, 0, 0, -0.2, { r: 0.14 }) },
  sink(b) { b.box(1, 0.2, 0.7, C.white, 0, 0.8, 0, { r: 0.08 }); b.box(0.7, 0.04, 0.42, '#b9e6f5', 0, 0.99, 0.02); b.cyl(0.12, 0.09, 0.8, C.white, 0, 0, -0.1); b.bar(0, 1, -0.25, 0, 1.25, -0.2, 0.03, C.steel); b.bar(0, 1.25, -0.2, 0, 1.2, 0.02, 0.03, C.steel); b.box(0.9, 1.1, 0.04, '#cdeefa', 0, 1.7, -0.32) },
  sofa(b) { b.box(2.8, 0.4, 1.1, '#e4574a', 0, 0.12, 0, { r: 0.14 }); b.box(2.8, 0.8, 0.32, '#e4574a', 0, 0.36, -0.42, { r: 0.15 }); for (const x of [-1.28, 1.28]) b.box(0.34, 0.62, 1.1, '#c9453a', x, 0.14, 0, { r: 0.14 }); for (const x of [-0.58, 0.58]) b.box(1.1, 0.18, 0.72, '#f27567', x, 0.46, 0.1, { r: 0.08 }); b.box(0.45, 0.45, 0.16, C.yellow, 0.9, 0.62, -0.1, { rx: -0.3, ry: 0.4, r: 0.07 }) },
  coffee(b) { b.box(1.2, 0.92, 0.75, C.woodDark, 0, 0, 0); b.box(0.6, 0.62, 0.5, C.dark, 0, 0.92, 0, { r: 0.07 }); b.box(0.42, 0.26, 0.1, C.steel, 0, 1.22, 0.24); b.cyl(0.08, 0.06, 0.13, C.white, 0, 0.94, 0.3); b.cyl(0.09, 0.09, 0.02, C.red, 0.45, 0.93, 0.1); b.cyl(0.07, 0.06, 0.12, C.yellow, 0.45, 0.94, 0.1) },
  cookies(b) { b.box(1, 0.92, 0.75, C.woodDark, 0, 0, 0); b.cyl(0.26, 0.24, 0.42, '#bfe9f7', 0, 0.92, 0); b.cyl(0.22, 0.22, 0.1, C.red, 0, 1.33, 0); b.ball(0.07, C.yellow, 0, 1.47, 0, { n: 6 }); for (let i = 0; i < 4; i++) b.cyl(0.09, 0.09, 0.03, '#c98338', -0.34 + i * 0.05, 0.93 + i * 0.035, 0.22) },
  papers(b) { plank(b, 2.2, 1.2, C.wood, 0.84, 0.1); legs(b, 0.95, 0.48, 0.84, C.frame); for (const [x, n] of [[-0.6, 7], [0.1, 4], [0.7, 9]]) for (let i = 0; i < n; i++) b.box(0.42, 0.02, 0.55, i % 3 ? C.white : '#ffe7a8', x, 0.94 + i * 0.024, 0, { ry: ((i * 7) % 5 - 2) * 0.06, r: 0 }); b.bar(0.25, 0.97, 0.4, 0.5, 0.97, 0.3, 0.025, C.red) },
  upgrades(b) { b.box(3, 1.8, 0.1, C.woodDark, 0, 1.2, 0); b.box(2.8, 1.6, 0.05, '#23407e', 0, 1.3, 0.06); [C.yellow, C.green, C.red, C.blue, C.purple].forEach((c, i) => { b.box(0.34, 0.3 + i * 0.2, 0.05, c, -1 + i * 0.5, 1.45, 0.1) }) },
  bossDesk(b) { plank(b, 3.2, 1.6, C.walnut, 0.95, 0.14, 0.06); b.box(2.9, 0.92, 0.2, '#a44d1d', 0, 0.02, 0.6); for (const x of [-1.2, 1.2]) b.box(0.6, 0.94, 1.3, '#a44d1d', x, 0, 0); b.box(0.9, 0.26, 0.06, C.yellow, 0, 1.09, 0.6); b.box(1, 1.5, 0.2, C.navy, 0, 0.5, -1.9, { r: 0.1 }); b.box(1, 0.16, 0.9, C.navy, 0, 0.5, -1.5, { r: 0.07 }); b.cyl(0.2, 0.3, 0.5, C.dark, 0, 0, -1.5); b.ball(0.24, '#6cc6ef', -1.1, 1.38, 0.1); b.cyl(0.12, 0.16, 0.08, C.yellow, -1.1, 1.09, 0.1) },
  trophies(b) { b.box(3, 2.5, 0.12, C.walnut, 0, 0, -0.34); for (let i = 0; i < 4; i++) b.box(3, 0.08, 0.75, C.woodDark, 0, 0.1 + i * 0.75, 0); for (const x of [-1.46, 1.46]) b.box(0.08, 2.5, 0.75, C.woodDark, x, 0, 0); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const x = -1.05 + i * 0.7, y = 0.18 + r * 0.75, c = [C.yellow, C.steel, '#d98841'][(i + r) % 3]; b.cyl(0.14, 0.16, 0.08, C.walnut, x, y, 0); b.cyl(0.03, 0.05, 0.14, c, x, y + 0.08, 0); b.cyl(0.17, 0.07, 0.24, c, x, y + 0.2, 0); b.ring(0.18, 0.02, c, x, y + 0.34, 0) } },
  mic(b) { b.box(0.8, 0.95, 0.6, C.woodDark, 0, 0, 0); b.bar(0, 0.95, 0, 0, 1.3, 0.12, 0.025, C.dark); b.ball(0.09, C.grey, 0, 1.34, 0.14, { n: 8 }); b.box(0.3, 0.1, 0.2, C.red, 0.2, 0.95, 0) },
  goal(b) { for (const x of [-2, 2]) { b.bar(x, 0, 0, x, 2.2, 0, 0.07, C.white); b.bar(x, 2.2, 0, x, 0, -0.95, 0.04, C.white) } b.bar(-2, 2.2, 0, 2, 2.2, 0, 0.07, C.white); for (let i = 0; i <= 10; i++) b.bar(-2 + i * 0.4, 2.2, 0, -2 + i * 0.4, 0, -0.95, 0.012, C.white, 4); for (let i = 1; i < 6; i++) b.bar(-2, 2.2 - i * 0.37, -i * 0.158, 2, 2.2 - i * 0.37, -i * 0.158, 0.012, C.white, 4) },
  hoop(b) { b.cyl(0.12, 0.16, 3.6, C.dark, 0, 0, 0); b.box(2, 1.3, 0.08, C.white, 0, 3, 0.3); b.box(0.7, 0.5, 0.02, C.red, 0, 3.2, 0.36); b.box(0.58, 0.38, 0.03, C.white, 0, 3.26, 0.36); b.ring(0.32, 0.035, '#ff7a1a', 0, 3.1, 0.75, { rx: Math.PI / 2 }); for (let i = 0; i < 8; i++) { const a = i * 0.785; b.bar(Math.cos(a) * 0.32, 3.1, 0.75 + Math.sin(a) * 0.32, Math.cos(a) * 0.2, 2.62, 0.75 + Math.sin(a) * 0.2, 0.012, C.white, 4) } },
  swing(b) { for (const x of [-1.8, 1.8]) for (const z of [-0.9, 0.9]) b.bar(x, 0, z, x, 2.8, 0, 0.07, C.red); b.bar(-1.8, 2.8, 0, 1.8, 2.8, 0, 0.07, C.yellow); for (const s of [-0.8, 0.8]) { for (const d of [-0.28, 0.28]) b.bar(s + d, 2.8, 0, s + d, 0.55, 0, 0.018, C.steel, 5); b.box(0.68, 0.07, 0.32, C.blue, s, 0.5, 0) } },
  slide(b) { for (const x of [-0.42, 0.42]) { b.bar(x, 0, -2, x, 2.6, -1.5, 0.05, C.yellow); b.bar(x, 0, -0.7, x, 1.9, -0.8, 0.05, C.yellow) } for (let i = 1; i < 6; i++) b.bar(-0.42, i * 0.36, -2 + i * 0.09, 0.42, i * 0.36, -2 + i * 0.09, 0.035, C.red); b.box(0.95, 0.08, 0.9, C.blue, 0, 1.9, -1.15); b.box(0.9, 0.07, 3.4, C.red, 0, 1.02, 0.76, { c: true, rx: 0.54 }); for (const x of [-0.46, 0.46]) b.box(0.07, 0.28, 3.4, C.yellow, x, 1.12, 0.76, { c: true, rx: 0.54 }) },
  seesaw(b) { b.cyl(0.05, 0.35, 0.55, C.blue, 0, 0, 0, { n: 4 }); b.box(3.5, 0.1, 0.4, C.yellow, 0, 0.58, 0, { c: true, rz: 0.16 }); for (const x of [-1.3, 1.3]) b.bar(x, 0.58 + x * 0.16, -0.18, x, 0.95 + x * 0.16, -0.18, 0.03, C.red) },
  sandpit(b) { b.box(9, 0.06, 4, '#f4d58a', 0, 0.01, 0, { r: 0.02 }); for (const z of [-2, 2]) b.box(9.2, 0.18, 0.18, C.wood, 0, 0, z); for (const x of [-4.6, 4.6]) b.box(0.18, 0.18, 4.2, C.wood, x, 0, 0) },
  tree(b, p) { const s = 0.9 + (Math.abs(p.x * 7) % 5) * 0.08; b.cyl(0.24 * s, 0.4 * s, 2.4 * s, '#8b5329', 0, 0, 0, { n: 8 }); [[0, 3.6, 0, 1.7], [1, 3, 0.4, 1.15], [-0.9, 3.1, -0.4, 1.2], [0.2, 4.7, -0.2, 1.15], [-0.2, 3, 0.9, 1.05]].forEach(([x, y, z, r], i) => b.ball(r * s, i % 2 ? '#3f9e45' : '#4db553', x * s, y * s, z * s, { n: 9 })) },
  raceStart(b) { for (const z of [-1.8, 1.8]) b.bar(0, 0, z, 0, 3, z, 0.07, C.red); b.box(0.1, 0.7, 3.6, C.white, 0, 2.5, 0, { r: 0.02 }); for (let i = 0; i < 8; i++) b.box(0.12, 0.35, 0.45, C.navy, 0, 2.5 + (i % 2) * 0.35, -1.57 + i * 0.45, { r: 0 }) },
  jumpStart(b) { b.box(8, 0.02, 1.4, '#d8674a', 3, 0.005, 0, { r: 0, ry: Math.PI / 2 }); b.box(0.08, 1.2, 0.08, C.dark, -1, 0, 0.4); b.box(0.9, 0.5, 0.06, C.yellow, -1, 1.1, 0.4) },
  busStop(b) { for (const x of [-1.5, 1.5]) b.bar(x, 0, 0, x, 2.4, 0, 0.06, C.navy); b.box(3.6, 0.12, 1.4, C.yellow, 0, 2.4, 0.3); b.box(3, 1.3, 0.05, '#bfe4f2', 0, 0.7, -0.1); b.box(2.4, 0.1, 0.45, C.wood, 0, 0.45, 0.2); for (const x of [-0.9, 0.9]) b.box(0.08, 0.45, 0.4, C.navy, x, 0, 0.2) },
  car(b, p) { buildCar(b, [C.blue, C.red, C.white, C.green][Math.abs(Math.round(p.x)) % 4]) },
  bay(b) { for (const x of [-2.1, 2.1]) b.box(0.14, 0.02, 5, C.white, x, 0.02, 0, { r: 0 }); b.box(1, 0.02, 1.4, C.yellow, 0, 0.02, 0.2, { r: 0 }) },
  wash(b) { for (const x of [-2.4, 2.4]) b.box(0.5, 3.2, 5, C.blue, x, 0, 0, { r: 0.08 }); b.box(5.4, 0.7, 5.2, C.yellow, 0, 3.1, 0); for (const x of [-1.9, 1.9]) for (const z of [-1.4, 1.4]) for (let i = 0; i < 5; i++) b.cyl(0.4, 0.4, 0.36, i % 2 ? C.pink : '#fff', x, 0.3 + i * 0.5, z, { n: 10 }); buildCar(b, '#b98a5a') },
  bikeRack(b) { for (let i = 0; i < 4; i++) { const x = -1.2 + i * 0.8, c = [C.red, C.blue, C.green, C.yellow][i]; b.ring(0.32, 0.04, C.dark, x, 0.34, -0.5, { ry: Math.PI / 2 }); b.ring(0.32, 0.04, C.dark, x, 0.34, 0.5, { ry: Math.PI / 2 }); b.bar(x, 0.34, -0.5, x, 0.75, -0.2, 0.03, c); b.bar(x, 0.75, -0.2, x, 0.75, 0.35, 0.03, c); b.bar(x, 0.34, 0.5, x, 0.95, 0.35, 0.03, c); b.bar(x - 0.22, 0.95, 0.35, x + 0.22, 0.95, 0.35, 0.025, C.dark); b.box(0.15, 0.06, 0.26, C.dark, x, 0.82, -0.22) } b.bar(-1.6, 0.4, 0, 1.6, 0.4, 0, 0.04, C.steel) },
  kart(b) { b.box(2, 0.02, 2.8, '#f0b429', 0, 0.01, 0, { r: 0 }); b.box(1.8, 0.03, 2.6, '#4a4f5c', 0, 0.012, 0, { r: 0 }) },
  reception(b) { b.box(4, 1.05, 0.9, C.teal, 0, 0, 0); plank(b, 4.2, 1.2, C.wood, 1.05, 0.1); for (let i = 0; i < 4; i++) b.box(0.8, 0.7, 0.05, C.tealDark, -1.5 + i, 0.16, 0.46); b.cyl(0.12, 0.14, 0.06, C.dark, 0.8, 1.15, 0.2); b.ball(0.12, C.yellow, 0.8, 1.2, 0.2); b.cyl(0.14, 0.1, 0.24, C.blue, -1.2, 1.15, 0.1); for (let i = 0; i < 5; i++) b.ball(0.1, [C.pink, C.yellow, C.red][i % 3], -1.2 + Math.sin(i * 1.3) * 0.13, 1.5 + (i % 2) * 0.1, 0.1 + Math.cos(i * 1.3) * 0.13, { n: 6 }) },
  bell(b) { b.box(0.7, 0.9, 0.1, C.walnut, 0, 2, 0); b.cyl(0.08, 0.27, 0.36, C.yellow, 0, 2.2, 0.26); b.ball(0.07, C.dark, 0, 2.2, 0.26, { n: 6 }); b.bar(0, 1.4, 0.26, 0, 2.2, 0.26, 0.015, C.white) },
  flag(b) { b.cyl(0.4, 0.5, 0.25, C.grey, 0, 0, 0); b.cyl(0.06, 0.08, 6, C.white, 0, 0.2, 0); b.ball(0.13, C.yellow, 0, 6.3, 0, { n: 8 }); b.box(1.9, 1.1, 0.05, C.teal, 0.98, 4.95, 0, { r: 0.02 }); b.ball(0.3, C.yellow, 0.95, 5.5, 0.02, { n: 8, s: [1, 1, 0.2] }) },
}
