# Space Chicken authoring reference

Inspection map for this repository. Read the current files before editing. Numbers in shipped levels change; take them from the code, not from memory.

## Painted art

Space Chicken pictures are generated images (Muse Image) or canvas drawings. Generated PNG/WebP/sprite-sheet files must live under the level's asset folder, be registered in `config/runtime-assets.cjs`, and be loaded as Phaser textures before use; unregistered files will 404 locally and be omitted from the Cloudflare build.

A new picture is a `paint(ctx, width, height)` function in `sprites/<area>.js` (decks, enemies, hazards, guns, props), registered in that module's `*_SPRITES` array, which `SpriteFactory.createExpeditionSprites` loads through `addCanvasTexture`. Places go through a `backgrounds/<biome>.js` module registered in `BackgroundRenderer`'s `BIOME_LAYOUTS`/`BIOME_RENDERERS` maps. Match the pictures already in the game:

- Keep canvases small. Chicken frames are 32×32. Expedition actors are roughly 18–128 px on a side. Paint at gameplay size. Do not paint a large plate and scale it down.
- Set `imageSmoothingEnabled` to false. Use flat fills, short strokes, and at most a couple of linear gradients.
- The silhouette has to read at the size the sprite is shown.
- A bonkable actor calls `paintBonkPad`. A shootable actor shows a contrasting lens, the way `paintBoarder` paints the cyan chest ring. Acid, boulders, dust devils, crushers, lasers, and rocks stay unmarked.
- Backgrounds are four baked parallax layers: sky, far, mid, near. Scenery stays quieter than platforms, the chicken, and hazards.
- A new background must differ from every shipped type in at least two composition devices (see the level-art-creator skill). Shipped devices, from `backgrounds/`:
    - `space` (1, 2): sunrise gradient and glow; star bands, nebulas, planets; polygon silhouette ranges; near tower city with lit windows.
    - `station` (3): orbital frames; module structures with braces, panels, and lit windows.
    - `moon` (4): starfield bands; crater-field near layer.
    - `facility` (5): window rows and ceiling lights far; vat tanks near.
    - `mars` (6): twin moons far; butte mesas mid; dunes and rocks near.
    - `iss` (7): Earth with lands and clouds far; solar array wings mid; station modules and cupola near.
    - `glassfarm` (8, `breach` style): cracked greenhouse bays and vine tanks; pane glare and leaf mass stay behind the girders.
    - `colony`: dome and tower silhouette loops; searchlight beams; ground ridge with landing-strip glow. Still registered in `BackgroundRenderer.js`; no shipped level uses the `colony` type today (Level 8 moved to `glassfarm`).
    - `hive` (9): rib walls; hanging teeth with spore motes; flesh floor with teal seam and pools.
    - `spire` (10): ringed planet far; landmark gold spire with fin triangles mid; alloy slab with pale seam near.
    - `bastion` (11): enclosed ceiling with lamp cones; arch frames; blast doors, diagonal struts, chains; foreground pipe frames with floor grate.
    - `womb` (12): asymmetric gloom glow; ribcage arcs; landmark heart with vein spokes; mouth teeth top and bottom with wisps.
    - `harbor` (13): sun disc with cloud bands; irregular hull silhouettes; crane diagonals plus container stacks; pilings over water shimmer.
    - `foundry` (14): ember columns with spark drift; furnace wall with crucible mouths; ladle rail with hanging ladles; melt channel plus catwalk grate.
    - `skyhook` (15): climbing tether ribbon with climber lights and stars; gantry tower frames; anchor pylon landmark with service arms; pad slab with pipe runs.
    - `bastion` vault style (16): same renderer, sealed-bulkhead palette; bronze decks carry the new place read.
- `type` plus `style`: most levels pair a background `type` (the renderer, e.g. `bastion`, `moon`, `station`) with a `style` token (palette and accent variant, e.g. bastion `relay`/`vault`/`coldstore`, moon `tracers`/`artemis`). A new style on a shipped type is cheaper than a new type, but it still owes the two-composition-device difference above — a palette-only style is the `background-recycled` flag. News levels 17–27 reuse shipped types with new styles and generated plates; the style never substitutes for the story's props and hazards.
- Recoloring an existing paint is not a new actor or place. A new one needs a new silhouette.

Stage unused paints under `art-candidates/<brief-id>/` as `paint.js` modules that export `paint(ctx, width, height)`. Copy a chosen paint into `sprites/*.js` (plus its `*_SPRITES` array) or `backgrounds/*.js` (plus the `BIOME_*` maps) only when an integration skill or the user asks for it in the running game.

