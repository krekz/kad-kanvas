import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { rsvpReceiptSecret } from "../env.server";

export function generateReceiptToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashReceipt(token: string): string {
  return createHmac("sha256", rsvpReceiptSecret()).update(token).digest("hex");
}

export function verifyReceipt(
  token: string | null | undefined,
  hash: string | null | undefined,
): boolean {
  if (!token || !hash) return false;
  const a = Buffer.from(hashReceipt(token));
  const b = Buffer.from(hash);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function receiptCookieName(cardId: string): string {
  return `rsvp_rcpt_${cardId}`;
}

export function receiptCookie(token: string, cardId: string): string {
  const name = receiptCookieName(cardId);
  const maxAge = 60 * 60 * 24 * 90;
  const isHttps = (process.env.BETTER_AUTH_URL ?? "").startsWith("https://");
  return `${name}=${encodeURIComponent(token)}; Path=/api/cards; HttpOnly; SameSite=Lax${isHttps ? "; Secure" : ""}; Max-Age=${maxAge}`;
}

export function parseCookies(header: string | null): Map<string, string> {
  const map = new Map<string, string>();
  if (!header) return map;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx < 0) continue;
    const key = part.slice(0, idx).trim();
    const value = decodeURIComponent(part.slice(idx + 1).trim());
    map.set(key, value);
  }
  return map;
}
