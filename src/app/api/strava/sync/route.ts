import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentAthlete, serializeRace } from "@/lib/session";
import { syncAthleteStravaRaces } from "@/lib/strava";

export async function POST() {
  try {
    const athlete = await getCurrentAthlete();

    // Real Strava sync when connected with a real Strava account
    if (athlete.stravaAthleteId && athlete.stravaAccessToken) {
      const result = await syncAthleteStravaRaces(athlete);
      const races = await prisma.race.findMany({
        where: { athleteId: athlete.id },
        orderBy: { date: "desc" },
      });
      return NextResponse.json({
        mode: "live",
        scanned: result.scanned,
        imported: result.imported,
        races: races.map(serializeRace),
      });
    }

    // Demo mode simulation: imports a realistic official race tagged workout_type=1
    const demoStravaId = "demo-13109482711";
    const existing = await prisma.race.findUnique({
      where: { stravaActivityId: demoStravaId },
    });

    let imported = 0;
    if (!existing) {
      await prisma.race.create({
        data: {
          athleteId: athlete.id,
          name: "10 km de Boulogne-Billancourt",
          city: "Boulogne",
          country: "FR",
          date: new Date("2026-11-15T09:00:00Z"),
          category: "10K",
          distanceKm: 10.0,
          timeSec: 37 * 60 + 22,
          elevationM: 28,
          avgHr: 180,
          maxHr: 193,
          rank: 294,
          finishers: 9600,
          bib: "A-1042",
          weather: "8°C · Sec et rapide",
          shoes: "Adidas Adios Pro 4",
          notes:
            "Importé automatiquement via Strava (workout_type = Compétition). Nouveau RP 10 km !",
          negativeSplitSec: 22,
          splitsJson: JSON.stringify([227, 226, 226, 225, 224, 224, 223, 223, 222, 222]),
          source: "STRAVA",
          stravaActivityId: demoStravaId,
          stravaCachedAt: new Date(),
        },
      });
      imported = 1;
    }

    await prisma.athlete.update({
      where: { id: athlete.id },
      data: { stravaLastSyncAt: new Date() },
    });

    const races = await prisma.race.findMany({
      where: { athleteId: athlete.id },
      orderBy: { date: "desc" },
    });

    return NextResponse.json({
      mode: "demo",
      scanned: 42,
      imported,
      races: races.map(serializeRace),
    });
  } catch (err) {
    console.error("[POST /api/strava/sync]", err);
    return NextResponse.json(
      { error: "Échec de la synchronisation Strava." },
      { status: 500 }
    );
  }
}