## Where the game is authored

- `Constants.js`: `GAME_CONSTANTS`.
- `levels/<name>.js`: one level (campaign or news). Each module exports `level` with `id`, `definition`, and `content`.
- `levels/index.js`: `LEVEL_DEFINITIONS`, `LEVEL_CONTENT`, `LEVEL_IDS`, `NEWS_LEVEL_IDS`, and `CAMPAIGNS`. Register a new level here.
- `levels/shared.js`: default instructions and the Dawn Run palette.
- `LevelConfig.js`: the `LevelConfig` constructor. It reads the level registry.
- `sprites/*.js`: `paint*` functions plus the `DECK_SPRITES` / `ENEMY_SPRITES` / `HAZARD_SPRITES` / `GUN_SPRITES` / `PROP_SPRITES` registry arrays.
- `SpriteFactory.js`: thin registry — `addCanvasTexture`, `createChickenFrames`, `createExpeditionSprites` (loads the `*_SPRITES` arrays).
- `backgrounds/*.js`: one module per biome (`create*BackgroundLayout` + `render*Background`), registered in `BackgroundRenderer.js` `BIOME_LAYOUTS` / `BIOME_RENDERERS`. Texture keys look like `space-chicken-bg-${layoutKey}_${layerId}`.
- `enemies/<type>.js`: one hazard spawn function. `enemies/index.js` maps type names to those functions.
- `WorldBuilder.js`: platforms, props, and calls into the enemy registry. Boarders stay in their own gravity group.
- `SpaceChicken.js`: scene orchestrator plus one-line delegates. `resolveHazardContact` and `createAnimations` live here; fire, boarders, and bosses delegate to their managers (`setupPhaser`/`tryFirePhaser` → `CombatSystem`, `touchBoarder` → `BoarderDirector`, `damageBoss` → `BossDirector`). Keep the `scene.*` method and field surface stable — managers, bots, and tests reach through it.
- `CombatSystem.js`: phaser pool, per-gun fire, aims, switching, temp guns, pod chains, mine detonations, and Arc drops/chains. `BoarderDirector.js` / `BossDirector.js`: boarders and crown bosses (the scene delegates above call these).
- `GameUtils.js`: `canBonkFromAbove`, boarder steering, `aimVector`, `WEAPON_DEFS` / `weaponsForLevel`, and the seeded gameplay RNG (`createSeededRng`). Gameplay randomness must draw from the scene-owned stream (`gameRng`), never `Math.random` or `Phaser.Math.Between` — those fork fast-sim replays (see `docs/level-builds/extensive-playtest.md`).
- `music/<id>.js`: one track, exporting `buildTrack`. `music/score.js` holds the tone helpers.
- `music/index.js`: `MUSIC_DEFINITIONS`. `MusicConfig.js` re-exports it.
- `config/runtime-assets.cjs`: files the local server and the Cloudflare build will serve.
- `tests/game.test.cjs`: level, parallax, bonk, and boarder checks. `tests/contra-levels.test.cjs`: trilogy hop reachability, crown pads, and boarder wave placement.

`server.cjs` reads whitelisted files from disk on each request. A new file, including one under `levels/`, `enemies/`, or `music/`, must be added to `rootFiles` and the server restarted. Edits to files already on the list show up on refresh.

## Levels

Ids are the keys of `LEVEL_DEFINITIONS`. Twenty-six levels ship: ids 1–25 plus 27 (id 26 is an unused gap — never renumber a shipped level, because ids are leaderboard keys). The next id is one past the current max (28 today). Set `NEXT_LEVEL` on the previous finale when the new level extends the campaign chain; a news level instead extends the story chain (each story points at the next news id, the last is null), so it repoints the previous last story at itself. `/?level=N` opens a level without renumbering earlier ones. A level can fork with `BRANCH: [a, b]`: the crown offers both paths (tap or keys 1/2), `NEXT_LEVEL` stays the default path, and the branch level's own `NEXT_LEVEL` rejoins the chain. Only one fork ships: 12 offers 13 or 16, and 16 points at 14. `branchInstructions` content sets the offer subtitle. The campaign section shows two named campaigns: Starlight Voyage (levels 1-7, platformers) and Iron Front (levels 8-16, contra run-and-gun).

Each definition carries title, gravity, world size, kill zone, start, crown, bomb speed, and `NEXT_LEVEL`. `PHASER: true` is what turns the space phaser on. Content for that id lives on the same level module: background `type`, platform `key`, floor, moving platforms, rocks, and `dynamic` hazards.

