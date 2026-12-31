// The school: one source of truth for the client (models, colliders) and the server
// (navigation, line of sight, distance checks). Edit here, then `npm run sync`.
// Metres: +X east, +Z south, +Y up. A yaw faces (sin yaw, cos yaw): 0 = south, PI/2 = east.
const PI = Math.PI
export const N = PI, S = 0, E = PI / 2, W = -PI / 2

export const WALL_H = 5.6
export const DOOR_H = 3.3
export const BOUNDS = { x0: -52, z0: -36, x1: 114, z1: 64 }

// `near` = rooms that can be seen from this one (hidden otherwise).
export const ROOMS = {
  c1: { name: 'Classroom 1', x0: -44, z0: -22, x1: -22, z1: -4, near: ['corridor', 'grounds'] },
  c2: { name: 'Science Lab', x0: -22, z0: -22, x1: 0, z1: -4, near: ['corridor', 'grounds'] },
  c3: { name: 'Art & Music', x0: 0, z0: -22, x1: 22, z1: -4, near: ['corridor', 'grounds'] },
  canteen: { name: 'Canteen', x0: 22, z0: -22, x1: 50, z1: -4, near: ['corridor', 'grounds', 'playground'] },
  corridor: { name: 'Corridor', x0: -44, z0: -4, x1: 50, z1: 4, near: ['c1', 'c2', 'c3', 'canteen', 'toilets', 'staff', 'hall', 'principal', 'detention', 'playground', 'yard'] },
  toilets: { name: 'Toilets', x0: -44, z0: 4, x1: -32, z1: 18, near: ['corridor', 'grounds'] },
  staff: { name: 'Staff Room', x0: -32, z0: 4, x1: -12, z1: 18, near: ['corridor', 'yard', 'grounds'] },
  hall: { name: 'Entrance Hall', x0: -12, z0: 4, x1: 10, z1: 18, near: ['corridor', 'yard', 'grounds'] },
  principal: { name: "Principal's Office", x0: 10, z0: 4, x1: 28, z1: 18, near: ['corridor', 'yard', 'grounds'] },
  detention: { name: 'Detention', x0: 28, z0: 4, x1: 50, z1: 18, near: ['corridor', 'yard', 'grounds'] },
  playground: { name: 'Playground', x0: 50, z0: -34, x1: 112, z1: 34, outdoor: true, near: ['yard', 'grounds', 'corridor', 'canteen', 'shell'] },
  yard: { name: 'Vehicle Park', x0: -50, z0: 18, x1: 50, z1: 62, outdoor: true, near: ['playground', 'grounds', 'hall', 'corridor', 'shell'] },
}
export const CLASSROOMS = ['c1', 'c2', 'c3']

// Openings in walls. axis 'x' = the wall runs along X (z is constant).
export const DOORS = [
  { id: 'c1', x: -26, z: -4, axis: 'x', w: 2.6 },
  { id: 'c2', x: -4, z: -4, axis: 'x', w: 2.6 },
  { id: 'c3', x: 18, z: -4, axis: 'x', w: 2.6 },
  { id: 'canteen', x: 36, z: -4, axis: 'x', w: 4, double: true },
  { id: 'toilets', x: -38, z: 4, axis: 'x', w: 2.4 },
  { id: 'staff', x: -22, z: 4, axis: 'x', w: 2.4 },
  { id: 'hall', x: -1, z: 4, axis: 'x', w: 9, arch: true },
  { id: 'principal', x: 19, z: 4, axis: 'x', w: 2.4 },
  { id: 'detention', x: 38, z: 4, axis: 'x', w: 2.4 },
  { id: 'front', x: -1, z: 18, axis: 'x', w: 5, double: true },
  { id: 'east', x: 50, z: 0, axis: 'z', w: 4.4, double: true },
]
const win = (x, z, axis = 'x', w = 3.6) => ({ x, z, axis, w })
export const WINDOWS = [
  ...[-40, -33, -26, -18, -11, -4, 4, 11, 18, 26, 32, 40, 46].map((x) => win(x, -22)),
  ...[-28, -16, 14, 24, 33, 44].map((x) => win(x, 18)), win(-9, 18, 'x', 2.6), win(7, 18, 'x', 2.6),
  win(-44, 0, 'z', 3), win(50, -13, 'z'), win(50, 11, 'z'),
]
export const WALL_LINES = [
  { axis: 'x', at: -22, from: -44, to: 50 }, { axis: 'x', at: -4, from: -44, to: 50 },
  { axis: 'x', at: 4, from: -44, to: 50 }, { axis: 'x', at: 18, from: -44, to: 50 },
  { axis: 'z', at: -44, from: -22, to: 18 }, { axis: 'z', at: 50, from: -22, to: 18 },
  { axis: 'z', at: -22, from: -22, to: -4 }, { axis: 'z', at: 0, from: -22, to: -4 }, { axis: 'z', at: 22, from: -22, to: -4 },
  { axis: 'z', at: -32, from: 4, to: 18 }, { axis: 'z', at: -12, from: 4, to: 18 },
  { axis: 'z', at: 10, from: 4, to: 18 }, { axis: 'z', at: 28, from: 4, to: 18 },
]
// Outdoor fences (block walking, not sight).
export const FENCES = [
  { axis: 'x', at: -34, from: 50, to: 112 }, { axis: 'z', at: 112, from: -34, to: 34 }, { axis: 'x', at: 34, from: 50, to: 112 },
  { axis: 'z', at: 50, from: -34, to: -22 }, { axis: 'z', at: 50, from: 18, to: 22 }, { axis: 'z', at: 50, from: 30, to: 62 },
  { axis: 'x', at: 62, from: -50, to: 50 }, { axis: 'z', at: -50, from: 18, to: 62 }, { axis: 'x', at: 18, from: -50, to: -44 },
]

