// Little head-and-shoulders pictures of the bots for the roulette and the class list, rendered
// once per look with the game's own renderer.
import { AmbientLight, Color, DirectionalLight, PerspectiveCamera, Scene, WebGLRenderTarget } from 'three'
import { item, uniformPiece } from './held.js'
import { buildBot } from './model.js'

const SIZE = 144
const cache = new Map()
let kit = null
let renderer = null
export const setPortraitRenderer = (r) => { renderer = r }
function studio() {
  if (kit) return kit
  const scene = new Scene(), sun = new DirectionalLight('#fff4dd', 1.7)
  sun.position.set(1, 2, 3)
  scene.add(new AmbientLight('#fff1df', 1.1), sun)
  return (kit = { scene, camera: new PerspectiveCamera(26, 1, 0.1, 30), target: new WebGLRenderTarget(SIZE, SIZE, { samples: 4 }), px: new Uint8Array(SIZE * SIZE * 4) })
}
// Renders one object to a picture (data URL).
function shoot(object, from, at) {
  const { scene, camera, target, px } = studio()
  camera.position.set(...from)
  camera.lookAt(...at)
  scene.add(object)
  const old = renderer.getRenderTarget(), col = renderer.getClearColor(new Color()), alpha = renderer.getClearAlpha(), shadows = renderer.shadowMap.enabled
  renderer.shadowMap.enabled = false
  renderer.setRenderTarget(target)
  renderer.setClearColor(0, 0)
  renderer.clear()
  renderer.render(scene, camera)
  renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, px)
  renderer.setRenderTarget(old)
  renderer.setClearColor(col, alpha)
  renderer.shadowMap.enabled = shadows
  scene.remove(object)
  const c = document.createElement('canvas')
  c.width = c.height = SIZE
  const g = c.getContext('2d'), img = g.createImageData(SIZE, SIZE)
  // Render targets hold linear light and start at the bottom row.
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const a = ((SIZE - 1 - y) * SIZE + x) * 4, b = (y * SIZE + x) * 4; for (let k = 0; k < 3; k++) img.data[b + k] = 255 * (px[a + k] / 255) ** (1 / 2.2); img.data[b + 3] = px[a + 3] }
  g.putImageData(img, 0, 0)
  return c.toDataURL()
}
export function portrait(look) {
  if (cache.has(look)) return cache.get(look)
  if (!renderer) return ''
  const bot = buildBot(look)
  bot.setFace(look % 3 ? 'happy' : 'smirk')
  const url = shoot(bot, [0.35, 1.66, 2.3], [0, 1.52, 0])
  bot.body.skeleton.dispose()
  cache.set(look, url)
  return url
}
// Shop pictures: the real model for things you hold, throw or wear ('' = use a colour swatch).
export function itemPicture(i) {
  if (cache.has(i.id)) return cache.get(i.id)
  if (!renderer) return ''
  let url = ''
  if (i.slot === 'prop' || i.slot === 'throwable') {
    const m = item(i.id)
    if (m) { m.geometry.computeBoundingSphere(); const { center: c, radius: r } = m.geometry.boundingSphere; url = shoot(m, [c.x + r * 1.7, c.y + r * 1.5, c.z + r * 4.2], [c.x, c.y, c.z]) }
  } else if (i.slot === 'uniform') {
    const bot = buildBot(3), piece = uniformPiece(i.id), back = i.id.startsWith('cape')
    if (piece) bot.nodes.Spine2.add(piece)
    bot.rotation.y = back ? 2.5 : 0.25
    url = shoot(bot, [0, 1.35, 3.6], [0, 1.15, 0])
    bot.body.skeleton.dispose()
  }
  cache.set(i.id, url)
  return url
}
