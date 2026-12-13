import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentAthlete, serializeRace } from "@/lib/session";
import {
  FREE_RACE_LIMIT,
  generateEstimatedSplits,
  parseTimeInput,
} from "@/lib/running";

const createRaceSchema = z.object({
  name: z.string().trim().min(2, "Nom trop court").max(120),
  city: z.string().trim().min(2, "Ville requise").max(80),
  country: z.string().trim().max(4).optional().default("FR"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format de date YYYY-MM-DD requis"),
  category: z.enum(["5K", "10K", "HALF", "MARATHON", "TRAIL"]),
  distanceKm: z.number().min(1).max(350),
  timeStr: z.string().optional(),
  timeSec: z.number().int().min(300).max(200000).optional(),
  elevationM: z.number().int().min(0).max(20000).optional().default(0),
  avgHr: z.number().int().min(70).max(230).nullable().optional(),
  maxHr: z.number().int().min(80).max(240).nullable().optional(),
  rank: z.number().int().min(1).nullable().optional(),
  finishers: z.number().int().min(1).nullable().optional(),
  bib: z.string().trim().max(32).nullable().optional(),
  weather: z.string().trim().max(80).nullable().optional(),
  shoes: z.string().trim().max(80).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export async function GET() {
  const athlete = await getCurrentAthlete();
  const races = await prisma.race.findMany({
    where: { athleteId: athlete.id },
    orderBy: { date: "desc" },
  });
  return NextResponse.json({ races: races.map(serializeRace) });
}

export async function POST(req: Request) {
  try {
    const athlete = await getCurrentAthlete();
    const existingCount = await prisma.race.count({
      where: { athleteId: athlete.id },
    });

    if (athlete.plan !== "PRO" && existingCount >= FREE_RACE_LIMIT) {
      return NextResponse.json(
        {
          error: `Le plan Gratuit est limité à ${FREE_RACE_LIMIT} courses. Passez à Palmarès Pro pour enregistrer toute votre carrière en illimité.`,
          code: "PLAN_LIMIT_REACHED",
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = createRaceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const computedTimeSec =
      d.timeSec ?? (d.timeStr ? parseTimeInput(d.timeStr) : null);

    if (!computedTimeSec || computedTimeSec < 300) {
      return NextResponse.json(
        { error: "Chrono invalide. Utilisez MM:SS (ex. 37:15) ou HH:MM:SS (ex. 1:24:30)." },
        { status: 400 }
      );
    }

    const splits = generateEstimatedSplits(d.distanceKm, computedTimeSec, 6);

    const created = await prisma.race.create({
      data: {
        athleteId: athlete.id,
        name: d.name,
        city: d.city,
        country: d.country || "FR",
        date: new Date(`${d.date}T09:00:00Z`),
        category: d.category,
        distanceKm: d.distanceKm,
        timeSec: computedTimeSec,
        elevationM: d.elevationM ?? 0,
        avgHr: d.avgHr ?? null,
        maxHr: d.maxHr ?? null,
        rank: d.rank ?? null,
        finishers: d.finishers ?? null,
        bib: d.bib || null,
        weather: d.weather || null,
        shoes: d.shoes || null,
        notes: d.notes || null,
        negativeSplitSec: 8,
        splitsJson: JSON.stringify(splits),
        source: "MANUAL",
      },
    });

    return NextResponse.json({ race: serializeRace(created) }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/races]", err);
    return NextResponse.json(
      { error: "Erreur lors de l'enregistrement de la course." },
      { status: 500 }
    );
  }
}
