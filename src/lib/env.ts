import "server-only";

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function isAuthConfigured(): boolean {
  return Boolean(
    isDatabaseConfigured() &&
      process.env.BETTER_AUTH_SECRET?.trim() &&
      (process.env.BETTER_AUTH_URL?.trim() || process.env.NEXT_PUBLIC_APP_URL?.trim())
  );
}

export function isGoogleAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_AUTH_ENABLED === "true" &&
      process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true" &&
      process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
}

export function isSupabaseStorageConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() &&
      process.env.RAZORPAY_KEY_SECRET?.trim()
  );
}

export function isRazorpayWebhookConfigured(): boolean {
  return Boolean(
    isRazorpayConfigured() && process.env.RAZORPAY_WEBHOOK_SECRET?.trim()
  );
}

export function isStripeConfigured(): boolean {
  return Boolean(
    process.env.STRIPE_SECRET_KEY?.trim() &&
      process.env.STRIPE_WEBHOOK_SECRET?.trim()
  );
}

export function isStripeCheckoutConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export function isResendConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim()
  );
}

export function getAppOrigin(): string {
  const url =
    process.env.APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.BETTER_AUTH_URL?.trim() ||
    "http://localhost:3000";
  return url.replace(/\/+$/, "");
}

export function getBackendCapabilities() {
  const hasLivePayment =
    isRazorpayConfigured() || isStripeConfigured();

  return {
    database: isDatabaseConfigured(),
    auth: isAuthConfigured(),
    googleOAuth: isGoogleAuthConfigured(),
    storage: isSupabaseStorageConfigured(),
    razorpayCheckout: isRazorpayConfigured(),
    razorpayWebhooks: isRazorpayWebhookConfigured(),
    stripeCheckout: isStripeCheckoutConfigured(),
    stripeWebhooks: isStripeConfigured(),
    resendEmail: isResendConfigured(),
    appOrigin: getAppOrigin(),
    mode:
      isDatabaseConfigured() && hasLivePayment
        ? "live-production"
        : "hybrid-local-demo",
  };
}
