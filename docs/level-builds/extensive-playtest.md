# Extensive playtest + bug sweep — all levels (2026-12-12)

Goal: extensive playtesting and fix bugs. Method across the whole game:

- Fixed-step pilot sweep: all 26 LEVEL_IDS × seeds 42/7 (52 episodes,
  300s cap), death events (position/kind) recorded per episode, page
  errors captured. Raw: `/tmp/extensive-playtest.json`, frames:
  `/tmp/extensive-shots/`.
- Determinism verify (`scripts/fast/verify.mjs`): pilot-vs-replay
  per-tick snapshot comparison.
- Static critic sweep on every level (reports restored after; see
  `contra-playtest.md` for the restore protocol).
- Headless flow smokes in a real browser page: branch keyboard pick,
  pause dialog (Escape/resume/Esc-toggle), co-op split-screen, hard
  mode progression.

## Bug found and fixed: bomb spawns broke replay determinism

`scripts/fast/verify.mjs` failed at L7 frame 146 with exactly one
divergent field group: the live bomb's position/velocity. Root cause
chain, traced with in-page RND logging:

1. `Phaser.Math.Between`/`FloatBetween` are **Math.random-based** in
   Phaser 4 (see `node_modules/phaser/src/math/Between.js`), not
   routed through the seeded `Phaser.Math.RND` the scene sows per reset.
2. The fast runtime seeds Math.random per episode, but the pilot
   brain draws from that same stream during pilot runs; replay runs
   have no brain. The streams fork at the first draw after brain
   activity interleaves — the first bomb spawn.
3. Levels 1–6 passed only because their grace period had no bomb draw
   before the compared frames ended differently... in fact bombs
   spawn from play start (`beginPlay` → `spawnBomb`), and L7 is the
   first level the verify reached where a bomb draw fell inside the
   compared window after brain draws.

Fix: a scene-owned deterministic stream for gameplay randomness.
`createSeededRng` (mulberry32, string/number seeds) in `GameUtils.js`;
`SpaceChicken.init` seeds `this.gameRng` from the test seed (random in
production); `spawnBomb` draws x/spread/angular/delay from it. The
pilot brain and presentation code can no longer fork gameplay replay.
Unit: seeded-stream determinism test in `tests/contra-overdrive.test.cjs`.

Verification after fix: verify matches on L1–L16 at full 1800 frames
and L17–L27 at the 600-frame cap (the harness's 10s batch guard trips
at 1800 frames with drawing enabled on news levels — a harness limit,
not a mismatch; matched=true wherever it completes). L7 pilot still
clears deathless on the new stream.

## Pilot sweep outliers — all bot resonance on fair frames

52 episodes, zero page errors. 24 of 26 levels clear on both seeds.
The failures/clusters, each inspected with frames and level data:

| Cluster                                                | Evidence                                                                                                                                                                                                                    | Verdict                                               |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| L5 drips x≈1200, 6–13 hazard deaths both seeds         | drip@1160/1280 over the lane, checkpoint at 920 just before; bot runs under falling drips until phase luck                                                                                                                  | Bot timing; drip tells + wait space exist. No change. |
| L6 falls x≈1200, 31/s42 (won s7)                       | beetle bonk-spring opener (instructions teach it in-frame); no checkpoints in L6 by voyage-era design; bot under-drifts the launch arc deterministically                                                                    | Bot arc resonance. No change.                         |
| L9 opener bonk loop ×6/run                             | contra-playtest.md finding 3 stands                                                                                                                                                                                         | Bot limitation. No change.                            |
| L16 finale shaft ×4–5/run                              | contra-playtest.md finding 4 stands                                                                                                                                                                                         | Bot limitation. No change.                            |
| L18 lasers x≈5100, 67 laser deaths s7 (won s42 with 1) | four staggered vertical beams 5000–5350, checkpoint 4700, safe wait deck in frame; snapshot phase/timing fields verified present and correct — brain crossing prediction fails on this cadence and respawn timing resonates | Bot prediction. No level change.                      |
| L21 s42 ×4 @5400, L25 s7 ×5                            | small, won anyway                                                                                                                                                                                                           | Noise. No change.                                     |

No cluster repeats on a human-unfair frame: every loop has a visible
cycle tell and a survivable wait/adjustment point. These are recorded
as known pilot limitations, consistent with prior playtest docs.

## Static critic: skeleton-rhyme on L17/L19/L20 (design debt)

All other 23 levels PASS. L17 Ticker Plunge, L19 Hubble Rescue, and
L20 Robot Dance Sync share width 6000 and the critic's deck-x skeleton
(similarity 1.0 pairings 17↔19, 17↔20; shared hazard anchors include
laser@1960, roller@2900, roller@5000). They play differently in
hazards/theme but rhyme structurally — the same debt the L25 loop
previously de-rhymed. Fix contract: re-layout two of the three deck
sequences (level-creator loop with pilot re-verification), not a
bug-sweep geometry edit. Recorded here so it is not rediscovered as a
surprise; tracked reports under `docs/level-reviews/` were restored
intact after the sweep.

## Flow smokes (headless real browser)

- **Branch, real keyboard:** pilot to Crimson Heart kill + shield
  drop, brain stopped, teleport to crown, fork opens, held `2` key →
  `pendingLevel 16` (Iron Vault). Zero-delay synthetic taps collapse
  down+up into one fast-mode frame where `JustDown` legitimately
  reads false — a harness artifact, noted because it first looked
  like a missed pick. Bot path (`bot.branch` → pickBranch) also
  exercised in the same session (pendingLevel 13).
- **Pause dialog:** Escape opens, Resume button click closes, Escape
  toggles both ways. Dialog contains only Resume by design (verified
  in DOM); no restart/menu buttons exist to break.
- **Co-op:** `?coop=keyboard` split-screen confirmed visually (P1/P2
  cameras, both chickens live), pilot progresses P1 with no errors.
- **Hard mode:** difficulty loaded from storage before boot, pilot
  progresses with elevated bomb speeds sampled in snapshot; no errors.
- **Page errors:** none across any sweep or smoke.

## Not verified

Human hands anywhere; touch devices (pointer paths are unit-tested,
no touch hardware here); physical gamepads (paths unit-tested);
full Jev critic panel (no TypeSafe key — mechanical static tier only);
news-level determinism beyond 600 frames (harness batch guard);
real-time frame rate under load.

## Files

Fixed: `GameUtils.js` (`createSeededRng`), `SpaceChicken.js`
(scene gameRng stream, bomb draws), `tests/contra-overdrive.test.cjs`
(seeded-stream test). This doc + `docs/HUMAN_FEEDBACK.md` entry.
Probe scripts were temporary workspace files, deleted after use;
data in `/tmp/extensive-playtest.json`, `/tmp/extensive-shots/`,
`/tmp/extensive-smoke.json`. Suite: 602/602 green.
