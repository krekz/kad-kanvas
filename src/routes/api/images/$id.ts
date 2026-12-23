import { createFileRoute } from "@tanstack/react-router";
import { getSessionUser } from "@/lib/auth.server";
import { deleteImage, getImage } from "@/lib/server/images.server";
import { resolveStorageConfig } from "@/lib/server/storage-settings.server";
import { getAdapterForDriver } from "@/lib/server/storage.server";
import { removeImageReferences } from "@/lib/server/cards.server";
import { unauthorized, notFound } from "@/lib/server/http.server";

export const Route = createFileRoute("/api/images/$id")({
  server: {
    handlers: {
      DELETE: async ({
        request,
        params,
      }: {
        request: Request;
        params: { id: string };
      }) => {
        const user = await getSessionUser(request);
        if (!user) return unauthorized();
        const asset = await getImage(params.id);
        if (!asset) return notFound();
        await removeImageReferences(asset.fileName);
        const config = await resolveStorageConfig().catch(() => null);
        if (config) {
          await getAdapterForDriver(asset.storageDriver, config)
            .delete(asset.fileName)
            .catch(() => {});
        }
        await deleteImage(params.id).catch(() => {});
        return Response.json({ ok: true });
      },
    },
  },
});
