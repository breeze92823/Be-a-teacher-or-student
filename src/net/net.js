// Connection to the game server. Every connection resolves an endpoint through the Bloxity
// matchmaker and builds a NEW Client (docs). Short drops are resumed by the Colyseus SDK; when
// that fails, net resolves again and rejoins with backoff.
import { Client } from '@colyseus/sdk'
import * as bloxity from '../bloxity.js'
import { DEV_MODE } from '../config.js'

const LOCAL = import.meta.env.DEV ? import.meta.env.VITE_SERVER_URL || 'ws://localhost:2567' : ''
const BACKOFF = [1, 2, 4, 6, 8, 8, 8, 8, 8, 8] // about 60 s in all: a cold start can take 45 s
const listeners = new Map()
export const net = { room: null, id: '', status: 'offline', ping: 0, tries: 0 }

export const on = (type, fn) => { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); return () => listeners.get(type).delete(fn) }
const emit = (type, msg) => { for (const fn of listeners.get(type) || []) { try { fn(msg) } catch (err) { console.error(`[net] ${type}`, err) } } }
const setStatus = (s) => { if (net.status !== s) { net.status = s; emit('status', s) } }
export const send = (type, msg) => { if (net.status === 'online') net.room?.send(type, msg) }

let options = () => ({})
let wanted = false
let relay = ''
let launch = bloxity.launchRoomId()

async function join() {
  const opts = { ...options(), token: bloxity.getToken() || undefined }
  // Open Rooms or a friend's invite: that very room first, matchmaking when it is gone or full.
  if (launch && bloxity.canResolveServer()) {
    const id = launch
    launch = ''
    try {
      const at = await bloxity.locateRoom(id)
      if (at) { relay = at.relayRoomId || ''; return await new Client(at.endpoint).joinById(at.roomId, opts) }
    } catch (err) { console.info('[net] that room is not available', err?.message) }
  }
  if (!LOCAL || (!DEV_MODE && bloxity.canResolveServer() && !import.meta.env.DEV)) {
    const { endpoint, relayRoomId } = await bloxity.resolveServerEndpoint(bloxity.authState.user?._id)
    relay = relayRoomId || ''
    return new Client(endpoint).joinOrCreate('school', opts)
  }
  let dev = ''
  try { dev = new URLSearchParams(location.search).get('dev') || localStorage.getItem('dev-id') || ''; if (!dev) localStorage.setItem('dev-id', (dev = `dev-${Math.random().toString(36).slice(2, 10)}`)) } catch { /* storage blocked */ }
  const make = /[?&]solo/.test(location.search) ? 'create' : 'joinOrCreate' // ?solo: a room of your own (dev only)
  return new Client(LOCAL)[make]('school', { ...opts, dev: dev.startsWith('dev-') ? dev : `dev-${dev}` })
}

export async function connect(getOptions) {
  if (getOptions) options = getOptions
  wanted = true
  for (net.tries = 0; wanted; net.tries++) {
    setStatus(net.tries ? 'retrying' : 'connecting')
    try {
      const room = await join()
      attach(room)
      return true
    } catch (err) {
      console.info('[net] connect failed:', err?.message || err)
      if (net.tries >= BACKOFF.length) break
      await new Promise((r) => setTimeout(r, BACKOFF[net.tries] * 1000))
    }
  }
  if (wanted) setStatus('failed')
  return false
}
export function disconnect() { wanted = false; net.room?.leave(); net.room = null; setStatus('offline') }

function attach(room) {
  net.room = room
  room.onMessage('*', (type, msg) => {
    if (type === 'welcome') { net.id = msg.id; setStatus('online'); bloxity.updateRoom(relay ? `${relay}~${room.roomId}` : room.roomId) }
    emit(type, msg)
  })
  room.onDrop(() => net.room === room && setStatus('dropped'))
  room.onReconnect(() => net.room === room && setStatus('online'))
  room.onError((code, message) => console.warn('[net] room error', code, message))
  room.onLeave((code) => {
    if (net.room !== room) return
    net.room = null
    bloxity.updateRoom('')
    if (!wanted) return
    console.info('[net] left the room', code)
    connect() // the server went away or the resume failed: find another
  })
}
