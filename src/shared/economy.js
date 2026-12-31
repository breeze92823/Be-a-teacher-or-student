// Progression catalogue. The only currency is Cash, earned by playing. Tuned with `npm run sim`.
export const LEVEL_MAX = 50
export const xpForLevel = (l) => (l <= 15 ? 50 + 19 * l : 335 + 51 * (l - 15)) // XP from level l to l+1
export const levelOf = (xp) => { let l = 1; while (l < LEVEL_MAX && xp >= xpForLevel(l)) xp -= xpForLevel(l++); return { level: l, into: xp, need: l < LEVEL_MAX ? xpForLevel(l) : 0 } }
export const LEVEL_CASH = (l) => 25 + l * 5

export const PAY = { match: 38, win: 30, draw: 15, mvp: 20, perPoint: 7, chaosPer: 0.22, grade: 1.6, catch: 5, task: 0.8, activity: 2, activityStar: 3, xpMatch: 60, xpPeriod: 24, xpWin: 35, xpGrade: 9, xpCatch: 14, xpTask: 4, xpChaos: 0.8, xpActivity: 6, xpStar: 5 }

// --- Skills: one point per level in that role --------------------------------------------------
export const SKILL_MAX = 8
export const SKILLS = {
  eyes: { role: 'teacher', name: 'Eagle Eyes', icon: 'eye', text: '+4% sight range', per: 0.04 },
  sharp: { role: 'teacher', name: 'Sharp Mind', icon: 'bulb', text: 'Suspicion fills 5% faster', per: 0.05 },
  stride: { role: 'teacher', name: 'Quick March', icon: 'shoe', text: '+2.5% walking speed', per: 0.025 },
  calm: { role: 'teacher', name: 'Calm Voice', icon: 'quiet', text: 'Class chaos grows 3% slower', per: 0.03 },
  fair: { role: 'teacher', name: 'Fair Play', icon: 'scales', text: 'Wrong accusations hurt 10% less', per: 0.1 },
  tutor: { role: 'teacher', name: 'Star Tutor', icon: 'cash', text: '+3% teacher Cash', per: 0.03 },
  sneaky: { role: 'student', name: 'Sneaky', icon: 'mask', text: 'Suspicion fills 4% slower', per: 0.04 },
  appetite: { role: 'student', name: 'Big Appetite', icon: 'lunch', text: 'Eat 5% faster', per: 0.05 },
  whisper: { role: 'student', name: 'Whisperer', icon: 'note', text: 'Notes reach 5% further', per: 0.05 },
  pitcher: { role: 'student', name: 'Pitcher', icon: 'paper', text: 'Paper makes 5% more chaos', per: 0.05 },
  lungs: { role: 'student', name: 'Big Lungs', icon: 'whistle', text: 'Whistle is ready 5% sooner', per: 0.05 },
  charm: { role: 'student', name: 'Charmer', icon: 'cash', text: '+3% student Cash', per: 0.03 },
}
// --- Permanent upgrades (Cash) --------------------------------------------------------------------
export const UPGRADES = {
  wallet: { name: 'Bigger Wallet', icon: 'cash', text: '+5% Cash from everything', per: 0.05, base: 380 },
  brain: { name: 'Study Notes', icon: 'book', text: '+5% XP from everything', per: 0.05, base: 340 },
  shoes: { name: 'Running Shoes', icon: 'shoe', text: '+2% speed outdoors', per: 0.02, base: 260 },
  lucky: { name: 'Lucky Charm', icon: 'clover', text: '+6% sticker chance', per: 0.06, base: 300 },
  perks: { name: 'Perk Club', icon: 'tag', text: 'Match perks cost 5% less', per: 0.05, base: 320 },
  rest: { name: 'Good Behaviour', icon: 'clock', text: 'Detention is 6% shorter', per: 0.06, base: 220 },
}
export const UPGRADE_MAX = 5
export const upgradePrice = (id, tier) => Math.round((UPGRADES[id].base * Math.pow(1.8, tier)) / 10) * 10

