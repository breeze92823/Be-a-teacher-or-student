// Automatic quality: when the frame rate stays low, step the resolution down, then drop shadows;
// step back up after a long smooth stretch. Never goes above the preset the player chose.
import { COARSE_POINTER, QUALITY } from './config.js'

export function createQuality(apply) {
  let level = 0, slow = 0, smooth = 0, acc = 0, frames = 0, hold = 4, ups = 0
  const steps = QUALITY.steps
  const set = (n) => { level = Math.max(0, Math.min(steps.length - 1, n)); slow = smooth = 0; hold = 3; apply(steps[level]) }
  return {
    get level() { return level },
    reset() { set(0) },
    frame(dt) {
      if (document.hidden || dt > 0.25) { hold = 2; acc = frames = 0; return } // coming back from another tab
      acc += dt
      frames++
      if (acc < 1) return
      const fps = frames / acc
      acc = frames = 0
      if (hold > 0) { hold--; return }
      const low = COARSE_POINTER ? QUALITY.lowPhone : QUALITY.lowDesktop
      slow = fps < low ? slow + 1 : Math.max(0, slow - 1)
      smooth = fps > QUALITY.high ? smooth + 1 : 0
      if (slow >= QUALITY.after && level < steps.length - 1) set(level + 1)
      else if (smooth >= QUALITY.recover * (ups + 1) && level > 0) { ups++; set(level - 1) }
    },
  }
}
