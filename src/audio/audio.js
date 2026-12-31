// One AudioContext, one manager. Sounds are synthesised (no files): music, effects, ambience and
// UI have their own volume; a limiter keeps a noisy classroom from distorting.
import { TRACKS } from './music.js'

let ctx = null, master = null, meter = null
const bus = {}
const vol = { master: 0.8, music: 0.8 }
let muted = false, hidden = false
let voices = 0
const MAX_VOICES = 22
const lastPlayed = new Map()
let noiseBuf = null
const listener = { x: 0, z: 0, yaw: 0 }

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    try { ctx = new AC({ latencyHint: 'interactive' }) } catch { return }
    const limit = ctx.createDynamicsCompressor()
    Object.assign(limit.threshold, { value: -12 }); limit.knee.value = 10; limit.ratio.value = 14; limit.attack.value = 0.002; limit.release.value = 0.16
    master = ctx.createGain()
    // The compressor tames peaks; the soft clip after it makes sure nothing ever passes full scale.
    const clip = ctx.createWaveShaper(), curve = new Float32Array(1025)
    for (let i = 0; i < 1025; i++) curve[i] = Math.tanh((i / 512 - 1) * 1.1) * 0.95
    clip.curve = curve
    meter = ctx.createAnalyser()
    meter.fftSize = 2048
    master.connect(limit).connect(clip).connect(meter).connect(ctx.destination)
    for (const [k, v] of Object.entries({ music: 0.3, fx: 0.62, ambience: 0.24, ui: 0.5 })) { bus[k] = ctx.createGain(); bus[k].gain.value = v; bus[k].base = v; bus[k].connect(master) }
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    apply()
    if (wanted) music(wanted)
  }
  if (ctx.state === 'suspended' && !hidden) ctx.resume().catch(() => {})
}
for (const e of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(e, unlock, { capture: true, passive: true })
document.addEventListener('visibilitychange', () => { hidden = document.hidden; if (!ctx) return; hidden ? ctx.suspend().catch(() => {}) : ctx.resume().catch(() => {}) })

const ramp = (p, v, t = 0.08) => { p.cancelScheduledValues(ctx.currentTime); p.setTargetAtTime(v, ctx.currentTime, t) }
function apply() { if (!ctx) return; ramp(master.gain, muted ? 0 : vol.master); ramp(bus.music.gain, bus.music.base * vol.music) }
export function setVolume(key, v) { vol[key] = Math.min(1, Math.max(0, v)); apply() }
export function setMuted(on) { muted = on; apply() }
export function hear(x, z, yaw) { listener.x = x; listener.z = z; listener.yaw = yaw }
const wave = new Float32Array(2048)
// Loudest sample just now (1 = full scale), for the stress test.
export function peak() { if (!meter) return 0; meter.getFloatTimeDomainData(wave); let m = 0; for (const v of wave) m = Math.max(m, Math.abs(v)); return m }
export const soundNames = () => Object.keys(FX)
export const audioStats = () => ({ state: ctx?.state ?? 'none', voices, track: current?.name ?? '' })

// --- Voices -----------------------------------------------------------------------------------
function chain(out, gain, pan) {
  const g = ctx.createGain()
  g.gain.value = gain
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(out) } else g.connect(out)
  return g
}
function tone(o, out, t0, v) {
  const osc = ctx.createOscillator(), g = ctx.createGain(), at = t0 + (o.at || 0), dur = o.d
  osc.type = o.w || 'sine'
  osc.frequency.setValueAtTime(o.f, at)
  if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), at + dur)
  if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vib; lg.gain.value = o.f * 0.05; l.connect(lg).connect(osc.frequency); l.start(at); l.stop(at + dur + 0.05) }
  g.gain.setValueAtTime(0.0001, at)
  g.gain.linearRampToValueAtTime(v * (o.v ?? 0.5), at + (o.a ?? 0.006))
  g.gain.exponentialRampToValueAtTime(0.0008, at + dur)
  osc.connect(g).connect(out)
  osc.start(at)
  osc.stop(at + dur + 0.03)
  return osc
}
function noise(o, out, t0, v) {
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), at = t0 + (o.at || 0)
  src.buffer = noiseBuf
  src.loop = true
  f.type = o.type || 'bandpass'
  f.Q.value = o.q ?? 1
  f.frequency.setValueAtTime(o.f, at)
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, at + o.d)
  g.gain.setValueAtTime(0.0001, at)
  g.gain.linearRampToValueAtTime(v * (o.v ?? 0.5), at + (o.a ?? 0.004))
  g.gain.exponentialRampToValueAtTime(0.0008, at + o.d)
  src.connect(f).connect(g).connect(out)
  src.start(at, Math.random() * 0.5)
  src.stop(at + o.d + 0.03)
  return src
}
const T = (f, d, v, w, x = {}) => ({ f, d, v, w, ...x }), Z = (f, d, v, x = {}) => ({ n: 1, f, d, v, ...x })
const arp = (l, step, d, v, w) => l.map((f, i) => T(f, d, v, w, { at: i * step }))
// name: { s: layers, gap: s before it may repeat, bus }
const FX = {
  tap: { s: [T(620, 0.06, 0.35, 'triangle', { to: 900 })], bus: 'ui' }, open: { s: arp([440, 660], 0.05, 0.12, 0.3, 'triangle'), bus: 'ui' }, close: { s: arp([520, 350], 0.05, 0.1, 0.28, 'triangle'), bus: 'ui' }, no: { s: [T(200, 0.16, 0.4, 'square', { to: 130, v: 0.18 })], bus: 'ui' },
  right: { s: arp([660, 880, 1320], 0.06, 0.18, 0.32, 'triangle'), bus: 'ui' }, wrong: { s: arp([300, 220], 0.12, 0.2, 0.25, 'sawtooth'), bus: 'ui' }, cash: { s: [T(1200, 0.08, 0.28, 'square', { v: 0.12 }), T(1700, 0.2, 0.3, 'triangle', { at: 0.06 })], bus: 'ui', gap: 0.12 }, level: { s: arp([523, 659, 784, 1047, 1319], 0.08, 0.32, 0.32, 'triangle'), bus: 'ui' }, news: { s: arp([784, 988, 1175], 0.07, 0.24, 0.28, 'triangle'), bus: 'ui' }, tick: { s: [T(1000, 0.03, 0.25, 'square', { v: 0.1 })], bus: 'ui' }, spin: { s: [T(700, 0.04, 0.3, 'triangle')], bus: 'ui' }, task: { s: arp([587, 784], 0.07, 0.14, 0.26, 'triangle'), bus: 'ui' },
  step: { s: [Z(320, 0.06, 0.16, { q: 0.8 })], gap: 0.12 }, jump: { s: [T(240, 0.16, 0.25, 'sine', { to: 480 })] }, land: { s: [Z(180, 0.1, 0.4, { type: 'lowpass' })] }, door: { s: [T(180, 0.28, 0.14, 'sawtooth', { to: 260, v: 0.05 }), Z(500, 0.1, 0.2, { at: 0.02 })], gap: 0.3 }, drawer: { s: [Z(700, 0.18, 0.3, { to: 300 }), T(130, 0.08, 0.4, 'sine', { at: 0.16 })] }, chair: { s: [Z(900, 0.16, 0.22, { to: 500, q: 3 })], gap: 0.2 },
  munch: { s: [Z(1500, 0.07, 0.35, { q: 0.7 }), Z(1100, 0.07, 0.3, { at: 0.13 })], gap: 0.2 }, slurp: { s: [Z(700, 0.28, 0.24, { to: 2100, q: 5 })], gap: 0.3 }, gulp: { s: arp([260, 190], 0.09, 0.12, 0.4, 'sine') }, note: { s: [Z(3200, 0.14, 0.18, { to: 1800 }), T(988, 0.12, 0.12, 'sine', { at: 0.1 })] }, throw: { s: [Z(900, 0.2, 0.3, { to: 2600, q: 1.5 })] }, hit: { s: [Z(500, 0.1, 0.5, { to: 200 }), T(170, 0.12, 0.45, 'sine', { to: 70 })] }, splat: { s: [Z(420, 0.24, 0.6, { to: 120, type: 'lowpass' })] },
  whistle: { s: [T(2350, 0.5, 0.26, 'square', { vib: 38, v: 0.1 }), T(2380, 0.5, 0.2, 'sine', { vib: 38 })], gap: 0.4 }, ring: { s: [0, 0.4].flatMap((at) => [T(880, 0.3, 0.2, 'triangle', { at, vib: 22 }), T(1110, 0.3, 0.16, 'triangle', { at, vib: 22 })]), gap: 0.9 }, bell: { s: [T(1046, 1.4, 0.35, 'sine'), T(2093, 0.9, 0.18, 'sine'), T(3130, 0.5, 0.1, 'sine')], gap: 0.5 }, schoolbell: { s: Array.from({ length: 12 }, (_, i) => T(1250 + (i % 2) * 90, 0.12, 0.16, 'square', { at: i * 0.075, v: 0.07 })), gap: 2 },
  boom: { s: [Z(300, 0.6, 0.8, { to: 60, type: 'lowpass' }), T(120, 0.5, 0.6, 'sine', { to: 38 }), Z(3000, 0.2, 0.2, { at: 0.05 })], gap: 0.15 }, bubbles: { s: [0, 0.07, 0.13, 0.22, 0.28].map((at, i) => T(360 + i * 130, 0.09, 0.22, 'sine', { at, to: 700 + i * 160 })), gap: 0.2 }, honk: { s: [T(196, 0.32, 0.25, 'sawtooth', { v: 0.16 }), T(207, 0.32, 0.25, 'sawtooth', { v: 0.16 })], gap: 0.25 }, laugh: { s: [0, 0.13, 0.26, 0.39].map((at, i) => T(520 - i * 35, 0.09, 0.16, 'triangle', { at, to: 390 })), gap: 0.4 }, gasp: { s: [Z(1200, 0.26, 0.3, { to: 2600, q: 2 })], gap: 0.4 },
  caught: { s: [...arp([392, 370, 349, 330], 0.17, 0.26, 0.3, 'sawtooth').map((x) => ({ ...x, v: 0.16 })), T(98, 0.5, 0.5, 'sine', { at: 0 })] }, crack: { s: [Z(2600, 0.09, 0.5), T(1500, 0.2, 0.2, 'triangle', { to: 500, at: 0.03 })] }, free: { s: arp([523, 659, 784], 0.07, 0.2, 0.3, 'triangle') }, scoreT: { s: arp([523, 784, 1047], 0.08, 0.3, 0.3, 'triangle') }, scoreS: { s: arp([330, 415, 523, 659], 0.07, 0.22, 0.22, 'square').map((x) => ({ ...x, v: 0.12 })) }, tension: { s: [T(110, 0.35, 0.4, 'sine', { to: 100 })], gap: 0.4 }, kick: { s: [T(150, 0.12, 0.55, 'sine', { to: 60 }), Z(900, 0.05, 0.3)], gap: 0.08 }, goal: { s: [...arp([523, 659, 784, 1047], 0.09, 0.4, 0.3, 'triangle'), Z(1400, 1.1, 0.24, { at: 0.1, q: 0.5 })] }, star: { s: arp([880, 1175, 1568], 0.06, 0.26, 0.2, 'sine'), gap: 0.12 }, perk: { s: arp([440, 554, 659, 880], 0.05, 0.26, 0.24, 'sawtooth').map((x) => ({ ...x, v: 0.1 })) }, alarm: { s: [0, 0.5, 1].flatMap((at) => [T(700, 0.42, 0.24, 'square', { at, to: 1100, v: 0.1 })]), gap: 1.4 }, engine: { s: [T(72, 0.16, 0.24, 'sawtooth', { v: 0.12 })], gap: 0.1 }, busHorn: { s: [T(311, 0.45, 0.2, 'square', { v: 0.1 }), T(392, 0.45, 0.2, 'square', { v: 0.1 })], gap: 0.8 }, splash: { s: [Z(2200, 0.3, 0.3, { to: 700 })], gap: 0.1 }, page: { s: [Z(2600, 0.16, 0.2, { to: 1400 })] }, bird: { s: [0, 0.1, 0.24].map((at) => T(2700, 0.08, 0.08, 'sine', { at, to: 3400 })), bus: 'ambience', gap: 1 }, chatter: { s: [0, 0.11, 0.25, 0.4].map((at, i) => T(210 + ((i * 67) % 110), 0.1, 0.12, 'triangle', { at, to: 180 })), bus: 'ambience', gap: 0.6 },
}
// Plays a sound; `at` = {x, z} places it in the world (quieter and panned with distance).
export function sfx(name, { at = null, v = 1, rate = 1 } = {}) {
  const d = FX[name]
  if (!d || !ctx || ctx.state !== 'running' || muted) return
  const now = ctx.currentTime, gap = d.gap ?? 0.05
  if (now - (lastPlayed.get(name) ?? -9) < gap || voices + d.s.length > MAX_VOICES) return
  let gain = v, pan = 0
  if (at) {
    const dx = at.x - listener.x, dz = at.z - listener.z, dist = Math.hypot(dx, dz)
    if (dist > 32) return
    gain *= 1 / (1 + (dist / 6) ** 2 * 0.7)
    pan = dist > 1 ? Math.max(-0.7, Math.min(0.7, ((dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw)) / dist) * 0.7)) : 0
    if (gain < 0.03) return
  }
  lastPlayed.set(name, now)
  const out = chain(bus[d.bus || 'fx'], gain, pan)
  let left = d.s.length
  const wobble = rate * (0.97 + Math.random() * 0.06)
  for (const l of d.s) {
    voices++
    const o = { ...l, f: l.f * wobble, to: l.to && l.to * wobble }
    ;(l.n ? noise : tone)(o, out, now, 1).onended = () => { voices--; if (!--left) out.disconnect() }
  }
}
export const pluck = (f, v = 0.4, w = 'triangle') => { if (ctx?.state === 'running' && voices < MAX_VOICES) { voices++; tone({ f, d: 0.4, v, w }, bus.fx, ctx.currentTime, 1).onended = () => voices-- } }

