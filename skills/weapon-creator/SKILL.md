---
name: space-chicken-weapon-creator
description: Add or change a Space Chicken player weapon, including its painted sprite, fire path, controls, and HUD. Use for a gun the chicken fires. Enemy attacks stay in the hazard and crown-encounter skills. Do not generate images.
---

# Weapon creator

Add a player weapon to Space Chicken and prove it in play. Read [the authoring reference](../level-creator/references/spacechicken.md) and trace `CombatSystem.setupPhaser`, `tryFirePhaser`, and `updateCombat` before editing (the scene methods of the same names delegate to `CombatSystem`). Do not deploy.

## Keep the phaser as the default

The space phaser is the gun that already ships. It stays the weapon a pilot fires when they never switch. The shipped rack (`WEAPON_DEFS` / `weaponsForLevel` in `GameUtils.js`) already holds nine switchable guns — Phaser, Scatter, Piercer, Nova (splash), Tempest, Hail, Ripper, Comet, Halo — unlocked one per contra level (8 Scatter through 15 Halo, full rack from 16 on), plus a tenth, Arc (chain lightning), that is deliberately drop-only: it is absent from `weaponsForLevel`, so pods and switching never offer it; only a signature-enemy kill (`uniqueDrop`) drops its caster for a 60s temp gun. A new weapon joins that economy honestly: name which job it takes from which shipped gun, at which range, and what it costs at point blank. "Another gun beside the phaser" under-builds — the rack is the product, and a gun with no distinct job (fan shape, pierce, splash, homing, chain) is a reskin.

Switching is once per press, per chicken: G for Player 1, Numpad 2 for Player 2 in keyboard co-op, with gamepad and touch switch inputs mirroring them through `InputController`. Below a level that enables weapons, the control does nothing useful. Name the selected weapon in the existing HUD field, with the countdown while a temp gun runs. One label is enough.

Paint the gun and the shot with `paint` functions in `sprites/guns.js`, in the same small flat style as `paintSpacePhaser` and `paintPhaserBolt`, and register the texture keys in `GUN_SPRITES` next to the current ones (the `weaponPod-<id>` textures are generated from `WEAPON_DEFS` keys automatically — a new def id gets its pod paint for free). Do not generate images for guns; the rack ships as canvas paint. A generated gun texture would still need `config/runtime-assets.cjs` registration and a preload before it renders — stay with paint unless the user asks otherwise.

## One fire path

Send the new weapon through `CombatSystem.tryFirePhaser` or a single branch beside it. Do not add a second function that also spawns the player's shot. Per-chicken state covers co-op: Player 1 and Player 2 already track `lastPhaserAt`, `weapon`, and `tempGun` separately, and each gun carries its own `cooldownMs`, `boltSpeed`, and `range` in its `WEAPON_DEFS` entry (the `PHASER_*` constants are fallbacks only). Tune the new gun's numbers in its def; never borrow another gun's cooldown to make it feel safe.

Register the switch on the keyboard, the gamepad, and the touch controls, and name those keys in the on-screen hint. Decide the gun's economy before tuning it: switchable rack unlock (`weaponsForLevel`), pod temp gun (30s, chaining up `WEAPON_LADDER` on a chained pickup), kill-streak reward (every tenth chained kill pays 10s Halo), or drop-only like Arc. Bolts only hurt actors the overlap names — boarders, bosses, and hazards authored `shootable: true` (mines detonate and chain). Do not raise hazard difficulty to make the weapon feel strong, and do not make bonk enemies shootable to give the gun targets. Bonk enemies stay bonk enemies unless the user asks to change that.

Use the scene clock. Pause freezes cooldown and a shot already in the air. Switching away does not reset the other weapon's cooldown (`lastPhaserAt` is per chicken, not per gun). Death clears a temp gun back to the base weapon — verify that loss reads as stakes, not as a bug, in both solo and co-op respawns.

**Aim and fans are the cross-height tools.** Every gun aims the same way (`aimVector` in `GameUtils.js`, resolved per chicken in `CombatSystem.syncChickenAim`): forward by default; hold ↑/W while firing for up (diagonal while moving), ↓/S for down while airborne (grounded down still fires forward — there is no crouch), left-stick Y or touch ▲/▼ on the other schemes. A weapon's `spread` (and `ways`) in `WEAPON_DEFS` fans **perpendicular to the aim**, so a fan weapon earns its slot by what it does across tiers in each direction: name the tier gap it is meant to clip (close tier at standoff range, or a cone swept upward), the gun it replaces for that job, and its cost at point blank where the fan is still narrow. Pods that grant fan weapons belong where the fan starts paying (the standoff lane before a two-tier fight), not beside the target. A new weapon never adds its own aim keys — aiming belongs to the one fire path, not to a gun.

## Verify

Run `npm test`. In the browser, on a level with `PHASER`, on the level that unlocks the new gun, and on one without:

- The new control does nothing on the level that has no weapon flag.
- On a rack level, the phaser still fires for a pilot who never switches. Earthwatch (level 7) proves only the base phaser — it unlocks nothing new; prove switching on level 8 (Scatter) or later, and the full rack on level 15+.
- The new weapon fires from the chicken's facing, uses its painted sprite, and hits only the actors you named. Fire it in every aim direction the level offers (forward, up, diagonal up, down from the air): bolts fly the aimed way, the gun sprite points along the aim, and fan volleys rotate around the aim without changing bolt speed. For a fan weapon, also fire it across a real tier gap in a contra level: confirm the spread clips the next tier at standoff range and stays narrow (no phantom height coverage) at point blank.
- The HUD shows the name (and the temp-gun countdown while one runs). Pause stops the cooldown.
- Pick up its pod (or drop, for a drop-only gun) and confirm the grant, the timer, and the death loss: die with the temp gun on, respawn, and the base weapon is back. In co-op, each chicken switches, fires, and loses its own temp gun on its own respawn.

`?debug=1` can move you to the level. It does not replace pressing the control. Record the URL and any path you did not run.
