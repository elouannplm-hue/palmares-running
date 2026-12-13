import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentAthlete, isStripeConfigured } from "@/lib/session";
import { getAppBaseUrl } from "@/lib/strava";
import { getPriceId, getStripeClient } from "@/lib/stripe";

export async function POST(req: Request) {
  try {
    const athlete = await getCurrentAthlete();
    const body = (await req.json().catch(() => ({}))) as {
      interval?: "monthly" | "yearly";
    };
    const interval = body.interval === "yearly" ? "yearly" : "monthly";

    if (!isStripeConfigured()) {
      return NextResponse.json(
        {
          error:
            "Stripe n'est pas encore configuré dans .env. Utilisez le mode démo pour basculer entre Gratuit et Pro.",
          code: "STRIPE_UNCONFIGURED",
        },
        { status: 503 }
      );
    }

    const priceId = getPriceId(interval);
    if (!priceId) {
      return NextResponse.json(
        { error: "Identifiant de tarif Stripe manquant pour cette périodicité." },
        { status: 400 }
      );
    }

    const stripe = getStripeClient();
    const baseUrl = getAppBaseUrl();

    let customerId = athlete.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        name: athlete.displayName,
        email: athlete.email || undefined,
        metadata: { athleteId: athlete.id },
      });
      customerId = customer.id;
      await prisma.athlete.update({
        where: { id: athlete.id },
        data: { stripeCustomerId: customerId },
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      allow_promotion_codes: true,
      success_url: `${baseUrl}/?checkout=success`,
      cancel_url: `${baseUrl}/?checkout=canceled`,
      metadata: { athleteId: athlete.id },
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("[POST /api/stripe/checkout]", err);
    return NextResponse.json(
      { error: "Impossible de démarrer le paiement Stripe." },
      { status: 500 }
    );
  }
}