// --- Music: one track at a time, crossfaded; notes scheduled just ahead of the clock ------------------
let current = null, wanted = ''
export function music(name) {
  wanted = name
  if (!ctx || current?.name === name) return
  if (current) { const old = current; ramp(old.g.gain, 0, 0.35); clearInterval(old.timer); setTimeout(() => old.g.disconnect(), 2200) }
  current = null
  const t = TRACKS[name]
  if (!t) return
  const g = ctx.createGain()
  g.gain.value = 0.0001
  g.connect(bus.music)
  ramp(g.gain, 1, 0.5)
  const me = (current = { name, g, step: 0, next: ctx.currentTime + 0.1, timer: 0 })
  const beat = 60 / t.bpm / 4
  const midi = (n) => 440 * 2 ** ((n - 69) / 12)
  me.timer = setInterval(() => {
    if (ctx.state !== 'running') return
    if (me.next < ctx.currentTime - 0.5) me.next = ctx.currentTime + 0.05 // the tab slept
    while (me.next < ctx.currentTime + 0.18) {
      for (const p of t.parts) {
        const n = p.notes[me.step % p.notes.length]
        if (n === null || n === undefined) continue
        const at = me.next - ctx.currentTime + (me.step % 2 ? beat * (t.swing || 0) : 0)
        if (p.drum) { if (n === 1) tone({ f: 130, to: 45, d: 0.14, v: p.v, at }, g, ctx.currentTime, 1); else noise({ f: n === 2 ? 1900 : 7200, d: n === 2 ? 0.11 : 0.035, v: p.v * (n === 2 ? 0.55 : 0.3), at, type: n === 2 ? 'bandpass' : 'highpass' }, g, ctx.currentTime, 1); continue }
        for (const k of Array.isArray(n) ? n : [n]) tone({ f: midi(k), d: p.d, v: p.v, w: p.w, a: p.a, at }, g, ctx.currentTime, 1)
      }
      me.step++
      me.next += beat
    }
  }, 60)
}
let nextAmb = 0
export function ambience(now, outdoors, busy) { // called each frame, cheap
  if (now < nextAmb || !ctx) return
  nextAmb = now + 1200 + Math.random() * 3200
  if (outdoors) sfx('bird', { v: 0.7 })
  else if (busy) sfx('chatter', { v: 0.7, rate: 0.9 + Math.random() * 0.5 })
}
