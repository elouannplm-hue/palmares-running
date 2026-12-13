import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentAthlete, serializeAthlete } from "@/lib/session";

export async function POST(req: Request) {
  const athlete = await getCurrentAthlete();
  const body = (await req.json().catch(() => ({}))) as { plan?: "FREE" | "PRO" };
  const nextPlan =
    body.plan === "FREE" || body.plan === "PRO"
      ? body.plan
      : athlete.plan === "PRO"
        ? "FREE"
        : "PRO";

  const updated = await prisma.athlete.update({
    where: { id: athlete.id },
    data: { plan: nextPlan },
  });

  return NextResponse.json({ athlete: serializeAthlete(updated) });
}
