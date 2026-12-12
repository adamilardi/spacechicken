# Contra Overdrive pass — levels 8–16 (2026-12-11)

Request: make the contra levels really fun, even more fun than Contra.
Five earlier passes tuned data (pacing, diversity, proreview, fun,
momentum) but deliberately left the gunplay skeleton untouched: every gun
shared one cooldown (220ms), one bolt speed (560), one range (820px) —
longer than the 380px aggro box, so standing still and sniping beat
running; the run itself was the calm 160px/s voyage pace; boarders
waited at authored homes for the player to arrive. This pass changes the
skeleton, not the layouts: no deck, checkpoint, wave, pod, or finale
moved. No deployment.

## What shipped

**Per-gun identity** (`GameUtils.js` WEAPON_DEFS, `CombatSystem.js`).
Every gun now carries `cooldownMs`, `boltSpeed`, and `range`; the bolt
pool grew 10 → 56 so rapid guns are not pool-starved.

| Gun     | Cd (ms) | Speed | Range | Signature                                    |
| ------- | ------- | ----- | ----- | -------------------------------------------- |
| Phaser  | 170     | 620   | 640   | snappier starter, no longer outranges camped |
| Scatter | 310     | 560   | 560   | slow 3-bolt hammer, deadly up close          |
| Piercer | 250     | 780   | 920   | fast lance through the pack                  |
| Nova    | 330     | 470   | 640   | orb bursts: splash 95px clears the pack      |
| Tempest | 135     | 610   | 620   | 5-way hose                                   |
| Hail    | 195     | 650   | 700   | quicker piercer-spread                       |
| Ripper  | 270     | 670   | 680   | wide fan, heavy cadence                      |
| Comet   | 245     | 720   | 760   | fast 5-way                                   |
| Halo    | 280     | 540   | 780   | bolts steer onto the nearest target (homing) |

**Overdrive kill streaks** (`BoarderDirector.noteKillStreak`,
`EffectsManager.emitKillBurst`, `audio/sfx.js`). Shot kills chained
inside 2.6s climb a streak: the pop sound pitches up a rung per kill,
the burst grows and rings golden from x5, and milestones banner
RAMPAGE x5 → FRENZY x10 → MASSACRE x15 → OVERDRIVE x20+. Falls out of
the world never feed it; death resets it. Nova impacts detonate through
`emitExplosion`.

**Contra pace** (`LevelConfig.runSpeed`, `RUN_SPEED` in levels 8–16,
`SpaceChicken.runSpeed()`). Run speed 160 → 195 on every contra level
except Rust Harbor at 175: its drip-and-stair precision gauntlet needs
the slower authored pace (bisected with the bot: 195 fails L13,
175 clears every seed tested). Opening voyage levels keep 160.

**Front streamers** (`BoarderDirector.updateStreamers`, per-level
`content.streamers`). Every 3.6–5.2s a runner drops onto the lead
chicken's own tier 720px ahead and charges — Contra's relentless
front-pressure, so camping stops working. Capped live (2, or 3 on
Skyhook/Iron Vault), paused during boss fights and death resets, quiet
inside the last 1000px before the crown, and never counted as crown
guards. Cleared on death retry with the streak.

**Shootable turrets** (`enemies/drone.js`, `roller.js`, `shrike.js`).
Contra drones, rollers, and shrikes are authored `shootable: true`
(67 across the nine levels): floating mines and swoopers you can now
blow out of the sky instead of only dodging. Lasers, crushers, drips,
and bonk enemies stay immune. The shrike's delayed-call cycle now
stands down when shot down mid-telegraph.

