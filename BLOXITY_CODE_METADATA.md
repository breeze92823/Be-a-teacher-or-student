---
clientDir: .
buildCommand: npm run build
distDir: dist
canDie: false
hasScore: true
videoItems: true
rewards: true
badges: true
notApplicable:
  - feature: deathScreen
    reason: Nobody dies. Losing all hearts sends a student to a short, playable detention.
  - feature: revive
    reason: There is no death to revive from.
  - feature: gems
    reason: The game sells nothing for Gems or real money. Its only currency is Cash, earned by playing.
  - feature: gameStore
    reason: Same as gems. No products are declared.
  - feature: gemsWebhook
    reason: Same as gems. The server has no purchase endpoint.
  - feature: party.enable
    reason: Parties are seated by the Bloxity matchmaker (hosted server, room size 16), so the game does not seat them itself.
  - feature: registerFeature play_with_friends
    reason: Only for games that create their own private rooms. This one uses the Bloxity matchmaker.
  - feature: signInButtons
    reason: Bloxity's toolbar handles sign-in; the game draws none.
---

# Be a Teacher or Student: Bloxity integration notes

- Client SDK calls are all in `src/bloxity.js`. Server calls are in the backend repo under `src/bloxity/`.
- Leaderboard ids (`weekly_wins`, `catches`, `chaos`, `school_years`), ribbon keys, stat keys and video item ids are permanent. Do not rename them.
- Screens declared for ads: lobby, results, panel, gameplay. Gameplay ads are never requested.
- Escape opens the Bloxity menu. The P key is never used.
