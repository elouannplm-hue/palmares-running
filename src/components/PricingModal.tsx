"use client";

import { useState } from "react";
import { Check, Sparkles, X } from "lucide-react";
import { FREE_RACE_LIMIT, type AthleteDTO } from "@/lib/running";

interface PricingModalProps {
  athlete: AthleteDTO;
  onClose: () => void;
  onPlanChanged: (athlete: AthleteDTO) => void;
}

export function PricingModal({
  athlete,
  onClose,
  onPlanChanged,
}: PricingModalProps) {
  const [interval, setInterval] = useState<"monthly" | "yearly">("yearly");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCheckout = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interval }),
      });
      const data = await res.json();
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      setError(data.error || "Impossible d'ouvrir le paiement Stripe.");
    } finally {
      setLoading(false);
    }
  };

  const handleDemoToggle = async (target: "FREE" | "PRO") => {
    setLoading(true);
    try {
      const res = await fetch("/api/demo/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: target }),
      });
      if (res.ok) {
        const data = await res.json();
        onPlanChanged(data.athlete);
        onClose();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[var(--surface)] border border-[var(--border)] w-full sm:max-w-2xl max-h-[92vh] rounded-t-2xl sm:rounded-2xl overflow-y-auto shadow-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Offres Palmarès Running</h2>
            <p className="text-xs text-[var(--muted)]">
              Des fonctionnalités dédiées à votre carrière, en complément de Strava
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

        {/* Billing interval switch */}
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setInterval("monthly")}
            className={`text-xs font-medium px-3 py-1.5 rounded-lg border cursor-pointer ${
              interval === "monthly"
                ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
                : "border-[var(--border)] text-[var(--muted)]"
            }`}
          >
            Mensuel
          </button>
          <button
            type="button"
            onClick={() => setInterval("yearly")}
            className={`text-xs font-medium px-3 py-1.5 rounded-lg border cursor-pointer ${
              interval === "yearly"
                ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
                : "border-[var(--border)] text-[var(--muted)]"
            }`}
          >
            Annuel (-30 %)
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Free Tier */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Gratuit</span>
                {athlete.plan === "FREE" && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)]">
                    Actuel
                  </span>
                )}
              </div>
              <div className="text-2xl font-bold tabular">
                0 €
                <span className="text-xs font-normal text-[var(--muted)]">
                  {" "}
                  / toujours
                </span>
              </div>
              <ul className="space-y-2 text-xs text-[var(--muted)]">
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-[var(--text)] shrink-0" />
                  Jusqu&apos;à {FREE_RACE_LIMIT} courses officielles
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-[var(--text)] shrink-0" />
                  Synchronisation Strava OAuth
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-[var(--text)] shrink-0" />
                  Mur des Records Personnels (RP)
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-[var(--text)] shrink-0" />
                  Fiches détaillées &amp; splits au km
                </li>
              </ul>
            </div>

            {athlete.plan === "PRO" && athlete.isDemo && (
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoToggle("FREE")}
                className="w-full text-xs font-medium px-3 py-2 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                Tester en mode Gratuit
              </button>
            )}
          </div>

          {/* Pro Tier */}
          <div className="rounded-xl border-2 border-[var(--text)] bg-[var(--bg)] p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  Palmarès Pro
                </span>
                {athlete.plan === "PRO" && (
                  <span
                    className="text-xs font-semibold px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor:
                        "color-mix(in srgb, var(--success) 16%, transparent)",
                      color: "var(--success)",
                    }}
                  >
                    Actif
                  </span>
                )}
              </div>
              <div className="text-2xl font-bold tabular">
                {interval === "yearly" ? "49 €" : "5,90 €"}
                <span className="text-xs font-normal text-[var(--muted)]">
                  {interval === "yearly" ? " / an (4,08 €/mois)" : " / mois"}
                </span>
              </div>
              <ul className="space-y-2 text-xs text-[var(--muted)]">
                <li className="flex items-center gap-2 text-[var(--text)]">
                  <Check className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--success)" }} />
                  Courses officielles illimitées sur toute la carrière
                </li>
                <li className="flex items-center gap-2 text-[var(--text)]">
                  <Check className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--success)" }} />
                  Comparateur face-à-face &amp; efficacité cardiaque
                </li>
                <li className="flex items-center gap-2 text-[var(--text)]">
                  <Check className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--success)" }} />
                  Export CSV complet (compatible Excel)
                </li>
                <li className="flex items-center gap-2 text-[var(--text)]">
                  <Check className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--success)" }} />
                  Carte interactive &amp; Passeport complet
                </li>
              </ul>
            </div>

            {athlete.integrations.stripeConfigured ? (
              <button
                type="button"
                disabled={loading}
                onClick={handleCheckout}
                className="w-full text-xs font-semibold px-4 py-2.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 cursor-pointer disabled:opacity-50"
              >
                {loading
                  ? "Redirection Stripe..."
                  : athlete.plan === "PRO"
                    ? "Gérer mon abonnement"
                    : "Passer à Palmarès Pro"}
              </button>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoToggle("PRO")}
                  className="w-full text-xs font-semibold px-4 py-2.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 cursor-pointer disabled:opacity-50"
                >
                  {athlete.plan === "PRO"
                    ? "Plan Pro actif (Mode Démo)"
                    : "Activer Pro (Mode Démo local)"}
                </button>
                <p className="text-[11px] text-[var(--muted)] text-center">
                  Ajoutez vos clés Stripe dans <span className="font-mono">.env</span> pour encaisser par carte.
                </p>
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="text-xs font-medium" style={{ color: "var(--danger)" }}>
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
