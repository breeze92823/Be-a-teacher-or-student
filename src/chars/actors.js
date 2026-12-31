// Draws everybody in the room: smooth movement between server updates, the current action, held
// items, expression and Bloxity look. The local player is one of them (drawn from player.js).
import { Group, Vector3 } from 'three'
import { PLAYER_DIMS, RIG_HEIGHT } from '../config.js'
import { makeAnimator, disposeAnimator } from '../avatar/animator.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as bloxity from '../bloxity.js'
import { loadBaseCharacter, loadCustomCharacter } from '../avatar/character.js'
import { clipPlayer } from './emotes.js'
import { applyProportions, attachEquippedAccessories } from '../avatar/loader.js'
import { ITEM, SLOT_DEFAULT } from '../shared/economy.js'
import { roomAt } from '../shared/map.js'
import { buildBot, mergeAvatar } from './model.js'
import { FACE, SEATED, applyAct } from './poses.js'
import { HELD, item, uniformPiece } from './held.js'

const UNIT = PLAYER_DIMS.height / RIG_HEIGHT
const DELAY = 0.13 // s of interpolation behind the newest update
const angle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t

// Frees what one character owned. Bot bodies, faces and held items are shared and stay; a skeleton
// (its bone texture) and a player's own avatar meshes belong to this character alone.
function freeModel(root, bot) {
  root.kit?.dispose?.()
  root.traverse((o) => {
    if (o.isSkinnedMesh) o.skeleton.dispose()
    if (bot || !o.isMesh || o.geometry.shared) return
    o.geometry.dispose()
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (m.shared) continue; if (!m.map?.shared) m.map?.dispose(); m.dispose() }
  })
}
export class ActorView {
  constructor(id, scene) {
    this.id = id
    this.group = new Group()
    scene.add(this.group)
    this.buf = [] // { t, x, y, z, yaw }
    this.pos = new Vector3()
    this.yaw = 0
    this.speed = 0
    this.key = ''
    this.gen = 0
    this.act = ''
    this.face = ''
    this.emote = null
    this.force = null // { act, face, until }: cutscenes and one-shots
    this.t = Math.random() * 9
    this.input = { grounded: true, speed: 0, verticalVelocity: 0, turn: 0, act: '', seated: false, apply: applyAct, emote: null }
    this.skip = 0
    this.bounce = 0 // squash and stretch: a damped spring kicked by pop()
    this.bounceV = 0
  }
  pop(k = 1) { this.bounceV -= 5 * k }
  setModel(root) {
    if (this.model) { this.group.remove(this.model); disposeAnimator(this.anim); this.heldMesh?.removeFromParent(); this.uni?.removeFromParent(); freeModel(this.model, this.model.isBot) }
    this.model = root
    this.group.add(root)
    this.anim = makeAnimator(root)
    this.heldKind = null
    this.heldMesh = this.uni = null
    this.gear = null
  }
  // Bot look, or a human's Bloxity avatar JSON (default rig until it has loaded).
  sync(s) {
    // Nobody's look yet (guest, offline): a school character of their own.
    const plain = !s.bot && !s.avatar, n = parseInt(this.id.slice(1)) || 0
    const key = s.bot ? `b${s.look}` : plain ? `p${s.role}` : `h${s.avatar}`
    if (key !== this.key) {
      this.key = key
      const gen = ++this.gen
      if (s.bot || plain) this.setModel(buildBot(s.bot ? s.look : s.role === 'teacher' ? 100 + (n % 6) : (n * 3 + 1) % 20))
      else loadHuman(s.avatar).then((root) => { if (gen === this.gen && !this.dead) this.setModel(root) })
      if (!this.model) this.setModel(buildBot(0))
      // Their own walk style, played while they walk.
      this.walk = null
      let walkId = ''
      try { walkId = s.avatar ? JSON.parse(s.avatar)?.equipped?.walkId : '' } catch { /* no look */ }
      if (walkId) bloxity.walkClip(walkId).then((clip) => { if (clip?.tracks && gen === this.gen) this.walk = clipPlayer({ ...clip, loop: true }, () => this.speed / 5.4) })
    }
    if (this.model && s.gear !== this.gear && !s.bot) {
      this.gear = s.gear
      const id = s.gear.split(',').find((g) => ITEM[g]?.slot === 'uniform')
      this.uni?.removeFromParent()
      this.uni = id && id !== SLOT_DEFAULT.uniform ? uniformPiece(id) : null
      if (this.uni) this.model.nodes?.Spine2?.add(this.uni)
    }
  }
  push(s, now) {
    const b = this.buf, last = b[b.length - 1]
    if (last && last.x === s.x && last.z === s.z && last.yaw === s.yaw && last.y === s.y && now - last.t < 0.25) return
    if (last && Math.hypot(last.x - s.x, last.z - s.z) > 3.5) b.length = 0 // teleport: don't slide
    b.push({ t: now, x: s.x, y: s.y, z: s.z, yaw: s.yaw })
    if (b.length > 12) b.shift()
  }
  sample(now) {
    const b = this.buf, t = now - DELAY
    if (!b.length) return
    let i = b.length - 1
    while (i > 0 && b[i].t > t) i--
    const p = b[i], q = b[i + 1]
    const px = this.pos.x, pz = this.pos.z
    if (q) { const k = Math.min(1, Math.max(0, (t - p.t) / (q.t - p.t || 1))); this.pos.set(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k, p.z + (q.z - p.z) * k); this.yaw = angle(p.yaw, q.yaw, k) } else { this.pos.set(p.x, p.y, p.z); this.yaw = p.yaw }
    return Math.hypot(this.pos.x - px, this.pos.z - pz)
  }
  hold(kind) {
    if (kind === this.heldKind) return
    this.heldKind = kind
    this.heldMesh?.removeFromParent()
    this.heldMesh = null
    const hand = this.model?.nodes?.ArmR2
    if (!kind || !hand) return
    const m = item(kind)
    if (!m) return
    // Bone space differs between our models and the Bloxity rig, so place it in character space.
    const g = new Group()
    g.add(m)
    m.scale.setScalar(1 / UNIT)
    const glb = this.model.nodes.ArmR2_leaf
    if (glb) { glb.add(g); g.position.set(0, 0, 0); g.rotation.x = Math.PI } else { hand.add(g); g.position.set(0, -1.15, 0.45) }
    if (kind !== 'note') g.rotation.x += Math.PI / 2
    this.heldMesh = g
  }
  update(dt, s, cam, hidden, detail) {
    this.t += dt
    if (this.force && this.force.until < performance.now()) this.force = null
    this.group.position.copy(this.pos)
    this.group.rotation.y = this.yaw
    this.group.visible = !hidden
    if (this.bounce || this.bounceV) {
      const h = Math.min(dt, 0.03)
      this.bounceV += (-260 * this.bounce - 15 * this.bounceV) * h
      this.bounce += this.bounceV * h
      if (Math.abs(this.bounce) + Math.abs(this.bounceV) < 0.004) this.bounce = this.bounceV = 0
      const b = Math.max(-0.28, Math.min(0.28, this.bounce))
      this.group.scale.set(1 - b * 0.5, 1 + b, 1 - b * 0.5)
    }
    if (hidden || !this.model) return
    let act = this.force?.act ?? (s.ride ? (s.ride === 'bike' ? 'cycle' : 'drive') : s.act)
    const k = act.split(':')[0]
    if (!act && s.role === 'teacher' && this.speed < 0.6) act = 'board'
    const seated = s.seat >= 0
    if (this.emote && (this.speed > 0.8 || this.emote.done)) this.emote = null
    // Characters far away animate at a lower rate.
    this.skip += dt
    const d = Math.hypot(this.pos.x - cam.x, this.pos.z - cam.z)
    if (d > 22 * detail && this.skip < 0.09) return
    const step = this.skip
    this.skip = 0
    const i = this.input
    i.speed = seated || s.ride ? 0 : this.speed
    i.act = this.emote ? '' : act
    i.seated = seated && (SEATED.has(k) || !k)
    i.emote = this.emote ? this.emote.apply : this.walk && !act && !seated && this.speed > 0.8 && this.speed < 6.4 && i.grounded ? this.walk.apply : null
    this.anim.update(step, i)
    const face = this.force?.face ?? FACE[k] ?? (s.det ? 'sad' : 'happy')
    if (face !== this.face) { this.face = face; this.model.setFace?.(face) }
    const food = act.startsWith('eat:') || act.startsWith('carry:') ? act.split(':')[1] : ''
    const prop = s.gear ? s.gear.split(',').find((g) => ITEM[g]?.slot === 'prop' && g !== 'pencil') : ''
    this.hold(food || HELD[k] || (s.role === 'teacher' && !k ? 'clipboard' : '') || (!seated && prop) || '')
  }
  dispose() { this.dead = true; this.gen++; disposeAnimator(this.anim); this.heldMesh?.removeFromParent(); this.uni?.removeFromParent(); if (this.model) freeModel(this.model, this.model.isBot); this.group.removeFromParent() }
}

