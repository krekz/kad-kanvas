import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { getSessionUser, userCount } from "@/lib/auth.server";
import { getAdapter } from "@/lib/server/storage.server";
import {
  isDriverAllowed,
  publicStorageView,
  resolveStorageConfig,
  saveStorageSettings,
} from "@/lib/server/storage-settings.server";
import { invalidInput, unauthorized } from "@/lib/server/http.server";
import { errorMessage } from "@/lib/utils";

const patchSchema = z.object({
  driver: z.enum(["local", "s3", "vercel-blob"]),
  s3Endpoint: z.string().max(500).nullable().optional(),
  s3Region: z.string().max(100).nullable().optional(),
  s3Bucket: z.string().max(200).nullable().optional(),
  s3AccessKeyId: z.string().max(200).nullable().optional(),
  s3SecretAccessKey: z.string().max(500).optional(),
  s3PublicBaseUrl: z.string().max(500).nullable().optional(),
});

type TestInput = z.infer<typeof patchSchema>;

function driverNotAllowed() {
  return invalidInput(
    process.env.VERCEL
      ? "On Vercel only Vercel Blob (recommended) or S3 storage can be selected"
      : "Self-hosted storage must be S3-compatible or local disk",
  );
}

async function hasSettingsAccess(request: Request) {
  const user = await getSessionUser(request);
  if (user) return true;
  return (await userCount()) === 0;
}

async function testConnection(
  input: TestInput,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const current = await resolveStorageConfig();
    const config = {
      ...current,
      driver: input.driver,
      s3Endpoint: input.s3Endpoint ?? current.s3Endpoint,
      s3Region: input.s3Region ?? current.s3Region,
      s3Bucket: input.s3Bucket ?? current.s3Bucket,
      s3AccessKeyId: input.s3AccessKeyId ?? current.s3AccessKeyId,
      s3SecretAccessKey: input.s3SecretAccessKey?.trim()
        ? input.s3SecretAccessKey.trim()
        : current.s3SecretAccessKey,
      s3PublicBaseUrl: input.s3PublicBaseUrl ?? current.s3PublicBaseUrl,
    };
    const adapter = getAdapter(config);
    const probeKey = `.kad-kanvas-probe-${Date.now()}.txt`;
    await adapter.put(
      probeKey,
      new TextEncoder().encode("kad-kanvas storage probe"),
      "text/plain",
    );
    await adapter.delete(probeKey);
    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      error: errorMessage(e, "Connection failed"),
    };
  }
}

export const Route = createFileRoute("/api/storage-settings")({
  server: {
    handlers: {
      GET: async ({ request }: { request: Request }) => {
        const user = await getSessionUser(request);
        if (!user && (await userCount()) > 0) return unauthorized();
        return Response.json(await publicStorageView());
      },
      POST: async ({ request }: { request: Request }) => {
        const body: unknown = await request.json().catch(() => null);
        const parsed = patchSchema.safeParse(body);
        if (!parsed.success)
          return invalidInput(parsed.error.issues[0]?.message);
        if (!(await hasSettingsAccess(request))) return unauthorized();
        if (!isDriverAllowed(parsed.data.driver)) return driverNotAllowed();
        if (parsed.data.driver === "s3") {
          const cfg = await resolveStorageConfig();
          const hasBucket = parsed.data.s3Bucket ?? cfg.s3Bucket;
          if (!hasBucket)
            return invalidInput("Bucket is required for S3 storage");
        }
        return Response.json(await testConnection(parsed.data));
      },
      PATCH: async ({ request }: { request: Request }) => {
        if (!(await hasSettingsAccess(request))) return unauthorized();
        const body: unknown = await request.json().catch(() => null);
        const parsed = patchSchema.safeParse(body);
        if (!parsed.success)
          return invalidInput(parsed.error.issues[0]?.message);
        if (!isDriverAllowed(parsed.data.driver)) return driverNotAllowed();
        await saveStorageSettings({
          driver: parsed.data.driver,
          s3Endpoint: parsed.data.s3Endpoint,
          s3Region: parsed.data.s3Region,
          s3Bucket: parsed.data.s3Bucket,
          s3AccessKeyId: parsed.data.s3AccessKeyId,
          s3SecretAccessKey: parsed.data.s3SecretAccessKey,
          s3PublicBaseUrl: parsed.data.s3PublicBaseUrl,
        });
        return Response.json(await publicStorageView());
      },
    },
  },
});
