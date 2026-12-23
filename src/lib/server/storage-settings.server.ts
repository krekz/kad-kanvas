import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from "node:crypto";
import { existsSync } from "node:fs";
import { eq } from "drizzle-orm";
import { getDb } from "../../db/client.server";
import { instanceSettings } from "../../db/schema";
import { betterAuthSecret } from "../env.server";

export type StorageDriver = "local" | "s3" | "vercel-blob";

export interface StorageConfig {
  driver: StorageDriver;
  localDir: string;
  s3Endpoint?: string | undefined;
  s3Region?: string | undefined;
  s3Bucket?: string | undefined;
  s3AccessKeyId?: string | undefined;
  s3SecretAccessKey?: string | undefined;
  s3PublicBaseUrl?: string | undefined;
  blobToken?: string | undefined;
}

const SETTINGS_ID = 1;

/* AES-GCM key derived from BETTER_AUTH_SECRET; never stored. */
function encryptionKey(): Buffer {
  return createHmac("sha256", betterAuthSecret())
    .update("kad-kanvas:storage-creds:v1")
    .digest();
}

function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("base64")}:${tag.toString("base64")}:${enc.toString("base64")}`;
}

function decryptSecret(stored: string | null | undefined): string | null {
  if (!stored) return null;
  try {
    const [version, ivB64, tagB64, dataB64] = stored.split(":");
    if (version !== "v1" || !ivB64 || !tagB64 || !dataB64) return null;
    const decipher = createDecipheriv(
      "aes-256-gcm",
      encryptionKey(),
      Buffer.from(ivB64, "base64"),
    );
    decipher.setAuthTag(Buffer.from(tagB64, "base64"));
    return Buffer.concat([
      decipher.update(Buffer.from(dataB64, "base64")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return null;
  }
}

async function getSettingsRow(): Promise<
  typeof instanceSettings.$inferSelect | null
> {
  const db = getDb();
  const rows = await db
    .select()
    .from(instanceSettings)
    .where(eq(instanceSettings.id, SETTINGS_ID))
    .limit(1);
  return rows[0] ?? null;
}

export async function resolveStorageConfig(): Promise<StorageConfig> {
  const row = await getSettingsRow();
  if (!row) {
    const blobToken = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    return {
      driver: process.env.VERCEL ? "vercel-blob" : "local",
      localDir: process.env.UPLOAD_DIR ?? "./data/uploads",
      ...(blobToken ? { blobToken } : {}),
    };
  }
  const stored = row.storageDriver;
  const driver: StorageDriver =
    stored === "s3" || stored === "vercel-blob" ? stored : "local";
  const secret = decryptSecret(row.s3SecretKeyEnc);
  const blobToken = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  return {
    driver,
    localDir: process.env.UPLOAD_DIR ?? "./data/uploads",
    ...(row.s3Endpoint ? { s3Endpoint: row.s3Endpoint } : {}),
    ...(row.s3Region ? { s3Region: row.s3Region } : {}),
    ...(row.s3Bucket ? { s3Bucket: row.s3Bucket } : {}),
    ...(row.s3AccessKeyId ? { s3AccessKeyId: row.s3AccessKeyId } : {}),
    ...(secret ? { s3SecretAccessKey: secret } : {}),
    ...(row.s3PublicBaseUrl ? { s3PublicBaseUrl: row.s3PublicBaseUrl } : {}),
    ...(blobToken ? { blobToken } : {}),
  };
}

function detectEnvironment(): {
  kind: "vercel" | "docker" | "local";
  suggestedDriver: StorageDriver;
} {
  if (process.env.VERCEL)
    return { kind: "vercel", suggestedDriver: "vercel-blob" };
  try {
    if (existsSync("/.dockerenv"))
      return { kind: "docker", suggestedDriver: "s3" };
  } catch {
    // No filesystem access.
  }
  return { kind: "local", suggestedDriver: "s3" };
}

export function allowedDrivers(): {
  id: StorageDriver;
  recommended: boolean;
}[] {
  if (process.env.VERCEL) {
    return [
      { id: "vercel-blob", recommended: true },
      { id: "s3", recommended: false },
    ];
  }
  return [
    { id: "s3", recommended: true },
    { id: "local", recommended: false },
  ];
}

export function isDriverAllowed(driver: string): boolean {
  return allowedDrivers().some((d) => d.id === driver);
}

interface StorageSettingsInput {
  driver: StorageDriver;
  s3Endpoint?: string | null | undefined;
  s3Region?: string | null | undefined;
  s3Bucket?: string | null | undefined;
  s3AccessKeyId?: string | null | undefined;
  s3SecretAccessKey?: string | undefined;
  s3PublicBaseUrl?: string | null | undefined;
}

export async function saveStorageSettings(input: StorageSettingsInput) {
  const db = getDb();
  const existing = await getSettingsRow();
  const secretEnc = input.s3SecretAccessKey?.trim()
    ? encryptSecret(input.s3SecretAccessKey.trim())
    : (existing?.s3SecretKeyEnc ?? null);
  // Undefined keeps stored (driver switches must not wipe the other backend); null clears.
  const pick = (next: string | null | undefined, current: string | null) =>
    next === undefined ? current : next?.trim() || null;
  const values = {
    storageDriver: input.driver,
    s3Endpoint: pick(input.s3Endpoint, existing?.s3Endpoint ?? null),
    s3Region: pick(input.s3Region, existing?.s3Region ?? null),
    s3Bucket: pick(input.s3Bucket, existing?.s3Bucket ?? null),
    s3AccessKeyId: pick(input.s3AccessKeyId, existing?.s3AccessKeyId ?? null),
    s3SecretKeyEnc: secretEnc,
    s3PublicBaseUrl: pick(
      input.s3PublicBaseUrl,
      existing?.s3PublicBaseUrl ?? null,
    ),
  };
  if (!existing) {
    const [row] = await db
      .insert(instanceSettings)
      .values({ id: SETTINGS_ID, ...values })
      .returning();
    return row;
  }
  const [row] = await db
    .update(instanceSettings)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(instanceSettings.id, SETTINGS_ID))
    .returning();
  return row;
}

export async function publicStorageView() {
  const config = await resolveStorageConfig();
  const detected = detectEnvironment();
  const row = await getSettingsRow().catch(() => null);
  return {
    driver: config.driver,
    detectedKind: detected.kind,
    suggestedDriver: detected.suggestedDriver,
    allowedDrivers: allowedDrivers(),
    s3: {
      endpoint: config.s3Endpoint ?? "",
      region: config.s3Region ?? "",
      bucket: config.s3Bucket ?? "",
      accessKeyId: config.s3AccessKeyId ?? "",
      hasSecret: Boolean(config.s3SecretAccessKey),
      publicBaseUrl: config.s3PublicBaseUrl ?? "",
    },
    blobConfigured: Boolean(
      config.blobToken ||
      process.env.BLOB_STORE_ID ||
      process.env.VERCEL_OIDC_TOKEN,
    ),
    hasStoredConfig: Boolean(row),
  };
}
