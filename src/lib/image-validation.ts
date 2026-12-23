import { z } from "zod";

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

type AcceptedImageType = (typeof ACCEPTED_IMAGE_TYPES)[number];

export const ACCEPTED_IMAGE_TYPES_VALUE = ACCEPTED_IMAGE_TYPES.join(",");

export function isAcceptedImageType(value: string): value is AcceptedImageType {
  return ACCEPTED_IMAGE_TYPES.some((accepted) => accepted === value);
}

export function sniffImageType(head: Uint8Array): AcceptedImageType | null {
  if (
    head.length >= 3 &&
    head[0] === 0xff &&
    head[1] === 0xd8 &&
    head[2] === 0xff
  ) {
    return "image/jpeg";
  }
  if (
    head.length >= 8 &&
    head[0] === 0x89 &&
    head[1] === 0x50 &&
    head[2] === 0x4e &&
    head[3] === 0x47 &&
    head[4] === 0x0d &&
    head[5] === 0x0a &&
    head[6] === 0x1a &&
    head[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    head.length >= 12 &&
    head[0] === 0x52 &&
    head[1] === 0x49 &&
    head[2] === 0x46 &&
    head[3] === 0x46 &&
    head[8] === 0x57 &&
    head[9] === 0x45 &&
    head[10] === 0x42 &&
    head[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export async function sniffImageFile(
  file: Blob,
): Promise<AcceptedImageType | null> {
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  return sniffImageType(head);
}

export function isSvgBytes(head: Uint8Array): boolean {
  const text = new TextDecoder().decode(head.slice(0, 512)).trimStart();
  return text.startsWith("<svg") || text.startsWith("<?xml");
}

const SVG_DANGER =
  /<script|\bon\w+\s*=|javascript:|data:text\/html|<foreignObject|<!ENTITY|<!DOCTYPE\s|href\s*=\s*["']\s*javascript:/i;

export function svgHasDangerousContent(bytes: Uint8Array): boolean {
  const text = new TextDecoder().decode(bytes);
  return SVG_DANGER.test(text);
}

const uploadResponseSchema = z.object({ fileName: z.string() });

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export async function assertValidImageFile(
  file: File,
  opts: { allowSvg: boolean; checkMimeType?: boolean },
): Promise<void> {
  if (opts.checkMimeType && !isAcceptedImageType(file.type))
    throw new Error("Invalid file type. Use JPG, PNG or WebP.");
  if (file.size > MAX_IMAGE_BYTES) throw new Error("File too large (max 5MB).");
  const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  const raster = (await sniffImageFile(file)) !== null;
  const svg = opts.allowSvg && isSvgBytes(head);
  if (!raster && !svg)
    throw new Error(
      opts.allowSvg
        ? "Invalid image file. Use JPG, PNG, WebP or SVG."
        : "Invalid image file. Use JPG, PNG or WebP.",
    );
  if (svg) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (svgHasDangerousContent(bytes))
      throw new Error("SVG contains scripts or unsafe content.");
  }
}

export async function uploadImageFile(
  file: File,
  kind: string,
): Promise<{ fileName: string }>;
export async function uploadImageFile<S extends z.ZodTypeAny>(
  file: File,
  kind: string,
  schema: S,
): Promise<z.infer<S>>;
export async function uploadImageFile(
  file: File,
  kind: string,
  schema: z.ZodTypeAny = uploadResponseSchema,
): Promise<unknown> {
  const form = new FormData();
  form.append("file", file);
  form.append("kind", kind);
  const res = await fetch("/api/images", {
    method: "POST",
    credentials: "include",
    body: form,
  });
  if (!res.ok) throw new Error(await res.text().catch(() => "Upload failed"));
  const data: unknown = await res.json().catch(() => null);
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new Error("Upload failed");
  return parsed.data;
}

export function uploadedFileUrl(fileName: string): string {
  return `/api/files/${fileName}`;
}
