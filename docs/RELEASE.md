# Release notes and checklist

## Bloxity integrations

Tested with: **API** = automated tests against a stand-in Bloxity API; **SDK** = the real SDK in the browser on localhost; **sim** = simulated portal responses in the browser; **build** = built and checked, needs the live portal to see it work.

| Integration | Status | Where | Tested | You must |
|---|---|---|---|---|
| Loading steps, loadingEnd | Done | `bloxity.js` init, notifyFirstFrame | SDK | |
| Gameplay start / end | Done | `bloxity.js` gameplay, `game.js` onPhase | build | |
| Environment detection | Done | `bloxity.js` environment, `avatar/cdn.js` | SDK | |
| Login, guests | Done | `bloxity.js` auth, `net.js` | SDK (guest) | |
| Token check on the server | Done | backend `bloxity/api.ts` | API | |
| Avatar, proportions | Done | `chars/actors.js`, `avatar/` | SDK | |
| Outfit kit, custom characters | Done | `chars/actors.js` loadHuman | build | Check with a dressed account |
| Avatar editor changes | Done | `main.js` sendLook | build | |
| Emotes | Done | `chars/emotes.js` | SDK | |
| Walks | Done | `chars/actors.js` | build | Check with an equipped walk |
| Chat bubbles | Done | `game.js` onChat | SDK | |
| Friends, invites, parties | Done by Bloxity | room reported with `updateRoom` | build | Check with two accounts |
| Friend toasts | Done | `game.js` greet | build | |
| Open Rooms, join by room id | Done | `net.js`, backend `services.ts` reportRooms | API (report) | |
| Matchmaker, retry on cold start | Done | `net.js` | build | |
| Settings: volumes, graphics, FPS, sensitivity, fullscreen, transparency | Done | `config.js` SETTINGS, `main.js` applySetting | SDK (listeners) | |
| Setting: chat on/off | Bloxity's own | the docs say it is not sent to games | - | |
| Respawn request, Escape menu | Done | `main.js`, `input.js` | build | |
| Reserved UI areas | Done | `hud.js` setReserved | layout audit | |
| Ad breaks | Done | `main.js` onAdBreak | build | |
| Screen ads (lobby, results, windows) | Done | `game.js` adScreen | sim | |
| Rewarded video items | Done | `game.js` videoPanel, backend watchedVideo | sim + API | |
| Leaderboards | Done | `config.js`, backend `services.ts` | API | |
| Ribbons (badges) | Done | backend `services.ts` BADGES | API | |
| Live events | Done | backend KNOBS, `game.js` on live | API | Set events on the dashboard |
| Player stats | Done | backend STATS | API | |
| Hosting: PORT, health, non-root image, SIGTERM | Done | backend `Dockerfile`, `index.ts` | run locally; the image was not built (no Docker here) | |
| MongoDB saves | Done | backend `db.ts` | in-memory stand-in only | Check one save on the dev channel |
| Death screen, revive | Not applicable | detention is playable, nobody dies | - | Confirm with the reviewer |
| Gems | Not included | by request | - | |

## Checklist

1. Both repos: variable or secret `LEGION_GAME_ID` = `be-a-teacher-or-student`, secret `LEGION_DEPLOY_TOKEN`.
2. Commit and push both repos to `dev`. This deploys to the dev channel.
3. After the first backend push, make the GHCR package `be-a-teacher-or-student-server` public.
4. On the dev channel: sign in, play one match in each role, reload, and confirm Cash and level are still there.
5. With two accounts: invite, join, chat, emote, change the avatar, drop the connection for a few seconds.
6. On a real phone: one match in portrait and one in landscape. Turn on FPS in the Bloxity settings.
7. In the dashboard: SDK Support and LoadingEnd Support on; check the leaderboards, ribbons, video items and event knobs that the server declared.
8. Merge `dev` into `main` when happy. This deploys to production.

## Measured results

Laptop with Intel Iris Plus graphics, 1366x768, High preset, unless noted.

| What | Result | Target |
|---|---|---|
| Frame rate | 60 FPS in every room | 60 |
| Frame cost including GPU | about 8 ms (15 ms with bloom, now Ultra only) | 16.7 ms |
| Draw calls, desktop | 30-94 | under 300 |
| Draw calls, phone layout (375x812) | 43 with the class in view | under 150 |
| Time until playable (local, development build) | 1.4 s | |
| Download, compressed | 0.95 MB, plus 0.18 MB later for Bloxity outfits | |
| 30-minute session, 4 matches | heap 104-120 MB with no upward trend, 60 FPS average, no errors | no growth |
| Audio stress (2,500 sounds in 6 s) | 22 sounds at once at most, peak 0.60 of full scale | no distortion |
| Server, 48 players in 3 rooms | 7-17% of one core, about 155 MB, 3.4 KB/s per player, no mismatches | 1 vCPU, 512 MB |
| Economy | 28-32 hours to finish the main content | 24+ |

Not measured: a real phone, a real network, and real Bloxity accounts.

## Known limits

- Minigame scores (painting, music, timing) are reported by the client. The server limits how fast and how often they pay, but cannot tell a skilled player from a modified client.
- When dressing an avatar by hand (outfit kit unavailable), hand, shoe and held items are not drawn.
- Bot-only balance is even at low and middle difficulty. At the highest difficulty teachers win most matches, to offset the skills high-level students have. This has not been checked with real players.
