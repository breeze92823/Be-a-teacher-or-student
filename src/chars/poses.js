// What characters do with their bodies: act name -> pose. Written over the idle/walk pose from
// avatar/animator.js. Radians in character space: arm -X = forward/up, +Z = the left arm outward.
const d = (v) => (v * Math.PI) / 180
const s = Math.sin
const sitLegs = (p) => { p.set('LegL1', d(-88), 0, d(3)); p.set('LegR1', d(-88), 0, d(-3)); p.set('LegL2', d(86)); p.set('LegR2', d(86)) }
const desk = (p, t) => { p.set('ArmL1', d(-42), d(-16), d(6)); p.set('ArmL2', d(-46)); p.set('ArmR1', d(-42), d(16), d(-6)); p.set('ArmR2', d(-46)); p.set('Spine1', d(5 + s(t * 1.6) * 0.8)) }

// Each entry: fn(pose, t, seated). `upper` = leaves the walking legs alone.
export const POSES = {
  sit: (p, t) => { desk(p, t); p.set('Neck1', d(s(t * 0.7) * 5), d(s(t * 0.43) * 16)) },
  write: (p, t) => { desk(p, t); p.set('ArmR1', d(-46), d(16 + s(t * 9) * 4), d(-6)); p.set('ArmR2', d(-50 + s(t * 11) * 5)); p.set('Spine1', d(12)); p.set('Neck1', d(20 + s(t * 0.8) * 3)) },
  paint: (p, t) => { desk(p, t); p.set('ArmR1', d(-62 + s(t * 3) * 10), d(10 + s(t * 2.3) * 14)); p.set('ArmR2', d(-34)); p.set('Neck1', d(12), d(s(t * 2.3) * 6)) },
  play: (p, t) => { p.set('ArmL1', d(-48 + s(t * 11) * 9), d(-12)); p.set('ArmR1', d(-48 - s(t * 11) * 9), d(12)); p.set('ArmL2', d(-46)); p.set('ArmR2', d(-46)); p.set('Neck1', d(s(t * 5.5) * 9)); p.set('Spine1', d(4), d(s(t * 5.5) * 4)) },
  mix: (p, t) => { p.set('ArmL1', d(-46), d(-18)); p.set('ArmL2', d(-48)); p.set('ArmR1', d(-68 + s(t * 4) * 8), d(14)); p.set('ArmR2', d(-40), 0, d(s(t * 4) * 16)); p.set('Neck1', d(14)) },
  work: (p, t) => { p.set('ArmL1', d(-50 + s(t * 6) * 6), d(-10)); p.set('ArmL2', d(-42)); p.set('ArmR1', d(-50 - s(t * 6) * 6), d(10)); p.set('ArmR2', d(-42)); p.set('Spine1', d(9)); p.set('Neck1', d(12)) },
  sleep: (p, t) => { p.set('ArmL1', d(-70), d(-26)); p.set('ArmL2', d(-58), d(-20)); p.set('ArmR1', d(-70), d(26)); p.set('ArmR2', d(-58), d(20)); p.set('Spine1', d(26 + s(t * 1.5) * 1.6)); p.set('Neck1', d(36), 0, d(14)) },
  hand: (p, t) => { desk(p, t); p.set('ArmR1', d(-172 + s(t * 7) * 7), 0, d(-6)); p.set('ArmR2', d(-6)); p.set('Neck1', d(-10)); p.set('Spine1', d(-3)) },
  eat: (p, t) => { const k = Math.abs(s(t * 5)); p.set('ArmL1', d(-62), d(-34)); p.set('ArmL2', d(-78 - k * 8)); p.set('ArmR1', d(-62), d(34)); p.set('ArmR2', d(-78 - k * 8)); p.set('Neck1', d(8 + k * 9)); p.set('Spine1', d(7)) },
  carry: (p) => { p.set('ArmL1', d(-44), d(-10)); p.set('ArmL2', d(-44)); p.set('ArmR1', d(-44), d(10)); p.set('ArmR2', d(-44)) },
  note: (p, t) => { desk(p, t); p.set('ArmR1', d(-78), d(-34)); p.set('ArmR2', d(-12)); p.set('Neck1', 0, d(-34)); p.set('Spine1', d(6), d(-14)) },
  peek: (p, t) => { desk(p, t); p.set('Spine1', d(14), 0, d(-14)); p.set('Neck1', d(-4), d(42 + s(t * 3) * 6), d(-10)) },
  aim: (p) => { p.set('ArmR1', d(-196), 0, d(-18)); p.set('ArmR2', d(-62)); p.set('ArmL1', d(-76), d(-8)); p.set('ArmL2', d(-10)); p.set('Spine1', d(-7), d(14)) },
  throw: (p, t) => { const k = Math.min(1, t * 5); p.set('ArmR1', d(-196 + k * 150), 0, d(-14 + k * 10)); p.set('ArmR2', d(-50 + k * 40)); p.set('Spine1', d(-6 + k * 22), d(16 - k * 34)); p.set('ArmL1', d(-60 + k * 50)) },
  whistle: (p, t) => { p.set('ArmR1', d(-72), d(38)); p.set('ArmR2', d(-92)); p.set('Neck1', d(-9 + s(t * 40) * 1.5)); p.set('Spine1', d(-7)); p.set('ArmL1', d(-20), 0, d(22)) },
  honk: (p, t) => { p.set('ArmL1', d(-72), d(-20)); p.set('ArmR1', d(-72), d(20)); p.set('ArmL2', d(-62)); p.set('ArmR2', d(-62)); p.set('Neck1', d(-14)); p.set('Spine1', d(-12 + s(t * 30) * 2)) },
  splat: (p, t) => { const k = Math.min(1, t * 5); p.set('ArmR1', d(-150 + k * 100), d(-20 + k * 30)); p.set('Spine1', 0, d(20 - k * 40)) },
  laugh: (p, t) => { const k = s(t * 15) * 4; p.set('ArmL1', d(-40), d(-30)); p.set('ArmL2', d(-70)); p.set('ArmR1', d(-40), d(30)); p.set('ArmR2', d(-70)); p.set('Spine1', d(-7 + k)); p.set('Neck1', d(-18 + k)) },
  scared: (p, t) => { p.set('ArmL1', d(-168 + s(t * 26) * 5), 0, d(24)); p.set('ArmR1', d(-168 - s(t * 26) * 5), 0, d(-24)); p.set('ArmL2', d(-38)); p.set('ArmR2', d(-38)); p.set('Neck1', d(6), d(s(t * 24) * 4)); p.set('Spine1', d(-7)) },
  sneak: (p, t) => { p.set('Spine1', d(28)); p.set('Neck1', d(-18), d(s(t * 5) * 34)); p.set('ArmL1', d(-58), d(-10)); p.set('ArmL2', d(-78)); p.set('ArmR1', d(-58), d(10)); p.set('ArmR2', d(-78)) },
  hide: (p) => { p.set('Spine1', d(30)); p.set('Neck1', d(10)); p.set('ArmL1', d(-60), d(-20)); p.set('ArmR1', d(-60), d(20)); p.set('ArmL2', d(-90)); p.set('ArmR2', d(-90)) },
  dance: (p, t) => { const k = s(t * 7); p.set('ArmL1', d(-110 + k * 45), 0, d(28)); p.set('ArmR1', d(-110 - k * 45), 0, d(-28)); p.set('ArmL2', d(-40)); p.set('ArmR2', d(-40)); p.set('Spine1', 0, d(k * 14), d(k * 7)); p.set('LegL1', d(Math.max(0, k) * -26)); p.set('LegR1', d(Math.max(0, -k) * -26)); p.set('LegL2', d(Math.max(0, k) * 40)); p.set('LegR2', d(Math.max(0, -k) * 40)); p.bobY = Math.abs(k) * 0.07 },
  wave: (p, t) => { p.set('ArmR1', d(-165), 0, d(-14 + s(t * 9) * 18)); p.set('ArmR2', d(-18)); p.set('Neck1', 0, 0, d(s(t * 4.5) * 5)) },
  point: (p) => { p.set('ArmR1', d(-90)); p.set('ArmR2', d(-3)); p.set('ArmL1', d(-14), d(-20), d(18)); p.set('ArmL2', d(-88)); p.set('Spine1', d(8), d(-12)); p.set('Neck1', d(4)) },
  inspect: (p, t) => { p.set('Spine1', d(27)); p.set('Neck1', d(6), d(s(t * 2.4) * 14)); p.set('ArmL1', d(-34), d(-18)); p.set('ArmL2', d(-80)); p.set('ArmR1', d(-62)); p.set('ArmR2', d(-24)) },
  phone: (p, t) => { p.set('ArmR1', d(-70), d(-12), d(-26)); p.set('ArmR2', d(-118)); p.set('Neck1', d(4), 0, d(-12 + s(t * 4) * 3)); p.set('ArmL1', d(-20), 0, d(8)); p.set('ArmL2', d(-60 + s(t * 5) * 10)) },
  board: (p, t) => { p.set('ArmL1', d(-34), d(-14)); p.set('ArmL2', d(-76)); p.set('ArmR1', d(-26), d(10)); p.set('ArmR2', d(-64 + s(t * 2) * 3)); p.set('Neck1', d(5), d(s(t * 0.6) * 12)) },
  swing: (p, t) => { const k = s(t * 2.4); sitLegs(p); p.set('LegL2', d(40 + k * 40)); p.set('LegR2', d(40 + k * 40)); p.set('ArmL1', d(-120), 0, d(4)); p.set('ArmR1', d(-120), 0, d(-4)); p.set('ArmL2', d(-60)); p.set('ArmR2', d(-60)); p.set('Spine1', d(k * 16)) },
  slide: (p) => { p.set('LegL1', d(-74)); p.set('LegR1', d(-74)); p.set('ArmL1', d(-170), 0, d(20)); p.set('ArmR1', d(-170), 0, d(-20)); p.set('Spine1', d(-20)) },
  drive: (p, t) => { sitLegs(p); p.set('ArmL1', d(-66), d(-8)); p.set('ArmR1', d(-66), d(8)); p.set('ArmL2', d(-18)); p.set('ArmR2', d(-18)); p.set('Neck1', 0, d(s(t) * 4)) },
  cycle: (p, t) => { const k = t * 9; p.set('LegL1', d(-58 + s(k) * 30)); p.set('LegR1', d(-58 - s(k) * 30)); p.set('LegL2', d(62 - s(k + 1) * 28)); p.set('LegR2', d(62 + s(k + 1) * 28)); p.set('ArmL1', d(-58)); p.set('ArmR1', d(-58)); p.set('ArmL2', d(-12)); p.set('ArmR2', d(-12)); p.set('Spine1', d(16)) },
  cheer: (p, t) => { const k = Math.abs(s(t * 6)); p.set('ArmL1', d(-160 - k * 14), 0, d(16)); p.set('ArmR1', d(-160 - k * 14), 0, d(-16)); p.bobY = k * 0.2 },
  sad: (p) => { p.set('Spine1', d(14)); p.set('Neck1', d(32)); p.set('ArmL1', d(-6)); p.set('ArmR1', d(-6)) },
}
export const SEATED = new Set(['sit', 'write', 'paint', 'play', 'mix', 'sleep', 'hand', 'eat', 'note', 'peek', 'aim', 'throw', 'whistle', 'honk', 'splat', 'laugh', 'scared', 'sneak'])
export const FACE = { sleep: 'sleepy', scared: 'scared', eat: 'chew', laugh: 'laugh', dance: 'laugh', note: 'smirk', peek: 'smirk', aim: 'smirk', throw: 'smirk', whistle: 'wow', honk: 'wow', splat: 'smirk', point: 'angry', inspect: 'wow', hide: 'scared', sneak: 'smirk', cheer: 'laugh', swing: 'laugh', slide: 'laugh', sad: 'sleepy' }
export { sitLegs }

// Applies `act` (e.g. "eat:pizza") to a pose buffer that already holds idle or walking.
export function applyAct(pose, act, t, seated) {
  const k = act.split(':')[0]
  const fn = POSES[k]
  if (seated) { sitLegs(pose); pose.bobY = 0 }
  if (!fn) return false
  fn(pose, t)
  if (seated) sitLegs(pose)
  return true
}