// --- Props: { id, type, room, x, z, yaw, half: [hx, hz], h } (half before rotation, 0 = walk through).
const SIZE = {
  desk: [0.85, 0.55, 0.95], bench: [0.85, 0.55, 0.95], teacherDesk: [1.5, 0.7, 1], shelf: [1.3, 0.35, 2.8], cabinet: [0.8, 0.45, 2.2],
  plant: [0.35, 0.35, 1.5], cart: [0.7, 0.45, 1.3], phoneTable: [0.6, 0.45, 1], volcano: [0.8, 0.6, 1.6], circuit: [0.8, 0.5, 1.2], magnet: [0.8, 0.5, 1.2],
  microscope: [0.8, 0.5, 1.3], chem: [1.4, 0.5, 1.3], easel: [0.5, 0.4, 1.7], piano: [1, 0.5, 1.4], drums: [0.9, 0.7, 1.2], xylophone: [0.8, 0.4, 1], guitar: [0.4, 0.3, 1.3],
  counter: [9, 0.5, 1.1], stove: [0.8, 0.5, 1.2], fridge: [0.6, 0.5, 2.3], table: [2, 0.55, 0.95], lockers: [1.6, 0.35, 2.3], hideLocker: [0.5, 0.35, 2.3],
  notice: [0, 0, 0], bin: [0.3, 0.3, 0.9], seat: [1.1, 0.35, 0.5], cubicle: [0.8, 0.8, 2.3], sink: [0.5, 0.35, 1], sofa: [1.4, 0.55, 0.9], coffee: [0.6, 0.4, 1.4],
  papers: [1.1, 0.6, 1], upgrades: [0, 0, 0], cookies: [0.5, 0.4, 1.2], bossDesk: [1.6, 0.8, 1], trophies: [1.5, 0.4, 2.5], mic: [0.4, 0.4, 1.4],
  goal: [0.5, 2, 2], hoop: [0.25, 0.25, 4], swing: [1.9, 0.3, 0], slide: [0.6, 2.2, 0], sandpit: [0, 0, 0], tree: [0.45, 0.45, 4], raceStart: [0, 0, 0], jumpStart: [0, 0, 0],
  bus: [4.6, 1.3, 3], busStop: [1.6, 0.3, 2.4], car: [1.1, 2.1, 1.4], wash: [0, 0, 0], bikeRack: [1.6, 0.3, 0.8], kart: [0, 0, 0], bay: [0, 0, 0], reception: [2, 0.6, 1.1], bell: [0, 0, 0], seesaw: [1.7, 0.2, 0], flag: [0.15, 0.15, 6],
}
const props = []
const counts = {}
function put(type, room, x, z, yaw = S, extra = {}) {
  const k = `${room}.${type}`
  const n = (counts[k] = (counts[k] ?? -1) + 1)
  const s = SIZE[type]
  const p = { id: `${k}${n}`, type, room, x, z, yaw, half: [s[0], s[1]], h: s[2], ...extra }
  props.push(p)
  return p
}

