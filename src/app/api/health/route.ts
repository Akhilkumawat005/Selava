import { NextResponse } from "next/server";
import { getBackendCapabilities } from "@/lib/env";
import { SEED_PRODUCTS } from "@/lib/repositories/seed-catalog";

export async function GET() {
  const capabilities = getBackendCapabilities();
  return NextResponse.json({
    status: "ok",
    service: "selava-storefront",
    mode: capabilities.mode,
    capabilities,
    catalogSeedCount: SEED_PRODUCTS.length,
    timestamp: new Date().toISOString(),
  });
}
