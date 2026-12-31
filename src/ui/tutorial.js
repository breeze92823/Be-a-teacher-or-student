// First match in each role: a handful of tips that wait for the player to do the thing (or 11 s).
import { h, fill, press } from './dom.js'
import { icon } from './icons.js'

const TIPS = {
  student: [
    ['face_s', 'You are a student. Fill the chaos bar without being caught!', 'any'],
    ['drawer', 'Open your drawer and hold to eat a snack.', 'eat'],
    ['eye', 'When the eye meter fills, STOP. A full meter costs a heart.', 'any'],
    ['paper', 'Take a paper ball, aim, and throw it.', 'throw'],
    ['note', 'Pass a note: look at a classmate, then press Pass it.', 'note'],
  ],
  teacher: [
    ['face_t', 'You are the teacher. Finish the task card to score a point.', 'task'],
    ['run', 'Walk round the desks. Mischief stops when you look!', 'any'],
    ['eye', 'See someone eating, throwing or whistling? Face them and press Catch!', 'catch'],
    ['quiet', 'Careful: accusing somebody who is working helps the students.', 'any'],
  ],
}
export function createTutorial(layer, send) {
  let el = null, list = null, i = 0, t = 0, role = ''
  const stop = (finished) => { el?.remove(); el = null; list = null; if (finished) send('shop', { k: 'tutorial', role }) }
  const show = () => {
    el?.remove()
    if (i >= list.length) return stop(true)
    t = 0
    const [ic, text] = list[i]
    el = h('div.tut', { raw: icon(ic) }, h('span', text), press(h('button.btn.grey', 'Skip'), () => stop(true)))
    layer.append(el)
  }
  return {
    get on() { return !!list },
    start(r) { if (list) return; role = r; list = TIPS[r]; i = 0; show() },
    did(what) { if (list && list[i]?.[2] === what) { i++; show() } },
    tick(dt) { if (!list) return; t += dt; if (t > (list[i][2] === 'any' ? 5.5 : 11)) { i++; show() } },
    stop: () => stop(false),
  }
}
void fill
