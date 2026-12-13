"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { CATEGORY_META, type RaceCategory, type RaceDTO } from "@/lib/running";

interface AddRaceModalProps {
  onClose: () => void;
  onCreated: (race: RaceDTO) => void;
  onNeedPro: () => void;
}

export function AddRaceModal({
  onClose,
  onCreated,
  onNeedPro,
}: AddRaceModalProps) {
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [date, setDate] = useState("2026-11-22");
  const [category, setCategory] = useState<RaceCategory>("10K");
  const [distanceKm, setDistanceKm] = useState("10");
  const [timeStr, setTimeStr] = useState("38:15");
  const [elevationM, setElevationM] = useState("35");
  const [rank, setRank] = useState("");
  const [finishers, setFinishers] = useState("");
  const [bib, setBib] = useState("");
  const [avgHr, setAvgHr] = useState("");
  const [shoes, setShoes] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleCategoryChange = (next: RaceCategory) => {
    setCategory(next);
    setDistanceKm(String(CATEGORY_META[next].defaultKm));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/races", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          city,
          date,
          category,
          distanceKm: Number(distanceKm),
          timeStr,
          elevationM: Number(elevationM) || 0,
          rank: rank ? Number(rank) : null,
          finishers: finishers ? Number(finishers) : null,
          bib: bib || null,
          avgHr: avgHr ? Number(avgHr) : null,
          shoes: shoes || null,
          notes: notes || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.code === "PLAN_LIMIT_REACHED") {
          onClose();
          onNeedPro();
          return;
        }
        setError(data.error || "Impossible d'ajouter cette course.");
        return;
      }

      onCreated(data.race);
      onClose();
    } catch {
      setError("Erreur réseau lors de l'enregistrement.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-[var(--surface)] border border-[var(--border)] w-full sm:max-w-lg max-h-[92vh] rounded-t-2xl sm:rounded-2xl overflow-y-auto shadow-2xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">
              Ajouter une course officielle
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Courses antérieures à Strava ou ajustement sur chrono puce officiel
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">
              Nom de l&apos;événement *
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ex. 10 km de Paris Centre"
              className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Ville *</label>
            <input
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="ex. Paris"
              className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Date *</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              Catégorie *
            </label>
            <select
              value={category}
              onChange={(e) =>
                handleCategoryChange(e.target.value as RaceCategory)
              }
              className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
            >
              <option value="5K">5 km</option>
              <option value="10K">10 km</option>
              <option value="HALF">Semi-marathon (21,1 km)</option>
              <option value="MARATHON">Marathon (42,2 km)</option>
              <option value="TRAIL">Trail / Autre</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              Distance (km) *
            </label>
            <input
              type="number"
              step="0.01"
              min="1"
              max="350"
              required
              value={distanceKm}
              onChange={(e) => setDistanceKm(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] tabular"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              Chrono (MM:SS ou HH:MM:SS) *
            </label>
            <input
              required
              value={timeStr}
              onChange={(e) => setTimeStr(e.target.value)}
              placeholder="37:15 ou 1:24:30"
              className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] font-mono tabular"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              Dénivelé D+ (m)
            </label>
            <input
              type="number"
              min="0"
              max="20000"
              value={elevationM}
              onChange={(e) => setElevationM(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              Classement général
            </label>
            <input
              type="number"
              min="1"
              value={rank}
              onChange={(e) => setRank(e.target.value)}
              placeholder="ex. 124"
              className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Finishers</label>
            <input
              type="number"
              min="1"
              value={finishers}
              onChange={(e) => setFinishers(e.target.value)}
              placeholder="ex. 4200"
              className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Dossard</label>
            <input
              value={bib}
              onChange={(e) => setBib(e.target.value)}
              placeholder="ex. 4821"
              className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              FC moyenne (bpm)
            </label>
            <input
              type="number"
              min="70"
              max="230"
              value={avgHr}
              onChange={(e) => setAvgHr(e.target.value)}
              placeholder="ex. 176"
              className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">Chaussures</label>
            <input
              value={shoes}
              onChange={(e) => setShoes(e.target.value)}
              placeholder="ex. Nike Vaporfly 3"
              className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">
              Notes de course
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Sensations, météo, objectifs..."
              className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
            />
          </div>
        </div>

        {error && (
          <div className="text-xs font-medium" style={{ color: "var(--danger)" }}>
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={onClose}
            className="text-xs px-3 py-2 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="text-xs font-medium px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 cursor-pointer disabled:opacity-50"
          >
            {submitting ? "Enregistrement..." : "Ajouter au palmarès"}
          </button>
        </div>
      </form>
    </div>
  );
}
