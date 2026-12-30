import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import { calculateTotals } from "../src/constants/store";
import { escapeHtml, safeHref } from "../src/lib/email/html";
import { verifyPaymentHmac, verifyWebhookHmac } from "../src/lib/razorpay/signature";
import { SEED_PRODUCTS } from "../src/lib/repositories/seed-catalog";

test("calculateTotals preserves exact minor-unit reconciliation across all seed products and promos", () => {
  for (const product of SEED_PRODUCTS) {
    for (const promo of [undefined, "SELAVA10", "ATELIER15", "FREESHIP", "INVALID"]) {
      const calc = calculateTotals(product.priceUsd, product.priceInr, promo);
      const usdTotalCents =
        Math.round(product.priceUsd * 100) -
        Math.round(calc.discountUsd * 100) +
        Math.round(calc.shippingUsd * 100);
      assert.equal(
        usdTotalCents,
        Math.round(calc.totalUsd * 100),
        `USD minor-unit mismatch for ${product.id} with promo ${promo}`
      );

      const inrTotalPaise =
        Math.round(product.priceInr * 100) -
        Math.round(calc.discountInr * 100) +
        Math.round(calc.shippingInr * 100);
      assert.equal(
        inrTotalPaise,
        Math.round(calc.totalInr * 100),
        `INR minor-unit mismatch for ${product.id} with promo ${promo}`
      );
    }
  }
});

test("calculateTotals enforces promo eligibility and free-shipping boundaries", () => {
  const zero = calculateTotals(0, 0, "SELAVA10");
  assert.equal(zero.totalUsd, 0);
  assert.equal(zero.shippingUsd, 0);

  const belowAtelier = calculateTotals(118, 9800, "ATELIER15");
  assert.equal(belowAtelier.promo, undefined);
  assert.equal(belowAtelier.discountUsd, 0);
  assert.equal(belowAtelier.shippingUsd, 12);

  const atAtelier = calculateTotals(180, 15000, "ATELIER15");
  assert.equal(atAtelier.promo?.code, "ATELIER15");
  assert.equal(atAtelier.discountUsd, 27);
  assert.equal(atAtelier.shippingUsd, 0); // 153 >= 150

  const freeShip = calculateTotals(100, 8000, "FREESHIP");
  assert.equal(freeShip.shippingUsd, 0);
  assert.equal(freeShip.shippingInr, 0);
});

test("escapeHtml neutralizes HTML/XSS payloads and safeHref restricts links to appOrigin", () => {
  const escaped = escapeHtml(`<a href="x" onclick='y'>&test</a>`);
  assert.equal(
    escaped,
    "&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;test&lt;/a&gt;"
  );

  const origin = "https://selava-eosin.vercel.app";
  assert.equal(
    safeHref("https://selava-eosin.vercel.app/email-verification?token=abc&v=1", origin),
    "https://selava-eosin.vercel.app/email-verification?token=abc&amp;v=1"
  );
  assert.equal(safeHref("https://evil.example/phish", origin), origin);
  assert.equal(safeHref("javascript:alert(1)", origin), origin);
  assert.equal(safeHref("not-a-url", origin), origin);
});

test("Razorpay HMAC verification accepts exact signatures and rejects tampering or malformed hex", () => {
  const secret = "test_secret_key_for_unit_tests";
  const orderId = "order_Test123";
  const paymentId = "pay_Test456";
  const validSig = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  assert.equal(
    verifyPaymentHmac({ orderId, paymentId, signature: validSig, secret }),
    true
  );
  assert.equal(
    verifyPaymentHmac({ orderId: "order_Other", paymentId, signature: validSig, secret }),
    false
  );
  assert.equal(
    verifyPaymentHmac({ orderId, paymentId, signature: "z".repeat(validSig.length), secret }),
    false
  );
  assert.equal(
    verifyPaymentHmac({ orderId, paymentId, signature: validSig, secret: "" }),
    false
  );

  const body = JSON.stringify({ event: "payment.captured" });
  const whSig = crypto.createHmac("sha256", secret).update(body).digest("hex");
  assert.equal(verifyWebhookHmac(body, whSig, secret), true);
  assert.equal(verifyWebhookHmac(`${body} `, whSig, secret), false);
});