// --- Items: slot, price, level (highest of the two roles), prestige ---------------------------------
const list = (slot, rows) => rows.map(([id, name, price, level = 1, color = '#23a592', prestige = 0]) => ({ id, slot, name, price, level, color, prestige }))
export const ITEMS = [
  ...list('uniform', [['tie_red', 'Red Tie', 0, 1, '#e8402f'], ['tie_blue', 'Blue Tie', 100, 1, '#3f8efc'], ['sash_green', 'Helper Sash', 260, 3, '#37b36b'], ['bow_yellow', 'Yellow Bow', 380, 6, '#ffc72e'], ['scarf_house', 'House Scarf', 610, 10, '#c43b2e'], ['tie_rainbow', 'Rainbow Tie', 990, 16, '#ff7fb2'], ['cape_star', 'Star Cape', 1550, 24, '#5b48d6'], ['sash_gold', 'Prefect Sash', 1950, 34, '#e8b62e'], ['cape_royal', 'Royal Cape', 2400, 44, '#8f1d4f'], ['cape_nova', 'Nova Cape', 2950, 1, '#20c5e8', 1]]),
  ...list('prop', [['pencil', 'Pencil', 0, 1, '#ffc72e'], ['ruler', 'Wooden Ruler', 110, 2, '#d99a5b'], ['apple', 'Shiny Apple', 240, 4, '#f2503b'], ['lollipop', 'Giant Lollipop', 400, 8, '#ff7fb2'], ['globe', 'Pocket Globe', 680, 13, '#4aa8e8'], ['trumpet', 'Trumpet', 1100, 20, '#e8b62e'], ['bear', 'Class Bear', 1600, 28, '#a86b3c'], ['wand', 'Magic Pointer', 2000, 38, '#8f5bd8'], ['torch', 'Champion Torch', 2700, 1, '#ff8a2e', 1]]),
  ...list('throwable', [['paper', 'Paper Ball', 0, 1, '#ffffff'], ['plane', 'Paper Plane', 160, 2, '#dff1ff'], ['sock', 'Smelly Sock', 320, 5, '#8fd6bd'], ['tomato', 'Tomato', 530, 9, '#e8402f'], ['bubble', 'Bubble Ball', 870, 15, '#8fd9ff'], ['jelly', 'Jelly Cube', 1350, 22, '#ff5fa8'], ['duck', 'Rubber Duck', 1750, 31, '#ffd23f'], ['star', 'Falling Star', 2200, 42, '#fff08a'], ['comet', 'Comet', 2850, 1, '#7ae0ff', 1]]),
  ...list('desk', [['d_wood', 'Wooden Desk', 0, 1, '#f2a45e'], ['d_mint', 'Mint Desk', 250, 3, '#8edabf'], ['d_sky', 'Sky Desk', 470, 7, '#6cc3f0'], ['d_candy', 'Candy Desk', 810, 12, '#ff9ec4'], ['d_lava', 'Lava Desk', 1300, 19, '#f0512e'], ['d_space', 'Space Desk', 1750, 27, '#3a3f9e'], ['d_gold', 'Golden Desk', 2300, 40, '#f0b429'], ['d_crystal', 'Crystal Desk', 3000, 1, '#9ff0ff', 1]]),
  ...list('drawer', [['w_red', 'Red Drawer', 0, 1, '#f2503b'], ['w_blue', 'Blue Drawer', 150, 2, '#4aa8e8'], ['w_star', 'Starry Drawer', 430, 6, '#2b2f7a'], ['w_jungle', 'Jungle Drawer', 740, 11, '#2f9a4c'], ['w_treasure', 'Treasure Drawer', 1500, 23, '#c98a2e'], ['w_disco', 'Disco Drawer', 1900, 36, '#c04ae0']]),
  ...list('room', [['r_classic', 'Classic Classroom', 0, 1, '#23a592'], ['r_ocean', 'Ocean Classroom', 560, 5, '#2f86d6'], ['r_forest', 'Forest Classroom', 1050, 12, '#4c9a3c'], ['r_sunset', 'Sunset Classroom', 1650, 21, '#f0803c'], ['r_berry', 'Berry Classroom', 2050, 30, '#b8408f'], ['r_night', 'Night Classroom', 2650, 41, '#3c3a8a'], ['r_royal', 'Royal Classroom', 3350, 1, '#a8842a', 1]]),
  ...list('vehicle', [['v_red', 'Red Kart', 0, 1, '#e8402f'], ['v_blue', 'Blue Kart', 740, 8, '#3f8efc'], ['v_taxi', 'Taxi Kart', 1500, 17, '#ffc72e'], ['v_shark', 'Shark Kart', 1950, 26, '#6d8aa8'], ['v_bee', 'Bee Kart', 2550, 37, '#f5b800'], ['v_rocket', 'Rocket Kart', 3200, 47, '#e85fd0'], ['v_ufo', 'UFO Kart', 4000, 1, '#6cf0b8', 1]]),
]
export const ITEM = Object.fromEntries(ITEMS.map((i) => [i.id, i]))
export const SLOT_DEFAULT = Object.fromEntries(ITEMS.filter((i) => !i.price).map((i) => [i.slot, i.id]))
export const SLOT_NAMES = { uniform: 'Uniform', prop: 'Props', throwable: 'Throwables', desk: 'Desks', drawer: 'Drawers', room: 'Classrooms', vehicle: 'Vehicles' }

