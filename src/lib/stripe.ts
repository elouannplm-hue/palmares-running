import Stripe from "stripe";

let stripeSingleton: Stripe | null = null;

export function getStripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY n'est pas configuré.");
  }
  if (!stripeSingleton) {
    stripeSingleton = new Stripe(key);
  }
  return stripeSingleton;
}

export function getPriceId(interval: "monthly" | "yearly"): string | null {
  if (interval === "yearly") {
    return process.env.STRIPE_PRO_YEARLY_PRICE_ID || null;
  }
  return process.env.STRIPE_PRO_MONTHLY_PRICE_ID || null;
}