// --- Classrooms: board on the west wall, nine desks facing it ------------------------
export const SEATS = {} // room -> [{ x, z, yaw, ax, az }]: where a student sits, and the aisle spot beside it
export const TEACHER_SPOT = {}
export const PATROL = {}
export const PHONE = {}
function classroom(room, x0) {
  const cz = -13
  const lab = room === 'c2'
  SEATS[room] = []
  for (const dx of [10, 14, 18]) {
    for (const dz of [-5, 0, 5]) {
      const i = SEATS[room].length
      put(lab ? 'bench' : 'desk', room, x0 + dx, cz + dz, W, { seat: i })
      SEATS[room].push({ x: x0 + dx + 1.0, z: cz + dz, yaw: W, ax: x0 + dx + 1.1, az: cz + dz + 1.7 })
    }
  }
  put('teacherDesk', room, x0 + 3.6, cz - 5.4, E)
  TEACHER_SPOT[room] = { x: x0 + 5.6, z: cz, yaw: E }
  PATROL[room] = [6, 8, 12, 16, 20.2].flatMap((dx) => [-2.5, 2.5].map((dz) => ({ x: x0 + dx, z: cz + dz })))
  PATROL[room].push({ x: x0 + 6, z: cz }, { x: x0 + 20.4, z: cz })
  put('shelf', room, x0 + 21.4, cz + 1.4, W)
  put('shelf', room, x0 + 21.4, cz - 1.4, W)
  put('plant', room, x0 + 21.3, cz + 4, S)
  put('plant', room, x0 + 1, cz - 8, S)
  const ph = put('phoneTable', room, x0 + 21.1, cz - 6.6, W)
  PHONE[room] = { x: ph.x - 1.2, z: ph.z, id: ph.id }
}
classroom('c1', -44)
put('cabinet', 'c1', -31, -4.8, N)
put('cabinet', 'c1', -33, -4.8, N)
put('cart', 'c1', -41.5, -5.4, N)
classroom('c2', -22)
put('chem', 'c2', -17, -21.1, S, { use: 'chem' })
put('volcano', 'c2', -12.2, -21, S, { use: 'volcano' })
put('circuit', 'c2', -9, -21.1, S, { use: 'circuit' })
put('magnet', 'c2', -12, -4.9, N, { use: 'magnet' })
put('microscope', 'c2', -9, -4.9, N, { use: 'microscope' })
classroom('c3', 0)
put('easel', 'c3', 7, -21, S, { use: 'paint' })
put('easel', 'c3', 9.2, -21, S, { use: 'paint' })
put('easel', 'c3', 13, -21, S, { use: 'paint' })
put('piano', 'c3', 6, -4.9, N, { use: 'piano' })
put('drums', 'c3', 9, -5.1, N, { use: 'drums' })
put('xylophone', 'c3', 12, -4.9, N, { use: 'xylophone' })
put('guitar', 'c3', 14.3, -4.8, N, { use: 'guitar' })

// --- Canteen ---------------------------------------------------------------------------
put('counter', 'canteen', 35, -16.6, S)
put('stove', 'canteen', 29, -21.1, S, { use: 'cook' })
put('stove', 'canteen', 33, -21.1, S, { use: 'cook' })
put('fridge', 'canteen', 36, -21.1, S)
put('stove', 'canteen', 39, -21.1, S, { use: 'cook' })
put('bin', 'canteen', 48.8, -5, N)
put('plant', 'canteen', 23, -5, S)
export const TABLE_SPOTS = []
for (const x of [27, 45]) for (const z of [-12, -8]) table(x, z)
table(33, -11); table(39, -11)
function table(x, z) {
  put('table', 'canteen', x, z, S)
  for (const dx of [-1.1, 1.1]) TABLE_SPOTS.push({ x: x + dx, z: z + 1.05, yaw: N, ax: x + dx, az: z + 1.6 }, { x: x + dx, z: z - 1.05, yaw: S, ax: x + dx, az: z - 1.6 })
}
export const SERVE = Array.from({ length: 5 }, (_, i) => ({ x: 29 + i * 3, z: -15.3, yaw: N }))
export const KITCHEN = { x: 35, z: -18.3, yaw: S }
put('notice', 'canteen', 30.5, -4.2, N, { use: 'menu' })

// --- Corridor -----------------------------------------------------------------------------
for (const x of [-42, -35, -16, -12, 6, 10, 26, 30, 42, 46]) put('lockers', 'corridor', x, -3.5, S)
for (const x of [-30, -8.5, 13.2, 47.5]) put('hideLocker', 'corridor', x, -3.5, S, { use: 'hide' })
put('notice', 'corridor', -19, -3.8, S, { use: 'notice' })
put('notice', 'corridor', 14.5, 3.8, N, { use: 'notice' })
for (const x of [-28, -16, 24, 32, 44]) put('seat', 'corridor', x, 3.5, N)
put('bell', 'corridor', 7.5, 3.8, N, { use: 'bell' })
put('bin', 'corridor', -42.8, 3.4, N)
put('plant', 'corridor', -43.2, -1.8, E)

