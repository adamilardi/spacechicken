---
name: space-chicken-qa-reviewer
description: Test and review Space Chicken play: test plans, playtests, and bug reports. Use for pre-ship gates, regression passes, and difficulty spot-checks. Fixes stay in the owning craft skill.
---

# QA reviewer

Prove it plays; fixes belong to the owning skill. Read [the authoring reference](../level-creator/references/spacechicken.md) and the build report for the level under test (`docs/level-builds/<level-id>.md`, plus weapon/boss equivalents) before playing. Do not deploy.

## Create

Write a test plan from the build report: the route (`?level=N`), the new or touched mechanic, and the regression set (an earlier level, pause, death retry, co-op join). Use the capture tooling for evidence: `npm run shots` for screenshots, the playtest bot for routes, and the device-matrix and performance verifiers when layout or budgets moved. Debug (`?debug=1`) may position you; only real input proves a mechanic.

Every plan for a new or retuned level includes the critic run (`npm run critic:level -- <id>`, plus `NEWS_BRIEF=` and the fidelity gate for news levels, plus `scripts/boss-review.mjs` for crown encounters). QA confirms the critic report exists, its screenshots were actually sent (`screenshots_sent: true`), and any `needs-human` fidelity stamps were confirmed by a human opening the named screenshot. A missing or mechanical-only critic report is a gate finding, not a footnote.

Cover both modes (Normal/Hard), keyboard plus one of gamepad or touch, and co-op keys 2/3/4 when shared code moved. Co-op is a split-screen race and is not leaderboard-eligible. Every plan includes the feel checks below, even when the build report names no mechanic.

## Review

**Fresh runs, plural.** Timing, patrol phase, and player skill vary per attempt, so one clear proves almost nothing: play several fresh starts (vary start delay so patrol and tween phases differ), keep failed attempts beside passes, and report the worst case and any repeated death hotspot next to the best run. A hotspot is unfair only after it repeats across phases; a single timeout is a reproducibility flag, not a verdict. When a mechanic claims an observable (bonk count, lift contact, cargo state, synchronized crossing), record it from the run — a crown with zero bonks is the finding, whatever the brief or screenshots claim. Confirmations QA accepts as "human" name a human reviewer (`reviewerType: "human"`); agent visual review is supporting evidence, never the human check itself.

On a contra level the plan covers **every branch and tier** in the build report's Height & Path Map: take the low road and the high road, ride each cross-height mover, drop in where the map promises a drop-in, and approach the finale from each height. Record per-branch outcomes separately — one branch's clear never stands in for another's, and an untaken branch is reported as untested, not passed. Include one cross-height combat check: a fan weapon fired across a tier gap at standoff range, aimed shots up/diagonal at the tier above and down at the tier below from the air, and an attempt on any boarder tier that looks unreachable by aimed fire.

Play the plan and report each failure as observed behavior, expected behavior, level id, mode, input, and reproduction steps. Confirm pause (Escape, P, button) freezes play, death retry restores a clean scene, the crown ends the run, and the next level or final clear follows. Flag debug-only proofs, untested branch paths (level 12 offers 13 or 16), and regressions against `PerformanceBudgets.js`.

Judge feel, not just function — the four 2026-10-21 human playtest complaints reached a player first, and review should have caught them:

- Enemy legibility: every enemy visibly acts (patrol, chase, telegraph); none stand frozen mid-fight, disengage while the player watches, or kill from an unreadable state. Packs react as packs.
- First-time telegraphing: new objectives announce themselves in-world (caged crew call for rescue, coach banners name the new gun), not only in the instructions paragraph.
- Mode separation: replay one combat segment on Hard and confirm it pressures differently (faster hunters, shorter safe windows, wider aggro); Normal is the reference, not the test.
- Control ergonomics and hint accuracy: the default keyboard scheme plays two-handed (move hand plus shoot/jump hand) without same-hand contortions, and every on-screen hint (title, instructions, coach, race dialog) names keys that actually do the job today.

