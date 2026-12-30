import { NextRequest, NextResponse } from "next/server";
import { isAuthConfigured, isSupabaseStorageConfigured } from "@/lib/env";
import { requireAdminPrincipal } from "@/lib/identity/principal";
import { uploadProductImage } from "@/lib/storage/supabase";

export async function POST(req: NextRequest) {
  // Authenticate and fail closed BEFORE revealing storage configuration status.
  if (!isAuthConfigured()) {
    return NextResponse.json({ error: "auth_not_configured" }, { status: 503 });
  }
  const admin = await requireAdminPrincipal(req.headers);
  if (!admin) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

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

  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Expected multipart/form-data" }, { status: 400 });
  }

  const file = formData.get("file");
  const rawFolder = formData.get("folder");
  const folder = typeof rawFolder === "string" ? rawFolder : "shirts";

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing 'file' field" }, { status: 400 });
  }

  const uploaded = await uploadProductImage({ file, folder });
  if (!uploaded.ok) {
    return NextResponse.json({ error: uploaded.error }, { status: 400 });
  }

  return NextResponse.json(uploaded, { status: 201 });
}
