import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setAthleteSession } from "@/lib/session";
import {
  exchangeStravaCode,
  getAppBaseUrl,
  syncAthleteStravaRaces,
} from "@/lib/strava";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const baseUrl = getAppBaseUrl();
  const error = url.searchParams.get("error");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (error || !code) {
    return NextResponse.redirect(`${baseUrl}/?strava=denied`);
  }

  const jar = await cookies();
  const expectedState = jar.get("strava_oauth_state")?.value;
  jar.delete("strava_oauth_state");

  if (!expectedState || state !== expectedState) {
    return NextResponse.redirect(`${baseUrl}/?strava=invalid_state`);
  }

  try {
    const tokenData = await exchangeStravaCode(code);
    const sa = tokenData.athlete;
    if (!sa?.id) {
      throw new Error("Athlète Strava introuvable dans la réponse OAuth.");
    }

    const stravaAthleteId = String(sa.id);
    const displayName =
      [sa.firstname, sa.lastname].filter(Boolean).join(" ") || "Athlète Strava";
    const city = [sa.city, sa.country].filter(Boolean).join(", ") || null;

    const athlete = await prisma.athlete.upsert({
      where: { stravaAthleteId },
      create: {
        displayName,
        city,
        avatarUrl: sa.profile || null,
        isDemo: false,
        plan: "FREE",
        stravaAthleteId,
        stravaAccessToken: tokenData.access_token,
        stravaRefreshToken: tokenData.refresh_token,
        stravaTokenExpiresAt: new Date(tokenData.expires_at * 1000),
      },
      update: {
        displayName,
        city,
        avatarUrl: sa.profile || null,
        stravaAccessToken: tokenData.access_token,
        stravaRefreshToken: tokenData.refresh_token,
        stravaTokenExpiresAt: new Date(tokenData.expires_at * 1000),
      },
    });

    await setAthleteSession(athlete.id);

    try {
      await syncAthleteStravaRaces(athlete);
    } catch (syncErr) {
      console.error("[Strava initial sync warning]", syncErr);
    }

    return NextResponse.redirect(`${baseUrl}/?strava=connected`);
  } catch (err) {
    console.error("[GET /api/strava/callback]", err);
    return NextResponse.redirect(`${baseUrl}/?strava=error`);
  }
}