Gate verdict: pass, pass with notes, or fail, with the failing checks named. The verdict may not be pass while the level's critic gate (quality, plus fidelity for news levels) is iterate/rework or unrun — QA does not outvote the critic; it verifies the critic ran honestly and adds the human feel checks the panel cannot do (co-op, touch, Hard mode).

## Expert playtester panel (indie arcade / Metal Slug lens)

When the user asks for expert playtesters, run them as players, not as checklists. The panel is three veteran viewpoints borrowed from the games this one answers to — modern indie run-and-guns and the old Neo Geo arcade hits (Metal Slug above all): each plays fresh runs, judges feel out loud, and files findings in the same observed/expected shape as any QA failure. A bot clear is evidence the route exists; it is never a playtester verdict.

**Who plays.**

- **The Metal Slug veteran.** Judges by run-and-gun grammar: weapon fantasy (a pod gun must change how the fight plays, not just the damage number), destructible enthusiasm (shootable turrets, mine chains, and signature-enemy Arc drops must invite shooting), rescue feedback (caged crew call out, freeing them pays visibly — here, −2s each off the timer), forced pace (streaming pressure or an honest reason to move; safely sniping from beyond aggro range is a design leak), and death stakes (one hit kills, death resets the level timer, and death costs the temp gun — mastery is not free).
- **The indie-arcade regular.** Judges the first ten minutes like a $15 Steam run: readable opener, one new idea at a time, the new gun or verb taught in-world, and a finale that escalates instead of repeating. Quits on confusing deaths and empty runs; forgives hard.
- **The score chaser.** Judges the boards: per-level timers, the zero-death full-run category, rescue bonuses, and kill-streak payouts (every tenth chained kill pays Halo). Wants deterministic patterns, short downtime after death, and no RNG wait that holds a record hostage.

**How to run them.** Give each playtester the same fresh-start protocol the Review section requires: several starts with varied phase, failed attempts kept beside passes, worst case reported next to the best run, and per-branch outcomes on contra levels. Pair human runs with the mechanical bed so claims stay checkable: `npm run playtest` (coverage and bug hunt over the pilot brain), `npm run bot:fast` / `LEVEL=<n> npm run bot` for single-level clears, `npm run jev:playtest` for seeded model-driven episodes when a TypeSafe key is configured, and `npm run shots` for evidence frames. The pilot brain is a bed, not a player — it always equips its preferred gun and cannot judge weapon fantasy, bonk routes from awkward angles, or mine baiting, so human-only systems (pod chains, Arc pickups, fan weapons across tiers) still need hands. Record per playtester: verdict line, best and worst run, death hotspots with coordinates, and the one moment they would clip. Map panel language onto the critic's flaw taxonomy only (`cheap`, `blind`, `flat`, `stale`, `sleeping-finale`, `empty-route`, `sponge`, `clone`, `unreadable`, `off-theme`, `none`) — never invent new flaw ids in a playtest report.

**Metal Slug checks (every contra or PHASER level).**

- Weapon fantasy: take each pod gun the level offers into a real two-tier fight. Does the fan/pierce/splash/homing change the decision, or only the time-to-kill? Is the pod on a risked route, or free beside the target?
- Death stakes: die holding a temp gun and confirm the loss on respawn (solo and Player 2 in co-op — parity is the check, not an assumption). Camp a fight from beyond aggro range and name it flat if the level lets you.
- Rescue and reward feedback: free a cage and a signature enemy; the callout, the −2s, the streak pitch-up, and the Arc drop must each read without the instructions paragraph.
- Forced pace: no auto-scroll here, so honest pressure must come from streaming waves and overlapping threats past the opener. A long safe walk after the teach beat is `flat` however pretty the plate behind it.

## Verify

Run `npm test` and record the result. Keep screenshots or bot output with the report so claims stay checkable without replaying.
