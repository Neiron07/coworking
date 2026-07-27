"use client";

import { useState } from "react";

export type SeriesPoint = { date: string; value: number };

function shortDate(d: string) {
  const [, m, day] = d.split("-");
  return `${day}.${m}`;
}

export function StatTile({
  label,
  value,
  deltaPercent,
  deltaGoodDirection = "up",
}: {
  label: string;
  value: string;
  deltaPercent?: number;
  deltaGoodDirection?: "up" | "down";
}) {
  const hasDelta = deltaPercent !== undefined;
  const isUp = (deltaPercent ?? 0) >= 0;
  const isGood = hasDelta && (deltaGoodDirection === "up" ? isUp : !isUp);
  return (
    <div className="card p-5">
      <div className="text-3xl font-display font-bold">{value}</div>
      <div className="flex items-center gap-2 mt-1">
        <div className="text-xs text-muted">{label}</div>
        {hasDelta && (
          <span className={`text-[11px] font-mono font-semibold ${isGood ? "text-mint" : "text-coral"}`}>
            {isUp ? "▲" : "▼"} {Math.abs(deltaPercent!)}%
          </span>
        )}
      </div>
    </div>
  );
}

const W = 640;
const H = 180;
const PAD_L = 34;
const PAD_B = 20;
const PAD_T = 10;

export function RevenueBarChart({ data, suffix = " ₸" }: { data: SeriesPoint[]; suffix?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  if (data.length === 0) return null;
  const max = Math.max(1, ...data.map((d) => d.value));
  const innerW = W - PAD_L;
  const innerH = H - PAD_B - PAD_T;
  const bw = Math.min(24, (innerW / data.length) * 0.6);
  const step = innerW / data.length;
  const yFor = (v: number) => PAD_T + innerH - (v / max) * innerH;
  const ticks = [0, 0.5, 1].map((f) => Math.round(max * f));

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Выручка по дням">
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={PAD_L} x2={W} y1={yFor(t)} y2={yFor(t)} stroke="#E3DCC8" strokeWidth={1} />
            <text x={0} y={yFor(t) + 3} fontSize={9} fill="#7C6F58" fontFamily="monospace">
              {t >= 1000 ? `${Math.round(t / 1000)}к` : t}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = PAD_L + i * step + (step - bw) / 2;
          const y = yFor(d.value);
          const barH = Math.max(0, PAD_T + innerH - y);
          const isHover = hover === i;
          return (
            <g key={d.date}>
              <rect
                x={x}
                y={y}
                width={bw}
                height={barH}
                rx={3}
                fill={isHover ? "#5E4610" : "#7A5C15"}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              />
              <rect
                x={x - 2}
                y={PAD_T}
                width={bw + 4}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              />
            </g>
          );
        })}
        {[0, Math.floor(data.length / 2), data.length - 1].map((i, idx) => (
          <text
            key={i}
            x={PAD_L + i * step + step / 2}
            y={H - 4}
            fontSize={9}
            fill="#7C6F58"
            fontFamily="monospace"
            textAnchor={idx === 0 ? "start" : idx === 2 ? "end" : "middle"}
          >
            {shortDate(data[i].date)}
          </text>
        ))}
      </svg>
      {hover !== null && (
        <div
          className="absolute top-0 bg-ink text-white text-[11px] rounded-lg px-2.5 py-1.5 pointer-events-none -translate-x-1/2 whitespace-nowrap"
          style={{ left: `${((PAD_L + hover * step + step / 2) / W) * 100}%` }}
        >
          <div className="font-mono text-white/60">{data[hover].date}</div>
          <div className="font-bold">{data[hover].value.toLocaleString("ru-RU")}{suffix}</div>
        </div>
      )}
    </div>
  );
}


export function OccupancyLineChart({ data }: { data: SeriesPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (data.length === 0) return null;
  const max = Math.max(10, ...data.map((d) => d.value));
  const innerW = W - PAD_L;
  const innerH = H - PAD_B - PAD_T;
  const step = data.length > 1 ? innerW / (data.length - 1) : 0;
  const xFor = (i: number) => PAD_L + i * step;
  const yFor = (v: number) => PAD_T + innerH - (Math.min(v, max) / max) * innerH;
  const points = data.map((d, i) => `${xFor(i)},${yFor(d.value)}`).join(" ");
  const areaPoints = `${PAD_L},${PAD_T + innerH} ${points} ${xFor(data.length - 1)},${PAD_T + innerH}`;
  const ticks = [0, 50, 100].filter((t) => t <= max || t === 100);

  function onMove(e: React.MouseEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const idx = step ? Math.round((relX - PAD_L) / step) : 0;
    setHover(Math.max(0, Math.min(data.length - 1, idx)));
  }

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto"
        role="img"
        aria-label="Загрузка залов по дням"
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
      >
        {[0, 50, 100].map((t) => (
          <g key={t}>
            <line x1={PAD_L} x2={W} y1={yFor(t)} y2={yFor(t)} stroke="#E3DCC8" strokeWidth={1} />
            <text x={0} y={yFor(t) + 3} fontSize={9} fill="#7C6F58" fontFamily="monospace">
              {t}%
            </text>
          </g>
        ))}
        <polygon points={areaPoints} fill="#7A5C15" opacity={0.1} />
        <polyline points={points} fill="none" stroke="#7A5C15" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null && (
          <>
            <line x1={xFor(hover)} x2={xFor(hover)} y1={PAD_T} y2={PAD_T + innerH} stroke="#7A5C15" strokeWidth={1} opacity={0.3} />
            <circle cx={xFor(hover)} cy={yFor(data[hover].value)} r={4} fill="#7A5C15" stroke="#fff" strokeWidth={2} />
          </>
        )}
        {[0, Math.floor(data.length / 2), data.length - 1].map((i, idx) => (
          <text
            key={i}
            x={xFor(i)}
            y={H - 4}
            fontSize={9}
            fill="#7C6F58"
            fontFamily="monospace"
            textAnchor={idx === 0 ? "start" : idx === 2 ? "end" : "middle"}
          >
            {shortDate(data[i].date)}
          </text>
        ))}
      </svg>
      {hover !== null && (
        <div
          className="absolute top-0 bg-ink text-white text-[11px] rounded-lg px-2.5 py-1.5 pointer-events-none -translate-x-1/2 whitespace-nowrap"
          style={{ left: `${(xFor(hover) / W) * 100}%` }}
        >
          <div className="font-mono text-white/60">{data[hover].date}</div>
          <div className="font-bold">{data[hover].value}%</div>
        </div>
      )}
    </div>
  );
}

export function TopSpacesBars({
  data,
}: {
  data: { id: number; name: string; type: string; bookings: number; revenue: number }[];
}) {
  if (data.length === 0) return <div className="text-sm text-muted">Пока нет данных.</div>;
  const max = Math.max(1, ...data.map((d) => d.revenue));
  return (
    <div className="space-y-3">
      {data.map((s) => (
        <div key={s.id}>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-semibold truncate">{s.type === "seat" ? "Опенспейс" : s.name}</span>
            <span className="font-mono text-muted">
              {s.revenue.toLocaleString("ru-RU")} ₸ · {s.bookings} бр.
            </span>
          </div>
          <div className="h-2 rounded-full bg-paper overflow-hidden">
            <div
              className="h-full rounded-full bg-cobalt"
              style={{ width: `${Math.max(2, (s.revenue / max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
