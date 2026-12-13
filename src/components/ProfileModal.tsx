"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { AthleteDTO, RaceDTO } from "@/lib/running";

interface ProfileModalProps {
  athlete: AthleteDTO;
  onClose: () => void;
  onSaved: (athlete: AthleteDTO, races: RaceDTO[], cleared: boolean) => void;
}

export function ProfileModal({ athlete, onClose, onSaved }: ProfileModalProps) {
  const [displayName, setDisplayName] = useState(athlete.displayName);
  const [city, setCity] = useState(athlete.city || "");
  const [clearDemo, setClearDemo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/athlete", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          city: city.trim() || null,
          clearDemo,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur lors de la sauvegarde.");
        return;
      }
      onSaved(data.athlete, data.races, clearDemo);
      onClose();
    } finally {
      setSaving(false);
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
        className="bg-[var(--surface)] border border-[var(--border)] w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Mon espace personnel</h2>
            <p className="text-xs text-[var(--muted)]">
              Personnalisez votre profil et démarrez votre propre palmarès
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

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1">
              Nom affiché *
            </label>
            <input
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="ex. Élouann"
              className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Ville</label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="ex. Nantes, France"
              className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
            />
          </div>

          {athlete.isDemo && (
            <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={clearDemo}
                onChange={(e) => setClearDemo(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                <strong className="block text-[var(--text)]">
                  Vider les 17 courses de démonstration
                </strong>
                <span className="text-[var(--muted)]">
                  Démarre un palmarès vierge prêt pour tes vraies courses (via
                  Strava ou ajout manuel).
                </span>
              </span>
            </label>
          )}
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
            disabled={saving}
            className="text-xs font-medium px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 cursor-pointer disabled:opacity-50"
          >
            {saving ? "Enregistrement..." : "Enregistrer"}
          </button>
        </div>
      </form>
    </div>
  );
}
