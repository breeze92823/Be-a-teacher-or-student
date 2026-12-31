// First-person hands: what you hold in front of the camera (note, paper ball, snack).
import { Group, Mesh, MeshStandardMaterial } from 'three'
import { Batch } from '../world/batch.js'
import { item } from './held.js'

export function createHands(camera) {
  const root = new Group(), mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })
  const arm = (b) => b.box(0.15, 0.13, 0.17, '#f7c48d', 0, 0, 0, { r: 0.045 }).box(0.17, 0.05, 0.06, '#ffffff', 0, 0.02, 0.1, { r: 0.02 }).box(0.18, 0.17, 0.4, '#18a383', 0, -0.02, 0.3, { r: 0.05 }).box(0.05, 0.05, 0.12, '#f7c48d', -0.07, 0.1, -0.03, { r: 0.02, ry: 0.4 })
  const b = new Batch()
  arm(b)
  const right = new Mesh(b.geometry(), mat), left = right.clone()
  left.scale.x = -1
  root.add(right, left)
  camera.add(root)
  root.visible = false
  let kind = '', held = null, k = 0, t = 0
  return {
    update(dt, want) { // want: '' | note | paper | burger | pizza | milk
      t += dt
      if (want && want !== kind) { held?.removeFromParent(); kind = want; held = item(want === 'paper' ? 'paper' : want); if (held) { held.scale.setScalar(want === 'note' ? 1.5 : want === 'paper' ? 1.1 : 0.9); root.add(held) } }
      k += ((want ? 1 : 0) - k) * Math.min(1, dt * 11)
      root.visible = k > 0.03
      if (!root.visible) return
      const eat = kind !== 'note' && kind !== 'paper', bob = Math.sin(t * 1.7) * 0.006, bite = eat ? Math.abs(Math.sin(t * 5)) * 0.045 : 0
      const y = -0.62 + k * 0.3 + bob
      left.visible = eat
      if (kind === 'note') { right.position.set(-0.02, y - 0.05, -0.62); right.rotation.set(0.25, 0.35, 0); held?.position.set(-0.2, y + 0.02, -0.68); held?.rotation.set(-0.1, 0.2, 0.05) } else if (kind === 'paper') { right.position.set(0.34, y + 0.03, -0.62); right.rotation.set(0.5, 0.2, -0.2); held?.position.set(0.32, y + 0.14, -0.7) } else { right.position.set(0.17, y - 0.03 + bite, -0.58 + bite); right.rotation.set(0.35, 0.5, 0); left.position.set(-0.17, y - 0.03 + bite, -0.58 + bite); left.rotation.set(0.35, -0.5, 0); held?.position.set(0, y + 0.03 + bite, -0.62 + bite); held?.rotation.set(0.3, 0, 0) }
    },
  }
}
