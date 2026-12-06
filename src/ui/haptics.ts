/** Small vibration cues on Android (iOS Safari ignores them). Off when the player switches it off in Settings. */
let on = true;
let last = 0;
export const setHaptics = (v: boolean) => { on = v; };
export function buzz(ms: number | number[] = 20) {
  if (!on || typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
  const now = performance.now(); if (now - last < 70) return; last = now;
  try { navigator.vibrate(ms); } catch { /* unsupported */ }
}
