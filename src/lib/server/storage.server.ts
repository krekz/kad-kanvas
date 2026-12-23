import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { del as blobDel, head as blobHead, put as blobPut } from "@vercel/blob";
import type { StorageConfig, StorageDriver } from "./storage-settings.server";

interface StorageAdapter {
  driver: StorageDriver;
  put(key: string, body: Uint8Array, contentType: string): Promise<void>;
  delete(key: string): Promise<void>;
  publicUrl(key: string): Promise<string | null>;
  get(key: string): Promise<{ body: Uint8Array; contentType: string } | null>;
}

const MIME: Record<string, string> = {
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
};

function contentTypeFor(key: string): string {
  const ext = key.slice(key.lastIndexOf(".")).toLowerCase();
  return MIME[ext] ?? "application/octet-stream";
}

class LocalAdapter implements StorageAdapter {
  readonly driver = "local" as const;
  constructor(private readonly dir: string) {}
  private ensurePath(key: string) {
    mkdirSync(this.dir, { recursive: true });
    return join(resolve(this.dir), key.replace(/[^A-Za-z0-9._-]/g, ""));
  }
  async put(key: string, body: Uint8Array) {
    await Bun.write(this.ensurePath(key), body);
  }
  async delete(key: string) {
    const { unlink } = await import("node:fs/promises");
    await unlink(this.ensurePath(key)).catch(() => {});
  }
  publicUrl(): Promise<null> {
    return Promise.resolve(null);
  }
  async get(key: string) {
    const file = Bun.file(this.ensurePath(key));
    if (!(await file.exists())) return null;
    return {
      body: new Uint8Array(await file.arrayBuffer()),
      contentType: contentTypeFor(key),
    };
  }
}

export function normalizeS3Endpoint(
  endpoint: string | undefined,
  bucket: string | undefined,
): string {
  const trimmed = (endpoint ?? "").trim().replace(/\/$/, "");
  if (!trimmed || !bucket) return trimmed;
  const suffix = `/${bucket}`;
  return trimmed.endsWith(suffix) ? trimmed.slice(0, -suffix.length) : trimmed;
}

export function hadBucketSuffixEndpoint(
  endpoint: string | undefined,
  bucket: string | undefined,
): boolean {
  const trimmed = (endpoint ?? "").trim().replace(/\/$/, "");
  return !!bucket && trimmed.endsWith(`/${bucket}`);
}

class S3Adapter implements StorageAdapter {
  readonly driver = "s3" as const;
  private readonly client: S3Client;
  constructor(private readonly config: StorageConfig) {
    if (!config.s3Bucket) throw new Error("S3 bucket is not configured");
    // Path-style for custom endpoints; SDK would subdomain-prefix elsewhere.
    const ep = normalizeS3Endpoint(config.s3Endpoint, config.s3Bucket);
    const isCustomEndpoint =
      !!ep && !/\.amazonaws\.com|\.r2\.cloudflarestorage\.com/.test(ep);
    this.client = new S3Client({
      region: config.s3Region || "auto",
      ...(ep ? { endpoint: ep } : {}),
      forcePathStyle: isCustomEndpoint,
      ...(config.s3AccessKeyId && config.s3SecretAccessKey
        ? {
            credentials: {
              accessKeyId: config.s3AccessKeyId,
              secretAccessKey: config.s3SecretAccessKey,
            },
          }
        : {}),
    });
  }
  async put(key: string, body: Uint8Array, contentType: string) {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.config.s3Bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
  }
  async delete(key: string) {
    await this.client
      .send(new DeleteObjectCommand({ Bucket: this.config.s3Bucket, Key: key }))
      .catch(() => {});
  }
  async publicUrl(key: string): Promise<string | null> {
    const configured = this.config.s3PublicBaseUrl?.trim().replace(/\/$/, "");
    if (!configured) {
      return null;
    }
    const base = configured;
    // Endpoint-suffix uploads may sit under "<bucket>/<file>" while fresh
    // uploads use the plain key; only prefix when the plain object is absent.
    const bucket = this.config.s3Bucket;
    if (
      configured &&
      bucket &&
      hadBucketSuffixEndpoint(this.config.s3Endpoint, bucket) &&
      !configured.endsWith(`/${bucket}`) &&
      !key.startsWith(`${bucket}/`)
    ) {
      const plainExists = await this.objectExists(key);
      if (!plainExists) return `${configured}/${bucket}/${key}`;
    }
    return `${base}/${key}`;
  }

