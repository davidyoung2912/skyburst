import './env';
import { Worker } from 'worker_threads';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { runOne, configId, type RunConfig, type RunRecord } from './runner';
import { BANDS, DIFFS, wilson, type Diff, type Skill } from './targets';

const argv = process.argv.slice(2), cmd = argv[0] ?? 'help';
const flags: Record<string, string> = {};
for (let i = 1; i < argv.length; i++) if (argv[i].startsWith('--')) { const k = argv[i].slice(2); const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true'; flags[k] = v; }
const list = (k: string, d: string) => (flags[k] ?? d).split(',').map((s) => s.trim()).filter(Boolean);
const nums = (k: string, d: string) => list(k, d).map(Number);
const OUT = path.resolve(flags.out ?? 'balance-results'), HERE = path.dirname(process.argv[1]);
fs.mkdirSync(OUT, { recursive: true });
const pct = (x: number) => (100 * x).toFixed(0).padStart(3) + '%';

// ───────────── Stage 0: correctness ─────────────
function check() {
  let fail = 0, warn = 0;
  const ok = (m: string) => console.log('  PASS  ' + m), bad = (m: string) => { fail++; console.log('  FAIL  ' + m); }, wn = (m: string) => { warn++; console.log('  WARN  ' + m); };
  const base: RunConfig = { difficulty: 'medium', map: 0, waveSet: 0, seed: 7, startMul: 1, roster: 12, rounds: 30, events: 1, skill: 'competent' };
  console.log('Determinism (A, B, A in one process):');
  const sig = (r: RunRecord) => JSON.stringify([r.result.win, r.result.deathRound, r.result.livesLeft, r.result.spent, r.perRound.map((x) => [x.cash, x.spent, x.lost])]);
  const A1 = sig(runOne(base)), B = sig(runOne({ ...base, seed: 8 })), A2 = sig(runOne(base));
  A1 === A2 ? ok('same seed gives identical run after another run in between') : bad('same seed gave different results (state leaking between runs)');
  A1 !== B ? ok('different seed gives a different run') : bad('different seeds gave identical runs');
  console.log('Sanity:');
  for (const d of DIFFS) {
    const r = runOne({ ...base, difficulty: d });
    r.result.timeout ? bad(`${d}: run timed out`) : ok(`${d}: finished (${r.result.win ? 'win' : 'died r' + r.result.deathRound}, ${r.result.wallMs} ms, ${r.perRound.length} rounds)`);
    if (r.perRound.some((x) => !Number.isFinite(x.cash))) bad(`${d}: NaN cash`);
  }
  const rich = runOne({ ...base, difficulty: 'easy', startMul: 10 });
  rich.perRound.length && rich.perRound[0].cash > 1000 ? ok('start-cash multiplier applies') : bad('start-cash multiplier had no effect');
  const small = runOne({ ...base, roster: 12 }), big = runOne({ ...base, roster: 60 });
  Object.keys(small.spendByTower).length >= 1 ? ok('roster 12 run bought towers') : bad('roster 12 bought nothing');
  void big;
  console.log('Speed invariance (dt 1/30 vs 1/60, same seed):');
  const a = runOne({ ...base, difficulty: 'easy' }), b = runOne({ ...base, difficulty: 'easy', dt: 1 / 60 });
  const dr = Math.abs(a.result.deathRound - b.result.deathRound);
  dr <= 2 ? ok(`outcome similar (r${a.result.deathRound || 'win'} vs r${b.result.deathRound || 'win'})`) : wn(`outcome differs with timestep (r${a.result.deathRound} vs r${b.result.deathRound}); fine for balance trends but do not mix dt values in one grid`);
  console.log(`\n${fail ? 'FAILED' : 'OK'}: ${fail} failure(s), ${warn} warning(s).`);
  process.exit(fail ? 1 : 0);
}

// ───────────── grid runner ─────────────
interface Cell { key: string; cfgBase: Omit<RunConfig, 'seed' | 'map' | 'waveSet'>; }
const BAND = (s: Skill, d: Diff) => BANDS[s][d];
function loadDone(file: string) { const done = new Map<string, RunRecord>(); if (fs.existsSync(file)) for (const l of fs.readFileSync(file, 'utf8').split('\n')) if (l.trim()) { try { const r = JSON.parse(l); done.set(r.runId, r); } catch {} } return done; }
async function grid() {
  const preset = flags.preset ?? 'pilot';
  const P: Record<string, Record<string, string>> = {
    smoke: { difficulties: 'easy,medium,hard,expert', runs: '8', maps: '3', skill: 'competent' },
    pilot: { difficulties: 'easy,medium,hard,expert', runs: '200', maps: '12', skill: 'competent' },
    canary: { difficulties: 'easy,medium,hard,expert', runs: '50', maps: '3', skill: 'novice,competent,expert' },
  };
  const def = P[preset] ?? P.pilot, get = (k: string) => flags[k] ?? def[k] ?? '';
  const diffs = get('difficulties').split(',') as Diff[], skills = get('skill').split(',') as Skill[];
  const cash = (get('cash') || '1').split(',').map(Number), rosters = (get('roster') || '12').split(',').map(Number);
  const runs = +get('runs'), mapN = +get('maps'), rounds = +(flags.rounds ?? 0), events = +(flags.events ?? 1);
  const cells: Cell[] = [];
  for (const difficulty of diffs) for (const skill of skills) for (const startMul of cash) for (const roster of rosters)
    cells.push({ key: [difficulty, skill, 'cash' + startMul, 'R' + roster].join('|'), cfgBase: { difficulty, skill, startMul, roster, rounds, events, tag: flags.tag } });
  const file = path.join(OUT, (flags.name ?? preset) + '.jsonl'), done = loadDone(file);
  const workers = Math.max(1, +(flags.workers ?? Math.max(1, os.cpus().length - 1)));
  const early = flags['no-early-stop'] ? false : true;
  console.log(`Grid "${preset}": ${cells.length} cell(s) × up to ${runs} runs, ${workers} worker(s). Results: ${file}  (${done.size} runs already on disk — resuming)`);
  const pool = Array.from({ length: workers }, () => new Worker(path.join(HERE, 'worker.cjs')));
  const idle = [...pool], waiting: (() => void)[] = [];
  const submit = async (cfg: RunConfig) => {
    while (!idle.length) await new Promise<void>((r) => waiting.push(r));
    const w = idle.pop()!;
    return new Promise<RunRecord>((res, rej) => { w.once('message', (m: any) => { idle.push(w); waiting.shift()?.(); m.ok ? res(m.rec) : rej(new Error(m.error)); }); w.postMessage({ cfg }); });
  };
  const fd = fs.openSync(file, 'a'), t0 = Date.now(); let total = 0;
  for (const cell of cells) {
    const [d, s] = cell.key.split('|') as [Diff, Skill];
    const band = BAND(s, d), recs: RunRecord[] = [];
    let i = 0;
    const cfgAt = (k: number): RunConfig => ({ ...cell.cfgBase, seed: 1000 + k, map: k % mapN, waveSet: Math.floor(k / mapN) % 3 });
    while (i < runs) {
      const batch = Math.min(50, runs - i), jobs: Promise<RunRecord>[] = [], fresh: RunRecord[] = [];
      for (let k = i; k < i + batch; k++) { const cfg = cfgAt(k), id = configId(cfg), hit = done.get(id); if (hit) recs.push(hit); else jobs.push(submit(cfg).then((r) => { fresh.push(r); recs.push(r); fs.writeSync(fd, JSON.stringify(r) + '\n'); return r; })); }
      // keep the pool saturated: run `workers` jobs at a time
      await Promise.all(jobs); total += fresh.length; i += batch;
      const w = recs.filter((r) => r.result.win).length, [lo, hi] = wilson(w, recs.length);
      process.stdout.write(`\r  ${cell.key.padEnd(34)} ${String(recs.length).padStart(4)}/${runs}  win ${pct(w / recs.length)}  CI ${pct(lo)}–${pct(hi)}  target ${pct(band[0])}–${pct(band[1])}   `);
      if (early && recs.length >= 50 && (lo > band[1] || hi < band[0] || (lo >= band[0] && hi <= band[1]))) { process.stdout.write(' [decided]'); break; }
    }
    process.stdout.write('\n');
  }
  fs.closeSync(fd); pool.forEach((w) => w.terminate());
  console.log(`Done. ${total} new run(s) in ${((Date.now() - t0) / 1000).toFixed(0)} s. Next: balance report --file ${file}`);
}

// ───────────── report ─────────────
function report() {
  const file = flags.file ?? path.join(OUT, (flags.name ?? flags.preset ?? 'pilot') + '.jsonl');
  const recs = [...loadDone(file).values()];
  if (!recs.length) { console.log('No results in ' + file); return; }
  const by = new Map<string, RunRecord[]>();
  for (const r of recs) { const c = r.cfg, k = [c.difficulty, c.skill, 'cash' + c.startMul, 'R' + c.roster].join('|'); (by.get(k) ?? by.set(k, []).get(k)!).push(r); }
  const lines: string[] = [];
  lines.push(`# Balance report — ${path.basename(file)} (${recs.length} runs)\n`);
  lines.push('| cell | n | win | 95% CI | target | verdict | median death rd | untouched | wall rounds |', '|---|---|---|---|---|---|---|---|---|');
  const sorted = [...by.entries()].sort();
  for (const [k, rs] of sorted) {
    const [d, s] = k.split('|') as [Diff, Skill], band = BAND(s, d), w = rs.filter((r) => r.result.win).length, [lo, hi] = wilson(w, rs.length);
    const verdict = lo >= band[0] && hi <= band[1] ? 'IN BAND' : hi < band[0] ? 'TOO HARD' : lo > band[1] ? 'TOO EASY' : 'unclear';
    const deaths = rs.filter((r) => !r.result.win).map((r) => r.result.deathRound).sort((a, b) => a - b);
    const med = deaths.length ? deaths[Math.floor(deaths.length / 2)] : '-';
    const untouched = rs.filter((r) => r.result.win && r.result.livesLeft === r.result.livesStart).length / rs.length;
    // wall: rounds where the share of runs that die here is > 3× the overall median hazard
    const total = rs[0].result.rounds, alive = new Array(total + 2).fill(0), died = new Array(total + 2).fill(0);
    for (const r of rs) { const last = r.result.win ? total : r.result.deathRound; for (let x = 1; x <= last; x++) alive[x]++; if (!r.result.win) died[r.result.deathRound]++; }
    const haz = alive.map((a: number, x: number) => (a >= 10 ? died[x] / a : 0)), hs = haz.filter((h: number) => h > 0).sort((a: number, b: number) => a - b), mh = hs.length ? hs[Math.floor(hs.length / 2)] : 0;
    const walls = haz.map((h: number, x: number) => (mh > 0 && h > 3 * mh && h > 0.08 ? x : 0)).filter(Boolean);
    lines.push(`| ${k} | ${rs.length} | ${pct(w / rs.length)} | ${pct(lo)}–${pct(hi)} | ${pct(band[0])}–${pct(band[1])} | ${verdict} | ${med} | ${pct(untouched)} | ${walls.join(', ') || '-'} |`);
  }
  // health signals per difficulty (competent runs)
  lines.push('\n## Health signals (all runs in file, by difficulty)\n', '| diff | skill | avg cash banked at wave start (slack) | % rounds unable to afford anything useful | top tower spend share | distinct builds |', '|---|---|---|---|---|---|');
  const by2 = new Map<string, RunRecord[]>(); for (const r of recs) { const k = r.cfg.difficulty + '|' + r.cfg.skill; (by2.get(k) ?? by2.set(k, []).get(k)!).push(r); }
  for (const [k, rs] of [...by2.entries()].sort()) {
    const [d, s] = k.split('|'); let rows = 0, stuck = 0, slack = 0; const share: Record<string, number> = {}, builds = new Set<string>(); let tot = 0;
    for (const r of rs) { for (const x of r.perRound) { rows++; if (x.stuck) stuck++; slack += x.cash; } for (const [id, v] of Object.entries(r.spendByTower)) { share[id] = (share[id] ?? 0) + v; tot += v; } builds.add(r.policy.opener + '/' + r.policy.build + '/' + r.policy.upgrade); }
    const top = Object.entries(share).sort((a, b) => b[1] - a[1])[0];
    lines.push(`| ${d} | ${s} | ${(slack / rows).toFixed(0)} | ${pct(stuck / rows)} | ${top ? top[0] + ' ' + pct(top[1] / tot) : '-'} | ${builds.size} |`);
  }
  const out = lines.join('\n'); console.log(out);
  const mdFile = file.replace(/\.jsonl$/, '.report.md'); fs.writeFileSync(mdFile, out + '\n'); console.log(`\n(saved to ${mdFile})`);
}

(async () => {
  if (cmd === 'check') check();
  else if (cmd === 'run' || cmd === 'grid') await grid();
  else if (cmd === 'report') report();
  else console.log(`Skyburst balance harness
  check                      Stage 0: determinism + sanity (≈ 1 min)
  run --preset smoke|pilot|canary [flags]    run a grid (resumable)
  report [--file f.jsonl]    analyse results
Flags: --difficulties easy,medium  --skill competent  --runs N  --maps N  --cash 0.8,1,1.2  --roster 12,24,60
       --rounds 30 (force length)  --events 0|1|2  --workers N  --out dir  --name x  --no-early-stop`);
})();