**Pod chains** (`chainedPodGun`, `SpaceChicken.collectPod`). Grabbing a
pod while a temp gun runs extends the timer (+30s, capped at 2×) and
climbs one rung up the ladder (or keeps the pod's gun if higher), so a
second pod upgrades the run instead of merely refreshing it.

**Pilot honesty** (`scripts/pilot-brain.mjs`, snapshot combat block).
The bot brain hardcoded 160px/s in ~20 jump/beam/landing predictions
and an 820px bolt reach; it now reads `physics.runSpeedX` and
`combat.range` from the snapshot (`runSpeedOf`/`boltRangeOf` BRAIN_PARTS).
`describePhaserState` also exposes per-gun `cooldownMs`, `boltSpeed`,
and `range`. Fabricated test snapshots without those fields fall back
to the legacy values, so pilot tests are unchanged.

Instructions text in the nine level modules is unchanged except where
the data script added fields; HUD touch hints already describe the
same controls.

## Verification

Baseline and after both use the fixed-step pilot
(`scripts/fast/run.mjs`, seed 42 + level index, 300s cap), the same
harness the momentum pass used. One route per level.

| Level | Before (deaths / s) | After (deaths / s) |
| ----- | ------------------- | ------------------ |
| 8     | 0 / 102.0 won       | 0 / 76.8 won       |
| 9     | 5 / 132.0 won       | 9 / 107.1 won      |
| 10    | 2 / 113.5 won       | 1 / 76.5 won       |
| 11    | 17 / 300 fail       | 0 / 69.6 won       |
| 12    | 3 / 300 fail        | 2 / 300 fail       |
| 13    | 0 / 105.3 won       | 1 / 96.5 won       |
| 14    | 6 / 151.0 won       | 2 / 106.5 won      |
| 15    | 2 / 129.8 won       | 2 / 94.5 won       |
| 16    | 7 / 114.7 won       | 5 / 90.0 won       |
| Total | 7/9 won, 42 deaths  | 8/9 won, 22 deaths |

Every cleared level is 10–35% faster; Bastion Relay went from a
300s failure to a clean 69.6s clear. L9 trades deaths for pace (9 vs
5, still won, 19% faster) — the streamers do their job there. L12
stalls identically before and after (2–3 deaths, never finishes):
a pre-existing pilot limitation against the Crimson Heart finale,
not a regression; humans cleared it in earlier passes.

Bisect evidence for L13: with streamers disabled it still fails at
195 (21 deaths, 180s cap); at RUN_SPEED 160 it clears 0 deaths/100s;
at 175 it clears seeds 42/44/47 with 1 death each; at 185 it degrades
to 10–11 deaths. Hence the authored 175.

- `npm run check`: 592/592 tests (583 baseline + 9 new in
  `tests/contra-overdrive.test.cjs`: gun identities, homing steer,
  pod ladder, streak window/milestones, streamer spawn/cap/pause/
  sanctum/reset, per-level pace/shootable wiring, Nova splash),
  zero-warning lint, prettier clean.
- `npm run build:cloudflare`: passes.
- Play URLs: `http://127.0.0.1:3000/?level=8` through `?level=16`.

## Not verified

- Human feel: whether streak banners, pod chains, and streamers read
  as thrill rather than noise still needs human play; the bot numbers
  prove pace and clearability, not enjoyment.
- Co-op (P2 run speed and streamers follow the lead chicken; untested
  with two pilots), touch aim with the new cadences, and Hard mode
  remix interactions with per-gun cooldowns (Hard scales hazard
  configs, not guns, so guns play identically on Hard).
- L12's pilot stall (pre-existing, identical before this pass).

## Files

Engine/systems: `GameUtils.js`, `CombatSystem.js`, `BoarderDirector.js`,
`Constants.js`, `EffectsManager.js`, `audio/sfx.js`, `LevelConfig.js`,
`SpaceChicken.js`, `enemies/drone.js`, `enemies/roller.js`,
`enemies/shrike.js`, `scripts/pilot-brain.mjs`. Data: the nine contra
level modules (`RUN_SPEED`, `streamers`, `shootable` flags — no
geometry, wave, checkpoint, pod, or finale changes). Tests:
`tests/contra-overdrive.test.cjs` (new), pinned weapon assertions in
`tests/aim.test.cjs` and `tests/game.test.cjs` updated to per-gun
values. Docs: `skills/level-creator/SKILL.md` shootable note, this file.
