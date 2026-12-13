# Space Chicken skills product backlog

This backlog tracks improvements to the skill set in `skills/` — the skills are the product here, not the game. Items come from cross-repo reviews and the agent feedback log ([AGENT_FEEDBACK.md](AGENT_FEEDBACK.md)). Triaged feedback links to the item id below.

Priorities: **P0** blocks correct production (a skill leads agents to broken output); **P1** high value, do next; **P2** nice to have.

Seeded from the cross-repo skills review, 2026-10-08.

## P2 — nice to have

- **SCB-4 Validate composition devices mechanically.** `composition_devices` is already a manifest field; add a small check script that flags a background reusing a shipped device pair, mirroring NovaWing's novelty checker. Still open: `critic:art` checks devices by manual checklist only.
- **SCB-5 Standardize manifest filenames.** The selector tolerates `manifest.json`, `level-manifest.json`, and `enemy-manifest.json`; pick one per kind and migrate old folders.
- **SCB-9 Sixth critic persona (Metal Slug veteran).** The Metal Slug lens now lives in `game-critic` as guidance carried by Vic and Nadia, and in `qa-reviewer` as the expert playtester panel. Promoting it to a scored Jev persona needs `PERSONAS` and prompt changes in `scripts/level-critic.mjs` plus calibration runs — a code change, not a skill-text edit.

## Done

- **SCB-1 Port the QA skills (reviewer + personas).** Completed by 2026-12-13: `skills/qa-reviewer/SKILL.md` owns the test-plan/gate workflow and the expert playtester panel; the five-persona panel (Marlowe, Vic, Sam, Lex, Nadia) lives in `scripts/level-critic.mjs` behind the `game-critic` skill, with the four-persona boss panel in `scripts/boss-review.mjs`. NovaWing originals were adapted, not copied verbatim.
- **SCB-2 Reconcile weapon-creator with the contra gun rack.** Completed 2026-12-13: the weapon skill now owns the full economy — 9-gun switchable rack via `weaponsForLevel`, per-gun `cooldownMs`/`boltSpeed`/`range` in `WEAPON_DEFS`, pod temp guns and ladder chaining, kill-streak Halo payout, and drop-only Arc — and the authoring reference matches. (The seeded item predates Arc; the rack is 9 switchable + 1 drop-only.)
- **SCB-3 Add evidence folders to level build reports.** Completed by 2026-12-13: critic runs write per-level evidence under `docs/level-reviews/evidence/level-<id>/` (beat-sheet JPGs plus `shots.json` manifest), linked from every report, so claims stay checkable without replaying.
- **SCB-6 Link these backlogs from `docs/ART_SKILLS.md`.** Completed 2026-12-13: `docs/ART_SKILLS.md` and `docs/ROLE_SKILLS.md` now link this backlog and the feedback log.
- **SCB-7 Reviewer feel checks.** Completed 2026-10-21 (fixed directly, never queued): qa-reviewer Review now requires enemy legibility, first-time telegraphing, Normal/Hard separation, and control-ergonomics checks, after four 2026-10-21 human playtest complaints arrived uncaught.
- **SCB-8 News-batch frictions F1-F10.** Completed 2026-10-31 from `docs/skill-review/batch-20261031/friction-log.md`: brief reconciliation + PHASER-off news profile + generated-prop path (news-to-level), scale↔hitbox rule (integrator), plate prompt template (level-art-creator), `critic:art` script (game-critic), max-lines note (level-creator), localhost filtering (news-used-stories), `key-enemy.mjs`. Final three closed 2026-10-31: `skeleton-rhyme` + `finale-invisible` mechanical flags with finale-visibility and skeleton-diversity contracts in the skills, and the novelty news floor recalibrated 1.8→1.5 (anchor variance documented in game-critic). Proof levels: 22 Booster Homecoming, 23 Reconnection (zero/finale-visible mechanical flags, divergent widths 3800/4600).
