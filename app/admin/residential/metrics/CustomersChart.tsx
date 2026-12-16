"use client";

import { useEffect, useRef, useState } from "react";

export type ChartWeek = { week: string; label: string; customers: number; properties: number; mrr: number; estimate: boolean };

const BAR = "#1FA0B0"; // brand teal; passes the palette checks on white
const H = 220;
const PAD = { top: 22, right: 12, bottom: 28, left: 34 };

// Customers in service per week: one series, so no legend; the latest bar carries its value,
// and hovering (or tabbing to) a bar shows that week's numbers. The table below is the full view.
export default function CustomersChart({ weeks }: { weeks: ChartWeek[] }) {
  const [active, setActive] = useState<number | null>(null);
  // Drawn at the card's real pixel width so text stays at its set size; scrolls sideways once
  // there are more weeks than fit at 40px each.
  const box = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(640);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBoxW(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const W = Math.max(boxW, weeks.length * 40 + PAD.left + PAD.right);
  const max = Math.max(1, ...weeks.map((w) => w.customers));
  const step = max <= 5 ? 1 : max <= 10 ? 2 : max <= 25 ? 5 : max <= 50 ? 10 : 25;
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / Math.max(1, weeks.length);
  const barW = Math.min(36, slot - 2);
  const y = (v: number) => PAD.top + plotH - (v / top) * plotH;
  const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  // Rounded 4px at the data end, square on the baseline.
  const bar = (x: number, v: number) => {
    const y0 = PAD.top + plotH;
    const y1 = y(v);
    const r = Math.min(4, (y0 - y1) / 2, barW / 2);
    if (y0 - y1 <= 0) return "";
    return `M${x},${y0} V${y1 + r} Q${x},${y1} ${x + r},${y1} H${x + barW - r} Q${x + barW},${y1} ${x + barW},${y1 + r} V${y0} Z`;
  };

  const a = active == null ? null : weeks[active];
  const ax = active == null ? 0 : PAD.left + slot * active + slot / 2;

  if (!weeks.length) return <p className="text-sm text-slate-500">No weeks recorded yet. The first snapshot is taken on Monday morning.</p>;

  return (
    <div ref={box} className="relative overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block" role="img" aria-label={`Customers in service by week, from ${weeks[0].label} to ${weeks.at(-1)!.label}`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? "#94a3b8" : "#e2e8f0"} strokeWidth={1} />
            <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill="#64748b">
              {t}
            </text>
          </g>
        ))}
        {weeks.map((w, i) => {
          const x = PAD.left + slot * i + (slot - barW) / 2;
          const last = i === weeks.length - 1;
          return (
            <g key={w.week}>
              <path d={bar(x, w.customers)} fill={BAR} opacity={active == null || active === i ? 1 : 0.55} />
              {last && w.customers > 0 && (
                <text x={x + barW / 2} y={y(w.customers) - 6} textAnchor="middle" fontSize={12} fontWeight={600} fill="#16324C">
                  {w.customers}
                </text>
              )}
              <text x={PAD.left + slot * i + slot / 2} y={H - 8} textAnchor="middle" fontSize={11} fill="#64748b">
                {w.label}
              </text>
              {/* Hit target: the whole column, bigger than the bar. */}
              <rect
                x={PAD.left + slot * i}
                y={PAD.top}
                width={slot}
                height={plotH}
                fill="transparent"
                tabIndex={0}
                aria-label={`Week of ${w.label}: ${w.customers} customers, ${w.properties} properties, ${money(w.mrr)} MRR${w.estimate ? ", estimated" : ""}`}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                style={{ outline: "none", cursor: "default" }}
              />
            </g>
          );
        })}
      </svg>
      {a && (
        <div
          className="pointer-events-none absolute z-10 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md"
          style={{ left: ax, top: 0, transform: ax / W > 0.7 ? "translateX(calc(-100% - 8px))" : "translateX(8px)" }}
        >
          <p className="font-semibold">Week of {a.label}{a.estimate ? " (estimate)" : ""}</p>
          <p>{a.customers} customers</p>
          <p>{a.properties} properties</p>
          <p>{money(a.mrr)} MRR</p>
        </div>
      )}
    </div>
  );
}
