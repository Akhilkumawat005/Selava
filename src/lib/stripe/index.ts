import "server-only";
import Stripe from "stripe";
import { isStripeCheckoutConfigured } from "@/lib/env";

let cachedStripe: Stripe | null = null;

export function getStripe(): Stripe | null {
  if (!isStripeCheckoutConfigured()) return null;
  if (!cachedStripe) {
    cachedStripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      typescript: true,
    });
  }
  return cachedStripe;
}
