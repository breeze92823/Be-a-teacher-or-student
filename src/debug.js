// F3 / ?debug overlay: FPS, frame time, draw calls, triangles, memory.
export function createDebug(renderer) {
  const el = document.createElement('div')
  el.className = 'debug'
  el.style.cssText = 'position:fixed;right:8px;bottom:8px;z-index:60;font:600 11px/1.45 ui-monospace,monospace;color:#b9ffcf;background:rgba(10,10,30,.78);padding:6px 9px;border-radius:8px;white-space:pre;pointer-events:none;display:none'
  document.body.appendChild(el)
  let on = /[?&]debug/.test(location.search)
  let fpsOnly = false
  let frames = 0, acc = 0, worst = 0
  const stats = { fps: 0, ms: 0, worst: 0, calls: 0, tris: 0, geometries: 0, textures: 0 }
  const show = () => { el.style.display = on || fpsOnly ? 'block' : 'none' }
  show()
  return {
    stats,
    toggle() { on = !on; show() },
    fps(v) { fpsOnly = v; show() },
    frame(ms, work) {
      frames++; acc += ms; worst = Math.max(worst, ms)
      stats.work = stats.work ? stats.work * 0.95 + work * 0.05 : work
      if (acc < 500) return
      const i = renderer.info
      Object.assign(stats, { fps: Math.round((frames * 1000) / acc), ms: +(acc / frames).toFixed(1), worst: Math.round(worst), calls: i.render.calls, tris: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures })
      frames = acc = worst = 0
      if (on) el.textContent = `${stats.fps} fps  ${stats.ms} ms (worst ${stats.worst})\ncpu ${stats.work.toFixed(1)} ms\n${stats.calls} calls  ${(stats.tris / 1000).toFixed(0)}k tris\n${stats.geometries} geo  ${stats.textures} tex`
      else if (fpsOnly) el.textContent = `${stats.fps} FPS`
    },
  }
}
