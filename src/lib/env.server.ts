function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export function databaseUrl(): string {
  const url = process.env.POSTGRES_URL?.trim();
  if (url) return url;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Missing required env var: POSTGRES_URL (e.g. postgres://user:pass@db:5432/kadkanvas)",
    );
  }
  return "postgres://kadkanvas:kadkanvas@localhost:5432/kadkanvas";
}

export function betterAuthSecret(): string {
  return required("BETTER_AUTH_SECRET");
}

export function betterAuthUrl(): string {
  return process.env.BETTER_AUTH_URL?.trim() || "http://localhost:3100";
}

export function rsvpReceiptSecret(): string {
  return required("RSVP_RECEIPT_SECRET");
}
