import { createFileRoute } from "@tanstack/react-router";
import { getSessionUser } from "@/lib/auth.server";
import { createImage, listImages } from "@/lib/server/images.server";
import { resolveStorageConfig } from "@/lib/server/storage-settings.server";
import { getAdapter } from "@/lib/server/storage.server";
import {
  sniffImageType,
  isSvgBytes,
  svgHasDangerousContent,
  MAX_IMAGE_BYTES,
} from "@/lib/image-validation";
import { MAX_IMAGE_PIXELS } from "@/lib/canvas/canvas.zod";
import { nanoid } from "@/lib/id";
import { unauthorized } from "@/lib/server/http.server";
import { errorMessage } from "@/lib/utils";

const MAX_EDGE = 1600;

async function transcode(file: File): Promise<{
  fileName: string;
  body: Uint8Array;
  contentType: string;
  width: number;
  height: number;
  byteCount: number;
}> {
  if (file.size > MAX_IMAGE_BYTES) throw new Error("File too large");
  const buf = new Uint8Array(await file.arrayBuffer());
  if (buf.byteLength > MAX_IMAGE_BYTES) throw new Error("File too large");
  const head = buf.slice(0, 1024);
  if (isSvgBytes(head)) {
    if (svgHasDangerousContent(buf))
      throw new Error("SVG contains scripts or unsafe content.");
    const fileName = `${nanoid(12)}.svg`;
    return {
      fileName,
      body: buf,
      contentType: "image/svg+xml",
      width: 0,
      height: 0,
      byteCount: buf.byteLength,
    };
  }
  const type = sniffImageType(head);
  if (!type) throw new Error("Invalid image file");

  const img = new Bun.Image(buf);
  const meta = await img.metadata().catch(() => null);
  if (!meta || !meta.width || !meta.height)
    throw new Error("Invalid image file");
  let width = meta.width;
  let height = meta.height;
  if (width * height > MAX_IMAGE_PIXELS)
    throw new Error("Image dimensions too large");

  const pipeline = new Bun.Image(buf);
  if (width > 0 && height > 0 && Math.max(width, height) > MAX_EDGE) {
    const scale = MAX_EDGE / Math.max(width, height);
    pipeline.resize(
      Math.max(1, Math.round(width * scale)),
      Math.max(1, Math.round(height * scale)),
    );
  }
  const out = await pipeline.webp({ quality: 82 }).bytes();
  const fileName = `${nanoid(12)}.webp`;

  try {
    const m2 = await new Bun.Image(out).metadata();
    width = m2.width;
    height = m2.height;
  } catch {
    // Fall back to source dimensions.
  }
  return {
    fileName,
    body: out,
    contentType: "image/webp",
    width,
    height,
    byteCount: out.byteLength,
  };
}

export const Route = createFileRoute("/api/images/")({
  server: {
    handlers: {
      GET: async ({ request }: { request: Request }) => {
        const user = await getSessionUser(request);
        if (!user) return unauthorized();
        const rows = await listImages();
        return Response.json(rows);
      },
      POST: async ({ request }: { request: Request }) => {
        const user = await getSessionUser(request);
        if (!user) return unauthorized();
        const form = await request.formData().catch(() => null);
        if (!form)
          return Response.json({ error: "Invalid form data" }, { status: 400 });
        const file = form.get("file");
        if (!(file instanceof File))
          return Response.json({ error: "Missing file" }, { status: 400 });
        const kindField: unknown = form.get("kind");
        const kind =
          typeof kindField === "string" && kindField ? kindField : "image";
        try {
          const config = await resolveStorageConfig();
          const adapter = getAdapter(config);
          const result = await transcode(file);
          await adapter.put(result.fileName, result.body, result.contentType);
          const asset = await createImage({
            fileName: result.fileName,
            width: result.width,
            height: result.height,
            byteCount: result.byteCount,
            kind,
            storageDriver: adapter.driver,
          });
          const url = result.fileName.toLowerCase().endsWith(".svg")
            ? null
            : await adapter.publicUrl(result.fileName).catch(() => null);
          return Response.json(
            { ...asset, url: url ?? `/api/files/${result.fileName}` },
            { status: 201 },
          );
        } catch (e) {
          return Response.json(
            { error: errorMessage(e, "Upload failed") },
            { status: 400 },
          );
        }
      },
    },
  },
});
