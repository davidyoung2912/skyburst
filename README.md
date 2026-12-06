# Skyburst Defense

A balloon tower defense game built with React, TypeScript and Vite. It builds to a single self-contained `index.html`.

## What is in it

- A 50-map campaign in 10 themed styles, with 67 towers (three upgrade paths each), heroes, drafts and a tower XP gate.
- Challenges: the ladder, a weekly gauntlet, Perk Runs (with optional curses), Modes (Deflation, Pure Run, Heavy Blimps, Least Cash, Least Tiers and more) and ten Quests.
- Story mode, a daily challenge, a map editor, share codes and an arcade of mini-games.
- Command Rank: a slow account-wide level that adds starting towers on campaign maps, never raw power.
- An in-game Encyclopedia whose Rules tab lists the exact numbers the game uses.

## Run it

```
npm install
npm run dev      # local dev server
npm run build    # writes dist/index.html (one file, no other assets)
```

Open `dist/index.html` in any browser, or host it anywhere static.

## Pre-computed maps

`npm run build` first runs `scripts/premaps.mjs`, which generates the default 50 maps and the large maps once and writes them to `src/game/premaps.json`. The game reads that file at launch instead of searching for track layouts, which is what used to make loading slow. Custom maps and the alternative map sets are unaffected. Run `npm run premaps` on its own after changing any map-generation code, and commit the updated JSON.

## Checks

There are no unit tests. `npm run tc` runs the TypeScript check and `npm run build` is the real smoke test. The headless balance harness in `tools/balance` is no longer used for validation, so new numbers are starting values tuned by play.

## Line endings

The repo mixes CRLF and LF files, and there is no `.gitattributes`. Before editing a file, check it with `git ls-files --eol <file>` and keep its endings. After editing, check `git diff --stat`: a small change that shows hundreds of lines means the endings were flipped.

## Docs

Design plans live in `docs/`: `farm-economy-plan.md`, `style-identity-plan.md`, `btd6-design-lessons-plan.md` and `balance-test-plan.md`, plus BTD6 reference notes. Each plan records what shipped. When you change a game mechanic, update its row in `src/ui/RulesContent.tsx` (the Rules tab) too.
