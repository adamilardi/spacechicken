# Expert playtest — Contra levels 8–16 (2026-12-12)

Method: fixed-step pilot (`FastSession`, the in-page brain) driven as an
expert bed — seeds 42, 7, 123 on every contra level (27 episodes, 300s
cap), recording every death (position, kind) and weapon tick from the
per-tick snapshots, plus screenshots on L8/L12/L16 and targeted
L9-opener / L16-finale captures. Raw episode JSON:
`/tmp/expert-playtest.json`; frames: `/tmp/expert-shots/`. This follows
the Overdrive passes (`contra-overdrive.md`, `contra-overdrive-2.md`).

## Result after fixes: 27/27 cleared

| Level             | Seed 42       | Seed 7   | Seed 123 | Notes                        |
| ----------------- | ------------- | -------- | -------- | ---------------------------- |
| 8 Colony Drop     | 0 deaths, 77s | 0, 77s   | 0, 76s   | flawless all seeds           |
| 9 Hive Warrens    | 10, 119s      | 10, 118s | 11, 121s | opener loop, see below       |
| 10 Spire Crown    | 2, 80s        | 0, 81s   | 1, 77s   | clean                        |
| 11 Bastion Relay  | 0, 70s        | 0, 70s   | 0, 70s   | flawless all seeds           |
| 12 Crimson Womb   | 2, 81s        | 3, 93s   | 2, 84s   | was 0/3 seeds (stalls)       |
| 13 Rust Harbor    | 2, 96s        | 2, 93s   | 2, 97s   | metronome-stable             |
| 14 Ember Foundry  | 2, 107s       | 2, 107s  | 8, 146s  | seed-123 spike at x≈7800     |
| 15 Skyhook Anchor | 4, 117s       | 0, 81s   | 0, 84s   | seed-42 spike at x≈7500–7800 |
| 16 Iron Vault     | 4, 83s        | 5, 85s   | 5, 90s   | finale shaft deaths          |

Total 77 deaths across 27 runs (≈2.9/run), every episode won.

## Findings and fixes

**1. The pilot could not answer Crimson Womb's branch fork (fixed).**
Seed 42 reached the boss, killed it (hp 0), and then stood at the
CHOOSE YOUR PATH overlay for the remaining ~220s: the brain's terminal
states returned neutral input on `awaitingBranch`, and the bot input
schema had no branch verb at all. Fix: `branchAnswer` in
`scripts/pilot-brain.mjs` (first option = main route) plus
`bot.branch` handling in `SpaceChicken.handleInput` →
`uiManager.pickBranch`. L12 now clears on all seeds in 81–93s.

**2. `awaitingBranch` leaked across scene restarts (fixed, game bug).**
Same-page fast resets after an unanswered branch episode froze the
next episode at spawn (seeds 7/123: player at x150, timer 00:00.00,
crown still shielded, for 300s). A fresh-page seed-7 probe played
normally (x982 at tick 600), isolating the leak: the flag was only
ever cleared by picking, never by `startSession`. Fix: `startSession`
now clears `awaitingBranch` and hides the stale branch overlay
defensively, independent of the brain fix.

**3. Hive Warrens opener bonk loop — bot limitation, level is fair.**
6 of L9's ~10 deaths every seed cluster at x≈340–415, y≈700–714
(hazard): the bot drops into the pit, stands at floor level shooting
the hiveBrute horizontally, and side-contacts it to death on repeat
(screenshot `L9-opener-b2` — Scatter bolts visibly not bonking).
Expert read of the opener frame: the high deck with the Piercer pod is
in plain sight, the catwalk climb fits a single jump (praised in three
earlier passes), and the brute is the fast line you bonk from above —
side contact is the taught punishment, not a cheap shot. The brain
cannot set up a vertical bonk approach from floor level. No level
change; flagged as the largest known bot/human skill gap. Two single
falls at x≈4000 and x≈5180 complete the L9 picture.

**4. Iron Vault finale shaft — hard but honest.**
4–5 deaths per run inside the Tumbler arena (crusher at 9630, entry
falls ×2 at identical coordinates 9544,699). The arena capture reads
clearly in one frame (boss, crushers, crown deck, Halo pod), and the
9450 checkpoint stands ~100px before the gate, so retry cost is
seconds. The bot spends its double jump early over the shaft; a human
holds it. No level change.

**5. Seed spikes (L14 seed123 ×8 at x≈7800; L15 seed42 ×4).**
Single-seed path divergence, both runs still won with time to spare.
Recorded for the trend line; no cluster repeated across seeds, so no
geometry change is justified by one route.

**6. Weapon telemetry blind spot.**
The brain always equips its preferred gun (Hail held 17,992 of 18,000
ticks on L12), so bot episodes barely exercise Scatter/Tempest picks
or pod chains, and mines register only as touch deaths (L9/L13 ticks
up 1–3 in Overdrive-2). Human-only systems remain human-verified
territory; bot numbers here prove clearability and pace, not feel.

## Verdicts

- **Ship-shape:** L8, L10, L11, L13 — repeatable clears, no clusters.
- **Hard but fair:** L9 (opener teach), L14, L15, L16 (finale shaft),
  L12 (branch finale now bot-clearable end to end).
- **Harness, not game:** findings 1–2 were pilot/reset defects; both
  fixed and pinned by `tests/pilot-brain.test.cjs` (branch answer) and
  the full suite (599/599, lint/format clean).

## Not verified

Human hands on any of this (the bot is a bed, not a player —
especially the L9 bonk teach and mine baiting), co-op (branch answer
and streak reward are P1/lead-chicken paths), touch branch selection,
and real-time (non-fixed-step) pilot behaviour.

Files: `SpaceChicken.js` (startSession reset, bot.branch),
`scripts/pilot-brain.mjs` (branchAnswer), `tests/pilot-brain.test.cjs`
(branch test; terminal-state pin updated). Probe scripts were
temporary and deleted; data lives in `/tmp/expert-playtest.json` and
`/tmp/expert-shots/` outside the repo.
