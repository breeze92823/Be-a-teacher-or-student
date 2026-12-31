// Match rules and balance, shared by the server (decides) and the client (shows).
export const SLOTS = 16
export const CLASS_SIZE = 8 // 1 teacher + 7 students
export const TIMES = { lobby: 25, lobbyReady: 5, roulette: 7.5, results: 14, break: 4 }
export const MOVE = { walk: 5.4, run: 8.4, cart: 13, slack: 1.45, bike: 10.5 }

export const HEARTS = 3
export const CHAOS_BAR = 120
export const ACTIONS = {
  burger: { hold: 3, chaos: 9, sus: 1 }, pizza: { hold: 2.2, chaos: 6.5, sus: 1 }, milk: { hold: 1.4, chaos: 3.5, sus: 0.8 },
  note: { hold: 0.9, chaos: 7, cd: 5, range: 7, sus: 1 }, paper: { chaos: 8, mate: 4.5, miss: 1, cd: 6, sus: 1.3 },
  whistle: { chaos: 10, cd: 20, sus: 1.6 }, stand: { perSec: 1.1, sus: 0.55 }, phone: { chaos: 8, cd: 45, sus: 1 },
  peek: { hold: 1.6, chaos: 6, sus: 1.1 }, fake: { chaos: 8 }, boom: { chaos: 11, sus: 1.2 }, honk: { chaos: 4, sus: 0.8 }, splat: { chaos: 6, sus: 1 },
  foodfight: { chaos: 7, cd: 4, sus: 1.2 }, prank: { chaos: 8, sus: 1 }, skip: { chaos: 6, sus: 1 },
}
export const FOODS = ['burger', 'pizza', 'milk']
export const VISION = { range: 15, near: 3.2, cone: 0.62, fillNear: 95, fillFar: 34, drain: 26, grace: 1.1 } // cone = cos of half angle; fill in %/s
export const CATCH = { range: 13, wrongChaos: 14, cooldown: 2.2, safe: 6 } // safe = s a student can't be caught again
export const THROW = { speed: 13, gravity: 13, eye: 1.45, max: 2.2 }
export const DETENTION = { time: 24, perLine: 3.2, lines: 6, sneakHold: 1.6 }

// room: where the class goes ('home' = its homeroom). secs, teacher target (tasks for +1).
export const PERIODS = {
  attendance: { name: 'Attendance', icon: 'clipboard', room: 'home', secs: 95, target: 8, tint: '#1a73d1' },
  maths: { name: 'Maths', icon: 'maths', room: 'home', kind: 'lesson', secs: 100, target: 8, subject: 'maths' },
  english: { name: 'English', icon: 'book', room: 'home', kind: 'lesson', secs: 100, target: 8, subject: 'english' },
  geography: { name: 'Geography', icon: 'globe', room: 'home', kind: 'lesson', secs: 100, target: 8, subject: 'geography' },
  history: { name: 'History', icon: 'castle', room: 'home', kind: 'lesson', secs: 100, target: 8, subject: 'history' },
  test: { name: 'Test', icon: 'test', room: 'home', secs: 105, target: 7 },
  marking: { name: 'Marking', icon: 'marking', room: 'home', secs: 95, target: 14 },
  principal: { name: 'Principal', icon: 'rosette', room: 'home', secs: 100, target: 6 },
  science: { name: 'Science', icon: 'flask', room: 'c2', secs: 110, target: 6, subject: 'science' },
  art: { name: 'Art', icon: 'palette', room: 'c3', secs: 105, target: 12, subject: 'art' },
  music: { name: 'Music', icon: 'music', room: 'c3', secs: 100, target: 3, subject: 'music' },
  pe: { name: 'PE', icon: 'ball', room: 'playground', secs: 110, target: 9, subject: 'sport', free: true },
  lunch: { name: 'Lunch', icon: 'lunch', room: 'canteen', secs: 105, target: 12, subject: 'cooking', free: true },
  recess: { name: 'Break', icon: 'swing', room: 'playground', secs: 95, target: 6, free: true },
  home: { name: 'Home Time', icon: 'bell', room: 'home', secs: 90, target: 7, free: true },
}
// First matches use the gentler periods; the rest open with player level.
export const POOL = ['maths', 'english', 'geography', 'history', 'test', 'marking', 'principal', 'science', 'art', 'music', 'pe', 'lunch', 'recess']
export const PERIOD_LEVEL = { geography: 2, history: 4, music: 3, principal: 3, marking: 2 }
export const HOMEROOM = ['c1', 'c3']

