import { NextResponse } from "next/server";
import { clearAthleteSession, getCurrentAthlete } from "@/lib/session";
import { disconnectAndPurgeStrava } from "@/lib/strava";

export async function POST() {
  try {
    const athlete = await getCurrentAthlete();
    if (!athlete.isDemo) {
      await disconnectAndPurgeStrava(athlete);
      await clearAthleteSession();
    }
    return NextResponse.json({ disconnected: true });
  } catch (err) {
    console.error("[POST /api/strava/disconnect]", err);
    return NextResponse.json(
      { error: "Erreur lors de la déconnexion Strava." },
      { status: 500 }
    );
  }
}
