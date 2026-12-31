# Be a Teacher or Student: game plan

One match is one school day. A teacher keeps a class working; seven students quietly cause chaos.
Sixteen slots, two classes of eight, one connected school. Bots fill every empty slot.

## 1. School map (metres, +X east, +Z south, +Y up)

```
 z=-22 ┌──────────┬──────────┬──────────┬─────────────┐
       │ C1       │ C2       │ C3       │ Canteen     │ ┌─────────────────┐
       │ General  │ Science  │ Art+Music│ + kitchen   │ │ Playground      │
 z=-4  ├───d──────┴───d──────┴───d──────┴──d──────────┤ │ football, hoops │
       │ Corridor: lockers, notice boards, bell       d─│ track, long jump│
 z=4   ├──d────┬───d─────┬──arch──┬───d─────┬──d──────┤ │ swings, slide   │
       │Toilets│ Staff   │ Hall   │Principal│Detention│ └───────┬─────────┘
 z=18  └───────┴─────────┴───d────┴─────────┴─────────┘         │ gate
       │ Vehicle park: bus stop, car wash, bays, bikes, karts   │
 z=62  └────────────────────────────────────────────────────────┘
   x=-44     -32       -12       10        28        50        112
```

Classrooms are 22 x 18 m; the board is on the west wall, desks face it, windows are on the north wall.
All positions live in one shared file (`shared/map.js`) used by the client (models, colliders) and the
server (navigation, line of sight, distance checks), so they cannot drift apart.

## 2. Match rules

| Phase | Length | What happens |
|---|---|---|
| Lobby | 25 s, 5 s once every human is ready | Whole school open; choose Teacher / Student / Any |
| Roulette | 7 s | "Who's the teacher?"; losers get +1 ticket next time; role swap costs Cash |
| Play | 7 periods, 90-120 s | See the period list |
| Results | 14 s | Score, MVP, Cash, XP, quests |

- Class A starts in Classroom 1, class B in Classroom 3. Rooms are allocated so two classes never need the same classroom.
- **Teacher +1**: finish a period's task target; catch a student. A wrong accusation gives the class chaos.
- **Students +1**: every full chaos bar. Higher score at Home Time wins; equal is a draw.
- **Catching**: distance, view cone and wall line of sight must all hold. Seen mischief fills the eye meter (faster when close); it drains when the student stops. A full meter, or a correct accusation during the act, is a catch and costs one heart.
- **No hearts**: about 25 s in detention, shortened by writing lines, or leave early by sneaking out while the principal looks away. Then back in class with full hearts.

### Student actions
| Action | Chaos | Notes |
|---|---|---|
| Burger / pizza / milk | 7 / 5 / 3 | hold 3.0 / 2.2 / 1.4 s with the drawer open |
| Note | 6 | look at a classmate within 7 m |
| Paper | 7 on the teacher, 4 on a classmate, 1 on a miss | visible arc |
| Stand up | 1 per second | away from your seat during class |
| Whistle | 9 | loud: raises nearby suspicion; 20 s cooldown |
| Phone | 6 | ring the classroom phone; the teacher must answer it |

## 3. Periods

Attendance is first, Home Time last. The five between are drawn from the pool without repeats next to each other.

| Period | Place | Teacher | Student |
|---|---|---|---|
| Attendance | homeroom | call a name, mark present or absent | answer; fake an absent friend |
| Lesson (maths, English, geography, history) | homeroom | judge answers right or wrong | answer questions |
| Test | homeroom | inspect marked desks (hold E) | answer honestly, or peek |
| Marking | homeroom | mark a pile of papers fast | class is unwatched: notes count more |
| Science | Classroom 2 | approve mixes | follow a recipe, or make it explode |
| Principal | homeroom | tidy up, praise good students | behave: the principal also watches |
| Art | Classroom 3 | rate paintings | paint a pattern |
| Music | Classroom 3 | conduct the beat | play the rhythm |
| PE | playground | start races, record laps | run the laps, or cut the corner |
| Lunch | canteen | serve orders | queue and eat; food fight |
| Break | everywhere | patrol, collect litter | activities, running and pranks |
| Home Time | hall, then bus | send students to the bus | pack up and catch the bus |

## 4. Bots

- Movement uses one flow field per destination over a 0.5 m grid, so a bot can always reach where it is going. A watchdog re-seats any bot that makes no progress for 3 s.
- Students: **sneaky** (acts when unseen), **clown** (often, carelessly), **good** (works, seldom misbehaves), **sleepy** (naps, slow answers).
- Teachers: patrol desks, turn around, answer the phone, react late, sometimes accuse wrongly.
- Difficulty (reaction time, vision, mischief rate) follows the average human level in the class.
- Bots think at 5 Hz and move at 10 Hz to stay inside 1 vCPU.

## 5. Network

