// The Rear View perk: a small mirror showing what is behind the teacher, drawn as a second view
// into a framed corner of the screen while the perk lasts.
import { PerspectiveCamera, Vector2 } from 'three'
import { h } from '../ui/dom.js'

export function createMirror(renderer, scene, host) {
  const cam = new PerspectiveCamera(74, 2, 0.2, 60), size = new Vector2()
  const frame = h('div', { style: 'position:absolute;border:5px solid var(--navy);border-radius:16px;outline:3px solid var(--gold);outline-offset:-3px;box-sizing:border-box' })
  frame.classList.add('gone')
  host.append(frame)
  let shown = false, skip = 0
  return {
    render(on, pos, yaw, hide) {
      if (on !== shown) { shown = on; frame.classList.toggle('gone', !on) }
      if (!on) return
      renderer.getSize(size)
      const W = size.x, H = size.y, tall = H > W, w = Math.round(tall ? W * 0.5 : Math.min(300, W * 0.24)), hh = Math.round(w * 0.5)
      const x = tall ? 8 : H < 520 ? 12 : W - w - 176, y = tall ? Math.round(H * 0.5) : H < 520 ? Math.round(H * 0.56) : H - hh - 20
      if (frame.w !== W || frame.h !== H) { frame.w = W; frame.h = H; frame.style.left = `${x}px`; frame.style.top = `${y}px`; frame.style.width = `${w}px`; frame.style.height = `${hh}px` }
      skip++
      cam.position.set(pos.x, pos.y + 1.9, pos.z)
      cam.lookAt(pos.x - Math.sin(yaw) * 6, pos.y + 1.1, pos.z - Math.cos(yaw) * 6)
      cam.aspect = w / hh
      cam.updateProjectionMatrix()
      const was = hide?.visible, shadows = renderer.shadowMap.autoUpdate
      if (hide) hide.visible = false
      renderer.shadowMap.autoUpdate = false // the main view's shadows are still good
      renderer.setScissorTest(true)
      renderer.setScissor(x + 4, H - y - hh + 4, w - 8, hh - 8)
      renderer.setViewport(x + 4, H - y - hh + 4, w - 8, hh - 8)
      renderer.render(scene, cam)
      renderer.setScissorTest(false)
      renderer.setViewport(0, 0, W, H)
      renderer.shadowMap.autoUpdate = shadows
      if (hide) hide.visible = was
    },
  }
}
