# Be a Teacher or Student

## Repos
- Frontend (this repo): `C:\ThreeJS\Be-a-teacher-or-student\Be-a-teacher-or-student` — https://github.com/breeze92823/Be-a-teacher-or-student
- Backend: `C:\ThreeJS\Be-a-teacher-or-student\Be-a-teacher-or-student-backend` — https://github.com/breeze92823/Be-a-teacher-or-student-backend (Colyseus + MongoDB game server, see its CLAUDE.md). "Backend" always means that folder; "frontend" means this repo. The client talks to it through `src/net/net.js`.
- Default branch is `dev`; `main` is production.
- Reference game for Bloxity patterns: `C:\ThreeJS\Clean-leaves-for-loot\Clean-leaves-for-loot` (the `avatar/` and `bloxity.js` code here was ported from it).

## The game
One match is one school day: a teacher keeps a class of 7 students working while they quietly cause chaos. 16 slots = two classes of 8, bots fill the free ones. The plan and rules are in `docs/GAME_PLAN.md`. The server decides everything that counts; the client shows it and predicts only its own movement.

- **Money rule**: Cash, earned by playing, is the only currency. Never add Gems, Robux or real-money prices.
- `src/shared/` is a COPY of the backend's `src/shared/` (map, rules, questions, economy). Edit it there and run `npm run sync` in the backend; a backend test fails when the copies differ.
- Bloxity draws menu, chat, invite, friends, emotes, avatar editor and sign-in. Never draw those buttons, and keep the HUD out of `bloxity.onReservedAreas`.
- Nothing may cover the centre of the screen during play except catch cutscenes and windows the player opened.

## Stack
Three.js (vanilla) + Vite + Rapier (`@dimforge/rapier3d-compat`) + `@colyseus/sdk`. Everything is procedural (models, textures, sound, music); the only imported model is the Bloxity rig `public/avatars/player.glb`. Font: Fredoka. No other assets: ask before adding one and record its licence.

- `npm run dev` / `npm run build` / `npm run build:dev`. `VITE_DEV_MODE=true` skips the Bloxity SDK and CDN. `VITE_SERVER_URL` is the local game server (default `ws://localhost:2567`); built games always use the Bloxity matchmaker.
- Preview entries (`.claude/launch.json`): `school` (client, no SDK, 5190), `school-sdk` (client with the real SDK, 5191), `school-server` (backend, 2577).
- Dev URL options: `?debug` (F3 overlay: FPS, draw calls, triangles), `?solo` (a room of your own), `?dev=dev-name` (a test account, development servers only). `__game` in the console exposes the internals. The dev server accepts a `dev` message to jump to a period, event, detention or to add Cash and XP (backend `SchoolRoom.ts`, off in production).
- Deploy: `.github/workflows/deploy.yml` uploads `dist/` to Bloxity Hosting on a push (main = prod, dev = dev). Pushing deploys: only when asked.

## Files (`src/`)
- `main.js` boot and frame loop. `config.js` client tunables (physics, camera, light, graphics presets, SDK settings, leaderboards). `game.js` the controller: room state -> HUD, input -> requests, server events (`FX`) -> sound, particles, cutscenes.
- `net/net.js` connection: a new Client per matchmaker resolve, backoff, resume after a drop, join by room id. `send(type, msg)`, `on(type, fn)`.
- `world/`: `batch.js` merges many coloured shapes into one vertex-coloured mesh; `props.js` one builder per prop type of `shared/map.js`; `school.js` rooms, walls, doors, colliders, room hiding, classroom styles (`tint`); `paint.js` canvas textures; `dynamics.js` bus, vehicles, ball, flying things, drawer, marks.
- `chars/`: `model.js` bot models (one skinned mesh each) and `mergeAvatar` for Bloxity avatars; `poses.js` act name -> pose; `held.js` things in hands and uniform pieces; `actors.js` everybody in the room (interpolation, looks, custom characters, outfit kit, walks); `emotes.js`, `hands.js` (first person), `portrait.js` (pictures for roulette and shop). `avatar/` is the Bloxity rig, cosmetics loader and walk animator.
- `ui/`: `hud.js` + `hud.css` (layouts: desktop, `.portrait`, `.short` = landscape phone), `panels.js` task card, `windows.js` shop and progress windows, `screens.js` roulette and results, `tutorial.js`, `icons.js`, `dom.js` (`h()` never parses strings as HTML: player names are untrusted).
- `games/minis.js` minigames. `fx/` particles (two pooled draw calls) and the Rear View mirror. `audio/` one AudioContext, four buses, limiter, synthesised effects and music.
- `player.js`, `camera.js` (`direct()` hands the camera to a cutscene), `input.js`, `touch.js`, `physics.js`, `lighting.js`, `postfx.js`.
- A new student or teacher action needs: the rule in shared `rules.js`, server handling in `sim/match.ts`, a button in `game.js` `actionList`, a pose, a sound and an `FX` handler.

## Graphics
`graphicsPreset(name)` resolves the preset; phones default to Medium with caps (`MOBILE_GRAPHICS_CAP`). `quality.js` lowers resolution, then shadows, when the frame rate stays low. Budgets: under 300 draw calls on desktop, 150 on phones.

## Mobile & responsive (required for every change)
The game must play on phones and tablets (portrait and landscape) as well as desktop. Treat a feature as unfinished until it works on touch and on a small screen.
- **Input**: every action needs a touch path, not just a key. Use Pointer Events (`pointerdown/move/up`, check `e.pointerType`), never mouse-only events. Layout: left-thumb virtual joystick -> `inputState.move`, right-side drag -> `inputState.look`, pinch -> `inputState.zoom` (`src/touch.js`); game actions are the HUD buttons under the right thumb (`hud.actions`). Everything still feeds `inputState` in `src/input.js` so game code stays input-agnostic. Pointer lock does not exist on touch; never rely on it.
- **Detection**: decide touch UI with `matchMedia('(pointer: coarse)')` / `navigator.maxTouchPoints`, not the user agent. Show touch controls only on coarse pointers; a device can have both.
- **Layout/UI**: HUD and menus use relative units (`%`, `vw/vh`, `dvh`, `clamp()`) and flexbox/grid, no fixed pixel layouts. Tap targets >= 44px. Respect notches with `env(safe-area-inset-*)` (viewport already has `viewport-fit=cover`). Text readable at 360px width. No hover-only interactions. Add `touch-action: none` on the canvas and game controls so the browser does not scroll/zoom.
- **Resize/orientation**: anything sized to the screen (camera aspect, renderer, HUD) must react to `resize` (covers orientation changes). Use `visualViewport` where the on-screen keyboard or browser bars matter.
- **Performance**: mobile GPUs are weak. Respect the `graphics_quality` presets in `src/config.js` (cap DPR, shadow map size, draw distance); default to a lower preset on coarse-pointer devices. Avoid per-frame allocations; keep draw calls and texture sizes low.
- **Testing**: check every UI/input change at a phone viewport (e.g. 375x812 and landscape 812x375) with touch emulation, plus desktop, before calling it done.
