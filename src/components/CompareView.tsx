"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import {
  formatDelta,
  formatPace,
  formatTime,
  normalizeSplitsToTen,
  type RaceDTO,
} from "@/lib/running";

interface CompareViewProps {
  races: RaceDTO[];
  isPro: boolean;
  initialAId?: string | null;
  initialBId?: string | null;
  onOpenPricing: () => void;
}

export function CompareView({
  races,
  isPro,
  initialAId,
  initialBId,
  onOpenPricing,
}: CompareViewProps) {
  const sorted = [...races].sort((a, b) => b.date.localeCompare(a.date));
  const defaultB = initialBId || sorted[0]?.id || "";
  const defaultA =
    initialAId ||
    sorted.find((r) => r.id !== defaultB && r.category === sorted[0]?.category)
      ?.id ||
    sorted[1]?.id ||
    sorted[0]?.id ||
    "";

  const [aId, setAId] = useState(defaultA);
  const [bId, setBId] = useState(defaultB);

  if (races.length < 2) {
    return (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--muted)]">
        Enregistrez au moins 2 courses officielles pour utiliser le comparateur
        face-à-face.
      </div>
    );
  }

  const rA = races.find((r) => r.id === aId) || sorted[1] || sorted[0];
  const rB = races.find((r) => r.id === bId) || sorted[0];

  const paceA = rA.timeSec / rA.distanceKm;
  const paceB = rB.timeSec / rB.distanceKm;
  const paceDiff = paceB - paceA;
  const timeDiff = rB.timeSec - rA.timeSec;
  const sameDist = Math.abs(rA.distanceKm - rB.distanceKm) < 0.6;

  const effA = rA.avgHr
    ? (rA.distanceKm * 1000) / ((rA.timeSec / 60) * rA.avgHr)
    : null;
  const effB = rB.avgHr
    ? (rB.distanceKm * 1000) / ((rB.timeSec / 60) * rB.avgHr)
    : null;

  const pctA =
    rA.rank && rA.finishers ? (rA.rank / rA.finishers) * 100 : null;
  const pctB =
    rB.rank && rB.finishers ? (rB.rank / rB.finishers) * 100 : null;

  const sA = normalizeSplitsToTen(rA.splits, paceA);
  const sB = normalizeSplitsToTen(rB.splits, paceB);
  const allVals = [...sA, ...sB];
  const minV = Math.min(...allVals) - 8;
  const maxV = Math.max(...allVals) + 8;

  const W = 740;
  const H = 240;
  const padL = 56;
  const padR = 24;
  const padT = 24;
  const padB = 36;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const xAt = (i: number) => padL + (i / 9) * plotW;
  const yAt = (p: number) =>
    padT + ((p - minV) / Math.max(10, maxV - minV)) * plotH;

  const ptsA = sA.map((p, i) => `${xAt(i).toFixed(1)},${yAt(p).toFixed(1)}`).join(" ");
  const ptsB = sB.map((p, i) => `${xAt(i).toFixed(1)},${yAt(p).toFixed(1)}`).join(" ");

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold tracking-tight">
              Comparateur de courses face-à-face
            </h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Comparez deux éditions d&apos;une même course ou deux performances
              clés de votre carrière.
            </p>
          </div>
          {!isPro && (
            <button
              type="button"
              onClick={onOpenPricing}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              Débloquer en Pro
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label
              htmlFor="cmp-a"
              className="text-xs font-medium flex items-center gap-2"
            >
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{ backgroundColor: "#f97316" }}
              />
              Course A (Référence)
            </label>
            <select
              id="cmp-a"
              value={rA.id}
              onChange={(e) => setAId(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
            >
              {sorted.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.date.slice(0, 4)} · {r.name} ({formatTime(r.timeSec)})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cmp-b"
              className="text-xs font-medium flex items-center gap-2"
            >
              <span
                className="w-2.5 h-2.5 rounded-full inline-block"
                style={{ backgroundColor: "#10b981" }}
              />
              Course B (Comparée)
            </label>
            <select
              id="cmp-b"
              value={rB.id}
              onChange={(e) => setBId(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
            >
              {sorted.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.date.slice(0, 4)} · {r.name} ({formatTime(r.timeSec)})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="relative">
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 ${
            !isPro ? "blur-[4px] pointer-events-none select-none" : ""
          }`}
        >
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
            <div className="text-xs text-[var(--muted)]">Écart de chrono</div>
            <div
              className="text-xl font-bold tabular font-mono"
              style={{
                color: sameDist
                  ? timeDiff < 0
                    ? "var(--success)"
                    : "var(--warning)"
                  : "var(--text)",
              }}
            >
              {sameDist ? formatDelta(timeDiff) : "Distances diff."}
            </div>
            <div className="text-xs text-[var(--muted)] tabular">
              {formatTime(rA.timeSec)} → {formatTime(rB.timeSec)}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
            <div className="text-xs text-[var(--muted)]">Écart d&apos;allure</div>
            <div
              className="text-xl font-bold tabular font-mono"
              style={{
                color:
                  paceDiff < 0
                    ? "var(--success)"
                    : paceDiff > 0
                      ? "var(--warning)"
                      : "var(--text)",
              }}
            >
              {paceDiff <= 0 ? "-" : "+"}
              {Math.abs(Math.round(paceDiff))}s/km
            </div>
            <div className="text-xs text-[var(--muted)] tabular">
              {formatPace(paceA)} → {formatPace(paceB)}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
            <div className="text-xs text-[var(--muted)]">
              Efficacité cardiaque
            </div>
            <div className="text-xl font-bold tabular font-mono">
              {effB ? `${effB.toFixed(2)} m/bpm` : "—"}
            </div>
            <div className="text-xs text-[var(--muted)] tabular">
              {effA && effB
                ? `vs ${effA.toFixed(2)} (${effB >= effA ? "+" : ""}${(((effB - effA) / effA) * 100).toFixed(1)}%)`
                : "FC moyenne requise"}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
            <div className="text-xs text-[var(--muted)]">
              Classement relatif
            </div>
            <div className="text-xl font-bold tabular font-mono">
              {pctB !== null ? `Top ${pctB.toFixed(1)}%` : "—"}
            </div>
            <div className="text-xs text-[var(--muted)] tabular">
              {pctA !== null
                ? `vs Top ${pctA.toFixed(1)}% (Course A)`
                : "Non renseigné"}
            </div>
          </div>
        </div>

        {/* Chart */}
        <div
          className={`mt-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 ${
            !isPro ? "blur-[4px] pointer-events-none select-none" : ""
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold tracking-tight">
                Allure par portion de course (0 % → 100 %)
              </h3>
              <p className="text-xs text-[var(--muted)]">
                Comparaison normalisée de la gestion d&apos;effort (départ,
                mi-course, finish)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: "#f97316" }}
                />
                {rA.name} ({rA.date.slice(0, 4)})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: "#10b981" }}
                />
                {rB.name} ({rB.date.slice(0, 4)})
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="w-full min-w-[520px] h-auto block"
            >
              {[0, 1, 2, 3].map((i) => {
                const val = minV + (i / 3) * (maxV - minV);
                const y = yAt(val);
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
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="var(--muted)"
                      className="tabular"
                    >
                      {formatPace(val)}
                    </text>
                  </g>
                );
              })}

              <polyline
                fill="none"
                stroke="#f97316"
                strokeWidth="2.5"
                strokeLinejoin="round"
                points={ptsA}
              />
              <polyline
                fill="none"
                stroke="#10b981"
                strokeWidth="2.5"
                strokeLinejoin="round"
                points={ptsB}
              />

              {sA.map((p, i) => (
                <circle
                  key={`a-${i}`}
                  cx={xAt(i)}
                  cy={yAt(p)}
                  r="4"
                  fill="var(--surface)"
                  stroke="#f97316"
                  strokeWidth="2"
                >
                  <title>{`Course A · ${(i + 1) * 10}% : ${formatPace(p)}/km`}</title>
                </circle>
              ))}
              {sB.map((p, i) => (
                <circle
                  key={`b-${i}`}
                  cx={xAt(i)}
                  cy={yAt(p)}
                  r="4"
                  fill="var(--surface)"
                  stroke="#10b981"
                  strokeWidth="2"
                >
                  <title>{`Course B · ${(i + 1) * 10}% : ${formatPace(p)}/km`}</title>
                </circle>
              ))}
              {sA.map((_, i) => (
                <text
                  key={`xl-${i}`}
                  x={xAt(i)}
                  y={H - 12}
                  textAnchor="middle"
                  fill="var(--muted)"
                >
                  {(i + 1) * 10}%
                </text>
              ))}
              <text x={padL} y={14} fill="var(--muted)">
                ↑ Allure plus rapide
              </text>
            </svg>
          </div>
        </div>

        {!isPro && (
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 max-w-sm text-center shadow-xl space-y-3">
              <div className="w-10 h-10 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center mx-auto">
                <Lock className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold">
                Comparateur avancé — Palmarès Pro
              </h3>
              <p className="text-xs text-[var(--muted)]">
                Analysez l&apos;efficacité cardiaque et superposez vos courbes de
                splits entre deux courses de votre carrière.
              </p>
              <button
                type="button"
                onClick={onOpenPricing}
                className="w-full text-xs font-medium px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] cursor-pointer hover:opacity-90"
              >
                Découvrir Palmarès Pro (5,90 €/mois)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
