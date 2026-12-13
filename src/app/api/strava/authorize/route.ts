import crypto from "node:crypto";
import { cookies } from "next/headers";
import { connection, NextResponse } from "next/server";
import { isStravaConfigured } from "@/lib/session";
import { buildStravaAuthorizeUrl, getAppBaseUrl } from "@/lib/strava";

export async function GET() {
  await connection();

  if (!isStravaConfigured()) {
    return NextResponse.redirect(`${getAppBaseUrl()}/?strava=unconfigured`);
  }

  const state = crypto.randomBytes(24).toString("hex");
  const jar = await cookies();
  jar.set("strava_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 10,
  });

  return NextResponse.redirect(buildStravaAuthorizeUrl(state));
}
