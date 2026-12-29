'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Gráficas propias en SVG y HTML: negro y rojo VANTIA, retícula tenue, detalle al pasar el cursor o tocar, y tabla para lectores de pantalla. */

export interface Series { name: string; color: string; values: number[] }

const nice = (max: number, integer: boolean) => {
  if (max <= 0) return [0, 1];
  const raw = max / 3;
  const mag = 10 ** Math.floor(Math.log10(raw));
  let step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  if (integer) step = Math.max(1, Math.ceil(step));
  const out: number[] = [];
  for (let v = 0; v < max + step; v += step) { out.push(+v.toFixed(6)); if (v >= max) break; }
  return out;
};

export function Legend({ series }: { series: Series[] }) {
  return <div className="flex gap-4 text-[13px] text-muted-foreground">{series.map((s) => <span key={s.name} className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px]" style={{ background: s.color }} />{s.name}</span>)}</div>;
}

export function Columns({ labels, full, series, fmt = String, fmtAxis = fmt, label, integer = true }: {
  labels: string[]; full: string[]; series: Series[]; fmt?: (n: number) => string; fmtAxis?: (n: number) => string; label: string; integer?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [hot, setHot] = useState<number | null>(null);
  useEffect(() => {
    const el = box.current!;
    const o = new ResizeObserver(([e]) => setW(e.contentRect.width));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const H = 200;
  const top = 10;
  const bottom = 24;
  const ticks = nice(Math.max(0, ...series.flatMap((s) => s.values)), integer);
  const max = ticks[ticks.length - 1];
  const left = Math.max(...ticks.map((t) => fmtAxis(t).length)) * 6.6 + 10;
  const plot = Math.max(0, w - left);
  const band = plot / Math.max(1, labels.length);
  const gap = 2;
  const bar = Math.max(2, Math.min(24, (band * 0.66 - gap * (series.length - 1)) / series.length));
  const y = (v: number) => top + (H - top - bottom) * (1 - v / max);
  const every = Math.max(1, Math.ceil((Math.max(...labels.map((l) => l.length)) * 6.4 + 12) / Math.max(1, band)));
  const col = (x: number, v: number) => {
    const y0 = y(0);
    const y1 = Math.min(y(v), y0 - 2);
    const r = Math.min(4, bar / 2, y0 - y1);
    return `M${x} ${y0}V${y1 + r}Q${x} ${y1} ${x + r} ${y1}H${x + bar - r}Q${x + bar} ${y1} ${x + bar} ${y1 + r}V${y0}Z`;
  };
  const tipX = hot === null ? 0 : Math.min(Math.max(left + band * (hot + 0.5), 80), Math.max(80, w - 80));
  return (
    <div ref={box} className="relative" onPointerLeave={() => setHot(null)}>
      {w > 0 && (
        <svg width={w} height={H} role="img" aria-label={label} className="block">
          {ticks.map((t) => <g key={t}><line x1={left} x2={w} y1={y(t)} y2={y(t)} stroke={t === 0 ? '#d4d4d4' : '#efefef'} /><text x={left - 8} y={y(t) + 4} textAnchor="end" className="fill-muted-foreground text-xs tabular-nums">{fmtAxis(t)}</text></g>)}
          {labels.map((l, i) => {
            const x0 = left + band * i + (band - (bar * series.length + gap * (series.length - 1))) / 2;
            return (
              <g key={i} opacity={hot === null || hot === i ? 1 : 0.35} className="transition-opacity">
                {series.map((s, j) => s.values[i] > 0 && <path key={s.name} d={col(x0 + j * (bar + gap), s.values[i])} fill={s.color} />)}
                {i % every === 0 && <text x={left + band * (i + 0.5)} y={H - 6} textAnchor="middle" className="fill-muted-foreground text-xs">{l}</text>}
              </g>
            );
          })}
          {labels.map((_, i) => <rect key={i} x={left + band * i} y={0} width={band} height={H} fill="transparent" onPointerEnter={() => setHot(i)} onPointerDown={() => setHot(i)} />)}
        </svg>
      )}
      {w === 0 && <div style={{ height: H }} />}
      {hot !== null && labels[hot] !== undefined && (
        <div className="pointer-events-none absolute -top-2 z-10 w-max max-w-44 -translate-x-1/2 -translate-y-full rounded-lg border bg-card px-3 py-2 text-[13px] shadow-md" style={{ left: tipX }}>
          <p className="text-xs text-muted-foreground">{full[hot]}</p>
          {series.map((s) => <p key={s.name} className="mt-0.5 flex items-center gap-1.5"><span className="size-2 rounded-[2px]" style={{ background: s.color }} />{s.name}<b className="ml-auto pl-3 font-semibold tabular-nums">{fmt(s.values[hot])}</b></p>)}
        </div>
      )}
      <table className="sr-only"><caption>{label}</caption><thead><tr><th>Periodo</th>{series.map((s) => <th key={s.name}>{s.name}</th>)}</tr></thead><tbody>{full.map((l, i) => <tr key={i}><th>{l}</th>{series.map((s) => <td key={s.name}>{fmt(s.values[i])}</td>)}</tr>)}</tbody></table>
    </div>
  );
}

export interface HRow { key: string; label: ReactNode; value: number; text: string; note?: string; color?: string; title?: string }
export function HBars({ rows }: { rows: HRow[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="grid gap-3">
      {rows.map((r) => (
        <li key={r.key} title={r.title} className="group">
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm"><span className="min-w-0 truncate">{r.label}</span><span className="shrink-0">{r.note && <span className="mr-2 text-[13px] text-muted-foreground">{r.note}</span>}<b className={cn('font-semibold tabular-nums', !r.value && 'font-normal text-muted-foreground')}>{r.text}</b></span></div>
          <div className="h-2.5 rounded-r-[4px] bg-muted"><div className="h-full rounded-r-[4px] transition-[width] duration-500" style={{ width: `${r.value ? Math.max(1.5, (r.value / max) * 100) : 0}%`, background: r.color ?? '#0a0a0a' }} /></div>
        </li>
      ))}
    </ul>
  );
}