// --- South rooms ------------------------------------------------------------------------------
for (const x of [-42.8, -40.6, -38.4, -36.2]) put('cubicle', 'toilets', x, 17, N, { use: 'hide' })
for (const z of [7, 9, 11]) put('sink', 'toilets', -32.5, z, W, { use: 'wash' })
put('coffee', 'staff', -30.5, 4.7, S, { use: 'coffee' })
put('cookies', 'staff', -28, 4.7, S, { use: 'cookies' })
put('papers', 'staff', -26, 12, S, { use: 'papers' })
put('sofa', 'staff', -17, 16.8, N)
put('sofa', 'staff', -13, 12.5, W)
put('upgrades', 'staff', -31.7, 11, E, { use: 'upgrades' })
put('shelf', 'staff', -14, 4.6, S)
put('plant', 'staff', -12.8, 17, W)
put('reception', 'hall', 7, 10, W)
put('notice', 'hall', -11.7, 8, E, { use: 'quests' })
put('trophies', 'hall', -11.4, 13, E, { use: 'trophies' })
put('plant', 'hall', -5, 17, N)
put('plant', 'hall', 3.2, 17, N)
put('seat', 'hall', 8.8, 5.2, S)
put('bossDesk', 'principal', 15, 13, N)
put('mic', 'principal', 18.2, 13.4, S, { use: 'announce' })
put('trophies', 'principal', 27.4, 11, W, { use: 'trophies' })
put('shelf', 'principal', 12, 4.6, S)
put('plant', 'principal', 27.2, 17, W)
put('plant', 'principal', 11, 17, E)
put('sofa', 'principal', 24.5, 4.9, S)
export const DETENTION_SEATS = []
for (const x of [34, 40]) for (const z of [9, 13]) {
  put('desk', 'detention', x, z, W, { seat: DETENTION_SEATS.length })
  DETENTION_SEATS.push({ x: x + 1, z, yaw: W, ax: x + 1.1, az: z + 1.7 })
}
put('teacherDesk', 'detention', 30.6, 13, E)
put('shelf', 'detention', 49.4, 8, W)
put('plant', 'detention', 49, 17, W)
export const DETENTION_EXIT = { x: 38, z: 0 }
export const PRINCIPAL_HOME = { x: 15, z: 14.6, yaw: N }

// --- Playground ----------------------------------------------------------------------------------
export const PITCH = { x0: 58, x1: 88, z0: -26, z1: -6, goal: 2, r: 0.35 }
put('goal', 'playground', PITCH.x0 - 0.5, -16, E)
put('goal', 'playground', PITCH.x1 + 0.5, -16, W)
put('hoop', 'playground', 104, -30, S, { use: 'hoops', ax: 104, az: -23.5 })
put('hoop', 'playground', 96, -30, S, { use: 'hoops', ax: 96, az: -23.5 })
put('raceStart', 'playground', 55, 2, E, { use: 'race' })
put('jumpStart', 'playground', 92, 26, E, { use: 'longjump' })
put('sandpit', 'playground', 102, 26, E)
put('swing', 'playground', 60, 14, S, { use: 'swing' })
put('swing', 'playground', 66, 14, S, { use: 'swing' })
put('slide', 'playground', 75, 14, S, { use: 'slide', ax: 75, az: 10.8 })
put('seesaw', 'playground', 82, 14, S, { use: 'swing' })
for (const [x, z] of [[54, -30], [70, -31], [88, -31], [109, -14], [109, 2], [109, 14], [56, 31], [70, 31], [84, 31]]) put('tree', 'playground', x, z)
for (const [x, z] of [[60, 24], [72, 24]]) put('seat', 'playground', x, z, N)
put('bin', 'playground', 53, 6, E)
// PE laps: checkpoints round the pitch.
export const TRACK = [{ x: 56, z: 0 }, { x: 74, z: -1 }, { x: 92, z: -2 }, { x: 92.5, z: -16 }, { x: 91, z: -29 }, { x: 73, z: -29 }, { x: 54.5, z: -27 }, { x: 54.5, z: -14 }]

