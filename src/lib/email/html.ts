export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Restricts transactional email links strictly to the canonical app origin.
 */
export function safeHref(rawUrl: string, appOrigin: string): string {
  try {
    const parsed = new URL(rawUrl);
    const canonical = new URL(appOrigin);
    if (
      parsed.origin === canonical.origin &&
      (parsed.protocol === "https:" || parsed.protocol === "http:")
    ) {
      return escapeHtml(parsed.toString());
    }
  } catch {
    // fall through
  }
  return escapeHtml(appOrigin);
}