The run ends when a chicken overlaps the crown. Boss levels run a real boss encounter first (see Hazards): a `type: 'boss'` dynamic entry driven by `BossDirector`, and `CROWN_SHIELD` levels gate the crown behind a wave/boss clear. There is no segment graph. Shipped places, in order: Dawn Run (`space`), Arcade Orbit (`space`), Orbital Gauntlet (`station`), Moonfall Citadel (`moon`), Specimen Wing (`facility`), Red Reach (`mars`), Earthwatch (`iss`, phaser on), Colony Drop (`glassfarm` breach style, phaser on), Hive Warrens (`hive`, phaser on), Spire Crown (`spire`, phaser on), Bastion Relay (`bastion`, phaser on), Crimson Womb (`womb`, phaser on), Rust Harbor (`harbor`, phaser on), Ember Foundry (`foundry`, phaser on), Skyhook Anchor (`skyhook`, phaser on), Iron Vault (`bastion` vault style, phaser on, branch off 12 rejoining 14). World height is per level. Do not assume 700. Levels 8-16 are the contra-style run-and-gun arc; crown gates vary per level (8: `CROWN_SHIELD` wave clear, 9: spore-beam, 10: lift ride, 11: gatehouse crushers, 12: shield plus beam, 13: slams plus shield, 14: tram ride plus beam, 15: lift plus beam plus slam plus shield, 16: beam plus slam plus shield).

News levels continue the numbering past 16 with `content.news` set; they live outside the campaign chain and form their own story chain instead (see the level-creator skill). Shipped news levels, in id order: 17 Ticker Plunge, 18 Fear Spike, 19 Hubble Rescue, 20 Robot Dance Sync, 21 Phobos Sample Run, 22 Booster Homecoming, 23 Reconnection, 24 Clutch Crown (the one PHASER-on news level, with the Champion King boss), 25 Free Return (Artemis Loop file), 27 Cold Chain Down (Freezer Breach file). Most news levels are PHASER-off platformers; a brief that declares `Combat profile: contra` builds PHASER-on like Level 24.

Platforms use a texture key such as `cliff`, `stationPanel`, `labDeck`, `mesa`, or `issHull`. The floor and static platforms are created in `WorldBuilder`. A decorative prop is not solid unless it is also a platform.

## Hazards

