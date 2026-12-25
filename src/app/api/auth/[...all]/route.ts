import { NextRequest, NextResponse } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

function unavailable() {
  return NextResponse.json(
    {
      error: "auth_not_configured",
      message:
        "Configure DATABASE_URL, BETTER_AUTH_SECRET, and BETTER_AUTH_URL to enable live Better Auth.",
    },
    { status: 503 }
  );
}

export async function GET(req: NextRequest) {
  const auth = getAuth();
  if (!auth) return unavailable();
  return toNextJsHandler(auth).GET(req);
}

export async function POST(req: NextRequest) {
  const auth = getAuth();
  if (!auth) return unavailable();
  return toNextJsHandler(auth).POST(req);
}