// --- Mastery -------------------------------------------------------------------------------------------
export const SUBJECTS = { maths: 'Maths', english: 'English', geography: 'Geography', history: 'History', science: 'Science', art: 'Art', music: 'Music', sport: 'Sport', cooking: 'Cooking' }
export const MASTERY_MAX = 20
export const masteryNeed = (l) => 6 + l * 4 + Math.round(l * l * 0.3) // points from level l to l+1
export const masteryOf = (p) => { let l = 0; while (l < MASTERY_MAX && p >= masteryNeed(l)) p -= masteryNeed(l++); return { level: l, into: p, need: l < MASTERY_MAX ? masteryNeed(l) : 0 } }
export const MASTERY_CASH = (l) => 20 + l * 9

// --- Stickers: six sets of six ----------------------------------------------------------------------------
export const STICKER_SETS = {
  animals: ['Fox', 'Owl', 'Frog', 'Whale', 'Bee', 'Panda'], space: ['Rocket', 'Moon', 'Star', 'Comet', 'Alien', 'Saturn'], snacks: ['Donut', 'Apple', 'Cookie', 'Melon', 'Cupcake', 'Cheese'],
  sports: ['Ball', 'Medal', 'Whistle', 'Racket', 'Skates', 'Cup'], school: ['Pencil', 'Book', 'Ruler', 'Globe', 'Bell', 'Bus'], magic: ['Wand', 'Potion', 'Crown', 'Dragon', 'Gem', 'Castle'],
}
export const STICKERS = Object.entries(STICKER_SETS).flatMap(([set, names]) => names.map((name, i) => ({ id: `${set}${i}`, set, name, weight: [30, 24, 18, 13, 9, 6][i] })))
export const STICKER_SET_CASH = 450
// Yearbook: every second match becomes a page that remembers it.
export const YEARBOOK = { every: 2, max: 100, cash: 20 }
export const STICKER_CHANCE = 0.2