// --- Vehicle park --------------------------------------------------------------------------------
export const BUS = { x: -14, z: 55, yaw: S }
put('busStop', 'yard', -1, 50.6, S)
put('bikeRack', 'yard', 13, 21, S, { use: 'bike' })
put('kart', 'yard', 26, 46, W, { use: 'kart' })
put('kart', 'yard', 26, 50, W, { use: 'kart' })
put('wash', 'yard', 40, 30, S, { use: 'wash_car' })
for (const x of [-44, -39, -34]) put('car', 'yard', x, 24, S)
put('bay', 'yard', -29, 24, S, { use: 'park' })
put('car', 'yard', -24, 24, S)
put('flag', 'yard', 6, 24)
for (const [x, z] of [[-47, 40], [-47, 52], [20, 32], [46, 44], [46, 56], [-18, 22], [30, 21]]) put('tree', 'yard', x, z)
put('seat', 'yard', -10, 21, S)
put('seat', 'yard', 9, 27, N)
export const CAR_START = { x: -29, z: 42, yaw: N } // where the parking game begins
export const BUS_DOOR = { x: -1, z: 48.8 }
export const ASSEMBLY = { x: 8, z: 38 }

export const PROPS = props
export const USABLES = props.filter((p) => p.use).map((p) => {
  const d = Math.max(p.half[1] + 0.85, 1.1)
  return { ...p, ax: p.ax ?? p.x + Math.sin(p.yaw) * d, az: p.az ?? p.z + Math.cos(p.yaw) * d }
})
export const usableById = Object.fromEntries(USABLES.map((u) => [u.id, u]))

export const SPAWNS = Array.from({ length: 16 }, (_, i) => ({ x: -6.5 + (i % 4) * 3.4, z: 6.2 + Math.floor(i / 4) * 2.4, yaw: N }))
export const LITTER = {
  c1: [[-36, -17.5], [-30, -10.5], [-26, -15.5], [-37, -8.5]], c2: [[-14, -17.5], [-8, -10.5], [-4, -15.5], [-15, -8.5]], c3: [[8, -17.5], [14, -10.5], [18, -15.5], [7, -8.5]],
  corridor: [[-38, 1.5], [-24, -1.5], [-12, 1.6], [4, -1.4], [22, 1], [40, -1]], playground: [[60, 4], [72, 8], [86, 6], [98, -8], [66, 20]],
}

export function roomAt(x, z) {
  for (const id in ROOMS) {
    const r = ROOMS[id]
    if (x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1) return id
  }
  return 'grounds'
}

// Wall pieces with the door gaps cut out: { x0, z0, x1, z1 } centre lines.
function cut(lines, gaps) {
  const out = []
  for (const l of lines) {
    const holes = gaps.filter((d) => d.axis === l.axis && Math.abs((l.axis === 'x' ? d.z : d.x) - l.at) < 0.01)
      .map((d) => { const c = l.axis === 'x' ? d.x : d.z; return [c - d.w / 2, c + d.w / 2] })
      .filter(([a, b]) => b > l.from && a < l.to).sort((a, b) => a[0] - b[0])
    let at = l.from
    for (const [a, b] of [...holes, [l.to, l.to]]) {
      if (a - at > 0.05) out.push(l.axis === 'x' ? { x0: at, z0: l.at, x1: a, z1: l.at } : { x0: l.at, z0: at, x1: l.at, z1: a })
      at = b
    }
  }
  return out
}
export const WALLS = cut(WALL_LINES, DOORS)
export const FENCE_PIECES = cut(FENCES, [])

// Axis-aligned solids { x0, z0, x1, z1, h } for navigation, movement checks and colliders.
export function propBox(p) {
  const swap = Math.abs(Math.sin(p.yaw)) > 0.7
  const hx = swap ? p.half[1] : p.half[0]
  const hz = swap ? p.half[0] : p.half[1]
  return { x0: p.x - hx, z0: p.z - hz, x1: p.x + hx, z1: p.z + hz, h: p.h }
}
const T = 0.16
const wallBox = (w, h) => ({ x0: w.x0 - T, z0: w.z0 - T, x1: w.x1 + T, z1: w.z1 + T, h })
export const SOLIDS = [
  ...WALLS.map((w) => wallBox(w, WALL_H)),
  ...FENCE_PIECES.map((w) => wallBox(w, 1.4)),
  ...props.filter((p) => p.h > 0 && p.half[0] > 0).map(propBox),
]
const SIGHT = SOLIDS.filter((s) => s.h > 2)

// True when nothing tall stands between two points (2D slab test).
export function clearSight(ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az
  for (const s of SIGHT) {
    let t0 = 0, t1 = 1
    if (Math.abs(dx) < 1e-6) { if (ax < s.x0 || ax > s.x1) continue } else {
      const a = (s.x0 - ax) / dx, b = (s.x1 - ax) / dx
      t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b))
    }
    if (Math.abs(dz) < 1e-6) { if (az < s.z0 || az > s.z1) continue } else {
      const a = (s.z0 - az) / dz, b = (s.z1 - az) / dz
      t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b))
    }
    if (t0 <= t1) return false
  }
  return true
}
