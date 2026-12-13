import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  resetDemoAthleteData,
  serializeAthlete,
  serializeRace,
} from "@/lib/session";

export async function POST() {
  const demo = await resetDemoAthleteData();
  const races = await prisma.race.findMany({
    where: { athleteId: demo.id },
    orderBy: { date: "desc" },
  });
  return NextResponse.json({
    athlete: serializeAthlete(demo),
    races: races.map(serializeRace),
  });
}
