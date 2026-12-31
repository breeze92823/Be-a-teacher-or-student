import { Group, IcosahedronGeometry, Matrix4, Mesh, MeshLambertMaterial, Vector3, Quaternion } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { mulberry32 } from './textures.js'

// Puffy clouds round the horizon, merged into one mesh that drifts slowly.
export function createClouds(scene) {
  const rand = mulberry32(2024)
  const ball = new IcosahedronGeometry(1, 2)
  const parts = []
  const m = new Matrix4(), q = new Quaternion()
  for (let i = 0; i < 20; i++) {
    const ang = rand() * Math.PI * 2, dist = 230 + rand() * 120, y = 55 + rand() * 60, len = 22 + rand() * 24
    q.setFromAxisAngle(new Vector3(0, 1, 0), -ang + Math.PI / 2)
    const puffs = 5 + Math.floor(rand() * 3)
    for (let p = 0; p < puffs; p++) {
      const t = p / (puffs - 1) - 0.5, r = (1 - Math.abs(t) * 1.1) * (9 + rand() * 6)
      const at = new Vector3(t * len, r * 0.3, (rand() - 0.5) * 8).applyQuaternion(q).add(new Vector3(Math.cos(ang) * dist, y, Math.sin(ang) * dist))
      parts.push(ball.clone().applyMatrix4(m.compose(at, q, new Vector3(r, r * 0.78, r))))
    }
  }
  const mesh = new Mesh(mergeGeometries(parts), new MeshLambertMaterial({ color: '#ffffff', emissive: '#dcebff', emissiveIntensity: 0.62, fog: false }))
  const group = new Group()
  group.add(mesh)
  scene.add(group)
  return { group, update: (dt) => { group.rotation.y += dt * 0.002 } }
}
