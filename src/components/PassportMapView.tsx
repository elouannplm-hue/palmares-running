"use client";

import { useState } from "react";
import { Copy, Download, Lock, MapPin } from "lucide-react";
import { CITY_COORDS } from "@/lib/demo-data";
import {
  CATEGORY_META,
  computeCareerStats,
  formatPace,
  formatTime,
  type RaceCategory,
  type RaceDTO,
} from "@/lib/running";

interface PassportMapViewProps {
  athleteName: string;
  races: RaceDTO[];
  isPro: boolean;
  onSelectRace: (race: RaceDTO) => void;
  onOpenPricing: () => void;
  onNotify: (msg: string) => void;
}

export function PassportMapView({
  athleteName,
  races,
  isPro,
  onSelectRace,
  onOpenPricing,
  onNotify,
}: PassportMapViewProps) {
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [showRanks, setShowRanks] = useState(true);
  const [showCities, setShowCities] = useState(true);

  const stats = computeCareerStats(races);
  const cityGroups: Record<string, RaceDTO[]> = {};
  for (const r of races) {
    if (!cityGroups[r.city]) cityGroups[r.city] = [];
    cityGroups[r.city].push(r);
  }
  const cityNames = Object.keys(cityGroups);
  const activeCity =
    selectedCity && cityGroups[selectedCity] ? selectedCity : cityNames[0];

  const bestTopPct = races
    .filter((r) => r.rank && r.finishers)
    .reduce(
      (best, r) => Math.min(best, ((r.rank as number) / (r.finishers as number)) * 100),
      100
    );

  // Season breakdown
  const byYear: Record<string, { count: number; km: number; prs: number }> = {};
  for (const r of races) {
    const y = r.date.slice(0, 4);
    if (!byYear[y]) byYear[y] = { count: 0, km: 0, prs: 0 };
    byYear[y].count++;
    byYear[y].km += r.distanceKm;
    if (stats.historicalPRIds.has(r.id)) byYear[y].prs++;
  }
  const yearsSorted = Object.keys(byYear).sort((a, b) => b.localeCompare(a));
  const maxKm = Math.max(...Object.values(byYear).map((v) => v.km), 1);

  const handleCopySummary = async () => {
    const lines = [
      `PALMARÈS RUNNING — ${athleteName} (${races.length} courses officielles · ${Math.round(stats.totalKm)} km)`,
      ...(["5K", "10K", "HALF", "MARATHON"] as RaceCategory[]).map((c) => {
        const pr = stats.currentPR[c];
        return `• ${CATEGORY_META[c].label} : ${pr ? `${formatTime(pr.timeSec)} (${formatPace(pr.timeSec / pr.distanceKm)}/km)` : "—"}`;
      }),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      onNotify("Résumé du passeport copié dans le presse-papiers !");
    } catch {
      onNotify("Résumé prêt.");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* European Map */}
      <div className="lg:col-span-7 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold tracking-tight flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[var(--muted)]" />
              Carte de vos courses officielles
            </h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Cliquez sur une ville pour consulter vos courses sur place
            </p>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] tabular">
            {cityNames.length} ville{cityNames.length > 1 ? "s" : ""}
          </span>
        </div>

        <div className="w-full overflow-x-auto rounded-lg bg-[var(--bg)] border border-[var(--border)] p-2">
          <svg
            viewBox="0 0 540 490"
            className="w-full min-w-[320px] h-auto block"
            role="img"
            aria-label="Carte européenne des courses courues"
          >
            <path
              d="M 145,55 L 210,45 L 235,105 L 185,145 L 140,125 Z"
              fill="var(--surface-subtle)"
              stroke="var(--border)"
              strokeWidth="1.2"
            />
            <path
              d="M 272,115 L 330,85 L 465,80 L 490,195 L 430,255 L 355,240 L 340,195 L 280,155 Z"
              fill="var(--surface-subtle)"
              stroke="var(--border)"
              strokeWidth="1.2"
            />
            <path
              d="M 262,155 L 345,195 L 358,265 L 352,355 L 295,375 L 245,380 L 180,350 L 165,265 L 145,220 L 215,175 Z"
              fill="var(--surface)"
              stroke="var(--border)"
              strokeWidth="1.6"
            />
            <path
              d="M 355,240 L 430,255 L 455,345 L 395,385 L 352,355 L 358,265 Z"
              fill="var(--surface-subtle)"
              stroke="var(--border)"
              strokeWidth="1.2"
            />
            <path
              d="M 180,350 L 245,380 L 240,445 L 175,475 L 85,465 L 75,380 L 145,358 Z"
              fill="var(--surface-subtle)"
              stroke="var(--border)"
              strokeWidth="1.2"
            />

            {cityNames.map((city) => {
              const coord = CITY_COORDS[city] || { x: 260, y: 260 };
              const count = cityGroups[city].length;
              const isSel = activeCity === city;
              const radius = Math.min(12, 5 + count * 1.4);
              return (
                <g
                  key={city}
                  className="cursor-pointer"
                  onClick={() => setSelectedCity(city)}
                >
                  {isSel && (
                    <circle
                      cx={coord.x}
                      cy={coord.y}
                      r={radius + 6}
                      fill="#f97316"
                      fillOpacity="0.22"
                    />
                  )}
                  <circle
                    cx={coord.x}
                    cy={coord.y}
                    r={radius}
                    fill={isSel ? "#f97316" : "var(--accent)"}
                    stroke="var(--bg)"
                    strokeWidth="2"
                  />
                  <text
                    x={coord.x + radius + 5}
                    y={coord.y + 4}
                    fill="var(--text)"
                    fontWeight={isSel ? 700 : 500}
                  >
                    {city.replace(" (FR)", "").replace(" (ES)", "")}
                    {count > 1 ? ` (${count})` : ""}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {activeCity && cityGroups[activeCity] && (
          <div className="rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] p-3 space-y-2">
            <div className="text-xs font-semibold">
              {activeCity} — {cityGroups[activeCity].length} course
              {cityGroups[activeCity].length > 1 ? "s" : ""}
            </div>
            <div className="space-y-1.5">
              {[...cityGroups[activeCity]]
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onSelectRace(r)}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--text)] transition text-left text-xs cursor-pointer"
                  >
                    <span className="truncate font-medium">
                      {r.name} ({r.date.slice(0, 4)})
                    </span>
                    <span className="tabular font-mono font-semibold shrink-0">
                      {formatTime(r.timeSec)}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        )}
      </div>

      {/* Shareable Passport & Season Breakdown */}
      <div className="lg:col-span-5 space-y-4">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold tracking-tight">
                Passeport de Carrière
              </h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Synthèse prête à copier ou exporter
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copier
              </button>
              {isPro ? (
                <button
                  type="button"
                  onClick={() => window.location.assign("/api/races/export")}
                  className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  CSV
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenPricing}
                  className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  <Lock className="w-3 h-3" />
                  CSV
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-xs text-[var(--muted)]">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showRanks}
                onChange={(e) => setShowRanks(e.target.checked)}
              />
              Afficher meilleur Top %
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={showCities}
                onChange={(e) => setShowCities(e.target.checked)}
              />
              Afficher villes
            </label>
          </div>

          <div className="rounded-xl p-5 bg-[var(--bg)] border border-[var(--border)] space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Passeport Running
                </div>
                <div className="text-base font-bold mt-0.5">{athleteName}</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold tabular">
                  {races.length} courses
                </div>
                <div className="text-xs text-[var(--muted)] tabular">
                  {Math.round(stats.totalKm)} km officiels
                </div>
              </div>
            </div>

            <div>
              {(["5K", "10K", "HALF", "MARATHON"] as RaceCategory[]).map(
                (cat) => {
                  const pr = stats.currentPR[cat];
                  return (
                    <div
                      key={cat}
                      className="flex items-center justify-between py-1.5 border-b border-[var(--border)] last:border-b-0"
                    >
                      <span className="text-xs text-[var(--muted)]">
                        {CATEGORY_META[cat].label}
                      </span>
                      <div className="text-right">
                        <span className="text-sm font-bold font-mono tabular">
                          {pr ? formatTime(pr.timeSec) : "—"}
                        </span>
                        {pr && (
                          <span className="text-xs text-[var(--muted)] ml-1.5 tabular">
                            ({formatPace(pr.timeSec / pr.distanceKm)}/km)
                          </span>
                        )}
                      </div>
                    </div>
                  );
                }
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)] text-xs text-[var(--muted)]">
              {showRanks && bestTopPct < 100 ? (
                <span>
                  Meilleur classement :{" "}
                  <strong className="text-[var(--text)]">
                    Top {bestTopPct.toFixed(1)}%
                  </strong>
                </span>
              ) : (
                <span />
              )}
              {showCities && (
                <span>
                  {cityNames.length} villes · France &amp; Europe
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Season breakdown */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <h3 className="text-sm font-semibold tracking-tight">
            Bilan par saison
          </h3>
          <div className="space-y-2.5">
            {yearsSorted.map((y) => {
              const v = byYear[y];
              const w = Math.max(8, Math.round((v.km / maxKm) * 100));
              return (
                <div key={y} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold tabular">{y}</span>
                    <span className="text-[var(--muted)] tabular">
                      {v.count} course{v.count > 1 ? "s" : ""} ·{" "}
                      {Math.round(v.km)} km{v.prs ? ` · ${v.prs} RP` : ""}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${w}%`, backgroundColor: "#f97316" }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