export const PERKS = {
  rearview: { name: 'Rear View', role: 'teacher', price: 290, secs: 45, text: 'See behind you' },
  seating: { name: 'Seating Plan', role: 'teacher', price: 200, secs: 60, text: 'Names and troublemakers above every desk' },
  quiet: { name: 'Quiet Time', role: 'teacher', price: 250, secs: 20, text: 'Mischief makes half the chaos' },
  coffee: { name: 'Strong Coffee', role: 'teacher', price: 210, secs: 45, text: 'Walk faster and spot mischief sooner' },
  dummy: { name: 'Desk Dummy', role: 'student', price: 280, secs: 30, text: 'A dummy covers for you while you roam' },
  double: { name: 'Double Trouble', role: 'student', price: 340, secs: 25, text: 'Twice the chaos' },
  heart: { name: 'Extra Heart', role: 'student', price: 240, secs: 0, text: 'One more heart' },
  sneakers: { name: 'Soft Shoes', role: 'student', price: 220, secs: 40, text: 'Suspicion fills half as fast' },
}
export const SWAP_PRICE = 230

export const EVENTS = {
  fire: { name: 'Fire Drill', icon: 'fire', secs: 32, text: 'Get to the assembly point by the flag!' },
  inspection: { name: 'School Inspection', icon: 'eye', secs: 40, text: 'Tasks and catches pay double' },
  pet: { name: 'Lost Hamster', icon: 'paw', secs: 60, text: 'Find Biscuit the hamster!' },
  snow: { name: 'Snow Day', icon: 'snow', secs: 90, text: 'Paper is now snowballs: extra chaos' },
  sports: { name: 'Sports Day', icon: 'medal', secs: 100, text: 'Sports pay double' },
  fair: { name: 'Science Fair', icon: 'flask', secs: 100, text: 'Science pays double' },
}

