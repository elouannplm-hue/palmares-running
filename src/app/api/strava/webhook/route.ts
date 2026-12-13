import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  disconnectAndPurgeStrava,
  getValidStravaAccessToken,
  upsertStravaRaceActivity,
} from "@/lib/strava";

/**
 * GET /api/strava/webhook — Vérification initiale de l'abonnement Webhook Strava
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  const expected =
    process.env.STRAVA_WEBHOOK_VERIFY_TOKEN || "palmares-strava-verify-token";

  if (mode === "subscribe" && token === expected && challenge) {
    return NextResponse.json({ "hub.challenge": challenge });
  }

  return NextResponse.json({ error: "Invalid verify token" }, { status: 403 });
}

/**
 * POST /api/strava/webhook — Réception temps réel des événements Strava :
 * - Nouvelle/mise à jour activité Compétition (workout_type=1)
 * - Suppression d'activité
 * - Révocation d'accès par l'athlète (purge immédiate conformément à §7.4)
 */
export async function POST(req: Request) {
  try {
    const event = (await req.json()) as {
      object_type?: string;
      object_id?: number;
      aspect_type?: string;
      owner_id?: number;
      updates?: Record<string, string>;
    };

    const ownerId = event.owner_id ? String(event.owner_id) : null;
    if (!ownerId) return NextResponse.json({ received: true });

    const athlete = await prisma.athlete.findUnique({
      where: { stravaAthleteId: ownerId },
    });
    if (!athlete) return NextResponse.json({ received: true });

    // Athlete revoked app authorization on Strava
    if (
      event.object_type === "athlete" &&
      event.updates?.authorized === "false"
    ) {
      await disconnectAndPurgeStrava(athlete);
      return NextResponse.json({ received: true, purged: true });
    }

    // Activity deleted on Strava
    if (
      event.object_type === "activity" &&
      event.aspect_type === "delete" &&
      event.object_id
    ) {
      await prisma.race.deleteMany({
        where: {
          athleteId: athlete.id,
          stravaActivityId: String(event.object_id),
        },
      });
      return NextResponse.json({ received: true, deleted: true });
    }

    // Activity created or updated
    if (
      event.object_type === "activity" &&
      (event.aspect_type === "create" || event.aspect_type === "update") &&
      event.object_id
    ) {
      const token = await getValidStravaAccessToken(athlete);
      const res = await fetch(
        `https://www.strava.com/api/v3/activities/${event.object_id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.ok) {
        const act = await res.json();
        await upsertStravaRaceActivity(athlete.id, token, act);
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("[POST /api/strava/webhook]", err);
    return NextResponse.json({ received: true }, { status: 200 });
  }
}