  private async objectExists(key: string): Promise<boolean> {
    try {
      await this.client.send(
        new HeadObjectCommand({ Bucket: this.config.s3Bucket, Key: key }),
      );
      return true;
    } catch {
      return false;
    }
  }
  async get(key: string) {
    const keys = [key];
    if (
      this.config.s3Bucket &&
      hadBucketSuffixEndpoint(this.config.s3Endpoint, this.config.s3Bucket) &&
      !key.startsWith(`${this.config.s3Bucket}/`)
    ) {
      keys.push(`${this.config.s3Bucket}/${key}`);
    }
    for (const candidate of keys) {
      try {
        const out = await this.client.send(
          new GetObjectCommand({
            Bucket: this.config.s3Bucket,
            Key: candidate,
          }),
        );
        if (!out.Body) continue;
        const body = new Uint8Array(await out.Body.transformToByteArray());
        return { body, contentType: out.ContentType ?? contentTypeFor(key) };
      } catch {
        continue;
      }
    }
    return null;
  }
}

class VercelBlobAdapter implements StorageAdapter {
  readonly driver = "vercel-blob" as const;
  constructor(private readonly token?: string) {}
  private opts() {
    return this.token ? { token: this.token } : {};
  }
  async put(key: string, body: Uint8Array, contentType: string) {
    await blobPut(
      key,
      new Blob(
        [
          new Uint8Array(body).buffer.slice(
            body.byteOffset,
            body.byteOffset + body.byteLength,
          ),
        ],
        { type: contentType },
      ),
      {
        access: "public",
        contentType,
        addRandomSuffix: false,
        allowOverwrite: true,
        ...this.opts(),
      },
    );
  }
  async delete(key: string) {
    await blobDel(key, this.opts()).catch(() => {});
  }
  async publicUrl(key: string) {
    try {
      const meta = await blobHead(key, this.opts());
      return meta.url;
    } catch {
      return null;
    }
  }
  async get(key: string) {
    try {
      const meta = await blobHead(key, this.opts());
      const res = await fetch(meta.url);
      if (!res.ok) return null;
      return {
        body: new Uint8Array(await res.arrayBuffer()),
        contentType: meta.contentType,
      };
    } catch {
      return null;
    }
  }
}

const adapterCache = new Map<string, StorageAdapter>();

export function getAdapter(config: StorageConfig): StorageAdapter {
  const cacheKey = JSON.stringify(config);
  const cached = adapterCache.get(cacheKey);
  if (cached) return cached;
  let adapter: StorageAdapter;
  switch (config.driver) {
    case "s3":
      adapter = new S3Adapter(config);
      break;
    case "vercel-blob":
      adapter = new VercelBlobAdapter(config.blobToken);
      break;
    case "local":
      adapter = new LocalAdapter(config.localDir);
      break;
  }
  adapterCache.set(cacheKey, adapter);
  return adapter;
}

export function getAdapterForDriver(
  driver: string,
  config: StorageConfig,
): StorageAdapter {
  const isStorageDriver = (v: string): v is StorageDriver =>
    v === "local" || v === "s3" || v === "vercel-blob";
  const resolved: StorageDriver = isStorageDriver(driver) ? driver : "local";
  return getAdapter({ ...config, driver: resolved });
}

export function sanitizeKey(name: string): string | null {
  const clean = name.replace(/[^A-Za-z0-9._-]/g, "");
  if (!clean || clean.includes("..")) return null;
  return clean;
}