// A player's Bloxity look: a custom character, else Bloxity's own outfit kit, else dressed by hand.
async function loadHuman(json) {
  let look = null
  try { look = json ? JSON.parse(json) : null } catch { /* default look */ }
  const equipped = look?.equipped
  if (equipped?.characterId && equipped.characterId !== '-1') {
    const c = await bloxity.customCharacter(equipped)
    if (c?.glbUrl) { const root = await loadCustomCharacter(c); if (root) return root }
  }
  const root = await loadBaseCharacter()
  if (!equipped) { mergeAvatar(root); return root }
  const key = bloxity.outfitKey(equipped)
  if (key) {
    const THREE = await import('three')
    const handle = await bloxity.dress({ THREE, GLTFLoader, root, outfitKey: key, proportions: 'game' })
    if (handle) { applyProportions(root, look.proportions); root.kit = handle; return root }
  }
  await attachEquippedAccessories(root, equipped, { skinTextureUrl: bloxity.skinUrlFor(equipped) || look.skin })
  applyProportions(root, look.proportions)
  mergeAvatar(root)
  return root
}

export function createActors(scene, school) {
  const views = new Map()
  return {
    views,
    get: (id) => views.get(id),
    // me: id of the local player; local: their position from player.js.
    update(dt, now, state, me, local, camera, firstPerson, detail) {
      if (!state?.actors) return
      state.actors.forEach((s, id) => {
        let v = views.get(id)
        if (!v) { v = new ActorView(id, scene); views.set(id, v) }
        v.sync(s)
        const at = v.force?.at // staged by a cutscene
        if (at) {
          v.pos.set(at.x, at.y || 0, at.z)
          v.yaw = at.yaw
          v.speed = 0
          v.input.grounded = true
          v.update(dt, s, camera.position, false, detail)
          v.buf.length = 0
          return
        }
        if (id === me) {
          v.pos.set(local.x, local.y, local.z)
          v.yaw = local.yaw
          v.speed = local.speed
          v.input.grounded = local.grounded
          v.input.verticalVelocity = local.vy
          v.update(dt, s, camera.position, firstPerson || !!local.hidden, detail)
          v.buf.length = 0
          return
        }
        v.push(s, now)
        const moved = v.sample(now) || 0
        v.speed += (moved / Math.max(dt, 0.001) - v.speed) * Math.min(1, dt * 10)
        const room = roomAt(v.pos.x, v.pos.z)
        v.update(dt, s, camera.position, s.act === 'hide' || !school.visible.has(room), detail)
      })
      for (const [id, v] of views) if (!state.actors.has(id)) { v.dispose(); views.delete(id) }
    },
  }
}
