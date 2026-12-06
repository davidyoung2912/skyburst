import React, { useEffect, useId, useRef, useState } from 'react';

const C = { a: '#8fe3ff', b: '#ffd23a', c: '#ff7a8a', d: '#7be39a', e: '#b79bff', mute: 'rgba(255,255,255,.1)' };
export const PALETTE = [C.a, C.b, C.c, C.d, C.e, '#ffa45c', '#5cc8a8', '#e58fd8'];

export function ChartCard({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return <figure className="sc-card"><figcaption><b>{title}</b>{note && <em>{note}</em>}</figcaption>{children}</figure>;
}

/** Vertical columns with labels under each. */
export function Columns({ data, color = C.a, height = 90, fmt }: { data: { label: string; value: number; tip?: string; hl?: boolean }[]; color?: string; height?: number; fmt?: (v: number) => string }) {
  const max = Math.max(1e-9, ...data.map((d) => d.value));
  return (
    <div className="sc-cols" style={{ height: height + 18 }}>
      {data.map((d, i) => (
        <div key={i} className="sc-col" style={{ ['--i' as any]: i }} title={d.tip ?? `${d.label}: ${fmt ? fmt(d.value) : d.value}`}>
          <div className="sc-colwrap" style={{ height }}><i style={{ height: `${Math.max(d.value ? 5 : 2, (d.value / max) * 100)}%`, background: d.hl ? C.b : color, opacity: d.value ? 1 : 0.25 }} /></div>
          <span>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Horizontal bars, one row per item. */
export function HBars({ data, fmt, max }: { data: { label: string; value: number; color?: string; sub?: string }[]; fmt?: (v: number) => string; max?: number }) {
  const m = max ?? Math.max(1e-9, ...data.map((d) => d.value));
  return (
    <div className="sc-hbars">
      {data.map((d, i) => (
        <div key={d.label + i} className="sc-hrow" style={{ ['--i' as any]: i }}>
          <span className="sc-hl">{d.label}</span>
          <i className="sc-ht"><u style={{ width: `${Math.max(d.value ? 2 : 0, (d.value / m) * 100)}%`, background: d.color ?? PALETTE[i % PALETTE.length] }} /></i>
          <em>{fmt ? fmt(d.value) : d.value}{d.sub ? <small> {d.sub}</small> : null}</em>
        </div>
      ))}
    </div>
  );
}

/** Donut with centre label and legend. */
export function Donut({ data, center, sub }: { data: { label: string; value: number; color?: string }[]; center: string; sub?: string }) {
  const tot = data.reduce((a, d) => a + d.value, 0);
  const R = 38, W = 14, L = 2 * Math.PI * R;
  let off = 0;
  const mid = useId().replace(/:/g, '');
  return (
    <div className="sc-donut">
      <svg viewBox="0 0 100 100" width="112" height="112" role="img" aria-label={data.map((d) => `${d.label} ${d.value}`).join(', ')}>
        <defs><mask id={mid}><circle className="sc-sweep" cx="50" cy="50" r={R} fill="none" stroke="#fff" strokeWidth={W + 4} strokeDasharray={L} transform="rotate(-90 50 50)" style={{ ['--L' as any]: L }} /></mask></defs>
        <circle cx="50" cy="50" r={R} fill="none" stroke={C.mute} strokeWidth={W} />
        <g mask={`url(#${mid})`}>{tot > 0 && data.map((d, i) => {
          const len = (d.value / tot) * L, el = (
            <circle key={d.label} cx="50" cy="50" r={R} fill="none" stroke={d.color ?? PALETTE[i % PALETTE.length]} strokeWidth={W} strokeDasharray={`${Math.max(0, len - 1)} ${L - Math.max(0, len - 1)}`} strokeDashoffset={-off} transform="rotate(-90 50 50)" />
          );
          off += len; return el;
        })}</g>
        <text x="50" y="49" textAnchor="middle" fontSize={center.length > 6 ? 9 : center.length > 4 ? 11 : center.length > 3 ? 13 : 15} fontWeight="700" fill="#fff">{center}</text>
        {sub && <text x="50" y="62" textAnchor="middle" fontSize="7.5" fill="rgba(255,255,255,.6)">{sub}</text>}
      </svg>
      <ul>
        {data.map((d, i) => <li key={d.label}><i style={{ background: d.color ?? PALETTE[i % PALETTE.length] }} />{d.label}<b>{d.value.toLocaleString()}{tot ? ` · ${Math.round((d.value / tot) * 100)}%` : ''}</b></li>)}
      </ul>
    </div>
  );
}

/** Stacked 100% bar (e.g. wins vs losses per map). */
export function Stack({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const tot = parts.reduce((a, p) => a + p.value, 0) || 1;
  return <span className="sc-stack">{parts.map((p) => <u key={p.label} title={`${p.label} ${p.value}`} style={{ width: `${(p.value / tot) * 100}%`, background: p.color }} />)}</span>;
}

/** A number that rolls up from zero when it appears. */
export function CountUp({ v, fmt, ms = 900 }: { v: number; fmt?: (v: number) => string; ms?: number }) {
  const [x, setX] = useState(0);
  useEffect(() => {
    if (!isFinite(v) || v === 0) { setX(v || 0); return; }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setX(v); return; }
    let raf = 0; const t0 = performance.now();
    const step = (t: number) => { const k = Math.min(1, (t - t0) / ms); setX(v * (1 - Math.pow(1 - k, 3))); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [v, ms]);
  const val = Math.abs(v) >= 100 || Number.isInteger(v) ? Math.round(x) : Math.round(x * 10) / 10;
  return <>{fmt ? fmt(val) : val.toLocaleString()}</>;
}

/** A line over time that draws itself, with an area fill that fades in and the peak marked. */
export function Line({ data, height = 90, color = C.a, fmt, xLabel, yLabel, fromMin }: { fromMin?: boolean; data: number[]; height?: number; color?: string; fmt?: (v: number) => string; xLabel?: (i: number) => string; yLabel?: string }) {
  const W = 300, H = height, pad = 4;
  const hiV = Math.max(1e-9, ...data), loV = fromMin ? Math.min(...data) : 0, max = Math.max(1e-9, hiV - loV), n = data.length;
  if (n < 2) return <p className="muted st-note">Not enough data yet.</p>;
  const pts = data.map((v, i) => [pad + (i / (n - 1)) * (W - pad * 2), H - pad - ((v - loV) / max) * (H - pad * 2 - 8)] as const);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const pk = data.indexOf(Math.max(...data)), gid = useId().replace(/:/g, '');
  const [hov, setHov] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  // the app is rotated in portrait, so the chart's own left-to-right runs down the screen there
  const move = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect(), rot = window.matchMedia('(orientation: portrait)').matches;
    const f = rot ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
    setHov(Math.max(0, Math.min(n - 1, Math.round(f * (n - 1)))));
  };
  const down = (e: React.PointerEvent) => { try { (e.currentTarget as Element).setPointerCapture(e.pointerId); } catch { /* ignore */ } move(e); };
  const hi = hov ?? pk;
  return (
    <div className="sc-line">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ height }} onPointerMove={move} onPointerDown={down} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setHov(null); }} className="sc-scrub" role="img" aria-label={yLabel ?? 'line chart'}>
        <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".45" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
        <mask id={gid + "m"}><rect className="sc-wipe" x="0" y="0" width={W} height={H} fill="#fff" /></mask>
        <g mask={`url(#${gid}m)`}><path className="sc-area" d={`${d} L${pts[n - 1][0]} ${H} L${pts[0][0]} ${H} Z`} fill={`url(#${gid})`} />
        <path d={d} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></g>
        <line x1={pts[hi][0]} x2={pts[hi][0]} y1="0" y2={H} stroke="rgba(255,255,255,.25)" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="sc-dot" style={{ left: `${(pts[hi][0] / W) * 100}%`, top: pts[hi][1] / H * 100 + '%', background: color }} />
      <div className="sc-tip" style={{ left: `${Math.min(80, Math.max(0, (pts[hi][0] / W) * 100 - 8))}%` }}>{hov === null ? 'Peak ' : ''}{fmt ? fmt(data[hi]) : data[hi]}{xLabel ? ` · ${xLabel(hi)}` : ''}</div>
    </div>
  );
}

/** A 24-hour clock: one wedge per hour, growing outward from the centre. */
export function Clock24({ data, color = C.b }: { data: number[]; color?: string }) {
  const max = Math.max(1e-9, ...data), cx = 60, cy = 60, r0 = 16, r1 = 54;
  const best = data.indexOf(Math.max(...data));
  return (
    <svg className="sc-clock" viewBox="0 0 120 120" width="150" height="150" role="img" aria-label="Play time by hour of day">
      <circle cx={cx} cy={cy} r={r1} fill="none" stroke="rgba(255,255,255,.08)" />
      <circle cx={cx} cy={cy} r={r0} fill="none" stroke="rgba(255,255,255,.12)" />
      {data.map((v, h) => {
        const a0 = ((h - 0.42) / 24) * 6.2832 - 1.5708, a1 = ((h + 0.42) / 24) * 6.2832 - 1.5708, r = r0 + (r1 - r0) * (v / max);
        const p = (a: number, rr: number) => `${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
        return <path key={h} className="sc-wedge" style={{ ['--i' as any]: h }} d={`M${p(a0, r0)} L${p(a0, r)} A${r} ${r} 0 0 1 ${p(a1, r)} L${p(a1, r0)} A${r0} ${r0} 0 0 0 ${p(a0, r0)}Z`} fill={h === best && v > 0 ? color : C.a} opacity={v ? 0.95 : 0.15}><title>{`${h}:00 · ${Math.round(v)} min`}</title></path>;
      })}
      {[0, 6, 12, 18].map((h) => { const a = (h / 24) * 6.2832 - 1.5708; return <text key={h} x={cx + Math.cos(a) * (r1 + 0)} y={cy + Math.sin(a) * (r1 + 0) + 3} fontSize="7" fill="rgba(255,255,255,.6)" textAnchor="middle" style={{ paintOrder: 'stroke' }} stroke="rgba(10,16,40,.8)" strokeWidth="2">{h === 0 ? '12a' : h === 12 ? '12p' : h < 12 ? h + 'a' : h - 12 + 'p'}</text>; })}
    </svg>
  );
}

/** A half-circle gauge that sweeps up to its value. */
export function Gauge({ value, max = 100, label, sub, color = C.d }: { value: number; max?: number; label: string; sub?: string; color?: string }) {
  const k = Math.max(0, Math.min(1, value / max)), L = Math.PI * 40;
  return (
    <div className="sc-gauge">
      <svg viewBox="0 0 100 58" role="img" aria-label={`${label} ${Math.round(k * 100)}%`}>
        <path d="M10 50 A40 40 0 0 1 90 50" fill="none" stroke={C.mute} strokeWidth="9" strokeLinecap="round" />
        <path className="sc-gsweep" d="M10 50 A40 40 0 0 1 90 50" fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeDasharray={L} style={{ ['--L' as any]: L, ['--to' as any]: L * (1 - k) }} />
        <text x="50" y="46" textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff">{Math.round(k * 100)}%</text>
      </svg>
      <b>{label}</b>{sub && <small>{sub}</small>}
    </div>
  );
}

/** A big number with a caption: the 'conversion' stats. The number rolls up. */
export function Wow({ v, unit, caption, fmt }: { v: number; unit: string; caption: string; fmt?: (v: number) => string }) {
  return <div className="sc-wow"><b><CountUp v={v} fmt={fmt} /></b><span>{unit}</span><small>{caption}</small></div>;
}

/** A field of tiny balloons, one per N of something, that rise into place. */
export function Cloud({ count, color = C.b }: { count: number; color?: string }) {
  const n = Math.max(0, Math.min(60, Math.round(count)));
  return <div className="sc-cloud" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} style={{ ['--i' as any]: i, background: i % 5 === 0 ? color : PALETTE[i % PALETTE.length], left: `${(i * 37) % 96}%`, top: `${((i * 53) % 70) + 4}%` }} />)}</div>;
}
