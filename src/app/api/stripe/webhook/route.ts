import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { getStripeClient } from "@/lib/stripe";

export async function POST(req: Request) {
  const sig = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!sig || !secret) {
    return NextResponse.json(
      { error: "Webhook Stripe non configuré." },
      { status: 400 }
    );
  }

  let event: Stripe.Event;
  try {
    const rawBody = await req.text();
    const stripe = getStripeClient();
    event = stripe.webhooks.constructEvent(rawBody, sig, secret);
  } catch (err) {
    console.error("[Stripe Webhook signature error]", err);
    return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const athleteId = session.metadata?.athleteId;
      const subscriptionId =
        typeof session.subscription === "string" ? session.subscription : null;

      if (athleteId) {
        await prisma.athlete.update({
          where: { id: athleteId },
          data: {
            plan: "PRO",
            stripeSubscriptionId: subscriptionId,
          },
        });
      }
    }

    if (
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      const sub = event.data.object as Stripe.Subscription;
      const customerId =
        typeof sub.customer === "string" ? sub.customer : sub.customer.id;
      const active = sub.status === "active" || sub.status === "trialing";

      await prisma.athlete.updateMany({
        where: { stripeCustomerId: customerId },
        data: {
          plan: active ? "PRO" : "FREE",
          stripeSubscriptionId: active ? sub.id : null,
        },
      });
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("[Stripe Webhook processing error]", err);
    return NextResponse.json(
      { error: "Erreur de traitement webhook" },
      { status: 500 }
    );
  }
}
