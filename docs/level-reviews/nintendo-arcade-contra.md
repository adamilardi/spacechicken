# Nadia — Nintendo 2D arcade player critique: Contra levels 8–16

Persona: **Nadia (Nintendo 2D arcade player)**, added to the game-critic
panel 2026-12-12 (`scripts/level-critic.mjs` PERSONAS, fifth seat; lens
card in `skills/game-critic/SKILL.md`). This application is agent-applied
over captured evidence — the Jev panel itself was not run (no
TYPESAFE_API_KEY in this environment); the script persona is wired and
ready for the next keyed run. Evidence judged: the 27-episode expert
playtest (`docs/level-builds/contra-playtest.md`, raw JSON
`/tmp/expert-playtest.json`), screenshots viewed this session
(`/tmp/expert-shots/`: L9 opener, L16 finale arena, L12 branch overlay,
L8 mid-jump), and the shipped rules in code.

## How she scores

NES/SNES grammar: fixed arcs are promises; one-hit deaths must teach an
executable lesson; enemies shoot back on learnable patterns; a power gun
is a possession to protect; pace is forced, not volunteered. Generous
continues (checkpoints), double jumps, and kept base guns are training
wheels she forgives only when timer, streaks, or score restore stakes.

## Per level (0–4: Fun / Fair / Read / Novel / Pace / Theme)

| Level | Scores | Flaw | Verdict | Grounds |
| ----- | ------ | ---- | ------- | ------- |
| 8 Colony Drop | 3/3/3/2/3/2 | none | ship | Teaches face-and-fire, then bridge pair + first Scatter fan; lobber arc and railcart give early return-fire reads. 0 deaths ×3 seeds. |
| 9 Hive Warrens | 2/2/2/2/2/2 | cheap | iterate | Opener demands a bonk-from-above as the first lesson: bot evidence clusters 6 deaths/run at x≈340–415 (y≈700, side contact on the hiveBrute) and the opener frame shows bolts wasted into it — nothing tells a first-timer bolts do not work on bonk heads. The high deck exists (screenshot), so this is `cheap`-adjacent teach, not blind: one safe practice bonk would fix it. |
| 10 Spire Crown | 3/3/3/2/3/2 | none | ship | Alternating beams are exactly her learnable blink grammar; lift finale + shelf skip-line read as risk routes. |
| 11 Bastion Relay | 3/3/3/2/3/2 | none | ship | Gatehouse timing with a visible stand-between-slams rhythm; cleanest telemetry in the arc (0 deaths ×3 seeds). |
| 12 Crimson Womb | 3/3/3/2/3/2 | none | ship | Heart pulse-leap cycles are memorizable boss grammar; branch fork is a continue-culture nod. (The bot's branch stall was harness, since fixed — not judged against the level.) |
| 13 Rust Harbor | 2/3/3/2/2/2 | flat | iterate | Drip lanes are honest patterns (fairness 3) but repeat one note for three acts with no return fire; the loop goes stale for a player raised on turret stages. |
| 14 Ember Foundry | 3/2/3/2/3/2 | none | ship | Tram + beam reads are strong; seed-123 x≈7800 cluster (×5) did not repeat across seeds, so per contract it stays uncorroborated noise, not `cheap`. |
| 15 Skyhook Anchor | 3/3/2/2/3/2 | none | ship | Everything-finale (lift/beam/slam/shield) is proper arcade escalation; seed-42 spike likewise uncorroborated. |
| 16 Iron Vault | 3/2/3/2/3/2 | none | ship | Finale shaft cluster repeats (4–5 deaths/run at x≈9600) but the arena frame shows boss, crushers, crown deck and Halo pod in one read, and the 9450 checkpoint makes retry cost seconds: rough (2), not cheap. |

**Arc verdict: ITERATE** — one systemic flaw below, owned by the level
skills, fixable without touching any shipped geometry.

## The systemic flaw: nobody on the route shoots back

Flaw `stale` (arc level). Across levels 8–16 the route's pressure is
melee and contact: boarders rush, drones drift, rollers roll, shrikes
swoop, mines burst when shot. The only aimed enemy fire in the whole
arc is the lobber's lobbed blob (Colony only), the railcart's downward
shots, and boss patterns. Contra's heartbeat — turrets on the route
firing on blink cycles you memorize and weave through while shooting —
is absent. Nadia's Fun cap for melee-only routes is 2 (see her lens
card), which is exactly where L9 and L13 land; the denser levels earn 3
on pressure variety despite it.

**Fix contract (top fix, one loop):** add a shootable turret hazard for
contra routes — shelf/wall-mounted, fires a slow dodgeable bolt on a
telegraphed cycle (reuse the lobber/railcart event patterns and the
shootable rules), placed overlooking main lanes, 2 per level to start.
Observable acceptance: pilot telemetry shows bolts dodged/shots traded
on turret rows with no new death clusters, and a finale still shows
return fire in frame. Owner: level-creator + enemy skills. This is a
new-actor build, not a tuning tweak — schedule it as its own pass.

## Secondary arcade-grammar notes (not blockers)

- **No low line.** Grounded aim-down fires forward (no prone), so
  rollers and boot-height packs are answered only by jump-over, fan
  spread, or bonk. The engine boundary forbids crouch by design; Nadia
  records it as a grammar gap to decide consciously (a grounded low
  lane bolt is an aim-system change), not a defect to sneak in.
- **Weapon stakes are halfway.** Death correctly burns the temp gun
  (pod greed is punished, very NES), but the unlocked base gun is kept
  forever — NES resets you to the pea-shooter. She accepts the modern
  compromise because the timer leaderboard and streak chase restore
  stakes; score-attack players will still miss a points table.
- **Double jump vs arc promises.** The jetpack double is a grammar
  break she tolerates where levels build around it (bonk springs,
  shafts), and flags only where it lets players skip the teach (L9
  opener can be double-jumped past the bonk lesson entirely).
- **Forced pace: good approximation.** No auto-scroll, but front
  streamers + 195px/s run speed + short bolt ranges ended the
  snipe-from-safety era; remaining shelf-camping spots are local, not
  systemic.
- **Continues are generous.** 7–8 checkpoints per level with a finale
  checkpoint ≤2000px out would scandalize a 1988 arcade cabinet; the
  speedrun timer makes each death cost the one currency she respects,
  so she lets it stand.

## Fix contract (ranked)

1. `stale` — no route return fire (above). Owner: level-creator/enemy.
2. `cheap` (L9 only) — first bonk has no safe practice rep. Smallest
   fix: a low-risk bonk target before the brute, or move the brute's
   pack-mate so the first bonk is over a pit with a forgiving floor.
   Owner: level-creator. Recheck: fresh-seed pilot deaths at x<600
   drop from ~6/run to ≤1 without touching the catwalk route.
3. Decision, not a fix — grounded low fire (aim-system change) and
   base-gun-on-death stakes. Record the choice in the level-creator
   reference either way; do not drift into it.

Not judged here: human hands, co-op (branch/streak paths are P1), touch
branch picking, and the Jev panel's other four voices.
