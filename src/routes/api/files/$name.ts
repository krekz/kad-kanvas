import { createFileRoute } from "@tanstack/react-router";
import { getImageByFileName } from "@/lib/server/images.server";
import { resolveStorageConfig } from "@/lib/server/storage-settings.server";
import { getAdapterForDriver, sanitizeKey } from "@/lib/server/storage.server";
import { notFound } from "@/lib/server/http.server";

export const Route = createFileRoute("/api/files/$name")({
  server: {
    handlers: {
      GET: async ({ params }: { params: { name: string } }) => {
        const key = sanitizeKey(params.name);
        if (!key) return notFound();
        const [asset, config] = await Promise.all([
          getImageByFileName(key).catch(() => null),
          resolveStorageConfig(),
        ]);
        const adapter = getAdapterForDriver(
          asset?.storageDriver ?? config.driver,
          config,
        );

        const isSvg = key.toLowerCase().endsWith(".svg");
        const publicUrl = isSvg
          ? null
          : await adapter.publicUrl(key).catch(() => null);
        if (publicUrl) return Response.redirect(publicUrl, 302);

        const object = await adapter.get(key);
        if (!object) return notFound();
        const headers: Record<string, string> = {
          "Content-Type": object.contentType,
          "Cache-Control": "public, max-age=31536000, immutable",
          "X-Content-Type-Options": "nosniff",
        };
        if (isSvg) {
          headers["Content-Security-Policy"] = "default-src 'none'; sandbox";
        }
        return new Response(
          new Uint8Array(object.body).buffer.slice(
            object.body.byteOffset,
            object.body.byteOffset + object.body.byteLength,
          ),
          { headers },
        );
      },
    },
  },
});
