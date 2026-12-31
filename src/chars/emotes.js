// Bloxity emotes and walks: keyframe clips from the avatar catalogue, played on the shared rig.
// Values are degree offsets over the bind pose; unknown ids and bones are ignored.
import * as bloxity from '../bloxity.js'

let catalogue = null
const load = () => (catalogue ||= fetch(`${bloxity.apiUrl()}/v1/avatar/emotes`).then((r) => (r.ok ? r.json() : null)).then((j) => new Map((j?.emotes ?? j ?? []).map((e) => [e.id ?? e._id, e]))).catch(() => { catalogue = null; return new Map() }))
const D = Math.PI / 180
// [[t, x, y, z], ...] at time t, eased between keys.
function at(track, t, out) {
  let i = 0
  while (i < track.length - 1 && track[i + 1][0] <= t) i++
  const a = track[i], b = track[i + 1]
  if (!b || t <= a[0]) { out[0] = a[1]; out[1] = a[2]; out[2] = a[3]; return out }
  let k = (t - a[0]) / (b[0] - a[0] || 1)
  k = k * k * (3 - 2 * k)
  for (let n = 0; n < 3; n++) out[n] = a[n + 1] + (b[n + 1] - a[n + 1]) * k
  return out
}
// The rig poses the limbs at ArmL1 etc.; clips may key the *_Offset bones above them.
const MAP = { ArmL_Offset: 'ArmL1', ArmR_Offset: 'ArmR1', LegL_Offset: 'LegL1', LegR_Offset: 'LegR1', Neck_Offset: 'Neck1' }
const v = [0, 0, 0]
export function clipPlayer(clip, rate = () => 1) {
  let t = 0
  const p = { done: false, apply(pose, dt) {
    t += dt * rate()
    if (!clip.loop && t > clip.len) { p.done = true; return }
    const now = clip.loop ? t % clip.len : t
    pose.reset()
    for (const bone in clip.tracks) { const track = clip.tracks[bone], name = MAP[bone] || bone; if (!track?.length) continue; at(track, now, v); try { pose.add(name, v[0] * D, v[1] * D, v[2] * D) } catch { /* a bone we don't pose */ } }
  } }
  return p
}
export async function playEmote(view, id) {
  if (!id) { view.emote = null; return }
  const e = (await load()).get(id)
  if (e?.clip?.tracks) view.emote = clipPlayer(e.clip)
}
