# Skyburst Defense

React 18 + TypeScript + Vite balloon tower defense. Builds to one self-contained `dist/index.html`. Custom canvas renderer, no runtime dependencies beyond React.

## Commands

- `npm run tc` typechecks. `npm run build` also runs `scripts/premaps.mjs`, then builds. There are no unit tests, so run both before committing.
- Changing map-generation code: run `npm run premaps` and commit the updated `src/game/premaps.json`.
- Do not use `tools/balance` for validation. The headless harness was dropped, so every new number is an untuned starting value; keep numbers as named constants and say so in the plan doc.

## Line endings (important)

The repo mixes CRLF and LF files and has no `.gitattributes`. Before editing a file run `git ls-files --eol <file>` and keep its endings. A full-file rewrite of a CRLF file flips it to LF (this has happened: see 1ec9666). Prefer small in-place edits, and after any change run `git diff --stat`: a small edit that shows hundreds of changed lines means the endings were flipped. New docs are LF.

## Layout

- `src/game/`: engine and data. `engine.ts` is the `Game` class (all simulation), `towers.ts` the tower and upgrade defs, `challenges.ts` the `Mods` rule struct, `modes.ts`, `quests.ts`, `command.ts` (Command Rank), `styles.ts` and `styledWaves.ts` (per-style wave curricula).
- `src/ui/`: React screens. `GameScreen.tsx`, `ChallengeScreen.tsx`, `progress.ts` (lifetime stats, trophies, challenge progress), `store.ts` (the campaign `Save`), `meta.ts` (rosters, Workshop perks).
- `docs/`: plan documents and BTD6 reference notes.

## Keep in step

- The Rules tab (`src/ui/RulesContent.tsx`) states every mechanic with its exact numbers. When you change a rule in the engine, change its row there in the same commit. Also check `guideData.ts`, `guideExtra.ts`, `hint.ts`, `coach.ts` and `intel.ts` for text that mentions it.
- New rule switches go on `Mods` and are enforced in `engine.ts`; modes are rows in `modes.ts`.
- Challenge, weekly, daily and mode runs never apply Workshop perks or Command Rank roster slots. Only campaign runs do.

## Working style

- Plans in `docs/*-plan.md` follow one format: status table, summary, what the code does today (with file:line), proposals with starting values, phases, risks, open decisions. Record what shipped and what changed from the plan in the doc.
- One commit per phase, named "Phase N: ...".
