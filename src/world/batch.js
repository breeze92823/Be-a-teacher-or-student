// Collects many small coloured shapes into ONE vertex-coloured mesh, so a whole room of
// furniture is a single draw call. Shapes are placed relative to `at(x, y, z, yaw)`.
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Euler, Matrix4, Mesh, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const cache = new Map()
const cached = (key, make) => {
  let g = cache.get(key)
  if (!g) {
    const raw = make()
    g = raw.index ? raw.toNonIndexed() : raw
    cache.set(key, g)
  }
  return g
}
const r3 = (n) => Math.round(n * 1000) / 1000
const base = new Matrix4(), local = new Matrix4(), full = new Matrix4()
const q = new Quaternion(), e = new Euler(), p = new Vector3(), one = new Vector3(1, 1, 1), c = new Color()

export class Batch {
  constructor() {
    this.parts = []
    this.count = 0
    this.at()
  }
  at(x = 0, y = 0, z = 0, yaw = 0) {
    this.base = new Matrix4().makeRotationY(yaw).setPosition(x, y, z)
    return this
  }
  geo(geometry, color, x = 0, y = 0, z = 0, o = {}) {
    e.set(o.rx || 0, o.ry || 0, o.rz || 0)
    local.compose(p.set(x, y, z), q.setFromEuler(e), o.s ? new Vector3(...o.s) : one)
    full.multiplyMatrices(this.base, local)
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    this.parts.push({ g, m: full.clone(), c: c.set(color).toArray(), glow: o.glow || 1 })
    this.count += g.attributes.position.count
    return this
  }
  // Box standing on y (centred there with o.c). r = corner rounding.
  box(w, h, d, color, x = 0, y = 0, z = 0, o = {}) {
    const r = Math.min(o.r ?? 0.04, w / 2.01, h / 2.01, d / 2.01)
    const g = r < 0.012 ? cached(`b${r3(w)},${r3(h)},${r3(d)}`, () => new BoxGeometry(w, h, d)) : cached(`r${r3(w)},${r3(h)},${r3(d)},${r3(r)}`, () => new RoundedBoxGeometry(w, h, d, 1, r))
    return this.geo(g, color, x, o.c ? y : y + h / 2, z, o)
  }
  cyl(rt, rb, h, color, x = 0, y = 0, z = 0, o = {}) {
    const n = o.n || 14
    const g = cached(`c${r3(rt)},${r3(rb)},${r3(h)},${n}`, () => new CylinderGeometry(rt, rb, h, n))
    return this.geo(g, color, x, o.c ? y : y + h / 2, z, o)
  }
  ball(r, color, x = 0, y = 0, z = 0, o = {}) {
    return this.geo(cached(`s${o.n || 12}`, () => new SphereGeometry(1, o.n || 12, Math.ceil((o.n || 12) * 0.7))), color, x, y, z, { ...o, s: o.s ? o.s.map((v) => v * r) : [r, r, r] })
  }
  ring(r, t, color, x = 0, y = 0, z = 0, o = {}) {
    return this.geo(cached(`t${r3(r)},${r3(t)},${o.arc || 0}`, () => new TorusGeometry(r, t, 6, 18, o.arc || Math.PI * 2)), color, x, y, z, o)
  }
  // A tube between two points.
  bar(ax, ay, az, bx, by, bz, r, color, n = 8) {
    const d = new Vector3(bx - ax, by - ay, bz - az)
    const len = d.length()
    const rot = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()))
    return this.cyl(r, r, len, color, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, { c: true, n, rx: rot.x, ry: rot.y, rz: rot.z })
  }
  build(material, { cast = true, receive = true } = {}) {
    const geometry = this.geometry()
    if (!geometry) return null
    const mesh = new Mesh(geometry, material)
    mesh.castShadow = cast
    mesh.receiveShadow = receive
    mesh.matrixAutoUpdate = false
    return mesh
  }
  geometry() {
    if (!this.count) return null
    const pos = new Float32Array(this.count * 3), nor = new Float32Array(this.count * 3), col = new Float32Array(this.count * 3)
    let i = 0
    for (const { g, m, c, glow } of this.parts) {
      const a = g.attributes.position.array, b = g.attributes.normal.array, t = m.elements
      const flip = m.determinant() < 0
      for (let k = 0; k < a.length; k += 3) {
        // Mirrored parts need their triangles turned round.
        const s = flip ? k + (((k / 3) % 3) === 1 ? 3 : ((k / 3) % 3) === 2 ? -3 : 0) : k
        const x = a[s], y = a[s + 1], z = a[s + 2], nx = b[s], ny = b[s + 1], nz = b[s + 2]
        pos[i] = t[0] * x + t[4] * y + t[8] * z + t[12]
        pos[i + 1] = t[1] * x + t[5] * y + t[9] * z + t[13]
        pos[i + 2] = t[2] * x + t[6] * y + t[10] * z + t[14]
        const X = t[0] * nx + t[4] * ny + t[8] * nz, Y = t[1] * nx + t[5] * ny + t[9] * nz, Z = t[2] * nx + t[6] * ny + t[10] * nz
        const l = Math.hypot(X, Y, Z) || 1
        nor[i] = X / l; nor[i + 1] = Y / l; nor[i + 2] = Z / l
        col[i] = c[0] * glow; col[i + 1] = c[1] * glow; col[i + 2] = c[2] * glow
        i += 3
      }
    }
    const out = new BufferGeometry()
    out.setAttribute('position', new BufferAttribute(pos, 3))
    out.setAttribute('normal', new BufferAttribute(nor, 3))
    out.setAttribute('color', new BufferAttribute(col, 3))
    this.parts.length = 0
    return out
  }
}
