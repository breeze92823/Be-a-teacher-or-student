// Pooled 3D particles: every burst shares two instanced meshes (flat confetti, round puffs), so
// effects cost at most two draw calls whatever happens.
import { BoxGeometry, Color, DynamicDrawUsage, IcosahedronGeometry, InstancedMesh, MeshBasicMaterial, Object3D } from 'three'

const o = new Object3D(), c = new Color()
class Pool {
  constructor(scene, geo, n, mat) {
    this.mesh = new InstancedMesh(geo, mat, n)
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.mesh.count = 0
    for (let i = 0; i < n; i++) this.mesh.setColorAt(i, c.set('#fff'))
    this.p = Array.from({ length: n }, () => ({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, s: 1, grow: 0, spin: 0, r: 0, drag: 0 }))
    this.live = 0
    scene.add(this.mesh)
  }
  // Live particles are kept packed at the front.
  add(v, color) { if (this.live >= this.p.length) return; const q = this.p[this.live]; Object.assign(q, v); q.max = q.life; this.mesh.setColorAt(this.live++, c.set(color)); this.mesh.instanceColor.needsUpdate = true }
  update(dt) {
    let any = this.live > 0
    for (let i = 0; i < this.live; i++) {
      const q = this.p[i]
      q.life -= dt
      if (q.life <= 0) { const last = --this.live; this.p[i] = this.p[last]; this.p[last] = q; this.mesh.getColorAt(last, c); this.mesh.setColorAt(i, c); this.mesh.instanceColor.needsUpdate = true; i--; continue }
      q.vy -= q.g * dt
      const k = Math.exp(-q.drag * dt)
      q.vx *= k; q.vz *= k; if (q.drag > 2) q.vy *= k
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt
      if (q.y < 0.03 && q.g > 0) { q.y = 0.03; q.vy = 0; q.vx *= 0.8; q.vz *= 0.8 } else q.r += q.spin * dt
      const f = q.life / q.max
      o.position.set(q.x, q.y, q.z)
      o.rotation.set(q.r, q.r * 0.7, q.r * 0.4)
      o.scale.setScalar(Math.max(0.001, q.s * (1 + q.grow * (1 - f)) * Math.min(1, f * 3)))
      o.updateMatrix()
      this.mesh.setMatrixAt(i, o.matrix)
    }
    this.mesh.count = this.live
    this.mesh.visible = any
    if (any) this.mesh.instanceMatrix.needsUpdate = true
  }
}
export function createParticles(scene) {
  const bits = new Pool(scene, new BoxGeometry(0.11, 0.015, 0.07), 420, new MeshBasicMaterial())
  const puffs = new Pool(scene, new IcosahedronGeometry(0.1, 1), 260, new MeshBasicMaterial())
  const R = (a) => (Math.random() - 0.5) * 2 * a
  let amount = 1
  const PARTY = ['#ff5a4f', '#ffc72e', '#4aa8e8', '#4fc06a', '#a878ea', '#ff7fb2']
  const api = {
    setAmount: (v) => { amount = v },
    get live() { return bits.live + puffs.live },
    confetti(x, y, z, n = 40, colors = PARTY) { for (let i = 0; i < n * amount; i++) bits.add({ life: 1.6 + Math.random(), x: x + R(0.3), y, z: z + R(0.3), vx: R(3.2), vy: 3 + Math.random() * 3.4, vz: R(3.2), g: 7, s: 1 + Math.random() * 0.8, grow: 0, spin: R(12), r: R(3), drag: 1.4 }, colors[i % colors.length]) },
    puff(x, y, z, color = '#ffffff', n = 8, k = 1) { for (let i = 0; i < n * amount; i++) puffs.add({ life: 0.5 + Math.random() * 0.45, x: x + R(0.18 * k), y: y + R(0.12 * k), z: z + R(0.18 * k), vx: R(1.6 * k), vy: 0.5 + Math.random() * 1.2 * k, vz: R(1.6 * k), g: -0.4, s: 0.9 * k, grow: 1.4, spin: 0, r: 0, drag: 3 }, color) },
    boom(x, y, z) { api.puff(x, y + 0.3, z, '#5b5670', 10, 2); api.puff(x, y + 0.2, z, '#ffb03a', 10, 1.6); api.puff(x, y + 0.3, z, '#7ee08a', 8, 1.8); api.confetti(x, y, z, 16, ['#4fc06a', '#ffc72e', '#a878ea']) },
    bubbles(x, y, z, colors = ['#8fe0ff', '#a8f0b8', '#ffd1ec']) { for (let i = 0; i < 9 * amount; i++) puffs.add({ life: 0.9 + Math.random() * 0.8, x: x + R(0.16), y, z: z + R(0.16), vx: R(0.3), vy: 0.7 + Math.random() * 0.8, vz: R(0.3), g: -0.3, s: 0.35 + Math.random() * 0.5, grow: 0.5, spin: 0, r: 0, drag: 0.6 }, colors[i % colors.length]) },
    crumbs(x, y, z) { for (let i = 0; i < 6 * amount; i++) bits.add({ life: 0.8, x, y, z, vx: R(0.8), vy: 0.6 + Math.random(), vz: R(0.8), g: 8, s: 0.35, grow: 0, spin: 5, r: 0, drag: 0.5 }, i % 2 ? '#e8a45c' : '#ffd35c') },
    trail(x, y, z, color) { puffs.add({ life: 0.32, x, y, z, vx: 0, vy: 0, vz: 0, g: 0, s: 0.45, grow: -0.6, spin: 0, r: 0, drag: 0 }, color) },
    dust(x, z) { if (Math.random() < amount) puffs.add({ life: 0.42, x: x + R(0.12), y: 0.07, z: z + R(0.12), vx: R(0.3), vy: 0.4, vz: R(0.3), g: 0, s: 0.55, grow: 1, spin: 0, r: 0, drag: 2 }, '#fff1d6') },
    snow(x, y, z) { for (let i = 0; i < 3 * amount; i++) puffs.add({ life: 3.5, x: x + R(13), y: y + 6, z: z + R(13), vx: R(0.5), vy: -1.9, vz: R(0.5), g: 0, s: 0.32 + Math.random() * 0.3, grow: 0, spin: 0, r: 0, drag: 0 }, '#ffffff') },
    update(dt) { bits.update(dt); puffs.update(dt) },
  }
  return api
}
