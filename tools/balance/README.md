# Skyburst balance harness (local, headless)

Runs the real game engine in Node (no browser), plays whole maps with a bot "player", and measures win rates against the
targets in `docs/balance-test-plan.md`. Everything is deterministic: same config + seed = same run.

## Requirements
Node 18+ and the project's normal `npm install` (uses `esbuild`, which Vite already installs). No other setup.

## Staged workflow (stop and look at each stage before the next)
All commands: `npm run balance -- <command> [flags]`. Results go to `./balance-results/` (override with `--out dir`).

| Stage | Command | Time (2 cores) | What it tells you |
|---|---|---|---|
| 0 Correctness | `npm run balance -- check` | ~1 min | Determinism (A,B,A), sanity, cash multiplier, timestep invariance. **Must be all PASS.** |
| Smoke | `npm run balance -- run --preset smoke` | ~10 s | Pipeline works end to end (4 difficulties x 8 runs). |
| 2 Pilot | `npm run balance -- run --preset pilot` | ~1-2 h | 4 difficulties x up to 200 competent runs over 12 maps, today's settings. Stops each cell early once the confidence interval is clearly inside or outside the target band. |
| Report | `npm run balance -- report --file balance-results/pilot.jsonl` | seconds | Win rate + 95% CI vs target, verdict (IN BAND / TOO HARD / TOO EASY), median death round, "wall" rounds (death spikes), cash slack, unaffordable rounds, top-tower spend share, build diversity. Also saved as `.report.md`. |
| 3 Sweeps | `run --difficulties hard --cash 0.8,1,1.2 --roster 12,24,60 --runs 100 --name sweep1` | varies | Starting cash and roster-size sensitivity. |
| 5 Skill | `run --difficulties easy,medium,hard,expert --skill novice,competent,expert --runs 100 --name skills` | longer | Skill brackets (novice / competent / expert bot). |
| 9 Canary | `run --preset canary` | ~1 h | Quick regression check after any balance change (3 skills x 3 maps x 50 seeds). |

Flags: `--difficulties easy,medium,...  --skill novice,competent,expert  --runs N  --maps N  --cash 0.8,1,1.2
--roster 12,16,24,36,60  --rounds 30` (force 30 rounds everywhere = "Mode B")  `--events 0|1|2  --workers N  --name x  --no-early-stop`.

**Resume:** re-running the same command skips runs already in the `.jsonl` file, so you can Ctrl-C any time and continue later.
**Cores:** workers default to cores minus one; use `--workers N` to change. Laptop on battery? Use `--workers 2`.
**Don't mix** different `--rounds`, `--events` or code versions in one results file; use `--name` per experiment.

## IMPORTANT: current limitations (v1 bot)
* **The bot is not yet calibrated.** In the smoke test on my machine the competent bot wins 0% on every difficulty and dies around
  rounds 10-18, even on Easy. A human clearly does better, so this is mostly a measure of the bot, not of the game.
  Do **not** retune the game from these numbers yet. First step after Stage 0 is bot calibration: improve `policy.ts`
  until the *expert* bot can beat Easy/Medium reliably (plan §5 ceilings), then trust the pilot.
* The bot does not use abilities, strikes, moments, heroes, selling, or early-call, and places by path coverage only.
  These are the likely reasons it is weak; add them in `policy.ts` one at a time and re-run `check` + smoke.
* Simulation is at 1/30 s steps in real time; no fast-forward trick yet. ~0.1-1 s per run.

## Files
`balance.mjs` launcher (bundles with esbuild into `dist/`) · `cli.ts` commands/grid/report · `runner.ts` one run ·
`policy.ts` the bot · `targets.ts` target bands and Wilson CI · `env.ts` Node shims + seeded RNG · `worker.ts` pool worker.
