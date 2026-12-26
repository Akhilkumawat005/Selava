import fs from "node:fs";
import path from "node:path";

const groups = [
  {
    name: "Core Origin",
    required: true,
    vars: ["NEXT_PUBLIC_APP_URL", "BETTER_AUTH_URL"],
  },
  {
    name: "Supabase PostgreSQL (app_private)",
    required: true,
    vars: ["DATABASE_URL", "MIGRATION_DATABASE_URL"],
  },
  {
    name: "Supabase Storage (product-images)",
    required: true,
    vars: ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"],
  },
  {
    name: "Better Auth",
    required: true,
    vars: ["BETTER_AUTH_SECRET"],
  },
  {
    name: "Razorpay (India: UPI / Cards / NetBanking)",
    required: true,
    vars: ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET"],
  },
  {
    name: "Resend Transactional Email",
    required: true,
    vars: ["RESEND_API_KEY", "EMAIL_FROM"],
  },
  {
    name: "Vercel Cron Security",
    required: true,
    vars: ["CRON_SECRET"],
  },
  {
    name: "Stripe (Optional — Global)",
    required: false,
    vars: ["NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"],
  },
  {
    name: "Google OAuth (Optional)",
    required: false,
    vars: ["GOOGLE_AUTH_ENABLED", "NEXT_PUBLIC_GOOGLE_AUTH_ENABLED", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
  },
];

const envLocalPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envLocalPath)) {
  const lines = fs.readFileSync(envLocalPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[k]) process.env[k] = v;
  }
}

let missingRequired = 0;
console.log("\nSELAVA Production Environment Readiness Check (India / Razorpay)\n" + "=".repeat(62));

for (const g of groups) {
  const missing = g.vars.filter((v) => !process.env[v]?.trim());
  const ok = missing.length === 0;
  const tag = ok ? "READY  " : g.required ? "MISSING" : "SKIP   ";
  console.log(`[${tag}] ${g.name}`);
  if (!ok && g.required) {
    missingRequired += missing.length;
    console.log(`          -> Set: ${missing.join(", ")}`);
  }
}

console.log("\nOrigin parity check:");
const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
const authUrl = process.env.BETTER_AUTH_URL?.trim().replace(/\/+$/, "");
if (appUrl && authUrl && appUrl !== authUrl) {
  console.log(`  [WARN] NEXT_PUBLIC_APP_URL (${appUrl}) !== BETTER_AUTH_URL (${authUrl})`);
} else {
  console.log(`  [OK] Origin parity matched (${appUrl || "unset"}).`);
}

if (missingRequired > 0) {
  console.log(`\nStatus: ${missingRequired} required production env var(s) not set yet.`);
  console.log("Safe locally in Hybrid Local Demo mode; set them before live launch.\n");
} else {
  console.log("\nStatus: ALL required production env vars are configured!\n");
}
