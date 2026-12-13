"use client";

import { useState } from "react";
import { ExternalLink, Scale, Trash2, X } from "lucide-react";
import {
  CATEGORY_META,
  computeRegularityScore,
  formatDateFr,
  formatDelta,
  formatPace,
  formatTime,
  type RaceDTO,
} from "@/lib/running";

interface RaceDetailModalProps {
  race: RaceDTO;
  isPR: boolean;
  onClose: () => void;
  onUpdated: (updated: RaceDTO) => void;
  onDeleted: (id: string) => void;
  onCompare: (race: RaceDTO) => void;
}

export function RaceDetailModal({
  race,
  isPR,
  onClose,
  onUpdated,
  onDeleted,
  onCompare,
}: RaceDetailModalProps) {
  const [notes, setNotes] = useState(race.notes || "");
  const [bib, setBib] = useState(race.bib || "");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const meta = CATEGORY_META[race.category] || CATEGORY_META.TRAIL;
  const avgPace = race.timeSec / race.distanceKm;
  const topPct =
    race.rank && race.finishers
      ? ((race.rank / race.finishers) * 100).toFixed(1)
      : null;
  const splits = race.splits;
  const regularity = computeRegularityScore(splits);

  const W = 560;
  const H = 175;
  const padL = 50;
  const padR = 16;
  const padT = 22;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const minS = Math.min(...splits) - 10;
  const maxS = Math.max(...splits) + 10;
  const barW = Math.max(18, plotW / splits.length - 8);
  const stepX = plotW / splits.length;
  const isPerKm =
    race.distanceKm <= 10.5 && splits.length === Math.round(race.distanceKm);

  const barH = (pace: number) =>
    Math.max(14, ((maxS - pace) / Math.max(10, maxS - minS)) * plotH);
  const avgLineY = padT + plotH - barH(avgPace);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/races/${race.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notes: notes.trim() || null,
          bib: bib.trim() || null,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        onUpdated(data.race);
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/races/${race.id}`, { method: "DELETE" });
      if (res.ok) {
        onDeleted(race.id);
        onClose();
      }
    } finally {
      setDeleting(false);
    }
  };

  const stravaActivityNumeric =
    race.stravaActivityId && !race.stravaActivityId.startsWith("demo-")
      ? race.stravaActivityId
      : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[var(--surface)] border border-[var(--border)] w-full sm:max-w-2xl max-h-[92vh] rounded-t-2xl sm:rounded-2xl overflow-y-auto shadow-2xl p-5 sm:p-6 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold px-2 py-0.5 rounded-md border border-[var(--border)] bg-[var(--bg)] inline-flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: meta.color }}
                />
                {meta.label} · {race.distanceKm} km
              </span>
              {isPR && (
                <span
                  className="text-xs font-semibold px-2 py-0.5 rounded-full"
                  style={{
                    backgroundColor: "color-mix(in srgb, var(--success) 16%, transparent)",
                    color: "var(--success)",
                  }}
                >
                  Record Personnel
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold tracking-tight">{race.name}</h2>
            <p className="text-xs text-[var(--muted)]">
              {race.city} · {formatDateFr(race.date)}
              {race.bib ? ` · Dossard #${race.bib}` : ""}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-subtle)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Key metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl p-3 bg-[var(--bg)] border border-[var(--border)]">
            <div className="text-xs text-[var(--muted)]">Chrono officiel</div>
            <div className="text-xl font-bold font-mono tabular mt-0.5">
              {formatTime(race.timeSec)}
            </div>
          </div>
          <div className="rounded-xl p-3 bg-[var(--bg)] border border-[var(--border)]">
            <div className="text-xs text-[var(--muted)]">Allure moyenne</div>
            <div className="text-xl font-bold font-mono tabular mt-0.5">
              {formatPace(avgPace)}
              <span className="text-xs font-normal text-[var(--muted)]">
                /km
              </span>
            </div>
          </div>
          <div className="rounded-xl p-3 bg-[var(--bg)] border border-[var(--border)]">
            <div className="text-xs text-[var(--muted)]">Classement</div>
            <div className="text-lg font-bold font-mono tabular mt-0.5">
              {topPct ? `Top ${topPct}%` : "—"}
            </div>
            <div className="text-xs text-[var(--muted)] tabular">
              {race.rank && race.finishers
                ? `${race.rank.toLocaleString("fr-FR")} / ${race.finishers.toLocaleString("fr-FR")}`
                : "Non renseigné"}
            </div>
          </div>
          <div className="rounded-xl p-3 bg-[var(--bg)] border border-[var(--border)]">
            <div className="text-xs text-[var(--muted)]">Cardio &amp; D+</div>
            <div className="text-lg font-bold font-mono tabular mt-0.5">
              {race.avgHr ? `${race.avgHr} bpm` : "—"}
            </div>
            <div className="text-xs text-[var(--muted)] tabular">
              {race.elevationM} m D+
            </div>
          </div>
        </div>

        {/* Splits Chart */}
        <div className="rounded-xl p-4 bg-[var(--bg)] border border-[var(--border)] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold">
                Analyse de l&apos;allure (
                {isPerKm ? "par km" : "par tranche de 10 %"})
              </div>
              <div className="text-xs text-[var(--muted)]">
                Barres hautes = portions rapides · Régularité :{" "}
                <strong className="text-[var(--text)]">{regularity}%</strong>
              </div>
            </div>
            <span
              className="text-xs font-medium px-2 py-0.5 rounded-md border border-[var(--border)] bg-[var(--surface)]"
              style={{
                color:
                  race.negativeSplitSec > 0 ? "var(--success)" : "var(--muted)",
              }}
            >
              {race.negativeSplitSec > 0
                ? `Negative split (${formatDelta(-race.negativeSplitSec)})`
                : race.negativeSplitSec < 0
                  ? `Positive split (${formatDelta(-race.negativeSplitSec)})`
                  : "Allure régulière"}
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="w-full min-w-[420px] h-auto block"
            >
              {splits.map((p, i) => {
                const h = barH(p);
                const x = padL + i * stepX + (stepX - barW) / 2;
                const y = padT + plotH - h;
                const faster = p <= avgPace;
                const label = isPerKm
                  ? `K${i + 1}`
                  : `${Math.round(((i + 1) / splits.length) * 100)}%`;
                return (
                  <g key={i}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={h}
                      rx="4"
                      fill={faster ? meta.color : "var(--muted)"}
                      fillOpacity={faster ? 0.85 : 0.35}
                    />
                    <text
                      x={x + barW / 2}
                      y={H - 10}
                      textAnchor="middle"
                      fill="var(--muted)"
                    >
                      {label}
                    </text>
                    <title>{`${label} : ${formatPace(p)}/km`}</title>
                  </g>
                );
              })}
              <line
                x1={padL}
                y1={avgLineY}
                x2={W - padR}
                y2={avgLineY}
                stroke="var(--text)"
                strokeDasharray="4 4"
                strokeOpacity="0.55"
              />
              <text
                x={padL - 6}
                y={avgLineY + 4}
                textAnchor="end"
                fill="var(--text)"
                className="tabular"
              >
                {formatPace(avgPace)}
              </text>
            </svg>
          </div>
        </div>

        {/* Context & editable notes */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-lg p-3 bg-[var(--bg)] border border-[var(--border)]">
            <div className="text-[var(--muted)]">Météo</div>
            <div className="font-medium mt-0.5">
              {race.weather || "Non renseignée"}
            </div>
          </div>
          <div className="rounded-lg p-3 bg-[var(--bg)] border border-[var(--border)]">
            <div className="text-[var(--muted)]">Chaussures</div>
            <div className="font-medium mt-0.5">
              {race.shoes || "Non renseignées"}
            </div>
          </div>
          <div className="rounded-lg p-3 bg-[var(--bg)] border border-[var(--border)]">
            <label htmlFor="edit-bib" className="text-[var(--muted)] block">
              N° de dossard
            </label>
            <input
              id="edit-bib"
              value={bib}
              onChange={(e) => setBib(e.target.value)}
              placeholder="ex. A-3942"
              className="w-full mt-0.5 bg-transparent font-medium text-[var(--text)] focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="edit-notes" className="text-xs font-medium">
            Notes &amp; souvenirs de course
          </label>
          <textarea
            id="edit-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Sensations, ravitos, stratégie..."
            className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
          />
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border)]">
          <div className="flex flex-wrap items-center gap-2">
            {race.source === "STRAVA" && (
              <a
                href={
                  stravaActivityNumeric
                    ? `https://www.strava.com/activities/${stravaActivityNumeric}`
                    : "https://www.strava.com"
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-subtle)]"
                style={{ color: "var(--strava)" }}
              >
                Voir sur Strava
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onCompare(race);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5" />
              Comparer
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-subtle)] cursor-pointer disabled:opacity-50"
              style={{ color: "var(--danger)" }}
            >
              <Trash2 className="w-3.5 h-3.5" />
              {deleting ? "..." : "Supprimer"}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="text-xs font-medium px-4 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 cursor-pointer disabled:opacity-50"
            >
              {saving ? "Enregistrement..." : "Enregistrer"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
