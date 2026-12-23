import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { betterAuth } from "better-auth";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { count, eq } from "drizzle-orm";
import { getDb } from "../db/client.server";
import { user } from "../db/schema";
import { betterAuthSecret, betterAuthUrl } from "./env.server";

declare global {
  var __kadKanvasAuth: ReturnType<typeof createAuth> | undefined;
}

// Acquired in before, released in after, so the insert lands inside the lock.
let signupGate: Promise<unknown> = Promise.resolve();
let pendingSignupRelease: (() => void) | null = null;

function acquireSignupLock(): Promise<() => void> {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  const acquired = signupGate.then(() => release);
  signupGate = signupGate.then(() => held);
  return acquired;
}

function releaseSignupLock(): void {
  const release = pendingSignupRelease;
  pendingSignupRelease = null;
  release?.();
}

function createAuth() {
  const db = getDb();
  return betterAuth({
    appName: "kad-kanvas",
    baseURL: betterAuthUrl(),
    secret: betterAuthSecret(),
    database: drizzleAdapter(db, { provider: "pg" }),
    emailAndPassword: {
      enabled: true,
      // Runtime hook is the real gate; static disableSignUp would block first setup.
      autoSignIn: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-up/email") return;
        pendingSignupRelease = await acquireSignupLock();
        let countValue: number;
        try {
          const rows = await db.select({ value: count() }).from(user).limit(1);
          countValue = rows[0]?.value ?? 0;
        } catch (error) {
          // Errors skip after; release here.
          releaseSignupLock();
          throw error;
        }
        if (countValue > 0) {
          releaseSignupLock();
          throw new APIError("BAD_REQUEST", {
            message: "Registration is closed.",
            code: "REGISTRATION_CLOSED",
          });
        }
      }),
      after: createAuthMiddleware((ctx) => {
        if (ctx.path === "/sign-up/email") releaseSignupLock();
        return Promise.resolve();
      }),
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
    plugins: [tanstackStartCookies()],
  });
}

export function getAuth() {
  if (!globalThis.__kadKanvasAuth) globalThis.__kadKanvasAuth = createAuth();
  return globalThis.__kadKanvasAuth;
}

export async function getSessionUser(request: Request) {
  const auth = getAuth();
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) return null;
  const rows = await getDb()
    .select({ id: user.id, email: user.email, name: user.name })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1);
  return rows[0] ?? null;
}

export async function userCount(): Promise<number> {
  const rows = await getDb().select({ value: count() }).from(user).limit(1);
  return rows[0]?.value ?? 0;
}
