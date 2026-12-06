import type { RunData } from './RunStatsModal';

/** Draw a 1200x630 result card and hand it to the share sheet (or download it where sharing files isn't supported). */
export async function shareRunCard(d: RunData): Promise<'shared' | 'saved' | 'failed'> {
  try {
    const W = 1200, H = 630, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d')!;
    const win = d.kind === 'map' ? !!d.win : true;
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, win ? '#1b2a6b' : '#2a1a3a'); g.addColorStop(1, win ? '#3f6fd8' : '#5a2a4a');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) {
      const bx = 70 + ((i * 197) % 1060), by = 40 + ((i * 131) % 520), r = 22 + (i % 4) * 8;
      x.globalAlpha = 0.18; x.fillStyle = ['#ff5a5a', '#ffd23a', '#5affb0', '#7ad0ff'][i % 4];
      x.beginPath(); x.ellipse(bx, by, r, r * 1.2, 0, 0, 6.283); x.fill();
    }
    x.globalAlpha = 1; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillStyle = '#ffe066'; x.font = '700 40px "Lilita One", system-ui, sans-serif'; x.fillText('SKYBURST DEFENSE', 70, 100);
    x.fillStyle = '#fff'; x.font = '700 84px "Lilita One", system-ui, sans-serif';
    const title = d.title.length > 22 ? d.title.slice(0, 21) + '…' : d.title;
    x.fillText(title, 70, 220);
    x.fillStyle = 'rgba(255,255,255,.8)'; x.font = '600 34px Nunito, system-ui, sans-serif'; x.fillText(d.sub.slice(0, 60), 70, 275);
    const tiles: [string, string][] = d.kind === 'arcade'
      ? [['Score', String(d.score ?? 0)], ['Pops', d.pops.toLocaleString()]]
      : [[win ? 'Cleared' : 'Reached round', d.kind === 'map' ? `${d.round ?? 0}${d.total ? ' / ' + d.total : ''}` : '–'], ['Lives left', String(d.livesLeft ?? 0)], ['Pops', d.pops.toLocaleString()], ['Time', Math.round(d.ms / 60000) + ' min']];
    tiles.forEach(([k, v], i) => {
      const tx = 70 + i * 270, ty = 340;
      x.fillStyle = 'rgba(10,14,30,.55)'; x.beginPath(); x.roundRect(tx, ty, 250, 170, 22); x.fill();
      x.fillStyle = '#ffe066'; x.font = '700 62px "Lilita One", system-ui, sans-serif'; x.fillText(v, tx + 24, ty + 90);
      x.fillStyle = 'rgba(255,255,255,.75)'; x.font = '700 24px Nunito, system-ui, sans-serif'; x.fillText(k, tx + 24, ty + 134);
    });
    if (d.diff) { x.fillStyle = 'rgba(255,255,255,.7)'; x.font = '700 28px Nunito, system-ui, sans-serif'; x.fillText(d.diff, 70, 570); }
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, 'image/png'));
    if (!blob) return 'failed';
    const file = new File([blob], 'skyburst-result.png', { type: 'image/png' });
    const nav = navigator as any;
    if (nav.canShare?.({ files: [file] })) { try { await nav.share({ files: [file], title: 'Skyburst Defense' }); return 'shared'; } catch (e: any) { if (e?.name === 'AbortError') return 'failed'; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'skyburst-result.png'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return 'saved';
  } catch { return 'failed'; }
}
