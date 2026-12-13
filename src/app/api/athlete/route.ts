import { connection, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  getCurrentAthlete,
  serializeAthlete,
  serializeRace,
} from "@/lib/session";

const patchAthleteSchema = z.object({
  displayName: z.string().trim().min(2, "Nom trop court").max(80).optional(),
  city: z.string().trim().max(80).nullable().optional(),
  clearDemo: z.boolean().optional(),
});

export async function GET() {
  await connection();

  try {
    const athlete = await getCurrentAthlete();
    const races = await prisma.race.findMany({
      where: { athleteId: athlete.id },
      orderBy: { date: "desc" },
    });

    return NextResponse.json({
      athlete: serializeAthlete(athlete),
      races: races.map(serializeRace),
    });
  } catch (err) {
    console.error("[GET /api/athlete]", err);
    return NextResponse.json(
      { error: "Impossible de charger le profil athlète." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  await connection();

  try {
    const athlete = await getCurrentAthlete();
    const body = await req.json();
    const parsed = patchAthleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides." },
        { status: 400 }
      );
    }

    const { displayName, city, clearDemo } = parsed.data;

    if (clearDemo) {
      await prisma.race.deleteMany({
        where: { athleteId: athlete.id },
      });
    }

    const updated = await prisma.athlete.update({
      where: { id: athlete.id },
      data: {
        ...(displayName !== undefined ? { displayName } : {}),
        ...(city !== undefined ? { city: city || null } : {}),
        ...(clearDemo ? { isDemo: false } : {}),
      },
    });

    const races = await prisma.race.findMany({
      where: { athleteId: updated.id },
      orderBy: { date: "desc" },
    });

    return NextResponse.json({
      athlete: serializeAthlete(updated),
      races: races.map(serializeRace),
    });
  } catch (err) {
    console.error("[PATCH /api/athlete]", err);
    return NextResponse.json(
      { error: "Impossible de mettre à jour votre profil." },
      { status: 500 }
    );
  }
}
