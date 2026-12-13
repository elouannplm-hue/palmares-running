import { NextResponse } from "next/server";
import { getCurrentAthlete, isStripeConfigured } from "@/lib/session";
import { getAppBaseUrl } from "@/lib/strava";
import { getStripeClient } from "@/lib/stripe";

export async function POST() {
  try {
    if (!isStripeConfigured()) {
      return NextResponse.json(
        { error: "Stripe n'est pas configuré." },
        { status: 503 }
      );
    }

    const athlete = await getCurrentAthlete();
    if (!athlete.stripeCustomerId) {
      return NextResponse.json(
        { error: "Aucun abonnement Stripe actif." },
        { status: 400 }
      );
    }

    const stripe = getStripeClient();
    const portal = await stripe.billingPortal.sessions.create({
      customer: athlete.stripeCustomerId,
      return_url: getAppBaseUrl(),
    });

    return NextResponse.json({ url: portal.url });
  } catch (err) {
    console.error("[POST /api/stripe/portal]", err);
    return NextResponse.json(
      { error: "Impossible d'ouvrir le portail de facturation." },
      { status: 500 }
    );
  }
}
