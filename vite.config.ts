import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { boneyardPlugin } from "boneyard-js/vite";
import { nitro } from "nitro/vite";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [
      nitro({
        // Bun locally/in Docker; Vercel preset on Vercel (VERCEL env is set
        // by their build infra). Forcing "bun" on Vercel yields no bound
        // function -> NOT_FOUND on every route.
        preset: process.env.VERCEL ? "vercel" : "bun",
        // Hardening headers via Nitro rules; src/server.ts fetch is bypassed by Nitro's renderer.
        routeRules: {
          "/**": {
            headers: {
              "content-security-policy": "frame-ancestors 'self'",
              "x-frame-options": "SAMEORIGIN",
              "x-content-type-options": "nosniff",
              "referrer-policy": "strict-origin-when-cross-origin",
            },
          },
          // SVG sandbox must win over the /** frame-ancestors rule above
          // (Nitro would otherwise keep the wildcard CSP and drop this one).
          "/api/files/**.svg": {
            headers: {
              "content-security-policy": "default-src 'none'; sandbox",
            },
          },
        },
      }),
      tailwindcss(),
      // Dev-only: captures real DOM layouts into bones on HMR. Production
      // builds serve the committed registry (src/bones) with no capture.
      ...(mode === "development"
        ? [boneyardPlugin({ skipInitial: true })]
        : []),
      tanstackStart({
        server: { entry: "./src/server.ts" },
      }),
      // React Compiler (Rust port via oxc-transform-react). Optimizes
      // component renders automatically; manual memoization stays valid.
      viteReact({ compiler: true }),
    ],
    resolve: { tsconfigPaths: true },
    server: {
      port: Number(env.PORT),
      allowedHosts: env.BETTER_AUTH_URL
        ? [new URL(env.BETTER_AUTH_URL).hostname]
        : [],
    },
  };
});
