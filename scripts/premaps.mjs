// Pre-computes the default map set so the game does not search for track layouts on every launch.
import { build } from 'esbuild';
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
mkdirSync(path.join(root, 'node_modules/.cache'), { recursive: true });
const bundle = path.join(root, 'node_modules/.cache/premaps-run.cjs');
await build({ entryPoints: [path.join(root, 'scripts/premaps-entry.ts')], bundle: true, platform: 'node', format: 'cjs', outfile: bundle, logLevel: 'error', loader: { '.json': 'json' }, define: { 'import.meta.env': '{}' } });
const t0 = Date.now();
const json = execFileSync('node', [bundle], { maxBuffer: 1 << 30, cwd: root }).toString();
writeFileSync(path.join(root, 'src/game/premaps.json'), json);
console.log(`premaps: ${(json.length / 1024).toFixed(0)} KB in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
