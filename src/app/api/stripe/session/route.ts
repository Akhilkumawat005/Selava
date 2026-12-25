import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { getRequestPrincipal } from "@/lib/identity/principal";
import { isAuthConfigured } from "@/lib/env";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("session_id")?.trim();
  if (!sessionId) {
    return NextResponse.json({ error: "session_id is required" }, { status: 400 });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ error: "database_not_configured" }, { status: 503 });
  }

  const [order] = await db
    .select()
    .from(schema.orders)
    .where(eq(schema.orders.stripeSessionId, sessionId))
    .limit(1);

  if (!order) {
    return NextResponse.json({ status: "processing" }, { status: 202 });
  }

  if (isAuthConfigured() && order.principalId) {
    const principal = await getRequestPrincipal(req.headers);
    if (!principal || (principal.id !== order.principalId && principal.role !== "admin")) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
  }

  return NextResponse.json({ status: "fulfilled", order });
}
