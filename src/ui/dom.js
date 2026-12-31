// Tiny DOM helpers. h('div.cls', { onclick }, ...children) builds elements; strings are always
// text, never HTML (player names come from the network). `raw` is for our own icon markup.
export function h(sel, props, ...kids) {
  const [tag, ...cls] = sel.split('.')
  const e = document.createElement(tag || 'div')
  if (cls.length) e.className = cls.join(' ')
  if (props && (typeof props !== 'object' || props instanceof Node || props.raw !== undefined || Array.isArray(props))) { kids.unshift(props); props = null }
  for (const k in props || {}) { if (k === 'style') e.style.cssText = props.style; else if (k.startsWith('on')) e.addEventListener(k.slice(2), props[k]); else if (k in e && k !== 'list') e[k] = props[k]; else e.setAttribute(k, props[k]) }
  add(e, kids)
  return e
}
function add(e, kids) {
  for (const k of kids.flat(3)) {
    if (k === null || k === undefined || k === false) continue
    if (k.raw !== undefined) { const t = document.createElement('template'); t.innerHTML = k.raw; e.append(t.content) } else e.append(k instanceof Node ? k : String(k))
  }
}
export const fill = (e, ...kids) => { e.textContent = ''; add(e, kids); return e }
// A press that works the same for finger and mouse, without click delay.
export function press(e, down, up) {
  e.addEventListener('pointerdown', (ev) => {
    if (ev.button) return
    ev.preventDefault()
    ev.stopPropagation()
    try { e.setPointerCapture(ev.pointerId) } catch { /* pointer gone */ }
    down(ev)
  })
  if (up) for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, up)
  e.addEventListener('keydown', (ev) => ev.preventDefault())
  return e
}
export const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
export const short = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${(n / 1e3).toFixed(1)}K` : Math.floor(n).toLocaleString('en-US'))
