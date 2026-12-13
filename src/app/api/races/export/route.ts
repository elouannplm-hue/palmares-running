import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentAthlete } from "@/lib/session";
import { formatPace, formatTime } from "@/lib/running";

function csvCell(val: string | number | null | undefined): string {
  const s = String(val ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

export async function GET() {
  const athlete = await getCurrentAthlete();
  if (athlete.plan !== "PRO") {
    return NextResponse.json(
      { error: "L'export CSV complet est réservé aux membres Palmarès Pro." },
      { status: 403 }
    );
  }

  const races = await prisma.race.findMany({
    where: { athleteId: athlete.id },
    orderBy: { date: "desc" },
  });

  const headers = [
    "Date",
    "Course",
    "Ville",
    "Catégorie",
    "Distance (km)",
    "Chrono",
    "Allure (/km)",
    "D+ (m)",
    "FC moy",
    "Classement",
    "Finishers",
    "Dossard",
    "Chaussures",
    "Source",
    "Notes",
  ];

  const rows = races.map((r) => [
    r.date.toISOString().slice(0, 10),
    r.name,
    r.city,
    r.category,
    r.distanceKm.toFixed(2),
    formatTime(r.timeSec),
    formatPace(r.timeSec / r.distanceKm),
    r.elevationM,
    r.avgHr ?? "",
    r.rank ?? "",
    r.finishers ?? "",
    r.bib ?? "",
    r.shoes ?? "",
    r.source,
    r.notes ?? "",
  ]);

  // UTF-8 BOM for clean accent display in French Excel
  const csv =
    "\uFEFF" +
    [headers.map(csvCell).join(";"), ...rows.map((row) => row.map(csvCell).join(";"))].join(
      "\n"
    );

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="palmares-running-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
