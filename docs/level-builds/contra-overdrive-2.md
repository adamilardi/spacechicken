# Contra Overdrive pass 2 — loops and passes (2026-12-12)

Follow-up to [contra-overdrive.md](contra-overdrive.md). Request: "do some
more loops and passes." Two more systems on levels 8–16, then a fresh
bot/critic loop against the Overdrive numbers. No geometry, wave,
checkpoint, pod, or finale changes. No deployment.

## Pass A — spore mines

Floating explosive mines (`enemies/mine.js`, dedicated `mineOrb` paint in
`sprites/enemies.js` — spiked silhouette with a hot core, registered in
ENEMY_SPRITES and `config/runtime-assets.cjs` after the boot probe caught
the 404). Each mine parks over a lead boarder whose pack converges when
aggroed (2–3 mines per level, 23 total, placed by neighbour density,
≥800px from spawn, >1000px from the crown, >220px from checkpoints).
Shoot one: `CombatSystem.detonateMine` drops every boarder in the 130px
radius, chains neighbouring mines, and burns a chicken standing inside
the 62% inner ring — bolts reach 560px+, so shooting from range is safe
and point-blank heroics are not. Touching one kills like any hazard;
the pulse tween is the tell. Mines count in the existing shootable
rules and never gate the crown shield.

## Pass B — streak payoff and gun feel

- **Overdrive reward** (`BoarderDirector.grantOverdriveGun`): every 10th
  chained kill arms the lead chicken with 10s of Halo (`tempGun`), so
  the streak ladder pays in firepower, not just pitch. Refreshes at
  x20, x30… Death still resets the streak.
- **Per-gun fire sounds** (`phaserSoundFor` in GameUtils, consumed by
  `audio/sfx.js`): Scatter thumps low/long, Tempest chatters short/high,
  Nova booms, Halo sings. `CombatSystem` passes the firing gun's id.
- **Bolt trails** (`EffectsManager.emitBoltTrail`): each bolt sheds a
  tinted spark every 45ms in its gun's pod tint, throttled inside the
  shared particle pool.

## Loop results (fixed-step pilot, seeds as Overdrive pass)

| Level | Overdrive 1 (deaths/s) | Overdrive 2 (deaths/s) |
| ----- | ---------------------- | ---------------------- |
| 8     | 0 / 76.8 won           | 0 / 76.7 won           |
| 9     | 9 / 107.1 won          | 10 / 125.5 won         |
| 10    | 1 / 76.5 won           | 0 / 75.8 won           |
| 11    | 0 / 69.6 won           | 0 / 69.6 won           |
| 12    | 2 / 300 fail (stall)   | 3 / 300 fail (stall)   |
| 13    | 1 / 96.5 won           | 4 / 107.3 won          |
| 14    | 2 / 106.5 won          | 1 / 94.7 won           |
| 15    | 2 / 94.5 won           | 0 / 78.8 won           |
| 16    | 5 / 90.0 won           | 4 / 84.9 won           |
| Total | 8/9, 22 deaths         | 8/9, 22 deaths         |

Bot-neutral in aggregate, composition shifts to the new tools' users:
L15 clears deathless and 16s faster (streak Halo + mine packs), L9/L13
pay a few touch deaths where the brain jumps through mine lanes — the
brain cannot aim at mines (its lane logic tracks boarders only), so
this measures their cost to a blind pilot, not their value to a player
who shoots the pulsing orb first. No tuning was regressed.

Static critic loop on L8: PASS (mechanical-only; the run's report
clobbered the stored Nov panel review, so the tracked reports were
restored and the PASS is recorded here instead).

## Verification

- `npm run check`: 598/598 (592 + 6 new in `tests/contra-mines.test.cjs`:
  mine spawner, blast/chain/self-burn radii, streak reward grant,
  per-gun sound profiles, per-level mine placement rules), lint and
  format clean. The art-clarity gate forced the dedicated `mineOrb`
  texture (one texture, one meaning).
- Boot probe: level 8 reaches `ready()` with zero page errors after
  the runtime-assets registration.
- Tracked critic reports under `docs/level-reviews/` restored intact.

## Not verified

- Human feel of mine baiting, Halo-at-x10 pacing, bolt trails, and gun
  sounds; bot cannot use mines offensively, so their fun is unmeasured
  by telemetry beyond clearability.
- Co-op streak reward (lead chicken only by design), touch play with
  mines, Hard mode (gun-side systems unchanged there).
- L12 pilot stall persists identically (pre-existing).

## Files

New: `enemies/mine.js`, `tests/contra-mines.test.cjs`, this doc.
Edited: `CombatSystem.js`, `BoarderDirector.js`, `EffectsManager.js`,
`GameUtils.js`, `Constants.js`, `audio/sfx.js`, `enemies/index.js`,
`sprites/enemies.js`, `config/runtime-assets.cjs`, the nine contra
level modules (mine entries only), `tests/art-clarity.test.cjs`
(mine texture mapping), `docs/HUMAN_FEEDBACK.md`.
