-- Run once as `postgres` inside the Supabase SQL Editor.
-- Creates a public read-only `product-images` bucket (5 MiB, JPEG/PNG/WebP).
-- All writes are performed strictly server-side with SUPABASE_SERVICE_ROLE_KEY.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

-- Remove any permissive client upload/update/delete policies if present
DROP POLICY IF EXISTS "Allow authenticated uploads" ON storage.objects;
DROP POLICY IF EXISTS "Public read access" ON storage.objects;

-- Allow ONLY public read access to objects in `product-images`
CREATE POLICY "Public read access"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'product-images');
