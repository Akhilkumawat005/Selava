import "server-only";
import { Resend } from "resend";
import { getAppOrigin, isResendConfigured } from "@/lib/env";
import type { OrderLineSnapshot } from "@/types/store";

import { escapeHtml, safeHref } from "./html";

let cachedResend: Resend | null = null;

function getResend(): Resend | null {
  if (!isResendConfigured()) return null;
  if (!cachedResend) {
    cachedResend = new Resend(process.env.RESEND_API_KEY!);
  }
  return cachedResend;
}

function getFrom(): string {
  return process.env.EMAIL_FROM?.trim() || "SELAVA <atelier@selava-example.com>";
}

function hostScope(): string {
  try {
    return new URL(getAppOrigin()).host.replace(/[^a-z0-9.-]/gi, "_");
  } catch {
    return "selava";
  }
}

export async function sendVerificationEmail(params: {
  to: string;
  name: string;
  url: string;
}): Promise<boolean> {
  const client = getResend();
  if (!client) {
    if (process.env.NODE_ENV !== "production") {
      console.log("[SELAVA DEV MAIL] Verify email for", params.to, "→", params.url);
    }
    return false;
  }

  const safeName = escapeHtml(params.name || "there");
  const safeUrl = safeHref(params.url, getAppOrigin());

  try {
    const { error } = await client.emails.send({
      from: getFrom(),
      to: [params.to],
      subject: "Confirm your SELAVA account",
      html: `
        <div style="font-family:system-ui,sans-serif;max-width:520px;margin:0 auto;padding:32px;color:#111214;background:#F6F7F8;border-radius:16px">
          <h1 style="font-size:28px;margin:0 0 12px;letter-spacing:-0.02em">SELAVA</h1>
          <p style="font-size:15px;line-height:1.5">Hi ${safeName}, confirm your email address to activate your SELAVA account.</p>
          <p style="margin:24px 0">
            <a href="${safeUrl}" style="display:inline-block;padding:12px 24px;border-radius:999px;background:#111214;color:#E4E7EA;text-decoration:none;font-weight:600">Confirm email</a>
          </p>
          <p style="font-size:12px;color:#555">This link expires in 1 hour. If you didn't request this, you can safely ignore this message.</p>
        </div>
      `,
    });
    if (error) {
      console.error("[SELAVA VERIFY MAIL]", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[SELAVA VERIFY MAIL]", err instanceof Error ? err.message : "unknown_error");
    return false;
  }
}

export async function sendPasswordResetEmail(params: {
  to: string;
  url: string;
}): Promise<boolean> {
  const client = getResend();
  if (!client) {
    if (process.env.NODE_ENV !== "production") {
      console.log("[SELAVA DEV MAIL] Reset password for", params.to, "→", params.url);
    }
    return false;
  }

  const safeUrl = safeHref(params.url, getAppOrigin());

  try {
    const { error } = await client.emails.send({
      from: getFrom(),
      to: [params.to],
      subject: "Reset your SELAVA password",
      html: `
        <div style="font-family:system-ui,sans-serif;max-width:520px;margin:0 auto;padding:32px;color:#111214;background:#F6F7F8;border-radius:16px">
          <h1 style="font-size:28px;margin:0 0 12px;letter-spacing:-0.02em">SELAVA</h1>
          <p style="font-size:15px;line-height:1.5">Click below to choose a new password for your account.</p>
          <p style="margin:24px 0">
            <a href="${safeUrl}" style="display:inline-block;padding:12px 24px;border-radius:999px;background:#111214;color:#E4E7EA;text-decoration:none;font-weight:600">Reset password</a>
          </p>
        </div>
      `,
    });
    if (error) {
      console.error("[SELAVA RESET MAIL]", error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[SELAVA RESET MAIL]", err instanceof Error ? err.message : "unknown_error");
    return false;
  }
}

/**
 * Idempotent order confirmation mail (at-least-once safe with Resend's
 * `Idempotency-Key` header scoped to the deployment host + order number).
 */
export async function sendOrderConfirmationEmail(params: {
  to: string;
  orderNumber: string;
  currency: string;
  totalFormatted: string;
  items: OrderLineSnapshot[];
  giftNote?: string;
}): Promise<{ sent: boolean; error?: string }> {
  const client = getResend();
  if (!client) {
    if (process.env.NODE_ENV !== "production") {
      console.log("[SELAVA DEV MAIL] Order confirmation", params.orderNumber, "→", params.to);
    }
    return { sent: false, error: "email_not_configured" };
  }

  const rows = params.items
    .map(
      (item) =>
        `<tr>
          <td style="padding:10px 0;border-bottom:1px solid #e4e7ea">
            <strong>${escapeHtml(item.name)}</strong><br/>
            <span style="font-size:12px;color:#555">${escapeHtml(item.colorName)} · Size ${escapeHtml(item.size)} × ${item.quantity}${
              item.monogram ? ` · Monogram ${escapeHtml(item.monogram)}` : ""
            }</span>
          </td>
        </tr>`
    )
    .join("");

  const safeOrderNumber = escapeHtml(params.orderNumber);
  const safeTotal = escapeHtml(params.totalFormatted);
  const safeNote = params.giftNote ? escapeHtml(params.giftNote) : "";
  const safeCustomer = escapeHtml(params.to);

  const idempotencyKey = `${hostScope()}/order-confirm/${params.orderNumber}`;

  const { error } = await client.emails.send(
    {
      from: getFrom(),
      to: [params.to],
      subject: `Order confirmed — ${params.orderNumber}`,
      html: `
        <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:32px;color:#111214;background:#F6F7F8;border-radius:20px">
          <p style="font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#666;margin:0 0 8px">SELAVA SHIRT HOUSE</p>
          <h1 style="font-size:32px;margin:0 0 8px;letter-spacing:-0.02em">Thank you for your order.</h1>
          <p style="font-size:14px;color:#444;margin:0 0 24px">Order <strong>${safeOrderNumber}</strong> is confirmed and entering our atelier queue.</p>
          <table style="width:100%;border-collapse:collapse;margin-bottom:20px">${rows}</table>
          ${
            safeNote
              ? `<p style="font-size:13px;background:#E4E7EA;padding:12px;border-radius:12px"><em>Atelier note:</em> “${safeNote}”</p>`
              : ""
          }
          <p style="font-size:18px;font-weight:600;margin:16px 0 0">Total paid: ${safeTotal}</p>
        </div>
      `,
    },
    { idempotencyKey }
  );

  if (error) {
    return { sent: false, error: error.message };
  }

  // Optional best-effort merchant notification copy (never blocks customer confirmation state)
  const merchantTo =
    process.env.EMAIL_CONTACT_TO?.trim() || process.env.ADMIN_EMAIL?.trim();
  if (merchantTo) {
    try {
      const { error: merchantErr } = await client.emails.send(
        {
          from: getFrom(),
          to: [merchantTo],
          subject: `New order ${params.orderNumber} (${params.totalFormatted})`,
          html: `<p>New SELAVA order <strong>${safeOrderNumber}</strong> from ${safeCustomer} — ${safeTotal} (${params.items.length} line(s)).</p>`,
        },
        { idempotencyKey: `${hostScope()}/merchant-notify/${params.orderNumber}` }
      );
      if (merchantErr) {
        console.error("[SELAVA MERCHANT MAIL]", merchantErr.message);
      }
    } catch (err) {
      console.error("[SELAVA MERCHANT MAIL]", err instanceof Error ? err.message : "unknown_error");
    }
  }

  return { sent: true };
}
