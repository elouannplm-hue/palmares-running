export type RaceCategory = "5K" | "10K" | "HALF" | "MARATHON" | "TRAIL";

export interface RaceDTO {
  id: string;
  name: string;
  city: string;
  country: string;
  date: string; // YYYY-MM-DD
  category: RaceCategory;
  distanceKm: number;
  timeSec: number;
  elevationM: number;
  avgHr: number | null;
  maxHr: number | null;
  rank: number | null;
  finishers: number | null;
  bib: string | null;
  weather: string | null;
  shoes: string | null;
  notes: string | null;
  negativeSplitSec: number;
  splits: number[];
  source: "STRAVA" | "MANUAL";
  stravaActivityId: string | null;
}

export interface AthleteDTO {
  id: string;
  displayName: string;
  city: string | null;
  isDemo: boolean;
  plan: "FREE" | "PRO";
  stravaConnected: boolean;
  stravaAthleteId: string | null;
  stravaLastSyncAt: string | null;
  integrations: {
    stravaConfigured: boolean;
    stripeConfigured: boolean;
  };
}

export const CATEGORY_META: Record<
  RaceCategory,
  { label: string; short: string; defaultKm: number; color: string }
> = {
  "5K": { label: "5 km", short: "5K", defaultKm: 5, color: "#0ea5e9" },
  "10K": { label: "10 km", short: "10K", defaultKm: 10, color: "#f97316" },
  HALF: { label: "Semi-marathon", short: "Semi", defaultKm: 21.1, color: "#10b981" },
  MARATHON: { label: "Marathon", short: "Marathon", defaultKm: 42.195, color: "#ef4444" },
  TRAIL: { label: "Trail / Autre", short: "Trail", defaultKm: 25, color: "#eab308" },
};

export const FREE_RACE_LIMIT = 10;

export function classifyRaceCategory(
  distanceKm: number,
  elevationM: number,
  sportType?: string
): RaceCategory {
  if (sportType === "TrailRun") return "TRAIL";
  const elevPerKm = distanceKm > 0 ? elevationM / distanceKm : 0;
  if (elevPerKm >= 22) return "TRAIL";
  if (distanceKm >= 4.6 && distanceKm <= 5.4) return "5K";
  if (distanceKm >= 9.5 && distanceKm <= 10.6) return "10K";
  if (distanceKm >= 20.4 && distanceKm <= 21.8) return "HALF";
  if (distanceKm >= 41.2 && distanceKm <= 43.4) return "MARATHON";
  return "TRAIL";
}

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(r)}` : `${m}:${pad(r)}`;
}

export function formatPace(secPerKm: number): string {
  if (!Number.isFinite(secPerKm) || secPerKm <= 0) return "—";
  const s = Math.round(secPerKm);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}'${String(r).padStart(2, "0")}"`;
}

export function formatDelta(sec: number): string {
  const abs = Math.abs(Math.round(sec));
  const sign = sec < 0 ? "-" : "+";
  const m = Math.floor(abs / 60);
  const s = abs % 60;
  if (m === 0) return `${sign}${s}s`;
  return `${sign}${m}m ${String(s).padStart(2, "0")}s`;
}

export function formatDateFr(iso: string): string {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function parseTimeInput(str: string): number | null {
  const parts = str
    .trim()
    .split(":")
    .map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
  if (parts.length === 2) return Math.round(parts[0] * 60 + parts[1]);
  if (parts.length === 3)
    return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]);
  return null;
}

export function generateEstimatedSplits(
  distanceKm: number,
  totalSec: number,
  negativeBiasSec = 0
): number[] {
  const count = distanceKm <= 10.5 ? Math.max(5, Math.round(distanceKm)) : 10;
  const avgPace = totalSec / Math.max(0.5, distanceKm);
  const splits: number[] = [];
  let sum = 0;

  for (let i = 0; i < count; i++) {
    const progress = count > 1 ? i / (count - 1) : 0;
    const wave = Math.sin(progress * Math.PI * 2.2) * 3.2;
    const slope = (progress - 0.5) * -negativeBiasSec;
    const kick = i === count - 1 ? -4 : 0;
    const pace = Math.max(150, Math.round(avgPace + wave + slope + kick));
    splits.push(pace);
    sum += pace;
  }

  const diff = Math.round(avgPace - sum / count);
  return splits.map((p) => Math.max(140, p + diff));
}

