import { NeutralToneMapping, Clock, PCFSoftShadowMap, PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer } from 'three'
import { CAMERA, graphicsPreset, QUALITY, RENDER } from './config.js'
import { createQuality } from './quality.js'
import * as bloxity from './bloxity.js'
import * as audio from './audio/audio.js'
import { install as installInput, onKey } from './input.js'
import { installTouch } from './touch.js'
import { createPlayerBody, interpolate as interpolatePlayer, player, resetPlayer, respawn } from './player.js'
import { setCalm, setCameraSensitivity, syncYawToPlayer, update as updateCamera } from './camera.js'
import { toggleMode } from './modes.js'
import { bodyCount, initPhysics, stepPhysics } from './physics.js'
import { createLighting } from './lighting.js'
import { createClouds } from './world.js'
import { buildSchool } from './world/school.js'
import { setPortraitRenderer } from './chars/portrait.js'
import { createMirror } from './fx/mirror.js'
import { createDebug } from './debug.js'
import { createPostFx } from './postfx.js'
import { setNeonBloom } from './propkit.js'
import { createGame } from './game.js'
import { connect, net, send } from './net/net.js'

// Boot order: Bloxity SDK -> renderer -> Rapier (async wasm) -> school + sky + lighting,
// player body -> game + server connection (async) -> loop. The SDK is optional at every step.
let lighting = null
let renderer = null
let postfx = null
let debugRef = null
let gameRef = null
let step = QUALITY.steps[0] // the automatic quality step in force

// Settings come from the portal's settings menu (or their defaults offline).
function applySetting(key, value) {
  if (key === 'camera_sensitivity') setCameraSensitivity(value)
  else if (key === 'master_volume') audio.setVolume('master', value / 100)
  else if (key === 'music_volume') audio.setVolume('music', value / 100)
  else if (key === 'background_transparency') document.documentElement.style.setProperty('--panel', String(value))
  else if (key === 'show_fps') debugRef?.fps(value)
  else if (key === 'fullscreen') bloxity.requestFullscreen(value)
  else if (key === 'graphics_quality' && renderer) {
    const base = graphicsPreset(value)
    const next = { ...base, shadows: base.shadows && step.shadows, dpr: base.dpr * step.dpr, bloom: base.bloom && step.dpr === 1 }
    renderer.shadowMap.enabled = next.shadows
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, next.dpr))
    gameRef?.particles.setAmount(base.particles * step.particles)
    lighting?.setShadows(next)
    postfx?.configure(next)
    setNeonBloom(next.bloom)
    postfx?.setSize(window.innerWidth, window.innerHeight)
  }
}
bloxity.onSetting(applySetting)
bloxity.init()

// --- Renderer ---------------------------------------------------------------
const preset = graphicsPreset(bloxity.settings.graphics_quality)
renderer = new WebGLRenderer({ antialias: preset.antialias, powerPreference: 'high-performance' })
renderer.outputColorSpace = SRGBColorSpace
renderer.toneMapping = NeutralToneMapping
renderer.toneMappingExposure = RENDER.exposure
renderer.shadowMap.enabled = preset.shadows
renderer.shadowMap.type = PCFSoftShadowMap
renderer.info.autoReset = false // counted per frame, over every pass
renderer.setPixelRatio(Math.min(window.devicePixelRatio, preset.dpr))
document.body.appendChild(renderer.domElement)
installInput(() => bloxity.showMenu(), renderer.domElement) // Esc opens the portal menu

const scene = new Scene()
const camera = new PerspectiveCamera(CAMERA.fov, 1, CAMERA.near, CAMERA.far)
postfx = createPostFx(renderer, scene, camera)
postfx.configure(preset)

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight)
  postfx.setSize(window.innerWidth, window.innerHeight)
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
}
window.addEventListener('resize', resize)
resize()

for (const key of Object.keys(bloxity.settings)) applySetting(key, bloxity.settings[key])

// --- Physics + ground + sky --------------------------------------------------
bloxity.loadingStep('Starting physics')
await initPhysics()

lighting = createLighting(scene, renderer, preset)
const clouds = createClouds(scene)
const t1 = performance.now()
const school = buildSchool(scene)
const buildMs = performance.now() - t1
setPortraitRenderer(renderer)
const debug = (debugRef = createDebug(renderer))
debug.fps(bloxity.settings.show_fps)
onKey('F3', debug.toggle)
createPlayerBody()
syncYawToPlayer()

