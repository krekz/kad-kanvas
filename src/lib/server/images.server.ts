import { desc, eq } from "drizzle-orm";
import { getDb } from "../../db/client.server";
import { imageAsset } from "../../db/schema";
import { nanoid } from "../id";

export async function listImages() {
  const db = getDb();
  return db.select().from(imageAsset).orderBy(desc(imageAsset.createdAt));
}

export async function getImage(id: string): Promise<{
  id: string;
  fileName: string;
  width: number;
  height: number;
  byteCount: number;
  kind: string;
  storageDriver: string;
  createdAt: Date;
} | null> {
  const db = getDb();
  const rows = await db
    .select()
    .from(imageAsset)
    .where(eq(imageAsset.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function createImage(input: {
  fileName: string;
  width: number;
  height: number;
  byteCount: number;
  kind: string;
  storageDriver?: string;
}) {
  const db = getDb();
  const [row] = await db
    .insert(imageAsset)
    .values({ id: nanoid(12), ...input })
    .returning();
  return row;
}

export async function deleteImage(id: string): Promise<boolean> {
  const db = getDb();
  const rows = await db
    .delete(imageAsset)
    .where(eq(imageAsset.id, id))
    .returning({ id: imageAsset.id });
  return rows.length > 0;
}

export async function getImageByFileName(fileName: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(imageAsset)
    .where(eq(imageAsset.fileName, fileName))
    .limit(1);
  return rows[0] ?? null;
}
