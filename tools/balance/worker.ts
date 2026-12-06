import './env';
import { parentPort } from 'worker_threads';
import { runOne } from './runner';
parentPort!.on('message', (m: any) => {
  try { parentPort!.postMessage({ ok: true, rec: runOne(m.cfg), job: m.job }); }
  catch (e: any) { parentPort!.postMessage({ ok: false, error: String(e?.stack || e), job: m.job }); }
});
