import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { getDb } from "../db/client.server";
import { user } from "../db/schema";
import { eq } from "drizzle-orm";
import { getAuth, userCount } from "./auth.server";

type SessionUser = { id: string; email: string; name: string };

export const checkAuth = createServerFn({ method: "GET" }).handler(
  async (): Promise<SessionUser | null> => {
    const headers = getRequestHeaders();
    const auth = getAuth();
    const session = await auth.api.getSession({ headers });
    if (!session?.user) return null;
    const rows = await getDb()
      .select({ id: user.id, email: user.email, name: user.name })
      .from(user)
      .where(eq(user.id, session.user.id))
      .limit(1);
    return rows[0] ?? null;
  },
);

export const getUserCount = createServerFn({ method: "GET" }).handler(
  async (): Promise<number> => {
    return userCount();
  },
);
