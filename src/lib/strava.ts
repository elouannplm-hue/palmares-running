import type { Athlete } from "@prisma/client";
import { prisma } from "./prisma";
import {
  classifyRaceCategory,
  computeNegativeSplitFromSplits,
  generateEstimatedSplits,
} from "./running";

const STRAVA_AUTH_BASE = "https://www.strava.com/oauth";
const STRAVA_API_BASE = "https://www.strava.com/api/v3";

export interface StravaTokenResponse {
  token_type: string;
  expires_at: number;
  expires_in: number;
  refresh_token: string;
  access_token: string;
  athlete?: {
    id: number;
    firstname?: string;
    lastname?: string;
    city?: string;
    country?: string;
    profile?: string;
  };
}

interface StravaSummaryActivity {
  id: number;
  name: string;
  distance: number; // meters
  moving_time: number; // seconds
  elapsed_time: number; // seconds
  total_elevation_gain: number;
  type: string;
  sport_type?: string;
  workout_type?: number | null; // 1 === Race for Run
  start_date_local: string;
  average_heartrate?: number;
  max_heartrate?: number;
  location_city?: string | null;
  location_country?: string | null;
}

interface StravaDetailedActivity extends StravaSummaryActivity {
  gear?: { name?: string };
  splits_metric?: Array<{
    distance: number;
    elapsed_time: number;
    moving_time: number;
    split: number;
  }>;
}

export function getAppBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured) return configured.replace(/\/$/, "");
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelProd) return `https://${vercelProd.replace(/\/$/, "")}`;
  const vercelUrl = process.env.VERCEL_URL;
  if (vercelUrl) return `https://${vercelUrl.replace(/\/$/, "")}`;
  return "http://localhost:3000";
}

export function buildStravaAuthorizeUrl(state: string): string {
  const clientId = process.env.STRAVA_CLIENT_ID;
  if (!clientId) {
    throw new Error("STRAVA_CLIENT_ID n'est pas configuré.");
  }
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: `${getAppBaseUrl()}/api/strava/callback`,
    approval_prompt: "auto",
    scope: "read,activity:read_all",
    state,
  });
  return `${STRAVA_AUTH_BASE}/authorize?${params.toString()}`;
}

export async function exchangeStravaCode(
  code: string
): Promise<StravaTokenResponse> {
  const res = await fetch(`${STRAVA_AUTH_BASE}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      code,
      grant_type: "authorization_code",
    }),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Échec échange OAuth Strava (${res.status}): ${txt}`);
  }
  return (await res.json()) as StravaTokenResponse;
}

