"use client";
import { useState } from "react";
import { money } from "@/lib/format";

const BAR = "#0d9488"; // validated single-series colour (passes contrast on white)
const GRID = "#e7e7e7";

/** Vertical bar chart, one series, hover tooltip + optional table view. */
export function RevenueChart({ data }: { data: { month: string; revenue: string | number; count: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const W = 640, H = 240, L = 56, B = 28, T = 12;
  const max = Math.max(1, ...data.map((d) => Number(d.revenue)));
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const top = Math.ceil(max / step) * step;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * top);
  const bw = (W - L) / Math.max(data.length, 1);
  const y = (v: number) => T + (H - T - B) * (1 - v / top);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="font-semibold">Revenue by month</h3>
        <button onClick={() => setTable(!table)} className="text-xs font-medium text-teal-700 hover:underline">{table ? "Show chart" : "Show table"}</button>
      </div>
      {table ? (
        <table className="w-full text-sm"><thead><tr className="text-left text-slate-500"><th className="py-1">Month</th><th>Payments</th><th className="text-right">Revenue</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.month} className="border-t border-slate-100"><td className="py-1">{d.month}</td><td>{d.count}</td><td className="text-right">{money(d.revenue)}</td></tr>)}</tbody></table>
      ) : (
        <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Revenue by month bar chart">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={L} x2={W} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
                <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#64748b">{t >= 1000 ? `$${t / 1000}k` : `$${t}`}</text>
              </g>
            ))}
            {data.map((d, i) => {
              const v = Number(d.revenue), x = L + i * bw, w = Math.min(bw - 2, 44), bx = x + (bw - w) / 2, h = Math.max(H - B - y(v), 1);
              const r = Math.min(4, h);
              return (
                <g key={d.month} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                  <rect x={x} y={T} width={bw} height={H - T - B} fill="transparent" />
                  <path d={`M${bx},${H - B} V${y(v) + r} Q${bx},${y(v)} ${bx + r},${y(v)} H${bx + w - r} Q${bx + w},${y(v)} ${bx + w},${y(v) + r} V${H - B} Z`}
                    fill={BAR} opacity={hover === null || hover === i ? 1 : 0.55} />
                  <text x={x + bw / 2} y={H - 8} textAnchor="middle" fontSize="11" fill="#64748b">{d.month.split(" ")[0]}</text>
                </g>
              );
            })}
          </svg>
          {hover !== null && data[hover] && (
            <div className="pointer-events-none absolute -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-2 text-xs text-white shadow-lg"
              style={{ left: `${((L + (hover + 0.5) * bw) / W) * 100}%`, top: 0 }}>
              <div className="font-semibold">{data[hover].month}</div>
              <div>{money(data[hover].revenue)} · {data[hover].count} payments</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Horizontal bars with direct value labels. */
export function CityBars({ data }: { data: { city: string; bookings: number; revenue: string | number }[] }) {
  const max = Math.max(1, ...data.map((d) => Number(d.revenue)));
  return (
    <div>
      <h3 className="mb-3 font-semibold">Revenue by city</h3>
      <div className="space-y-2">
        {data.map((d) => (
          <div key={d.city} className="grid grid-cols-[90px_1fr_auto] items-center gap-3 text-sm" title={`${d.city}: ${money(d.revenue)} from ${d.bookings} bookings`}>
            <span className="truncate text-slate-600">{d.city}</span>
            <div className="h-3 rounded-r bg-slate-100"><div className="h-3 rounded-r" style={{ width: `${(Number(d.revenue) / max) * 100}%`, background: BAR }} /></div>
            <span className="w-20 text-right tabular-nums text-slate-700">{money(d.revenue)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
