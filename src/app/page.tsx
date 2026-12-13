import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import {
  getCurrentAthlete,
  serializeAthlete,
  serializeRace,
} from "@/lib/session";
import { PalmaresApp } from "@/components/PalmaresApp";

async function PalmaresDataLoader() {
  const athlete = await getCurrentAthlete();
  const races = await prisma.race.findMany({
    where: { athleteId: athlete.id },
    orderBy: { date: "desc" },
  });

  return (
    <PalmaresApp
      initialAthlete={serializeAthlete(athlete)}
      initialRaces={races.map(serializeRace)}
    />
  );
}

function PalmaresSkeleton() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex items-center justify-center p-6">
      <div className="text-xs text-[var(--muted)]">
        Chargement du palmarès...
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<PalmaresSkeleton />}>
      <PalmaresDataLoader />
    </Suspense>
  );
}