// --- Quests ---------------------------------------------------------------------------------------------------
export const QUESTS = {
  daily: [
    { id: 'play', stat: 'matches', n: 2, text: 'Play {n} matches', cash: 90, xp: 80 }, { id: 'chaos', stat: 'chaos', n: 120, text: 'Cause {n} chaos', cash: 90, xp: 80 }, { id: 'catch', stat: 'catches', n: 3, text: 'Catch {n} students', cash: 100, xp: 90 },
    { id: 'grades', stat: 'grades', n: 8, text: 'Earn {n} good grades', cash: 80, xp: 80 }, { id: 'tasks', stat: 'tasks', n: 15, text: 'Finish {n} teacher tasks', cash: 90, xp: 90 }, { id: 'eat', stat: 'eaten', n: 5, text: 'Eat {n} secret snacks', cash: 70, xp: 60 },
    { id: 'notes', stat: 'notes', n: 4, text: 'Pass {n} notes', cash: 70, xp: 60 }, { id: 'paper', stat: 'paperHits', n: 3, text: 'Hit {n} targets with paper', cash: 80, xp: 70 }, { id: 'fun', stat: 'activities', n: 6, text: 'Do {n} school activities', cash: 90, xp: 80 }, { id: 'sport', stat: 'sport', n: 3, text: 'Do {n} sports activities', cash: 80, xp: 70 },
  ],
  weekly: [
    { id: 'wins', stat: 'wins', n: 8, text: 'Win {n} matches', cash: 700, xp: 600 }, { id: 'wchaos', stat: 'chaos', n: 900, text: 'Cause {n} chaos', cash: 650, xp: 600 }, { id: 'wcatch', stat: 'catches', n: 20, text: 'Catch {n} students', cash: 700, xp: 650 }, { id: 'wfun', stat: 'activities', n: 40, text: 'Do {n} school activities', cash: 650, xp: 600 },
  ],
}
export const DAILY_QUESTS = 3
// --- Daily reward (7 days) and playtime gifts (minutes) ------------------------------------------------------------
export const DAILY = [{ cash: 80 }, { cash: 110 }, { stickers: 2 }, { cash: 170 }, { perk: 1 }, { cash: 240, stickers: 1 }, { cash: 500, stickers: 3 }]
export const GIFTS = [{ min: 3, cash: 20 }, { min: 7, stickers: 1 }, { min: 11, cash: 20 }, { min: 15, cash: 25 }, { min: 20, stickers: 1 }, { min: 25, perk: 1 }, { min: 30, cash: 30 }, { min: 35, stickers: 1 }, { min: 40, cash: 40 }, { min: 45, cash: 40 }, { min: 50, stickers: 1 }, { min: 55, cash: 50 }, { min: 60, cash: 100, stickers: 2 }]

// --- Achievements: a stat reaching each step ------------------------------------------------------------------------
export const ACHIEVEMENTS = [
  ['matches', 'School Days', 'Play {n} matches', [1, 5, 15, 40, 80, 150]], ['wins', 'Winner', 'Win {n} matches', [1, 5, 12, 30, 60, 100]], ['catches', 'Sharp Eyes', 'Catch {n} students', [1, 10, 40, 100, 200, 350]], ['tasks', 'Hard Worker', 'Finish {n} teacher tasks', [10, 80, 300, 900, 2000, 4000]],
  ['chaos', 'Troublemaker', 'Cause {n} chaos', [50, 500, 1800, 5000, 10000, 18000]], ['eaten', 'Snack Time', 'Eat {n} secret snacks', [1, 15, 50, 130, 260, 450]], ['notes', 'Pen Pal', 'Pass {n} notes', [1, 20, 80, 200, 400, 700]], ['paperHits', 'Good Aim', 'Hit {n} targets', [1, 15, 60, 160, 320, 550]],
  ['grades', 'Star Pupil', 'Earn {n} good grades', [5, 40, 150, 400, 800, 1400]], ['escapes', 'Great Escape', 'Sneak out of detention {n} times', [1, 3, 8, 16, 30, 50]], ['goals', 'Striker', 'Score {n} goals', [1, 5, 15, 35, 70, 120]], ['activities', 'Busy Bee', 'Do {n} activities', [3, 20, 70, 160, 300, 500]],
].flatMap(([stat, name, text, steps]) => steps.map((n, i) => ({ id: `${stat}${i}`, stat, name: `${name} ${['I', 'II', 'III', 'IV', 'V', 'VI'][i]}`, text: text.replace('{n}', n), n, cash: [30, 80, 180, 350, 650, 1100][i], tier: i })))

// --- New School Year (prestige) ------------------------------------------------------------------------------------------
export const PRESTIGE = { level: 50, cashBonus: 0.12, xpBonus: 0.12, max: 10 } // needs both roles at `level`; resets levels, skills and upgrades, keeps items
export const NEW_PROFILE = { cash: 100, xpT: 0, xpS: 0, skills: {}, upgrades: {}, mastery: {}, owned: [], equipped: {}, stickers: {}, sets: [], recipes: [], yearbook: [], quests: null, daily: { day: 0, last: -1, claimed: [] }, gifts: { day: -1, secs: 0, claimed: [] }, achievements: [], stats: {}, prestige: 0, tickets: 0, freePerks: 0, tutorial: {}, videos: {} }
