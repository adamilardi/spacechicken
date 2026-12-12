# Expert playtest panel — 2026-12-12

Five expert playtester personas ran over fresh evidence: gameplay
screenshots (`/tmp/panel-shots/`: L8 Chill hearts, L8 bonk lane, L9
spitter, L14 ember turret, L16 sentinel), the contra-uniques build doc,
recent HUMAN_FEEDBACK entries, and pilot telemetry (L8–16 sweep 18/18
wins, seeds 42–59; determinism matched at 1800 frames).

Method note: the Jev API panel (`scripts/level-critic.mjs`) could not run —
no `TYPESAFE_API_KEY` in the environment. The same five personas from
`scripts/level-critic.mjs` were therefore applied by agents over the
evidence pack, the precedent set by Nadia's earlier arc review. Known
limitation, flagged by every panelist: the pilot bot never sends dash,
lock-aim, or Chill inputs, so those three features remain
human-unverified.

## Verdicts and scores (0–4)

| Persona                    | Verdict | Fun | Fairness/Readability | Novelty |
| -------------------------- | ------- | --- | -------------------- | ------- |
| Marlowe (expert reviewer)  | ITERATE | 2   | 1                    | 3       |
| Vic (contra veteran)       | ITERATE | 2   | 2                    | 2       |
| Sam (casual newcomer)      | ITERATE | 2   | 1                    | 2       |
| Lex (speedrunner)          | ITERATE | 2   | 2                    | 2       |
| Nadia (Nintendo 2D arcade) | ITERATE | 2   | 2                    | 3       |

Unanimous ITERATE. Nobody asked for a rebuild. The telegraph contract
and determinism gate were named "protect at all costs" by Marlowe, Vic,
and Lex; Nadia added the pit-fall rule (falls always kill, even in
Chill and mid-dash); Sam defended Chill hearts with knockback.

## Consensus fixes, ranked

### 1. Kill the intro text wall over live gameplay (all five, critical)

Six-plus lines of tiny instructions sit over the spawn lane for the
first seconds, overlapping the PHASER/CHECKPOINT callouts and hiding
decks and first enemy reads (visible in l9-spitter, l14-ember,
l16-sentinel shots). Marlowe: move briefings to a pre-spawn card that
clears before enemies act. Sam: one large line only ("Shoot the pink
spitter. Jump the acid."), rest in pause/help. Lex: start the timer on
first input. Nadia: turret clocks (600–700ms first shots) start while
the wall still covers the lane.

### 2. Telegraphs must be shapes, not tints (Marlowe, Vic, Nadia, Sam)

Gold flash (wasp/claw), sac swell (spitter/burster), bore glow (ember),
and sentinel shield state are whole-sprite tints at 24–32px and do not
survive gameplay size (Nadia audited the code: tint-only, aim chosen
live at dive). Fixes: scale/bore-flash/shield-disc/lane-line shape
tells, hold first encounters toward the sniper's 720ms glint standard,
and reserve pink solely for bonkables — bonk `0xffb3e6` currently
collides with spitter pink `0xff9ad5`, Chill hearts, and pink sprites
in frame (Vic, Nadia).

### 3. Two uniques per 10,000px+ level is a cameo, not a pattern (Marlowe, Vic, Nadia, Lex)

Pair each unique with a drone wave or boarder pack, group them per act
like Metal Slug turret rows, and trigger/reset cycles on lane entry —
currently ember/spitter/sniper clocks run from level start, so the
blink phase on arrival is arbitrary (Nadia). Vic also notes five of
nine uniques do not shoot back at all (wasp, moth, claw, leech,
burster are one-move props) and asked for a learnable second beat.

### 4. Dash, lock-aim, and Chill are human-unverified and may cheapen the contract (all five)

150ms dash with full i-frames and gravity suspension can skip teaches
(bonk lanes, moth pounces, shield bait, laser waits) — levels were not
built for it (Nadia, Lex, Vic). Panel asks: visible cooldown pip,
dash-length gaps as their own readable class, cancel lock-aim on hurt
or dash, lock tell on the gun silhouette instead of a whole-sprite
cyan tint (which also collides with Arc's tint). Chill stakes: Nadia's
Metal Slug rule — a hurt should burn the temp gun or streak, else
optimal Chill play tanks bolts and keeps Arc; Lex adds separate
Normal/Chill/Hard leaderboards and a death cost so checkpoint-retry
routing is not free.

### 5. Discoverability: L, C, and H are invisible (Sam, Marlowe)

No in-game text mentions dash or lock-aim; Chill is a settings-view
button and the H key. Sam wants first-need coach prompts ("Press L to
dash this gap") and plain labeling that falls still kill on Chill.

### 6. Death clusters need a human audit, not a bot excuse (Marlowe, Vic, Nadia)

L9 ×10 deaths/run, L15 ×8–9, L16 ×4–5 against 0–3 elsewhere. Docs call
L9 a bot bonk-lane limitation on fair frames; no human has confirmed
that. Audit the L9 opener/bonk lane and the 0.7s sniper glint with
humans.

### 7. Routing and score systems (Lex, Nadia)

- Leaderboard seed fairness: replay determinism holds because bombs use
  a seeded stream, but production seeds it randomly per reset — same
  leaderboard, different bomb RNG each attempt. Fixed/daily seed for
  timed categories, or show the seed.
- Arc placement: drops at the turret with a 180px ×2 chain whiff in
  sparse lanes; put uniques where chains pay (packs, two-tier decks)
  and the pickup beyond the turret — grab it under fire is the POW
  moment. Arc at 235ms cooldown also loses to Phaser's 170ms outside
  packs.
- Weapon routing collapses: bot held Hail for 17,992 of 18,000 ticks
  on L12 (Lex). Rescues are flat −2s with no graded detour risk.

## What to protect

- The telegraph → counterplay contract per species and the
  deterministic pilot-vs-replay gate (Marlowe, Vic, Lex).
- Pit falls bypass Chill hearts and dash i-frames — every gap is a
  promise the same input keeps (Nadia, Vic).
- Chill hearts with the knockback hop: the one change that lets a
  first-timer survive a mistake and learn (Sam).
- Arc as a drop-only reward that respects the Sentinel shield (Vic).

## Suggested order

Intro-wall fix and shape telegraphs first (cheapest, five-persona
consensus), then pink deconfliction and lane-entry triggers, then a
human dash/Chill audit pass before any default-on forgiveness changes.
