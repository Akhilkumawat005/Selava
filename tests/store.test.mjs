import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root = process.cwd();

test("all local images referenced in seed-catalog.ts exist in public/images/", () => {
  const source = fs.readFileSync(
    path.join(root, "src/lib/repositories/seed-catalog.ts"),
    "utf8"
  );
  const matches = [...source.matchAll(/\/images\/([a-zA-Z0-9._-]+)/g)].map((m) => m[1]);
  assert.ok(matches.length >= 10, "expected curated shirt image references");

  const unique = [...new Set(matches)];
  for (const filename of unique) {
    const filePath = path.join(root, "public/images", filename);
    assert.ok(fs.existsSync(filePath), `missing image file: public/images/${filename}`);
    assert.ok(fs.statSync(filePath).size > 10_000, `suspiciously small image: ${filename}`);
  }
});

test("every colorway in seed-catalog.ts has a unique SKU and valid 6-digit hex", () => {
  const source = fs.readFileSync(
    path.join(root, "src/lib/repositories/seed-catalog.ts"),
    "utf8"
  );
  const skus = [...source.matchAll(/sku:\s*"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(skus.length >= 12, "expected multiple SKUs across collection");
  assert.equal(new Set(skus).size, skus.length, "duplicate SKU detected in seed catalog");

  const hexes = [...source.matchAll(/hex:\s*"([^"]+)"/g)].map((m) => m[1]);
  for (const hex of hexes) {
    assert.match(hex, /^#[0-9a-fA-F]{6}$/, `invalid hex color: ${hex}`);
  }
});

test("production SQL migrations, Vercel config, GitHub files, and env template exist", () => {
  const required = [
    "drizzle/migrations/0000_selava_app_private.sql",
    "supabase/migrations/20261224000000_product_images_storage.sql",
    "vercel.json",
    ".env.example",
    ".gitignore",
    "DEPLOYMENT.md",
    "README.md",
    "LICENSE",
    "SECURITY.md",
    ".github/workflows/ci.yml",
  ];
  for (const rel of required) {
    assert.ok(fs.existsSync(path.join(root, rel)), `missing required file: ${rel}`);
  }

  const sql = fs.readFileSync(
    path.join(root, "drizzle/migrations/0000_selava_app_private.sql"),
    "utf8"
  );
  assert.match(sql, /CREATE SCHEMA IF NOT EXISTS "app_private"/);
  assert.match(sql, /REVOKE ALL ON SCHEMA "app_private" FROM PUBLIC/);

  const vercel = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
  assert.equal(vercel.crons?.[0]?.path, "/api/cron/fulfillment");

  const gitignore = fs.readFileSync(path.join(root, ".gitignore"), "utf8");
  assert.match(gitignore, /\.env\.local/);
  assert.match(gitignore, /\*\.tsbuildinfo/);
});

test("no hardcoded live secret keys or local paths exist in src/ or scripts/", () => {
  const walk = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(full) : [full];
    });

  const files = [...walk(path.join(root, "src")), ...walk(path.join(root, "scripts"))];
  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    assert.doesNotMatch(content, /sk_live_[A-Za-z0-9]{10,}/, `live Stripe key found in ${file}`);
    assert.doesNotMatch(content, /whsec_[A-Za-z0-9]{20,}/, `webhook secret found in ${file}`);
    assert.doesNotMatch(content, /re_[A-Za-z0-9_]{20,}/, `Resend key found in ${file}`);
    assert.doesNotMatch(content, /rzp_(live|test)_[A-Za-z0-9]{10,}/, `Razorpay key found in ${file}`);
    assert.doesNotMatch(content, /postgres(ql)?:\/\/[^\s"'`]+@/, `Postgres URI found in ${file}`);
    assert.doesNotMatch(content, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, `private key found in ${file}`);
    assert.doesNotMatch(content, /C:\\Users\\|\/Users\//, `hardcoded local user path in ${file}`);
  }
});

test("all screenshots referenced in README.md exist in docs/screenshots/", () => {
  const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
  const shots = [...readme.matchAll(/docs\/screenshots\/([a-zA-Z0-9._-]+)/g)].map((m) => m[1]);
  assert.ok(shots.length >= 3, "README should embed curated UI screenshots");
  for (const shot of new Set(shots)) {
    assert.ok(
      fs.existsSync(path.join(root, "docs/screenshots", shot)),
      `missing README screenshot: docs/screenshots/${shot}`
    );
  }
});
