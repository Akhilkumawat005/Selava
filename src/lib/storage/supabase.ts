import "server-only";
import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseStorageConfigured } from "@/lib/env";

export const PRODUCT_IMAGES_BUCKET = "product-images";
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MiB (fits Vercel 4.5 MB body limit)
export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function matchesImageMagicBytes(buf: Buffer, mime: string): boolean {
  if (mime === "image/jpeg") {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/png") {
    return (
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (mime === "image/webp") {
    return (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

let cachedAdmin: SupabaseClient | null = null;

function getServiceClient(): SupabaseClient | null {
  if (!isSupabaseStorageConfigured()) return null;
  if (!cachedAdmin) {
    cachedAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );
  }
  return cachedAdmin;
}

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/**
 * Uploads a validated shirt photo to the public `product-images` Supabase bucket
 * using the server-only service-role key (no client writes allowed).
 */
export async function uploadProductImage(params: {
  file: File;
  folder?: string;
}): Promise<{ ok: true; publicUrl: string; path: string } | { ok: false; error: string }> {
  const client = getServiceClient();
  if (!client) {
    return { ok: false, error: "Supabase Storage is not configured." };
  }

  if (!ALLOWED_IMAGE_TYPES.has(params.file.type)) {
    return {
      ok: false,
      error: "Only JPEG, PNG, and WebP images are accepted.",
    };
  }

  if (params.file.size === 0) {
    return {
      ok: false,
      error: "Image file is empty.",
    };
  }

  if (params.file.size > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      error: "Image exceeds the 4 MB upload limit.",
    };
  }

  const ext = EXT_BY_MIME[params.file.type] ?? "jpg";
  const safeFolder =
    (params.folder ?? "shirts")
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "")
      .slice(0, 32) || "shirts";
  const objectPath = `${safeFolder}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

  const buffer = Buffer.from(await params.file.arrayBuffer());
  if (!matchesImageMagicBytes(buffer, params.file.type)) {
    return {
      ok: false,
      error: "File contents do not match the declared image format.",
    };
  }

  const { error } = await client.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(objectPath, buffer, {
      contentType: params.file.type,
      cacheControl: "31536000", // Immutable random object name: cache 1 year
      upsert: false,
    });

  if (error) {
    return { ok: false, error: error.message };
  }

  const { data } = client.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .getPublicUrl(objectPath);

  return {
    ok: true,
    publicUrl: data.publicUrl,
    path: objectPath,
  };
}
