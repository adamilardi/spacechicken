# Contra uniques — one signature enemy per level, plus the Arc caster

Levels 8–16 each gained a signature enemy species (two instances per
level), and every unique carries a new weapon: the **Arc caster**, a
chain-lightning gun dropped on kill. This answers Nadia's top arcade
critique — route enemies that shoot back — with telegraphed, fair return
fire and a counterplay verb per species.

## Roster

| Level             | Enemy          | Sprite          | Behavior                                                                                         | Counterplay                                    |
| ----------------- | -------------- | --------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| 8 Colony Drop     | Glass Wasp     | `glassWasp`     | Hovers, drifts toward the player, flashes gold, dives along the telegraphed line                 | Shoot during the flash or sidestep             |
| 9 Hive Warrens    | Hive Spitter   | `hiveSpitter`   | Rooted turret; sac swells pink, lobs an arcing acid blob                                         | Close in, or shoot the blob                    |
| 10 Spire Crown    | Beam Moth      | `beamMoth`      | Hangs over the lane; lantern flares when the player passes under, then pounces down              | Keep moving; shoot mid-pounce                  |
| 11 Bastion Relay  | Crane Claw     | `craneClaw`     | Hook block flashes gold, drops a cargo chunk down its lane                                       | Blast the chunk or leave the lane              |
| 12 Crimson Womb   | Spore Burster  | `sporeBurster`  | Squatting sac; close approach flushes it red, half a second later it pops a three-fold spore fan | Shoot it while it swells, or back off          |
| 13 Rust Harbor    | Drip Leech     | `dripLeech`     | Hangs from the yard ceiling; drops straight down when the player walks under                     | Shoot it loose early or don't dawdle           |
| 14 Ember Foundry  | Ember Turret   | `emberTurret`   | Bore glows orange, fires a straight aimed bolt                                                   | Keep moving while firing                       |
| 15 Skyhook Anchor | Skyhook Sniper | `skySniper`     | Pale glint holds ~0.7s, then a fast bolt snaps to the aimed spot                                 | Move off the glint line                        |
| 16 Iron Vault     | Vault Sentinel | `vaultSentinel` | Armored walker; round shield cycles up (bolts spark off) and down (exposed)                      | Bait the shield down, then shoot — or run past |

All nine are shootable hazards with canvas-painted sprites
(`sprites/enemies.js`), spawners in `enemies/` following the
lobber/shrike delayed-call cleanup pattern (`dynamicHazardEvents`
registration, `!active || defeated` guards).

## The Arc caster (new weapon)

- Chain lightning: on a shootable hit, the bolt jumps to the nearest
  surviving shootable or boarder within 180px, twice (`WEAPON_DEFS.arc.chain = 2`).
- Drop-only: not in `weaponsForLevel` anywhere, so pods and the gun
  switch never offer it. Killing any unique enemy drops the caster;
  touching it grants a 60-second Arc temp gun (same flow as the Halo
  streak reward), with the HUD countdown label.
- Shielded sentinels are skipped by the chain and turn direct bolts
  away (`CombatSystem.phaserHitsShootable` shield rule).

## Placement

Two instances per level at existing drone/boarder anchor lanes,
filtered to stay clear of checkpoints (>220px) and the crown sanctum.
Anchors: wasps at the L8 drone lanes (2500, 7700); spitters on L9
boarder decks (2250, 7160); moths high on the L10 spire (8540, 10300);
claws at L11 drone lanes (2500, 8100); bursters on L12 decks (4700,
8240); leeches raised over L13 lanes (3900, 8670); ember turrets on
L14 decks (2450, 7000); snipers at L15 drone perches (5550, 9070);
sentinels patrolling L16 vault decks (1600, 2650).

## Verification (2026-12-12)

- `tests/contra-uniques.test.cjs`: registry/serving, sprite and gun
  textures, placement counts and checkpoint clearance, each spawner's
  telegraph→attack cycle, sentinel shield rule, Arc drop grant, chain
  jumps and shield skip, drop-only gating.
- Full gate `npm run check`: 617 tests green, lint and format clean.
  (One existing assertion extended: every weapon needs a pod tint and a
  pod paint — `arc` added to both tables.)
- Pilot sweep L8–16, seeds 42–59 (two runs each): **18/18 wins**.
  Deaths concentrated where they were before (L9 bonk lane, L15
  skyhook); no level regressed to a bot failure.
- Determinism: `scripts/fast/verify.mjs` matched pilot vs replay on
  L8–16 at 1800 frames with uniques and Arc drops live.
- `npm run build:cloudflare` includes the new enemy modules.

Human feel still unverified: turret bolt fairness at first sight, the
sentinel shield window, and Arc pickup chase behavior all want real
human runs.