export async function getValidStravaAccessToken(
  athlete: Athlete
): Promise<string> {
  if (!athlete.stravaAccessToken || !athlete.stravaRefreshToken) {
    throw new Error("Compte Strava non connecté.");
  }

  const nowPlusBuffer = new Date(Date.now() + 5 * 60 * 1000);
  if (
    athlete.stravaTokenExpiresAt &&
    athlete.stravaTokenExpiresAt > nowPlusBuffer
  ) {
    return athlete.stravaAccessToken;
  }

  // Refresh expired 6-hour token
  const res = await fetch(`${STRAVA_AUTH_BASE}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      refresh_token: athlete.stravaRefreshToken,
      grant_type: "refresh_token",
    }),
  });

  if (!res.ok) {
    throw new Error(`Impossible de rafraîchir le token Strava (${res.status}).`);
  }

  const data = (await res.json()) as StravaTokenResponse;
  await prisma.athlete.update({
    where: { id: athlete.id },
    data: {
      stravaAccessToken: data.access_token,
      stravaRefreshToken: data.refresh_token,
      stravaTokenExpiresAt: new Date(data.expires_at * 1000),
    },
  });

  return data.access_token;
}

function isRunningOfficialRace(act: StravaSummaryActivity): boolean {
  const sport = act.sport_type || act.type;
  const isRun = sport === "Run" || sport === "TrailRun";
  // On Strava, workout_type === 1 corresponds to "Race" (Compétition) for runs
  return isRun && act.workout_type === 1;
}

async function fetchActivityDetail(
  accessToken: string,
  activityId: number
): Promise<StravaDetailedActivity | null> {
  const res = await fetch(`${STRAVA_API_BASE}/activities/${activityId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return null;
  return (await res.json()) as StravaDetailedActivity;
}

function extractSplits(detail: StravaDetailedActivity | null, distKm: number, timeSec: number): number[] {
  const metric = detail?.splits_metric;
  if (metric && metric.length >= 2) {
    // Keep full km splits (distance >= 800m) to avoid tiny final tail distortion
    const fullKm = metric
      .filter((s) => s.distance >= 800)
      .map((s) => Math.round((s.elapsed_time / s.distance) * 1000));
    if (fullKm.length >= 2) {
      // Downsample to 10 segments for long distances
      if (fullKm.length <= 10) return fullKm;
      const bucketed: number[] = [];
      for (let i = 0; i < 10; i++) {
        const start = Math.floor((i * fullKm.length) / 10);
        const end = Math.max(start + 1, Math.floor(((i + 1) * fullKm.length) / 10));
        const slice = fullKm.slice(start, end);
        const avg = Math.round(slice.reduce((a, b) => a + b, 0) / slice.length);
        bucketed.push(avg);
      }
      return bucketed;
    }
  }
  return generateEstimatedSplits(distKm, timeSec, 0);
}

export async function upsertStravaRaceActivity(
  athleteId: string,
  accessToken: string,
  summary: StravaSummaryActivity
): Promise<boolean> {
  if (!isRunningOfficialRace(summary)) return false;

  const detail = await fetchActivityDetail(accessToken, summary.id);
  const distKm = Number((summary.distance / 1000).toFixed(3));
  const timeSec = Math.max(60, Math.round(summary.elapsed_time || summary.moving_time));
  const elevationM = Math.round(summary.total_elevation_gain || 0);
  const category = classifyRaceCategory(
    distKm,
    elevationM,
    summary.sport_type || summary.type
  );
  const splits = extractSplits(detail, distKm, timeSec);
  const negativeSplitSec = computeNegativeSplitFromSplits(splits);

  const stravaActivityId = String(summary.id);
  await prisma.race.upsert({
    where: { stravaActivityId },
    create: {
      athleteId,
      name: summary.name || "Course officielle",
      city: summary.location_city || "Ville non précisée",
      country: summary.location_country || "FR",
      date: new Date(summary.start_date_local),
      category,
      distanceKm: distKm,
      timeSec,
      elevationM,
      avgHr: summary.average_heartrate ? Math.round(summary.average_heartrate) : null,
      maxHr: summary.max_heartrate ? Math.round(summary.max_heartrate) : null,
      shoes: detail?.gear?.name || null,
      negativeSplitSec,
      splitsJson: JSON.stringify(splits),
      source: "STRAVA",
      stravaActivityId,
      stravaCachedAt: new Date(),
    },
    update: {
      name: summary.name || "Course officielle",
      distanceKm: distKm,
      timeSec,
      elevationM,
      avgHr: summary.average_heartrate ? Math.round(summary.average_heartrate) : null,
      maxHr: summary.max_heartrate ? Math.round(summary.max_heartrate) : null,
      shoes: detail?.gear?.name || undefined,
      negativeSplitSec,
      splitsJson: JSON.stringify(splits),
      stravaCachedAt: new Date(),
    },
  });

  return true;
}

export async function syncAthleteStravaRaces(athlete: Athlete): Promise<{
  scanned: number;
  imported: number;
}> {
  const accessToken = await getValidStravaAccessToken(athlete);
  let page = 1;
  const maxPages = 5; // Up to 500 recent activities per sync to respect Strava rate limits
  let scanned = 0;
  let imported = 0;

  while (page <= maxPages) {
    const res = await fetch(
      `${STRAVA_API_BASE}/athlete/activities?per_page=100&page=${page}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    if (!res.ok) {
      throw new Error(`Erreur API Strava (${res.status}) lors de la synchronisation.`);
    }
    const items = (await res.json()) as StravaSummaryActivity[];
    if (items.length === 0) break;

    scanned += items.length;
    for (const act of items) {
      if (isRunningOfficialRace(act)) {
        const ok = await upsertStravaRaceActivity(athlete.id, accessToken, act);
        if (ok) imported++;
      }
    }
    if (items.length < 100) break;
    page++;
  }

  await prisma.athlete.update({
    where: { id: athlete.id },
    data: { stravaLastSyncAt: new Date() },
  });

  return { scanned, imported };
}

/**
 * Conformité Strava API Policy §7.4 : révocation du token + suppression immédiate
 * de toutes les données issues de Strava.
 */
export async function disconnectAndPurgeStrava(athlete: Athlete): Promise<void> {
  if (athlete.stravaAccessToken) {
    try {
      await fetch(`${STRAVA_AUTH_BASE}/deauthorize`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${athlete.stravaAccessToken}`,
        },
      });
    } catch {
      // Ignore network errors during remote revoke; still purge local records
    }
  }

  await prisma.race.deleteMany({
    where: { athleteId: athlete.id, source: "STRAVA" },
  });

  await prisma.athlete.update({
    where: { id: athlete.id },
    data: {
      stravaAthleteId: null,
      stravaAccessToken: null,
      stravaRefreshToken: null,
      stravaTokenExpiresAt: null,
      stravaLastSyncAt: null,
    },
  });
}
