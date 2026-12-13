"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  Award,
  Filter,
  Map,
  Pencil,
  Plus,
  RotateCcw,
  Scale,
  Search,
  Sparkles,
  Trophy,
} from "lucide-react";
import {
  CATEGORY_META,
  computeCareerStats,
  formatDateFr,
  formatDelta,
  formatPace,
  formatTime,
  type AthleteDTO,
  type RaceCategory,
  type RaceDTO,
} from "@/lib/running";
import { ProgressionChart } from "./ProgressionChart";
import { CompareView } from "./CompareView";
import { PassportMapView } from "./PassportMapView";
import { RaceDetailModal } from "./RaceDetailModal";
import { AddRaceModal } from "./AddRaceModal";
import { StravaModal } from "./StravaModal";
import { PricingModal } from "./PricingModal";
import { ProfileModal } from "./ProfileModal";

interface PalmaresAppProps {
  initialAthlete: AthleteDTO;
  initialRaces: RaceDTO[];
}

type TabKey = "career" | "compare" | "passport";

export function PalmaresApp({
  initialAthlete,
  initialRaces,
}: PalmaresAppProps) {
  const [athlete, setAthlete] = useState<AthleteDTO>(initialAthlete);
  const [races, setRaces] = useState<RaceDTO[]>(initialRaces);
  const [tab, setTab] = useState<TabKey>("career");

  // Filters
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("date-desc");
  const [prOnly, setPrOnly] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Compare pre-selection
  const [compareAId, setCompareAId] = useState<string | null>(null);
  const [compareBId, setCompareBId] = useState<string | null>(null);

  // Modals
  const [selectedRace, setSelectedRace] = useState<RaceDTO | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showStravaModal, setShowStravaModal] = useState(false);
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [resetting, setResetting] = useState(false);

  // Toast
  const [toast, setToast] = useState<string | null>(null);
  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const stats = useMemo(() => computeCareerStats(races), [races]);

  const years = useMemo(
    () => [...new Set(races.map((r) => r.date.slice(0, 4)))].sort((a, b) => b.localeCompare(a)),
    [races]
  );

  const filteredRaces = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...races]
      .filter((r) => {
        if (categoryFilter !== "all" && r.category !== categoryFilter)
          return false;
        if (yearFilter !== "all" && !r.date.startsWith(yearFilter))
          return false;
        if (prOnly && !stats.activePRIds.has(r.id)) return false;
        if (q) {
          const hay =
            `${r.name} ${r.city} ${r.notes || ""} ${r.bib || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "date-desc") return b.date.localeCompare(a.date);
        if (sortBy === "date-asc") return a.date.localeCompare(b.date);
        if (sortBy === "pace-asc")
          return a.timeSec / a.distanceKm - b.timeSec / b.distanceKm;
        if (sortBy === "dist-desc") return b.distanceKm - a.distanceKm;
        if (sortBy === "rank-asc") {
          const pa = a.rank && a.finishers ? a.rank / a.finishers : 1;
          const pb = b.rank && b.finishers ? b.rank / b.finishers : 1;
          return pa - pb;
        }
        return 0;
      });
  }, [races, search, categoryFilter, yearFilter, prOnly, sortBy, stats.activePRIds]);

  const initials = athlete.displayName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setAthlete(data.athlete);
        setRaces(data.races);
        notify("Données de démonstration réinitialisées.");
      }
    } finally {
      setResetting(false);
    }
  };

  const handleReloadAll = async () => {
    const res = await fetch("/api/athlete");
    if (res.ok) {
      const data = await res.json();
      setAthlete(data.athlete);
      setRaces(data.races);
    }
  };

  const prCategories: RaceCategory[] = ["5K", "10K", "HALF", "MARATHON", "TRAIL"];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[var(--bg)]/95 backdrop-blur border-b border-[var(--border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between gap-3 h-14">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center font-bold text-sm shrink-0">
                P
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-semibold tracking-tight text-base truncate">
                  Palmarès
                </span>
                <span className="hidden sm:inline-block text-xs px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[var(--muted)] border border-[var(--border)]">
                  Carrière Running
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowPricingModal(true)}
                className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{athlete.plan === "PRO" ? "Pro" : "Passer Pro"}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowStravaModal(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] transition cursor-pointer"
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: "var(--success)" }}
                />
                <span className="hidden sm:inline">
                  {athlete.stravaAthleteId && !athlete.isDemo
                    ? "Strava connecté"
                    : "Connecter Strava"}
                </span>
                <span className="sm:hidden">Strava</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] hover:opacity-90 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Ajouter une course</span>
                <span className="sm:hidden">Ajouter</span>
              </button>
            </div>
          </div>

          {/* Tabs */}
          <nav
            className="flex items-center gap-1 overflow-x-auto no-scrollbar -mb-px"
            aria-label="Navigation principale"
          >
            <button
              type="button"
              onClick={() => setTab("career")}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2.5 text-xs font-medium border-b-2 transition cursor-pointer ${
                tab === "career"
                  ? "border-[var(--text)] text-[var(--text)]"
                  : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              Palmarès &amp; Records
            </button>
            <button
              type="button"
              onClick={() => setTab("compare")}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2.5 text-xs font-medium border-b-2 transition cursor-pointer ${
                tab === "compare"
                  ? "border-[var(--text)] text-[var(--text)]"
                  : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              Comparateur
            </button>
            <button
              type="button"
              onClick={() => setTab("passport")}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2.5 text-xs font-medium border-b-2 transition cursor-pointer ${
                tab === "passport"
                  ? "border-[var(--text)] text-[var(--text)]"
                  : "border-transparent text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              <Map className="w-3.5 h-3.5" />
              Carte &amp; Passeport
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {tab === "career" && (
          <>
            {/* Career Identity Strip */}
            <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center font-semibold text-base shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-lg font-semibold tracking-tight">
                        {athlete.displayName}
                      </h1>
                      {athlete.city && (
                        <span className="text-xs px-2 py-0.5 rounded-md bg-[var(--surface-subtle)] text-[var(--muted)] border border-[var(--border)]">
                          {athlete.city}
                        </span>
                      )}
                      {athlete.isDemo && (
                        <span className="text-xs px-2 py-0.5 rounded-md bg-[var(--surface-subtle)] text-[var(--muted)]">
                          Démo interactive
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowProfileModal(true)}
                        className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-subtle)] transition cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        Personnaliser
                      </button>
                    </div>
                    <p className="text-xs text-[var(--muted)] mt-0.5">
                      Carrière compétitive
                      {stats.firstYear && stats.lastYear
                        ? ` · ${stats.firstYear} – ${stats.lastYear}`
                        : ""}{" "}
                      · {stats.totalRaces} événement
                      {stats.totalRaces > 1 ? "s" : ""} public
                      {stats.totalRaces > 1 ? "s" : ""}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5 pt-3 md:pt-0 border-t md:border-t-0 border-[var(--border)]">
                  <div>
                    <div className="text-xs text-[var(--muted)]">
                      Courses officielles
                    </div>
                    <div className="text-xl font-semibold font-mono tabular mt-0.5">
                      {stats.totalRaces}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[var(--muted)]">
                      Distance cumulée
                    </div>
                    <div className="text-xl font-semibold font-mono tabular mt-0.5">
                      {Math.round(stats.totalKm).toLocaleString("fr-FR")} km
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[var(--muted)]">D+ cumulé</div>
                    <div className="text-xl font-semibold font-mono tabular mt-0.5">
                      {stats.totalElevationM.toLocaleString("fr-FR")} m
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[var(--muted)]">
                      Negative splits
                    </div>
                    <div className="text-xl font-semibold font-mono tabular mt-0.5">
                      {stats.negativeSplitPct}%
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* PR Wall */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold tracking-tight flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-[var(--muted)]" />
                    Records Personnels (RP)
                  </h2>
                  <p className="text-xs text-[var(--muted)]">
                    Meilleurs chronos officiels par distance · cliquez pour
                    inspecter
                  </p>
                </div>
                <span className="text-xs text-[var(--muted)] hidden sm:inline">
                  Recalculé automatiquement
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {prCategories.map((cat) => {
                  const meta = CATEGORY_META[cat];
                  const best = stats.currentPR[cat];
                  const first = stats.firstRace[cat];
                  const count = stats.byCategory[cat].length;

                  if (!best) {
                    return (
                      <div
                        key={cat}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col justify-between opacity-65"
                      >
                        <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                          <span>{meta.label}</span>
                          <span>0×</span>
                        </div>
                        <div className="text-xl font-semibold font-mono text-[var(--muted)] my-2">
                          —
                        </div>
                        <div className="text-xs text-[var(--muted)]">
                          Aucune course
                        </div>
                      </div>
                    );
                  }

                  const hasGain =
                    cat !== "TRAIL" && first && first.id !== best.id;
                  const gainLabel = hasGain
                    ? `${formatDelta(best.timeSec - first.timeSec)} depuis ${first.date.slice(0, 4)}`
                    : cat === "TRAIL"
                      ? `${best.distanceKm} km · ${best.elevationM}m D+`
                      : `${count} course${count > 1 ? "s" : ""}`;

                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedRace(best)}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] transition text-left p-4 flex flex-col justify-between cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className="text-xs font-semibold flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: meta.color }}
                          />
                          {meta.label}
                        </span>
                        <span className="text-xs text-[var(--muted)] tabular">
                          {count}×
                        </span>
                      </div>

                      <div className="my-2.5">
                        <div className="text-2xl font-bold font-mono tracking-tight tabular">
                          {formatTime(best.timeSec)}
                        </div>
                        <div className="text-xs text-[var(--muted)] tabular mt-0.5">
                          {formatPace(best.timeSec / best.distanceKm)}/km ·{" "}
                          {best.date.slice(0, 4)}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[var(--border)] w-full">
                        <div className="text-xs font-medium truncate">
                          {best.name}
                        </div>
                        <div
                          className="text-xs mt-0.5 tabular"
                          style={{
                            color: hasGain ? "var(--success)" : "var(--muted)",
                          }}
                        >
                          {gainLabel}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Progression Chart */}
            <ProgressionChart
              byCategory={stats.byCategory}
              activePRIds={stats.activePRIds}
              onSelectRace={setSelectedRace}
            />

            {/* Full Race History */}
            <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-[var(--border)] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold tracking-tight flex items-center gap-1.5">
                      <Activity className="w-4 h-4 text-[var(--muted)]" />
                      Historique des courses officielles
                    </h2>
                    <p className="text-xs text-[var(--muted)] mt-0.5">
                      {filteredRaces.length} course
                      {filteredRaces.length > 1 ? "s" : ""} affichée
                      {filteredRaces.length > 1 ? "s" : ""} sur {races.length}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMobileFiltersOpen((v) => !v)}
                      className="sm:hidden inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] cursor-pointer"
                    >
                      <Filter className="w-3.5 h-3.5" />
                      Filtres
                    </button>
                    {athlete.isDemo && (
                      <button
                        type="button"
                        disabled={resetting}
                        onClick={handleResetDemo}
                        className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Réinitialiser démo
                      </button>
                    )}
                  </div>
                </div>

                {/* Filters Bar */}
                <div
                  className={`${
                    mobileFiltersOpen ? "grid" : "hidden sm:grid"
                  } grid-cols-1 sm:grid-cols-12 gap-2.5`}
                >
                  <div className="sm:col-span-4 relative">
                    <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Rechercher une course, une ville..."
                      className="w-full text-xs pl-8 pr-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] focus:outline-none focus:border-[var(--text)]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="w-full text-xs px-2.5 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
                    >
                      <option value="all">Toutes distances</option>
                      <option value="5K">5 km</option>
                      <option value="10K">10 km</option>
                      <option value="HALF">Semi-marathon</option>
                      <option value="MARATHON">Marathon</option>
                      <option value="TRAIL">Trail / Autre</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <select
                      value={yearFilter}
                      onChange={(e) => setYearFilter(e.target.value)}
                      className="w-full text-xs px-2.5 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
                    >
                      <option value="all">Toutes années</option>
                      {years.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="w-full text-xs px-2.5 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]"
                    >
                      <option value="date-desc">Plus récentes</option>
                      <option value="date-asc">Plus anciennes</option>
                      <option value="pace-asc">Meilleure allure</option>
                      <option value="dist-desc">Plus longues</option>
                      <option value="rank-asc">Meilleur Top %</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2 flex items-center">
                    <label className="inline-flex items-center gap-2 text-xs text-[var(--muted)] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={prOnly}
                        onChange={(e) => setPrOnly(e.target.checked)}
                      />
                      RP uniquement
                    </label>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-[var(--border)]">
                {filteredRaces.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[var(--muted)]">
                    Aucune course ne correspond à vos filtres.
                  </div>
                ) : (
                  filteredRaces.map((r) => {
                    const meta = CATEGORY_META[r.category] || CATEGORY_META.TRAIL;
                    const pace = formatPace(r.timeSec / r.distanceKm);
                    const isCurrentPR = stats.activePRIds.has(r.id);
                    const wasPR = !isCurrentPR && stats.historicalPRIds.has(r.id);
                    const topPct =
                      r.rank && r.finishers
                        ? Math.max(1, Math.round((r.rank / r.finishers) * 100))
                        : null;

                    return (
                      <div
                        key={r.id}
                        onClick={() => setSelectedRace(r)}
                        className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--surface-subtle)] transition cursor-pointer"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-16 shrink-0 pt-0.5">
                            <div className="text-xs font-medium tabular">
                              {formatDateFr(r.date).slice(0, 6)}
                            </div>
                            <div className="text-xs text-[var(--muted)] tabular">
                              {r.date.slice(0, 4)}
                            </div>
                          </div>

                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-semibold px-2 py-0.5 rounded-md border border-[var(--border)] bg-[var(--bg)] inline-flex items-center gap-1">
                                <span
                                  className="w-1.5 h-1.5 rounded-full"
                                  style={{ backgroundColor: meta.color }}
                                />
                                {meta.short}
                              </span>
                              <span className="font-semibold text-sm truncate">
                                {r.name}
                              </span>
                              {isCurrentPR && (
                                <span
                                  className="text-xs font-semibold px-2 py-0.5 rounded-full"
                                  style={{
                                    backgroundColor:
                                      "color-mix(in srgb, var(--success) 16%, transparent)",
                                    color: "var(--success)",
                                  }}
                                >
                                  RP actuel
                                </span>
                              )}
                              {wasPR && (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[var(--muted)]">
                                  Ex-RP
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--muted)]">
                              <span>{r.city}</span>
                              {r.bib && (
                                <span className="tabular">
                                  Dossard #{r.bib}
                                </span>
                              )}
                              {r.elevationM > 0 && (
                                <span className="tabular">
                                  {r.elevationM} m D+
                                </span>
                              )}
                              {r.negativeSplitSec > 0 && (
                                <span style={{ color: "var(--success)" }}>
                                  Negative split
                                </span>
                              )}
                              <span>
                                {r.source === "STRAVA" ? "Strava" : "Manuel"}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-5 pl-[76px] sm:pl-0 shrink-0">
                          {topPct !== null && (
                            <div className="text-left sm:text-right">
                              <div className="text-xs font-medium tabular">
                                Top {topPct}%
                              </div>
                              <div className="text-xs text-[var(--muted)] tabular">
                                {r.rank?.toLocaleString("fr-FR")} /{" "}
                                {r.finishers?.toLocaleString("fr-FR")}
                              </div>
                            </div>
                          )}
                          <div className="text-right min-w-[96px]">
                            <div className="text-base font-bold font-mono tabular">
                              {formatTime(r.timeSec)}
                            </div>
                            <div className="text-xs text-[var(--muted)] tabular">
                              {pace}/km
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </>
        )}

        {tab === "compare" && (
          <CompareView
            races={races}
            isPro={athlete.plan === "PRO"}
            initialAId={compareAId}
            initialBId={compareBId}
            onOpenPricing={() => setShowPricingModal(true)}
          />
        )}

        {tab === "passport" && (
          <PassportMapView
            athleteName={athlete.displayName}
            races={races}
            isPro={athlete.plan === "PRO"}
            onSelectRace={setSelectedRace}
            onOpenPricing={() => setShowPricingModal(true)}
            onNotify={notify}
          />
        )}
      </main>

      {/* Footer with Strava Compliance Notice */}
      <footer className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4 pb-8 border-t border-[var(--border)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[var(--muted)]">
        <div>
          <strong className="text-[var(--text)]">Palmarès</strong> · Vos données
          Strava restent strictement privées (sans traitement IA, révocation et
          suppression en 1 clic).
        </div>
        <div
          className="inline-flex items-center px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--surface)] font-semibold tracking-wide shrink-0"
          style={{ color: "var(--strava)" }}
        >
          POWERED BY STRAVA
        </div>
      </footer>

      {/* Modals */}
      {selectedRace && (
        <RaceDetailModal
          race={selectedRace}
          isPR={stats.activePRIds.has(selectedRace.id)}
          onClose={() => setSelectedRace(null)}
          onUpdated={(updated) => {
            setRaces((prev) =>
              prev.map((r) => (r.id === updated.id ? updated : r))
            );
            notify("Modifications enregistrées.");
          }}
          onDeleted={(id) => {
            setRaces((prev) => prev.filter((r) => r.id !== id));
            notify("Course supprimée du palmarès.");
          }}
          onCompare={(race) => {
            setCompareBId(race.id);
            const peer =
              races.find(
                (r) => r.id !== race.id && r.category === race.category
              ) || races.find((r) => r.id !== race.id);
            setCompareAId(peer?.id ?? null);
            setTab("compare");
          }}
        />
      )}

      {showAddModal && (
        <AddRaceModal
          onClose={() => setShowAddModal(false)}
          onCreated={(created) => {
            setRaces((prev) => [created, ...prev]);
            notify(`« ${created.name} » ajoutée au palmarès !`);
          }}
          onNeedPro={() => setShowPricingModal(true)}
        />
      )}

      {showStravaModal && (
        <StravaModal
          athlete={athlete}
          onClose={() => setShowStravaModal(false)}
          onSynced={(nextRaces, msg) => {
            setRaces(nextRaces);
            notify(msg);
          }}
          onDisconnected={() => {
            handleReloadAll();
            notify("Compte Strava déconnecté et données Strava supprimées.");
          }}
        />
      )}

      {showPricingModal && (
        <PricingModal
          athlete={athlete}
          onClose={() => setShowPricingModal(false)}
          onPlanChanged={(updatedAthlete) => {
            setAthlete(updatedAthlete);
            notify(
              updatedAthlete.plan === "PRO"
                ? "Plan Palmarès Pro activé !"
                : "Basculé en plan Gratuit."
            );
          }}
        />
      )}

      {showProfileModal && (
        <ProfileModal
          athlete={athlete}
          onClose={() => setShowProfileModal(false)}
          onSaved={(updatedAthlete, updatedRaces, cleared) => {
            setAthlete(updatedAthlete);
            setRaces(updatedRaces);
            notify(
              cleared
                ? "Ton espace personnel vierge est prêt !"
                : "Profil mis à jour."
            );
          }}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
