import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentAthlete, serializeRace } from "@/lib/session";

const patchRaceSchema = z.object({
  notes: z.string().trim().max(1000).nullable().optional(),
  bib: z.string().trim().max(32).nullable().optional(),
  rank: z.number().int().min(1).nullable().optional(),
  finishers: z.number().int().min(1).nullable().optional(),
  weather: z.string().trim().max(80).nullable().optional(),
  shoes: z.string().trim().max(80).nullable().optional(),
  city: z.string().trim().min(2).max(80).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const athlete = await getCurrentAthlete();

    const existing = await prisma.race.findFirst({
      where: { id, athleteId: athlete.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Course introuvable." }, { status: 404 });
    }

    const body = await req.json();
    const parsed = patchRaceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides." },
        { status: 400 }
      );
    }

    const updated = await prisma.race.update({
      where: { id: existing.id },
      data: parsed.data,
    });

    return NextResponse.json({ race: serializeRace(updated) });
  } catch (err) {
    console.error("[PATCH /api/races/[id]]", err);
    return NextResponse.json(
      { error: "Impossible de mettre à jour cette course." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const athlete = await getCurrentAthlete();

    const existing = await prisma.race.findFirst({
      where: { id, athleteId: athlete.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Course introuvable." }, { status: 404 });
    }

    await prisma.race.delete({ where: { id: existing.id } });
    return NextResponse.json({ deleted: true, id: existing.id });
  } catch (err) {
    console.error("[DELETE /api/races/[id]]", err);
    return NextResponse.json(
      { error: "Impossible de supprimer cette course." },
      { status: 500 }
    );
  }
}