export function computeNegativeSplitFromSplits(splits: number[]): number {
  if (splits.length < 2) return 0;
  const mid = Math.floor(splits.length / 2);
  const firstHalf = splits.slice(0, mid);
  const secondHalf = splits.slice(splits.length - mid);
  const sumFirst = firstHalf.reduce((a, b) => a + b, 0);
  const sumSecond = secondHalf.reduce((a, b) => a + b, 0);
  // Positive number means negative split (2nd half faster than 1st half)
  return Math.round(sumFirst - sumSecond);
}

export function computeRegularityScore(splits: number[]): number {
  if (splits.length < 2) return 95;
  const mean = splits.reduce((a, b) => a + b, 0) / splits.length;
  const variance =
    splits.reduce((acc, s) => acc + Math.pow(s - mean, 2), 0) / splits.length;
  const stdDev = Math.sqrt(variance);
  return Math.max(55, Math.min(99, Math.round(100 - (stdDev / mean) * 260)));
}

export function normalizeSplitsToTen(splits: number[], fallbackPace: number): number[] {
  if (!splits || splits.length === 0) return Array(10).fill(Math.round(fallbackPace));
  if (splits.length === 10) return splits;
  const out: number[] = [];
  for (let i = 0; i < 10; i++) {
    const pos = (i / 9) * (splits.length - 1);
    const lo = Math.floor(pos);
    const hi = Math.ceil(pos);
    const t = pos - lo;
    out.push(Math.round(splits[lo] * (1 - t) + splits[hi] * t));
  }
  return out;
}

export function computeCareerStats(races: RaceDTO[]) {
  const byCategory: Record<RaceCategory, RaceDTO[]> = {
    "5K": [],
    "10K": [],
    HALF: [],
    MARATHON: [],
    TRAIL: [],
  };

  const sortedAsc = [...races].sort((a, b) => a.date.localeCompare(b.date));
  const currentPR: Partial<Record<RaceCategory, RaceDTO>> = {};
  const firstRace: Partial<Record<RaceCategory, RaceDTO>> = {};
  const historicalPRIds = new Set<string>();
  const activePRIds = new Set<string>();

  for (const r of sortedAsc) {
    byCategory[r.category].push(r);
    const metric = r.category === "TRAIL" ? r.timeSec / r.distanceKm : r.timeSec;
    if (!firstRace[r.category]) firstRace[r.category] = r;

    const prev = currentPR[r.category];
    const prevMetric = prev
      ? prev.category === "TRAIL"
        ? prev.timeSec / prev.distanceKm
        : prev.timeSec
      : Infinity;

    if (metric < prevMetric) {
      currentPR[r.category] = r;
      historicalPRIds.add(r.id);
    }
  }

  Object.values(currentPR).forEach((r) => {
    if (r) activePRIds.add(r.id);
  });

  const totalRaces = races.length;
  const totalKm = races.reduce((acc, r) => acc + r.distanceKm, 0);
  const totalElevationM = races.reduce((acc, r) => acc + r.elevationM, 0);
  const negativeSplitCount = races.filter((r) => r.negativeSplitSec > 0).length;
  const negativeSplitPct = totalRaces
    ? Math.round((negativeSplitCount / totalRaces) * 100)
    : 0;

  const years = races.map((r) => Number(r.date.slice(0, 4))).sort((a, b) => a - b);
  const firstYear = years[0] ?? null;
  const lastYear = years[years.length - 1] ?? null;

  return {
    byCategory,
    currentPR,
    firstRace,
    historicalPRIds,
    activePRIds,
    totalRaces,
    totalKm,
    totalElevationM,
    negativeSplitPct,
    firstYear,
    lastYear,
  };
}
