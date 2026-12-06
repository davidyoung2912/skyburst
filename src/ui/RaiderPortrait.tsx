import React, { useEffect, useRef } from 'react';
import type { RaiderDef } from '../game/raiders';
import { drawRaiderBody } from '../game/raiderArt';

/**
 * The raider as it looks in play, hopping up and down with its legs swinging, exactly like the ones that scurry across
 * the title and loading screens. One shared animation loop drives every portrait on the page.
 */
const SIZE = 72;
const live = new Set<(t: number) => void>();
let raf = 0;
function loop(now: number) { for (const f of live) f(now / 1000); raf = live.size ? requestAnimationFrame(loop) : 0; }

export function RaiderPortrait({ def }: { def: RaiderDef }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const x = cv.getContext('2d')!;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = SIZE * dpr; cv.height = SIZE * dpr;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const uid = Math.floor(Math.random() * 50), fit = Math.min(1, 32 / (26 * def.scale)), s = def.scale * fit * 1.05;
    let visible = true;
    const draw = (t: number) => {
      if (!visible) return;
      const tt = calm ? 0.3 : t;
      const hop = calm ? 0 : Math.abs(Math.sin(tt * (def.id === 'sprinter' ? 14 : 8) + uid)) * 6;
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, SIZE, SIZE);
      x.save(); x.translate(SIZE / 2, SIZE / 2 + 2);
      x.globalAlpha = 0.35 - hop * 0.02; x.fillStyle = '#000'; x.beginPath(); x.ellipse(0, 20 * s, 15 * s * (1 - hop * 0.02), 4.5, 0, 0, 6.28); x.fill(); x.globalAlpha = 1;
      x.translate(0, -hop); x.scale(s, s);
      x.globalAlpha = def.faint ? 0.6 : 1;
      drawRaiderBody(x, { uid, def, flash: 0, ph: uid, t: tt }, tt);
      x.restore();
    };
    draw(0.3);
    if (calm) return;
    const io = new IntersectionObserver((e) => { visible = e[0]?.isIntersecting ?? true; }, { threshold: 0 });
    io.observe(cv);
    live.add(draw); if (!raf) raf = requestAnimationFrame(loop);
    return () => { live.delete(draw); io.disconnect(); };
  }, [def]);
  return <canvas ref={ref} className="raider-portrait" style={{ width: SIZE, height: SIZE }} aria-label={def.name} role="img" />;
}
