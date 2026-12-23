/// <reference types="vite/client" />
import type { QueryClient } from "@tanstack/react-query";
import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouterState,
} from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import type { ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { checkAuth } from "@/lib/auth-guards";
import { SiteFooter } from "@/components/layout/SiteFooter";
import "@/lib/boneyard";
import appCss from "../styles.css?url";

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
}>()({
  beforeLoad: async () => {
    const user = await checkAuth();
    return { user };
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        content: "width=device-width, initial-scale=1",
        name: "viewport",
      },
      { title: "kad-kanvas. Self-hosted invitation editor" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      {
        rel: "apple-touch-icon",
        sizes: "180x180",
        href: "/apple-touch-icon.png",
      },
      {
        rel: "icon",
        type: "image/png",
        sizes: "32x32",
        href: "/favicon-32x32.png",
      },
      {
        rel: "icon",
        type: "image/png",
        sizes: "16x16",
        href: "/favicon-16x16.png",
      },
      { rel: "icon", href: "/favicon.ico" },
    ],
  }),
  component: RootComponent,
  shellComponent: RootDocument,
  notFoundComponent: NotFoundPage,
});

function NotFoundPage() {
  return (
    <main className="grid flex-1 place-items-center p-6 text-center">
      <div className="grid gap-3">
        <h1 className="font-serif text-2xl font-semibold">Not found</h1>
        <p className="text-sm text-muted-foreground">
          This page does not exist.
        </p>
        <Link className="text-sm underline" to="/">
          Go home
        </Link>
      </div>
    </main>
  );
}

const FOOTER_HIDDEN_PREFIXES = ["/card/", "/c/"] as const;

function RootComponent() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const hideFooter = FOOTER_HIDDEN_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix),
  );
  return (
    <div className="flex min-h-[100dvh] flex-col">
      <div className="flex flex-1 flex-col">
        <Outlet />
      </div>
      {!hideFooter && <SiteFooter />}
    </div>
  );
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body className="font-sans antialiased">
        <TooltipProvider>
          {children}
          <Toaster />
        </TooltipProvider>
        {import.meta.env.DEV && (
          <TanStackRouterDevtools position="bottom-right" />
        )}
        <Scripts />
      </body>
    </html>
  );
}