// Stations: kind = the minigame the client opens; secs = the shortest honest time; subject = mastery it trains.
export const ACTIVITIES = {
  chem: { name: 'Mix chemicals', kind: 'mix', secs: 4, subject: 'science' },
  volcano: { name: 'Erupt the volcano', kind: 'timing', secs: 2.5, subject: 'science' },
  circuit: { name: 'Build a circuit', kind: 'circuit', secs: 3, subject: 'science' },
  magnet: { name: 'Sort the metals', kind: 'sort', secs: 4, subject: 'science' },
  microscope: { name: 'Use the microscope', kind: 'focus', secs: 2.5, subject: 'science' },
  paint: { name: 'Paint a picture', kind: 'paint', secs: 6, subject: 'art' },
  piano: { name: 'Play the piano', kind: 'rhythm', secs: 10, subject: 'music' },
  drums: { name: 'Play the drums', kind: 'rhythm', secs: 10, subject: 'music' },
  xylophone: { name: 'Play the xylophone', kind: 'rhythm', secs: 10, subject: 'music' },
  guitar: { name: 'Play the guitar', kind: 'rhythm', secs: 10, subject: 'music' },
  cook: { name: 'Cook a meal', kind: 'mix', secs: 4, subject: 'cooking' },
  papers: { name: 'Mark papers', kind: 'marking', secs: 5, subject: 'maths' },
  hoops: { name: 'Shoot hoops', kind: 'timing', secs: 2.5, subject: 'sport' },
  longjump: { name: 'Long jump', kind: 'timing', secs: 2, subject: 'sport' },
  race: { name: 'Run a race', kind: 'race', secs: 9, subject: 'sport' },
  wash_car: { name: 'Wash the car', kind: 'scrub', secs: 4, subject: 'cooking' },
  coffee: { name: 'Drink a coffee', kind: 'instant', secs: 0 },
  cookies: { name: 'Sneak a cookie', kind: 'instant', secs: 0 },
  swing: { name: 'Swing', kind: 'ride', secs: 0 },
  slide: { name: 'Slide', kind: 'ride', secs: 0 },
  wash: { name: 'Wash hands', kind: 'instant', secs: 0 },
  bell: { name: 'Ring the bell', kind: 'instant', secs: 0 },
  announce: { name: 'Make an announcement', kind: 'instant', secs: 0 },
  hide: { name: 'Hide', kind: 'hide', secs: 0 },
  notice: { name: 'Read the notices', kind: 'window', window: 'quests' },
  quests: { name: 'Quest board', kind: 'window', window: 'quests' },
  menu: { name: 'Get some food', kind: 'instant', secs: 0 },
  trophies: { name: 'Trophies', kind: 'window', window: 'collection' },
  upgrades: { name: 'Teacher upgrades', kind: 'window', window: 'shop' },
  bike: { name: 'Ride a bike', kind: 'vehicle', vehicle: 'bike' },
  kart: { name: 'Drive the go-kart', kind: 'vehicle', vehicle: 'kart' },
  park: { name: 'Park the car', kind: 'vehicle', vehicle: 'car' },
}
export const RECIPES = { // three colours in any order -> result
  'blue,red,yellow': 'Rainbow Fizz', 'blue,blue,green': 'Ocean Slime', 'red,red,yellow': 'Lava Lamp', 'green,yellow,yellow': 'Glow Goo', 'blue,green,yellow': 'Bubble Storm', 'green,green,red': 'Bouncy Putty', 'blue,red,red': 'Purple Mist', 'blue,yellow,yellow': 'Lemon Sky',
}
export const MIX = ['red', 'blue', 'green', 'yellow']

export const BOT_NAMES = ['Penny', 'Ollie', 'Gus', 'Lulu', 'Zoe', 'Daisy', 'Theo', 'Ruby', 'Max', 'Ivy', 'Finn', 'Nora', 'Leo', 'Mabel', 'Kai', 'Poppy', 'Hugo', 'Tess', 'Arlo', 'Wren']
export const TEACHER_NAMES = ['Mr Maple', 'Ms Finch', 'Mr Button', 'Mrs Plum', 'Mr Quill', 'Ms Clover']
export const PERSONALITY = { // act: seconds between tries, risk: chance to act while watched, work: answer skill, slow: reaction s
  sneaky: { act: 21, risk: 0.06, work: 0.7, slow: 0.7 }, clown: { act: 15, risk: 0.42, work: 0.45, slow: 0.5 },
  good: { act: 60, risk: 0.03, work: 0.92, slow: 0.6 }, sleepy: { act: 38, risk: 0.22, work: 0.55, slow: 2.2 },
}

// Where a thrown object is after t seconds, and the launch velocity for a view.
export function throwVelocity(yaw, pitch) {
  const p = Math.max(-0.5, Math.min(1.1, pitch)), c = Math.cos(p) * THROW.speed
  return { x: Math.sin(yaw) * c, y: Math.sin(p) * THROW.speed + 1.6, z: Math.cos(yaw) * c }
}
export function throwPoint(from, v, t, out = {}) {
  out.x = from.x + v.x * t; out.y = from.y + v.y * t - (THROW.gravity * t * t) / 2; out.z = from.z + v.z * t
  return out
}
export const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b))
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
