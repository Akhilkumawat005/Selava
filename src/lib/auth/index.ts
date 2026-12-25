import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getDb } from "@/lib/db";
import { authSchema } from "@/lib/db/schema";
import {
  getAppOrigin,
  isAuthConfigured,
  isGoogleAuthConfigured,
} from "@/lib/env";
import {
  sendPasswordResetEmail,
  sendVerificationEmail,
} from "@/lib/email/resend";

let cachedAuth: ReturnType<typeof createAuthInstance> | null = null;

function createAuthInstance() {
  const db = getDb();
  if (!db || !isAuthConfigured()) return null;

  const googleEnabled = isGoogleAuthConfigured();

  return betterAuth({
    baseURL: getAppOrigin(),
    secret: process.env.BETTER_AUTH_SECRET!,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: authSchema,
    }),
    trustedOrigins: [getAppOrigin()],
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      async sendResetPassword({ user, url }) {
        await sendPasswordResetEmail({ to: user.email, url });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: false,
      async sendVerificationEmail({ user, url }) {
        await sendVerificationEmail({ to: user.email, name: user.name, url });
      },
    },
    ...(googleEnabled
      ? {
          socialProviders: {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID!,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            },
          },
        }
      : {}),
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "customer",
          input: false, // Prevents mass-assignment role escalation on sign-up
        },
      },
    },
    rateLimit: {
      enabled: true,
      window: 10,
      max: 15,
    },
  });
}

export function getAuth() {
  if (!isAuthConfigured()) return null;
  if (!cachedAuth) {
    cachedAuth = createAuthInstance();
  }
  return cachedAuth;
}
