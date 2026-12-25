import { NextRequest, NextResponse } from "next/server";
import { isAuthConfigured, isSupabaseStorageConfigured } from "@/lib/env";
import { requireAdminPrincipal } from "@/lib/identity/principal";
import { uploadProductImage } from "@/lib/storage/supabase";

export async function POST(req: NextRequest) {
  if (!isSupabaseStorageConfigured()) {
    return NextResponse.json(
      {
        error: "storage_not_configured",
        message:
          "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to upload photos to product-images.",
      },
      { status: 503 }
    );
  }

  // Enforce verified admin Principal when Better Auth is live
  if (isAuthConfigured()) {
    const admin = await requireAdminPrincipal(req.headers);
    if (!admin) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
  }

  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Expected multipart/form-data" }, { status: 400 });
  }

  const file = formData.get("file");
  const folder = String(formData.get("folder") ?? "shirts");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing 'file' field" }, { status: 400 });
  }

  const uploaded = await uploadProductImage({ file, folder });
  if (!uploaded.ok) {
    return NextResponse.json({ error: uploaded.error }, { status: 400 });
  }

  return NextResponse.json(uploaded, { status: 201 });
}
