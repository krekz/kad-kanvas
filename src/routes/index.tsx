import { createFileRoute, redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getUserCount } from "@/lib/auth-guards";

const resolveHome = createServerFn({ method: "GET" }).handler(
  async (): Promise<"setup" | "login" | "cards"> => {
    const [{ getRequestHeaders }, { getAuth }] = await Promise.all([
      import("@tanstack/react-start/server"),
      import("@/lib/auth.server"),
    ]);
    const headers = getRequestHeaders();
    const auth = getAuth();
    const [session, count] = await Promise.all([
      auth.api.getSession({ headers }),
      getUserCount(),
    ]);
    if (session?.user) return "cards";
    return count === 0 ? "setup" : "login";
  },
);

export const Route = createFileRoute("/")({
  beforeLoad: async () => {
    const dest = await resolveHome();
    const paths = {
      cards: "/cards",
      login: "/login",
      setup: "/setup",
    } as const;
    throw redirect({ to: paths[dest] });
  },
});
