#!/usr/bin/env node
// Launcher: bundles the harness with esbuild (already a dev dependency via Vite), then runs it.
//   node tools/balance/balance.mjs <command> [flags]      (see tools/balance/README.md)
import { build } from 'esbuild';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const here = path.dirname(fileURLToPath(import.meta.url));
const common = { bundle: true, platform: 'node', target: 'node18', format: 'cjs', define: { window: 'globalThis' }, logLevel: 'error', sourcemap: false, loader: { '.json': 'json' } };
await build({ ...common, entryPoints: [path.join(here, 'cli.ts')], outfile: path.join(here, 'dist', 'cli.cjs') });
await build({ ...common, entryPoints: [path.join(here, 'worker.ts')], outfile: path.join(here, 'dist', 'worker.cjs') });
process.argv.splice(1, 1, path.join(here, 'dist', 'cli.cjs'));
await import(pathToFileURL(path.join(here, 'dist', 'cli.cjs')).href);
