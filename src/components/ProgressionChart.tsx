"use client";

import { useState } from "react";
import {
  CATEGORY_META,
  formatDateFr,
  formatDelta,
  formatPace,
  formatTime,
  type RaceCategory,
  type RaceDTO,
} from "@/lib/running";

interface ProgressionChartProps {
  byCategory: Record<RaceCategory, RaceDTO[]>;
  activePRIds: Set<string>;
  onSelectRace: (race: RaceDTO) => void;
}

const CHART_CATEGORIES: RaceCategory[] = ["10K", "HALF", "MARATHON", "5K"];

export function ProgressionChart({
  byCategory,
  activePRIds,
  onSelectRace,
}: ProgressionChartProps) {
  const available = CHART_CATEGORIES.filter(
    (c) => (byCategory[c] || []).length > 0
  );
  const [selected, setSelected] = useState<RaceCategory>(
    available[0] || "10K"
  );
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const activeCategory = available.includes(selected)
    ? selected
    : available[0] || "10K";
  const list = [...(byCategory[activeCategory] || [])].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  const meta = CATEGORY_META[activeCategory];

  if (list.length === 0) {
    return (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-sm font-semibold tracking-tight">
          Courbe de progression en compétition
        </h2>
        <p className="mt-4 py-8 text-center text-xs text-[var(--muted)]">
          Ajoutez au moins une course officielle (5 km, 10 km, Semi ou Marathon)
          pour afficher votre courbe de progression.
        </p>
      </div>
    );
  }

  const first = list[0];
  const best = list.reduce((a, b) => (a.timeSec < b.timeSec ? a : b));
  const totalGain = best.timeSec - first.timeSec;

  const W = 780;
  const H = 250;
  const padL = 66;
  const padR = 28;
  const padT = 28;
  const padB = 38;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const times = list.map((r) => r.timeSec);
  const minT = Math.min(...times);
  const maxT = Math.max(...times);
  const spanT = Math.max(60, maxT - minT);
  const yMin = minT - spanT * 0.2;
  const yMax = maxT + spanT * 0.2;

  const xPos = (idx: number) =>
    list.length === 1
      ? padL + plotW / 2
      : padL + (idx / (list.length - 1)) * plotW;
  const yPos = (sec: number) => padT + ((sec - yMin) / (yMax - yMin)) * plotH;

  const points = list.map((r, i) => ({
    x: xPos(i),
    y: yPos(r.timeSec),
    race: r,
  }));
  const polyline = points
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath =
    points.length > 1
      ? `M ${points[0].x},${H - padB} ` +
        points.map((p) => `L ${p.x},${p.y}`).join(" ") +
        ` L ${points[points.length - 1].x},${H - padB} Z`
      : "";

  const hovered = points.find((p) => p.race.id === hoveredId)?.race ?? null;

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight">
            Courbe de progression en compétition
          </h2>
          <p className="text-xs text-[var(--muted)] mt-0.5 tabular">
            {list.length > 1
              ? `${meta.label} · ${list.length} courses · Gain total : ${formatDelta(totalGain)} (${formatTime(first.timeSec)} → ${formatTime(best.timeSec)})`
              : `${meta.label} · 1 course enregistrée (${formatTime(first.timeSec)})`}
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {available.map((cat) => {
            const isAct = cat === activeCategory;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelected(cat)}
                className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition cursor-pointer whitespace-nowrap ${
                  isAct
                    ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
                    : "bg-[var(--bg)] text-[var(--muted)] border-[var(--border)] hover:text-[var(--text)]"
                }`}
              >
                {CATEGORY_META[cat].label} ({byCategory[cat].length})
              </button>
            );
          })}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full min-w-[540px] h-auto block"
          role="img"
          aria-label={`Progression ${meta.label}`}
        >
          <defs>
            <linearGradient id="palmaresProgGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={meta.color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={meta.color} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {[0, 1, 2, 3].map((i) => {
            const val = yMin + (i / 3) * (yMax - yMin);
            const y = yPos(val);
            return (
              <g key={i}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="var(--border)"
                  strokeDasharray="3 4"
                />
                <text
                  x={padL - 10}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--muted)"
                  className="tabular"
                >
                  {formatTime(val)}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#palmaresProgGrad)" />}
          {points.length > 1 && (
            <polyline
              fill="none"
              stroke={meta.color}
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={polyline}
            />
          )}

          {points.map((p) => {
            const isPR = activePRIds.has(p.race.id);
            const isHover = hoveredId === p.race.id;
            return (
              <g
                key={p.race.id}
                className="cursor-pointer"
                onClick={() => onSelectRace(p.race)}
                onMouseEnter={() => setHoveredId(p.race.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHover ? 9 : isPR ? 7 : 5}
                  fill="var(--surface)"
                  stroke={meta.color}
                  strokeWidth={isPR || isHover ? 3 : 2.5}
                />
                {isPR && <circle cx={p.x} cy={p.y} r="2.5" fill={meta.color} />}
                <text
                  x={p.x}
                  y={p.y - 12}
                  textAnchor="middle"
                  fill="var(--text)"
                  fontWeight={isPR || isHover ? 700 : 500}
                  className="tabular"
                >
                  {formatTime(p.race.timeSec)}
                </text>
                <text
                  x={p.x}
                  y={H - padB + 18}
                  textAnchor="middle"
                  fill="var(--muted)"
                >
                  {p.race.date.slice(0, 4)}
                </text>
              </g>
            );
          })}

          <text x={padL} y={14} fill="var(--muted)">
            ↑ Plus rapide
          </text>
        </svg>
      </div>

      <div className="min-h-[20px] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)] border-t border-[var(--border)] pt-3">
        {hovered ? (
          <>
            <span className="text-[var(--text)] font-medium">
              {hovered.name} ({hovered.city}) · {formatDateFr(hovered.date)}
            </span>
            <span className="tabular font-mono text-[var(--text)]">
              {formatTime(hovered.timeSec)} ·{" "}
              {formatPace(hovered.timeSec / hovered.distanceKm)}/km
            </span>
          </>
        ) : (
          <span>
            Survolez un point pour les détails ou cliquez dessus pour ouvrir la
            fiche de course complète.
          </span>
        )}
      </div>
    </div>
  );
}
