// Canvas textures for the school: floors, the drawings board, the blackboards, soft contact shadows.
import { CanvasTexture, SRGBColorSpace } from 'three'
import { mulberry32, toTexture } from '../textures.js'

export function canvas(w, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16)
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)))
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`
}
export const floorTexture = (c, metres) => toTexture(c, { repeat: 1 / metres, srgb: true, anisotropy: 8 })

// Herringbone parquet: tileable, planks 1 : 4.
export function herringbone(colors, size = 512) {
  const [c, g] = canvas(size)
  const rand = mulberry32(12)
  const w = size / 8, l = w * 4
  g.fillStyle = shade(colors[0], 0.6)
  g.fillRect(0, 0, size, size)
  const plank = (x, y, horizontal, seed) => {
    const r = mulberry32(seed)
    const col = colors[Math.floor(r() * colors.length)]
    const W = horizontal ? l : w, H = horizontal ? w : l
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
      const X = x + ox, Y = y + oy
      if (X > size || Y > size || X + W < 0 || Y + H < 0) continue
      g.fillStyle = shade(col, 0.94 + r() * 0.0 + (seed % 7) * 0.018)
      g.fillRect(X + 1, Y + 1, W - 2, H - 2)
      g.strokeStyle = shade(col, 0.84)
      g.globalAlpha = 0.45
      g.lineWidth = 1.5
      for (let i = 1; i < 4; i++) {
        g.beginPath()
        const o = (i / 4) * w
        for (let t = 0; t <= 1.001; t += 0.125) {
          const wob = Math.sin(t * 9 + seed + i) * 3
          const px = horizontal ? X + 3 + t * (l - 6) : X + o + wob, py = horizontal ? Y + o + wob : Y + 3 + t * (l - 6)
          t ? g.lineTo(px, py) : g.moveTo(px, py)
        }
        g.stroke()
      }
      g.globalAlpha = 1
      g.fillStyle = 'rgba(255,255,255,.12)'
      g.fillRect(X + 1, Y + 1, W - 2, 2)
    }
  }
  // Each step moves one plank width along both axes; the pattern repeats every 8 widths.
  for (let i = 0; i < 8; i++) for (let k = 0; k < 2; k++) {
    const s = i * w, off = k * l
    plank((s + off) % size, (s + size - off) % size, true, i * 13 + k * 5 + Math.floor(rand() * 90))
    plank((s + off - w + size) % size, (s + size - off) % size, false, i * 17 + k * 7 + 40 + Math.floor(rand() * 90))
  }
  return c
}

export function checker(a, b, size = 256) {
  const [c, g] = canvas(size)
  const h = size / 2
  for (let i = 0; i < 4; i++) {
    const x = (i % 2) * h, y = (i >> 1) * h
    g.fillStyle = (i === 0 || i === 3) ? a : b
    g.fillRect(x, y, h, h)
    g.strokeStyle = 'rgba(40,40,70,.18)'
    g.lineWidth = 3
    g.strokeRect(x, y, h, h)
  }
  return c
}
export function speckle(baseColor, dots, n = 900, size = 512) {
  const [c, g] = canvas(size)
  const r = mulberry32(5)
  g.fillStyle = baseColor
  g.fillRect(0, 0, size, size)
  for (let i = 0; i < n; i++) {
    g.fillStyle = dots[Math.floor(r() * dots.length)]
    g.globalAlpha = 0.35 + r() * 0.4
    const s = 2 + r() * 7, x = r() * size, y = r() * size
    for (const ox of [0, -size]) for (const oy of [0, -size]) { g.beginPath(); g.ellipse(x + ox, y + oy, s, s * 0.6, r() * 3, 0, 7); g.fill() }
  }
  return c
}

export function softShadow(size = 64) {
  const [c, g] = canvas(size)
  const img = g.createImageData(size, size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const f = (v) => { const t = Math.min(1, Math.max(0, (1 - Math.abs(v / (size - 1) * 2 - 1)) / 0.42)); return t * t * (3 - 2 * t) }
    img.data[(y * size + x) * 4 + 3] = 255 * f(x) * f(y)
  }
  g.putImageData(img, 0, 0)
  return new CanvasTexture(c)
}

// The class drawings pinned on cork.
export function drawingsBoard() {
  const [c, g] = canvas(768, 512)
  const r = mulberry32(21)
  g.fillStyle = '#c98645'
  g.fillRect(0, 0, 768, 512)
  for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? '#b87536' : '#d99a58'; g.fillRect(r() * 768, r() * 512, 3, 3) }
  const ink = ['#ff5a4f', '#ff9f1c', '#ffd23f', '#3bb273', '#3f8efc', '#8e5bd6', '#ff7ab8']
  const circle = (x, y, s, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill() }
  const art = [
    () => { for (let i = 0; i < 6; i++) { g.strokeStyle = ink[i]; g.lineWidth = 8; g.beginPath(); g.arc(0, 34, 60 - i * 8, Math.PI, 0); g.stroke() } },
    () => { circle(0, 0, 26, '#ffd23f'); g.strokeStyle = '#ff9f1c'; g.lineWidth = 6; for (let i = 0; i < 10; i++) { const a = i * 0.628; g.beginPath(); g.moveTo(Math.cos(a) * 34, Math.sin(a) * 34); g.lineTo(Math.cos(a) * 50, Math.sin(a) * 50); g.stroke() } },
    () => { g.fillStyle = '#ff5a4f'; g.beginPath(); g.moveTo(-46, -4); g.lineTo(0, -46); g.lineTo(46, -4); g.fill(); g.fillStyle = '#ffd8a0'; g.fillRect(-34, -4, 68, 46); g.fillStyle = '#3f8efc'; g.fillRect(-24, 6, 16, 16); g.fillStyle = '#8b5a2b'; g.fillRect(6, 10, 18, 32) },
    () => { g.fillStyle = '#3f8efc'; g.beginPath(); g.ellipse(-4, 0, 36, 22, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(28, 0); g.lineTo(54, -20); g.lineTo(54, 20); g.fill(); circle(-22, -6, 5, '#fff') },
    () => { for (let i = 0; i < 6; i++) circle(Math.cos(i * 1.047) * 22, -10 + Math.sin(i * 1.047) * 22, 13, '#ff7ab8'); circle(0, -10, 12, '#ffd23f'); g.fillStyle = '#3bb273'; g.fillRect(-4, 24, 8, 26) },
    () => { g.fillStyle = '#8e9aaf'; g.fillRect(-28, -40, 56, 42); g.fillStyle = '#5c6f91'; g.fillRect(-34, 6, 68, 38); circle(-12, -20, 8, '#ffd23f'); circle(12, -20, 8, '#ffd23f') },
    () => { g.fillStyle = '#1f2f6b'; g.fillRect(-64, -50, 128, 100); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 14, 34, 0.5, 0, 7); g.fill(); circle(34, -26, 4, '#ffd23f'); circle(-40, 20, 4, '#ffd23f') },
    () => { g.fillStyle = '#3bb273'; g.beginPath(); g.ellipse(0, 14, 40, 24, 0, 0, 7); g.fill(); g.fillRect(20, -34, 16, 44); circle(36, -34, 14, '#3bb273'); circle(40, -38, 3, '#222') },
    () => { ink.slice(0, 4).forEach((k, i) => circle(-36 + i * 24, (i % 2) * 24 - 12, 16, k)) },
  ]
  for (let i = 0; i < 15; i++) {
    const x = 80 + (i % 5) * 152, y = 92 + Math.floor(i / 5) * 164
    g.save()
    g.translate(x + r() * 14 - 7, y + r() * 14 - 7)
    g.rotate((r() - 0.5) * 0.22)
    g.fillStyle = 'rgba(60,30,0,.28)'
    g.fillRect(-66, -56, 140, 122)
    g.fillStyle = ['#fffdf4', '#eaf6ff', '#fff3d9'][i % 3]
    g.fillRect(-70, -62, 140, 122)
    art[i % art.length]()
    circle(0, -56, 7, ink[i % 7])
    g.restore()
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}

// A blackboard whose chalk can be redrawn: draw(g, w, h).
export function chalkboard(w = 1024, h = 448) {
  const [c, g] = canvas(w, h)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 8
  const api = {
    tex,
    draw(fn) {
      const r = mulberry32(9)
      g.fillStyle = '#1c5a37'
      g.fillRect(0, 0, w, h)
      for (let i = 0; i < 26; i++) {
        g.strokeStyle = `rgba(255,255,255,${0.012 + r() * 0.03})`
        g.lineWidth = 20 + r() * 50
        g.beginPath()
        const x = r() * w, y = r() * h
        g.moveTo(x, y)
        g.quadraticCurveTo(x + r() * 200, y - r() * 80, x + 200 + r() * 200, y + r() * 60)
        g.stroke()
      }
      fn?.(g, w, h)
      tex.needsUpdate = true
    },
  }
  api.draw()
  return api
}