// --- The game: everybody in the room, HUD, rules (game.js) ---------------------------------------
let calm = false // reduced motion: the system setting, or the game's own option
const game = createGame({ scene, camera, school, calm: () => calm })
gameRef = game
const quality = createQuality((next) => { step = next; applySetting('graphics_quality', bloxity.settings.graphics_quality) })
applySetting('graphics_quality', bloxity.settings.graphics_quality)
const applyCalm = (on) => { calm = on; setCalm(on); game.hud.ui.classList.toggle('calm', on) }
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
applyCalm(reduce.matches)
reduce.addEventListener?.('change', (e) => applyCalm(e.matches))
game.options = () => [{ icon: 'eye', name: 'Reduced motion', text: 'No camera shake, confetti or fast cuts', on: calm, toggle: () => { applyCalm(!calm); try { localStorage.setItem('calm', calm ? '1' : '0') } catch { /* storage blocked */ } } }]
try { const c = localStorage.getItem('calm'); if (c) applyCalm(c === '1') } catch { /* storage blocked */ }
bloxity.onReservedAreas(game.hud.setReserved)

// The look other players draw us with; sent on join and again after every avatar editor change.
const myLook = () => (bloxity.authState.user || bloxity.getEquippedAvatar() ? JSON.stringify({ equipped: bloxity.getEquippedAvatar(), proportions: bloxity.getProportions(), skin: bloxity.getSkinTextureUrl() }) : '')
let lookTimer = 0
const sendLook = () => { clearTimeout(lookTimer); lookTimer = setTimeout(() => send('avatar', { v: myLook() }), 250) }
bloxity.onAvatarChanged(sendLook)
bloxity.onProportionsChanged(sendLook)
let started = false, account = null
bloxity.subscribeAuth((s) => {
  if (!s.ready) return
  const id = s.user?._id ?? ''
  if (!started) { started = true; account = id; connect(() => ({ name: bloxity.displayName(), avatar: myLook() })); return }
  if (id !== account) { account = id; send('identify', { token: bloxity.getToken(), name: bloxity.displayName() }); sendLook() }
})
bloxity.onAdBreak((on) => { audio.setMuted(on); game.adBreak(on) })
bloxity.onRespawnRequest(() => { if (!player.locked && !player.ride) respawn() })

// --- Modes + keys --------------------------------------------------------------
installTouch({ mode: toggleMode })

// --- Loop -------------------------------------------------------------------
// Everyone who can push a door open.
const people = []
function movers() {
  people.length = 0
  people.push(player.renderPosition)
  for (const v of game.actors.views.values()) if (v.speed > 0.4) people.push(v.pos)
  return people
}
const mirror = createMirror(renderer, scene, game.hud.hud)
const clock = new Clock()
let shownLoading = true
let readySince = 0
let bootMs = 0

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1) // clamp huge frames (tab switch, breakpoint)
  const t0 = performance.now()

  stepPhysics(dt) // runs the player controller + world at the fixed rate, interpolates bodies
  interpolatePlayer()

  const p = player.renderPosition
  updateCamera(camera, dt)
  clouds.update(dt)
  school.update(dt, camera, p, movers())
  game.update(dt)
  lighting.update(dt, p)
  renderer.info.reset()
  postfx.render()
  const mine = game.actors.get(net.id)
  mirror.render(game.rearView(), p, player.facing, mine?.group)
  debug.frame(dt * 1000, performance.now() - t0)

  if (!shownLoading) quality.frame(dt)

  // Loading ends once the scene has drawn and the room answered (3 s at most: the lobby is walkable).
  if (shownLoading) {
    readySince += dt
    if (net.status === 'online' || readySince > 3) {
      shownLoading = false
      bootMs = performance.now()
      bloxity.notifyFirstFrame()
    }
  }
})

window.addEventListener('beforeunload', bloxity.teardown)

// Dev-only console hook, e.g. __game.teleport(-24, 0, 6, Math.PI / 2)
if (import.meta.env.DEV) {
  const teleport = (x, y, z, facing = player.facing) => {
    resetPlayer({ x, y, z }, facing)
    syncYawToPlayer()
  }
  window.__game = { buildMs, bootMs: () => bootMs, player, scene, renderer, camera, postfx, bodies: bodyCount, school, debug, lighting, quality, game, net, audio, toggleMode, teleport }
}
