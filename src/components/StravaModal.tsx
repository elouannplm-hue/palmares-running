"use client";

import { useState } from "react";
import { RefreshCw, Unlink, X } from "lucide-react";
import type { AthleteDTO, RaceDTO } from "@/lib/running";

interface StravaModalProps {
  athlete: AthleteDTO;
  onClose: () => void;
  onSynced: (races: RaceDTO[], message: string) => void;
  onDisconnected: () => void;
}

export function StravaModal({
  athlete,
  onClose,
  onSynced,
  onDisconnected,
}: StravaModalProps) {
  const [syncing, setSyncing] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSync = async () => {
    setSyncing(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/strava/sync", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || "Erreur de synchronisation.");
        return;
      }
      const msg =
        data.imported > 0
          ? `${data.imported} nouvelle(s) course(s) officielle(s) synchronisée(s) !`
          : `Synchronisation terminée (${data.scanned} activités analysées, aucune nouvelle course).`;
      setFeedback(msg);
      onSynced(data.races, msg);
    } finally {
      setSyncing(false);
    }
  };

  const handleDisconnect = async () => {
    setDisconnecting(true);
    try {
      const res = await fetch("/api/strava/disconnect", { method: "POST" });
      if (res.ok) {
        onDisconnected();
        onClose();
      }
    } finally {
      setDisconnecting(false);
    }
  };

  const isRealAccount = Boolean(athlete.stravaAthleteId && !athlete.isDemo);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[var(--surface)] border border-[var(--border)] w-full sm:max-w-lg max-h-[92vh] rounded-t-2xl sm:rounded-2xl overflow-y-auto shadow-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Connecteur Strava (API v3)</h2>
            <p className="text-xs text-[var(--muted)]">
              Import automatique de vos courses officielles (Compétition)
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

        <div className="rounded-xl p-4 bg-[var(--bg)] border border-[var(--border)] space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-medium">Statut</span>
            <span
              className="px-2 py-0.5 rounded-full font-medium"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--success) 16%, transparent)",
                color: "var(--success)",
              }}
            >
              {isRealAccount
                ? `Connecté · Athlète #${athlete.stravaAthleteId}`
                : "Mode Démo actif"}
            </span>
          </div>

          <p className="text-[var(--muted)] leading-relaxed">
            Palmarès détecte automatiquement vos sorties course à pied marquées{" "}
            <span className="font-mono text-[var(--text)]">
              Compétition (workout_type = 1)
            </span>{" "}
            et récupère vos splits métriques pour calculer le negative split et
            la régularité.
          </p>

          <div className="pt-1 space-y-1 text-[var(--muted)]">
            <div>
              • Scope OAuth :{" "}
              <span className="font-mono text-[var(--text)]">
                read,activity:read_all
              </span>
            </div>
            <div>
              • Webhook temps réel prêt sur{" "}
              <span className="font-mono text-[var(--text)]">
                /api/strava/webhook
              </span>
            </div>
            <div>
              • Conformité Strava : données privées, zéro IA sur données Strava,
              suppression immédiate à la déconnexion.
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-2.5">
          {athlete.integrations.stravaConfigured ? (
            <a
              href="/api/strava/authorize"
              className="w-full text-xs font-semibold px-4 py-2.5 rounded-lg text-white transition flex items-center justify-center gap-2 hover:opacity-95"
              style={{ backgroundColor: "var(--strava)" }}
            >
              Connect with Strava
            </a>
          ) : (
            <div className="rounded-lg p-3 bg-[var(--surface-subtle)] border border-[var(--border)] text-xs text-[var(--muted)] space-y-1">
              <div className="font-semibold text-[var(--text)]">
                Clés OAuth Strava à renseigner dans <span className="font-mono">.env</span>
              </div>
              <div>
                Ajoutez <span className="font-mono">STRAVA_CLIENT_ID</span> et{" "}
                <span className="font-mono">STRAVA_CLIENT_SECRET</span> (depuis{" "}
                <span className="font-mono">strava.com/settings/api</span>) pour
                activer la connexion OAuth réelle.
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={syncing}
            onClick={handleSync}
            className="w-full text-xs font-semibold px-4 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
            {isRealAccount
              ? syncing
                ? "Synchronisation Strava en cours..."
                : "Synchroniser mes courses Strava maintenant"
              : syncing
                ? "Import démo en cours..."
                : "Simuler la détection d'une nouvelle course Strava (10 km de Boulogne)"}
          </button>

          {isRealAccount && (
            <button
              type="button"
              disabled={disconnecting}
              onClick={handleDisconnect}
              className="w-full text-xs font-medium px-4 py-2 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-subtle)] cursor-pointer flex items-center justify-center gap-1.5"
              style={{ color: "var(--danger)" }}
            >
              <Unlink className="w-3.5 h-3.5" />
              Déconnecter Strava et supprimer mes données Strava
            </button>
          )}

          {feedback && (
            <p className="text-xs font-medium" style={{ color: "var(--success)" }}>
              {feedback}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
