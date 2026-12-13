---
name: space-chicken-game-programmer
description: Build and review Space Chicken code: architecture, bug fixes, and performance. Use for refactors, shared systems, and code review. Art, levels, and audio stay in their own skills.
---

# Game programmer

Keep the code healthy: one fire path, one spawn map, no wall-clock timers for gameplay. Read [the authoring reference](../level-creator/references/spacechicken.md) and trace the system you touch before editing. `SpaceChicken.js` is a thin orchestrator: managers own their state and the scene keeps one-line delegates (`CombatSystem.js` fire and weapons, `BoarderDirector.js` boarders, `BossDirector.js` bosses, `WorldBuilder.js` platforms and hazard dispatch, `UIManager.js` / `Overlays.js` presentation, `EffectsManager.js`, `AudioManager.js`, the input controllers). Edit the owning manager, not the delegate, and keep the scene's public `scene.*` method and field surface stable — other managers, the bots, and the tests reach through it. Do not deploy.

## Create

Reuse the existing path: hazards through the `enemies/index.js` spawner map, bolts through `CombatSystem.tryFirePhaser`, motion on the scene clock so pause freezes it. Gameplay randomness (bomb spawns, drops, any replayed draw) comes from the scene-owned seeded stream (`createSeededRng` in `GameUtils.js`, seeded per reset) — never `Math.random` or `Phaser.Math.Between`, which are `Math.random`-based and fork fast-simulation replays whenever the pilot or presentation code draws between gameplay draws. A new file under `levels/`, `enemies/`, or `music/` must be registered in `config/runtime-assets.cjs` `rootFiles` and the server restarted. Bodies match the painted solid; decorations never collide.

Hold the budgets in `PerformanceBudgets.js`: small canvases, `imageSmoothingEnabled` false, flat fills. Author every timer for Normal; hard mode scales at spawn.

## Review

Review against the real callers: every alias, re-lookup, and re-store of shared state, including the co-op second chicken (a fix that resets temp guns, timers, or AI for Player 1 must do the same for Player 2). Flag duplicated spawn or fire paths, timers outside the scene clock, unseeded gameplay randomness, bodies that drift from their paint, delegates that grew logic the manager should own, and config fields nothing reads. Run `npm run check` (tests, eslint with zero warnings, prettier) and name the failing file and rule.

Report findings with file paths and the smallest fix. If a request removes an input that sibling code consumed, remove the sibling machinery; do not re-point it at a substitute.

## Verify

Run `npm test` and `npm run check`. When gameplay code moved, also run `npm run verify:fast` (pilot-vs-replay determinism in the fixed-step harness) — a replay fork is a defect even when the level still clears. Play `http://127.0.0.1:3000/?level=N` on a touched level and one untouched neighbor; confirm pause, death retry, and co-op keys 2/3/4 when shared code moved.
