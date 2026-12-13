import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { Athlete, Race } from "@prisma/client";
import { prisma } from "./prisma";
import { DEMO_ATHLETE_EMAIL, DEMO_RACES_SEED } from "./demo-data";
import {
  generateEstimatedSplits,
  type AthleteDTO,
  type RaceCategory,
  type RaceDTO,
} from "./running";

const SESSION_COOKIE = "palmares_session";

function getSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    "palmares-dev-fallback-secret-replace-in-production"
  );
}

function signValue(payload: string): string {
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

function verifyValue(token: string): string | null {
  const idx = token.lastIndexOf(".");
  if (idx <= 0) return null;
  const payload = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  return payload;
}

export async function setAthleteSession(athleteId: string): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, signValue(athleteId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}

export async function clearAthleteSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function ensureDemoAthlete(): Promise<Athlete> {
  let demo = await prisma.athlete.findUnique({
    where: { email: DEMO_ATHLETE_EMAIL },
  });

  if (!demo) {
    demo = await prisma.athlete.create({
      data: {
        displayName: "Camille Laurent",
        city: "Lyon, France",
        email: DEMO_ATHLETE_EMAIL,
        isDemo: true,
        plan: "PRO",
        stravaLastSyncAt: new Date(),
        races: {
          create: DEMO_RACES_SEED.map((r) => ({
            name: r.name,
            city: r.city,
            country: r.country,
            date: new Date(`${r.date}T09:00:00Z`),
            category: r.category,
            distanceKm: r.distanceKm,
            timeSec: r.timeSec,
            elevationM: r.elevationM,
            avgHr: r.avgHr,
            maxHr: r.maxHr,
            rank: r.rank,
            finishers: r.finishers,
            bib: r.bib,
            weather: r.weather,
            shoes: r.shoes,
            notes: r.notes,
            negativeSplitSec: r.negativeSplitSec,
            splitsJson: JSON.stringify(r.splits),
            source: r.source,
            stravaActivityId: r.stravaActivityId,
            stravaCachedAt: r.source === "STRAVA" ? new Date() : null,
          })),
        },
      },
    });
  }

  return demo;
}

export async function resetDemoAthleteData(): Promise<Athlete> {
  const existing = await prisma.athlete.findUnique({
    where: { email: DEMO_ATHLETE_EMAIL },
  });
  if (existing) {
    await prisma.race.deleteMany({ where: { athleteId: existing.id } });
    await prisma.athlete.delete({ where: { id: existing.id } });
  }
  return ensureDemoAthlete();
}

export async function getCurrentAthlete(): Promise<Athlete> {
  const jar = await cookies();
  const raw = jar.get(SESSION_COOKIE)?.value;
  if (raw) {
    const athleteId = verifyValue(raw);
    if (athleteId) {
      const found = await prisma.athlete.findUnique({
        where: { id: athleteId },
      });
      if (found) return found;
    }
  }
  return ensureDemoAthlete();
}

export function isStravaConfigured(): boolean {
  return Boolean(
    process.env.STRAVA_CLIENT_ID && process.env.STRAVA_CLIENT_SECRET
  );
}

export function isStripeConfigured(): boolean {
  return Boolean(
    process.env.STRIPE_SECRET_KEY &&
      (process.env.STRIPE_PRO_MONTHLY_PRICE_ID ||
        process.env.STRIPE_PRO_YEARLY_PRICE_ID)
  );
}

export function serializeAthlete(athlete: Athlete): AthleteDTO {
  return {
    id: athlete.id,
    displayName: athlete.displayName,
    city: athlete.city,
    isDemo: athlete.isDemo,
    plan: athlete.plan === "PRO" ? "PRO" : "FREE",
    stravaConnected: Boolean(athlete.stravaAthleteId || athlete.isDemo),
    stravaAthleteId: athlete.stravaAthleteId,
    stravaLastSyncAt: athlete.stravaLastSyncAt
      ? athlete.stravaLastSyncAt.toISOString()
      : null,
    integrations: {
      stravaConfigured: isStravaConfigured(),
      stripeConfigured: isStripeConfigured(),
    },
  };
}

export function serializeRace(race: Race): RaceDTO {
  let splits: number[] = [];
  if (race.splitsJson) {
    try {
      const parsed = JSON.parse(race.splitsJson);
      if (Array.isArray(parsed)) splits = parsed.map(Number).filter(Number.isFinite);
    } catch {
      splits = [];
    }
  }
  if (splits.length === 0) {
    splits = generateEstimatedSplits(
      race.distanceKm,
      race.timeSec,
      race.negativeSplitSec / 8
    );
  }

  return {
    id: race.id,
    name: race.name,
    city: race.city,
    country: race.country,
    date: race.date.toISOString().slice(0, 10),
    category: (race.category as RaceCategory) || "TRAIL",
    distanceKm: race.distanceKm,
    timeSec: race.timeSec,
    elevationM: race.elevationM,
    avgHr: race.avgHr,
    maxHr: race.maxHr,
    rank: race.rank,
    finishers: race.finishers,
    bib: race.bib,
    weather: race.weather,
    shoes: race.shoes,
    notes: race.notes,
    negativeSplitSec: race.negativeSplitSec,
    splits,
    source: race.source === "STRAVA" ? "STRAVA" : "MANUAL",
    stravaActivityId: race.stravaActivityId,
  };
}