`enemies/index.js` dispatches these dynamic hazards (`DYNAMIC_SPAWNERS`): `laser`, `drone`, `rover`, `cosmicRay`, `bonk`, `crusher`, `drip`, `roller`, `dustDevil`, `boss`, `bearRaider`, `shrike`, `lobber`, `hangtick`, `railcart`, `mine`, `glassWasp`, `hiveSpitter`, `beamMoth`, `craneClaw`, `sporeBurster`, `dripLeech`, `emberTurret`, `skySniper`, and `vaultSentinel`, plus `boarder` in the combined `spawners` map. Anything else becomes a generic moving sprite (`enemies/generic.js`). The nine signature enemies added for the Contra arc — `glassWasp`, `hiveSpitter`, `beamMoth`, `craneClaw`, `sporeBurster`, `dripLeech`, `emberTurret`, `skySniper`, `vaultSentinel` — carry `uniqueDrop: true`: a bolt kill drops the Arc caster pickup (60s Arc temp gun, see Weapon). Boarders spawn through that registry entry into their own gravity group (`setupBoarders`). Bosses (`enemies/boss.js`) spawn into `bossesGroup`, are driven by `BossDirector` (pace → telegraph → charge/leap/summon → recover, enrage at low HP), take phaser damage via `CombatSystem.phaserHitsBoss` → `BossDirector.damageBoss` (the scene's `damageBoss` delegate calls it), and clean up on scene shutdown/retry like every other hazard. Boss briefs live in `scripts/boss-review.mjs` `BRIEFS` for levels 8–16 and 24.

`resolveHazardContact` boosts a chicken that falls onto a `bonkable` actor and fails the run on a side hit. Bonk tuning is `BONK_JUMP_VELOCITY_Y`, `BONK_MIN_FALL_SPEED`, and `BONK_STUN_MS`. Boarders are shootable, not bonkable. Touching one fails the run unless a bolt defeats them first.

A new hazard type needs an `enemies/` spawn module, a `DYNAMIC_SPAWNERS` entry, a body that matches the painted solid, and cleanup on death, retry, and scene restart. Pause freezes physics and tweens with the scene. Do not use wall-clock timers for attack or stun timing. Hard mode scales authored timers at spawn (`applyHardModeConfig` plus the `HARD_MODE` mults): author every number for Normal and never write separate hard numbers into level data.

## Contra tiers, heights, and paths (engine facts)

Contra-style levels (campaign 8–16, plus any level whose brief declares `Combat profile: contra`) stack standable height bands (**tiers**) and split the route across them. The tier, spacing, action, and split-path design rules live in [the level-creator skill](../SKILL.md) ("Stacked tiers and split paths"); the facts below are what the engine actually does, so designs stay inside them:

- **Fire aims Contra-style.** `aimVector` (`GameUtils.js`) resolves each chicken's aim per frame in `CombatSystem.syncChickenAim`: forward, up, diagonal-up while moving, down/diagonal-down while airborne; grounded aim-down fires forward (no crouch/prone anywhere). Inputs: hold ↑/W while firing for up (Up/W then aim instead of jumping; Space/K always jump), ↓/S for down, gamepad left-stick Y (D-pad down too), touch ▲/▼ buttons, co-op mirrors per chicken. `tryFirePhaser` fires along the aim at `PHASER_BOLT_SPEED`; fan spreads from `WEAPON_DEFS` apply perpendicular to the aim, so a horizontal volley keeps its exact shipped velocities and other directions are that volley rotated. Bolts expire by distance traveled in any direction (`stepPhaserBolts`). Cross-height hits come from aimed fire, fan drift over range (a ±140 spread crosses ~140px of height per ~560px of travel), standing on the target's tier, jump alignment, drops, or bonks.
- **Jump budget.** `JUMP_VELOCITY_Y` is −330; single-jump rise is `330² / 2g` for the level's `GRAVITY` (≈181px at 300, ≈136px at 400, ≈363px at 150). `MAX_JUMPS` is 2 — the second jump is the jetpack stage and roughly doubles the climb when spent at the apex. Tier spacing in the level-creator skill uses `R = floor(330² / 2g) − 5` (≈176px at gravity 300): the same physics minus a 5px landing margin. Level gravity varies (150–400 shipped), so tier spacing is always computed per level, never copied as pixels from a sibling.
- **Decks are solid from all sides.** `WorldBuilder` static and moving platforms have no one-way flag; vertical travel uses stairs, staggered decks, side gaps, drops, and moving platforms/lifts (`platforms.moving` with tweens). Moving platforms are immovable, gravity-free bodies — they are route edges, not elevators with doors.
- **World height is per level.** `WORLD_HEIGHT` ships at 700–900; physics bounds and camera bounds use it (`SpaceChicken.js`), the camera lerps in Y as well as X, and `BackgroundRenderer` bakes to the level's width/height (max bake 2048×1024, `BACKGROUND_BAKE_MAX_WIDTH/HEIGHT`). Taller tier stacks raise `WORLD_HEIGHT` and re-place `KILLZONE_Y`, checkpoints, and the crown; the kill zone is a y line, so pit tiers must sit above it with a deck.
- **Boarders are grounded actors.** They spawn in their own gravity group (`setupBoarders`), steer and hop on decks (`boarderSteering`: hop clearance 48, hop velocity −320, peaks ~112px, aggro 280×260), and pack-alert nearby allies. A boarder fights on the tier whose deck it stands on; stationing a wave on a high tier is deliberate placement over that tier's deck at or past its wave release x, not a shelf decoration. `BoarderDirector`/`BoarderNavigation` move them along decks only — they never climb tier gaps beyond a hop.
- **Drones are the cross-height hazard.** The `drone` spawner is gravity-free with x/y patrol tweens and bob; it is the only stock hazard that threatens two tiers at once. Rollers, rovers, crushers, drips, and lasers each own one lane or deck; place them per tier.
- **Reachability is tested, tiers are designed.** `tests/contra-levels.test.cjs` walks one directed deck graph (touch/overlap plus single-jumpable rise up, any drop down, side gap ≤260px) and requires at least one stacked pair (≥32px shared run, 56–200px separation) — it proves connectivity, not that a level has three heights or two real branches. Tier counts, branch costs, and per-branch play are build-report and critic evidence (see the level-creator skill), not test output.

## Weapon

The space phaser is the base player weapon; contra levels unlock the wider rack in `WEAPON_DEFS`/`weaponsForLevel` (see below). `CombatSystem.setupPhaser` runs when `levelConfig.phaser` is set (the scene's `setupPhaser` delegates to it). `CombatSystem.tryFirePhaser` is the only place that creates a bolt. Bolts overlap the boarder group in `phaserHitsBoarder`, the boss group in `phaserHitsBoss`, and shootable hazards in `phaserHitsShootable` — only boarders, bosses, and hazards authored `shootable: true` take bolt damage (plus `mine` hazards, which detonate in a radius and chain). Bonk enemies and every other hazard stay immune unless authored shootable.

Player 1 fires with F or J, gamepad button 2, or the touch bolt button, and swaps guns with G (gamepad/touch switch inputs mirror it). Player 2 fires with the co-op phaser key or that player's gamepad button 2, and swaps with Numpad 2 in keyboard co-op. The base gun sprite is `spacePhaser` and the base shot is `phaserBolt`; every other gun carries its own `gun`/`bolt` texture keys in `WEAPON_DEFS`. Each gun owns its feel — `cooldownMs`, `boltSpeed`, and `range` live per gun in `WEAPON_DEFS`, and the `PHASER_COOLDOWN_MS` / `PHASER_BOLT_SPEED` / `PHASER_RANGE` constants are only the fallbacks when a def omits them. The bolt pool (`PHASER_POOL_SIZE`) is shared. Both chickens carry their own `lastPhaserAt`, weapon, and temp gun. A temp gun (pod grant, 30s; chained pods climb `WEAPON_LADDER` via `chainedPodGun`) expires on its own timer, and death clears it back to the base weapon — a power gun is a possession to protect, not a permanent unlock. Every tenth kill inside the streak window (`KILL_STREAK_*` in `Constants.js`) pays 10s of Halo as an Overdrive reward.

A new weapon uses this fire path and a painted texture (see the weapon-creator skill). Pilots who never switch keep the phaser. Levels without `PHASER` do not show a gun. The contra arc unlocks more guns per level via `weaponsForLevel` in `GameUtils.js`: 8 adds Scatter, 9 adds Piercer, 10 adds Nova (splash), 11 adds Tempest (5-way fan via the `ways` def field), 12 adds Hail (spread plus pierce), 13 adds Ripper (widest 3-fan plus pierce 1), 14 adds Comet (tight 5-way plus pierce 1), 15 adds Halo (piercing homing orb), 16 and beyond keep the full 9-gun rack. The tenth gun, Arc (chain lightning), is deliberately absent from `weaponsForLevel`: pods and switching never offer it — only a signature enemy kill (`uniqueDrop`) drops its caster for a 60s temp gun. G swaps, the HUD names the gun (with a countdown for temp guns), and the choice persists across the level handoff.

## Animation

Chicken motion is extra canvas frames from `drawChicken`, registered in `createAnimations` as `chicken-idle`, `chicken-walk`, `chicken-jump`, `chicken-fall`, and `chicken-jetpack`. Enemy motion is mostly tweens in the enemy spawn modules (patrol, bob, laser pulse, crusher slam) plus the bonk squash in `squashBonkTarget`.

New actor frames are more poses of the same paint function, with a stable canvas and pivot. Tweens and code motion cover sliding, bobbing, flipping, and recoil. Pose images may be generated if every frame keeps the same canvas, scale, and pivot.

## Checks

`npm test` runs `tests/*.test.cjs`. `npm run check` is tests, eslint with zero warnings, and prettier. Play a level at `http://127.0.0.1:3000/?level=N` after `npm start`. `?debug=1` enables `window.__spaceChickenDebug` (`ready`, `goToLevel`, `skipLevel`). N skips a level only in that debug mode. `window.__spaceChickenTest` is the playtest action API.

**Critic run (mandatory for new/retuned levels).** `npm run critic:level -- <id>` (`npm run critic:level:static -- <id>` for mechanical checks only) runs [the game critic](../../game-critic/SKILL.md): skeleton-similarity and flat-deck checks in code, a pilot capture, a screenshot beat sheet under `docs/level-reviews/evidence/level-<id>/` that is _sent to the Jev panel as image assets_, six-dimension persona scoring, and — when a news brief is supplied via `NEWS_BRIEF=` — the fidelity gate (per-element visibility, per-row fact→mechanic support, mechanic/visual fidelity). Reports land in `docs/level-reviews/level-<id>.{json,md}`; exit 0 pass, 2 iterate. Crown encounters (levels 8–16 and 24) also need `node scripts/boss-review.mjs <id>`. Novelty artefacts (Novelty Ledger, Signature Mechanic Canvas, Topology Fingerprint) are defined in the level-creator skill; the critic's clone threshold is `skeletonSimilarity >= 0.75` in `scripts/level-critic.mjs`.

Co-op is keys 2, 3, and 4. It is a split-screen race and is not leaderboard-eligible. Pause is Escape, P, and the on-screen button.

These skills stop at local edits and checks. Deploy only when the user asks, using `AGENTS.md`.
