---
name: space-chicken-enemy-animation-integrator
description: Wire a Space Chicken enemy's painted poses or tweens into the running game and verify playback, pause, and hazard contact. Use for runtime animation. Do not generate images or change the silhouette.
---

# Enemy animation integrator

Make a supplied animation play on the live actor. Read the manifest, the paint, and [the authoring reference](../level-creator/references/spacechicken.md). Keep the chosen silhouette and the current hit rules unless the user also asked for behavior changes. Do not deploy.

## Find the owner

Read `SpriteFactory.addCanvasTexture`, `createExpeditionSprites`, `SpaceChicken.createAnimations`, and the actor's spawn function in `enemies/`. Chicken clips already occupy `createAnimations`. Enemy motion today is tweens on the sprite, plus `squashBonkTarget`.

Copy the paint into `sprites/enemies.js` and register one texture key per pose in `ENEMY_SPRITES`. Keys must be unique and must not replace the `chicken1` texture key or an existing hazard key. (Chicken animation clips such as `chicken-idle` are separate `anims` keys; the reserved texture key here is `chicken1`.) Call the new registration from the same create path `SpaceChicken` already uses so a refresh loads it.

## Connect it

Play poses with `anims.create` when the manifest method is `poses`. Drive tweens from the manifest when the method is `tween`. Use the scene clock so pause freezes both.

Do not restart an idle clip on every update. A one-shot returns to idle. Defeat and the bonk stun must not be overwritten by the idle loop. `squashBonkTarget` already pauses the actor's tweens for `BONK_STUN_MS`. A new looping tween has to survive that pause and resume.

The body size stays on the root sprite. A squash or a bobbing marker does not change the hitbox unless the manifest says the motion is gameplay. Facing for a patrol uses `setFlipX`, as bonk enemies already do. Do not author a second left-facing paint for that.

**Scale↔hitbox coupling.** Drone hitbox radius is `displayWidth * 0.25` on screen (`enemies/drone.js` converts to unscaled source units for `body.setCircle`; `enemies/bear-raider.js` does the same for `setSize` — never pass display dimensions to a body setter on a scaled sprite), so a visibility scale bump is also a lethality bump: doubling the scale doubles the lethal radius and can block a jump line the smaller sprite cleared. Any visibility bump over 25% requires re-checking jump-line clearance in the level data (drone patrol span + radius vs the deck-adjacency graph edges) before re-running the pilot, and the loop's fix must be the reposition, not a second bump.

One hit path only. A frame event must not add another overlap beside `resolveHazardContact` or `touchBoarder`. If the painted timing cannot fit the current telegraph, say so. Do not silently retune cooldown or damage.

On death, retry, and shutdown, stop tweens and animations owned by that actor. Do not delete a global animation definition while cleaning up one sprite.

## Verify

**Review the integrated actor before claiming done.** Capture the level at gameplay size: first appearance, active behavior, and one moment with sibling hazards. Assess size vs player, silhouette clarity, palette distance from crossed backgrounds, and behavior read. Group stories add a motion verdict: watch the ensemble through one full beat in game — all actors in frame together, phase relationship readable, formation moment lands. Stills containing multiple actors prove presence, not synchrony; a themed behavior indistinguishable from the generic patrol it reuses fails here however good the sprite looks. Fix and re-capture before the critic sees it.

Run `npm test` (and `node scripts/verify-animation.mjs` for the chicken clip set). In the browser, open the level that contains the actor and watch idle, the action, a bonk or a shot if that is the role, pause, and a retry. A debug teleport is not a playback check. Report the URL, what you saw, and any state you could not reach.