Room `school`, 16 clients, state patches at 10 Hz.

- **State**: match phase and clock, two classes (scores, chaos, timetable, period, progress), 16 actors (pose, action, seat, role, hearts, suspicion, look), football, event.
- **Client to server**: `pose`, `act`, `ans`, `use`, `useEnd`, `pref`, `ready`, `swap`, `perk`, `ride`, `emote`, `avatar`, `shop`, `claim`, `skill`, `prestige`, `identify`.
- **Server to client**: `task`, `taskEnd`, `fx`, `roulette`, `results`, `profile`, `reward`, `toast`, `correct`, `activity`.
- The client predicts only its own movement and effects. The server checks speed, walls, distance, cooldown, timing and price.
- Dropped connections keep their slot for 20 s while a bot plays it. Late joiners take over a bot. Full rooms overflow to a new one.

## 6. Save data (one MongoDB document per Bloxity account)

`cash, xpT, xpS, skills{}, upgrades{}, mastery{}, owned[], equipped{}, stickers{}, recipes[], trophies[],
quests{daily, weekly}, daily{}, gifts{}, achievements[], stats{}, prestige, tickets, tutorial{}, options{}`

Only the server writes it. Account ids come only from Bloxity's token check. Guests keep progress for the session, and it carries over when they sign in.

## 7. Economy (Cash only; the target is checked by `npm run sim` in the backend)

| Item | Price |
|---|---|
| Average match | about 195 Cash |
| Role switch | 230 |
| Match perks | 200-340 |
| Uniforms, props, throwables | 100-2,900 |
| Classroom, desk, drawer styles | 150-3,100 |
| Permanent upgrades (5 tiers each) | 220-380, then x1.8 per tier |
| Karts | 750-3,900 |

Simulated result (`npm run sim`): main content takes 28-32 hours; the longest wait between unlocks is under 5 minutes in hour one and about 26 minutes later.

Goals: 24+ hours to finish the main content; an unlock at least every 5 minutes in hour one and every 20-30 minutes later.
Nothing is sold for Gems, Robux or real money.

## 8. UI

**Desktop**: score, clock and timetable strip top centre; task panel docked left below the Bloxity areas; perk cards right; student actions bottom centre; hearts, eye meter and chaos bar bottom left.

**Phone portrait**: compact score row under the Bloxity toolbar, timetable shows the current period only; task card docked above the controls; joystick bottom left; actions in an arc by the right thumb; perks as small buttons on the right edge.

**Phone landscape**: score row top centre; task panel left; actions bottom right.

The centre stays clear in play. Question and "fake it" cards dock to an edge. Only cutscenes and windows the player opens may cover the centre.
Menu, chat, invite, friends, emotes and avatar editor belong to Bloxity and are not drawn. "Invite" in image 12 becomes "Quests".

## 9. File structure

```
backend/src/shared/      map, rules, questions, economy (plain JS; `npm run sync` copies it to the client)
backend/src/sim/         nav, vision, match, periods, students, teacher bots, activities, events
backend/src/profile/     profile, progression, quests
backend/src/bloxity/     token check, room reporter, stats, leaderboards, badges, video rewards, live events
backend/src/rooms/       SchoolRoom, schema
backend/tools/           simulate economy, load test, sync
frontend/src/shared/     synced copy
frontend/src/world/      builder, props, doors, culling
frontend/src/chars/      bot models, poses, remote actors
frontend/src/net/        connection, state helpers
frontend/src/ui/         hud, panels, windows, icons, tutorial
frontend/src/games/      activity minigames
frontend/src/audio/      manager, sfx, music
frontend/src/fx/         particles, cutscenes
```

## 10. Risks

| Risk | Answer |
|---|---|
| 16 characters are expensive to draw | one merged skinned mesh per character, distance LOD, culling by room |
| Mobile draw calls | one merged mesh per room with vertex colours; instancing |
| Server CPU with bots | flow fields cached per destination, 10 Hz simulation, load test |
| Client and server rules drifting | shared files plus a test that compares both copies |
| Cheating | server owns results; minigame scores are bounded by time and capped rewards |
| Real Bloxity behaviour cannot be fully tested on localhost | wrappers never throw; items needing the live portal are listed for you |

## 11. Docs differences

- The hosting docs describe `seatCap` in the deploy call; the SDK docs say never to send it and to send `roomSize`. Your spec asks for `roomSize`, which the deploy workflow already sends, so that is what is used.
- The docs require the `deathScreen` only where a player can die. Detention is playable and nobody dies, so `canDie: false`.

## 12. Questions (defaults are used until you say otherwise)

1. Is detention "not dying" correct for the Bloxity review? Default: yes.
2. Which rewarded videos do you want? Default: double match Cash, one random perk, one sticker pack.
3. Which leaderboards? Default: weekly wins, students caught, chaos caused, total school years.
