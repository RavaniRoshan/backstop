import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));

const routes = [
  "dashboard",
  "dashboard/live-traces",
  "dashboard/requests",
  "dashboard/analytics",
  "dashboard/audit-logs",
  "dashboard/budgets",
  "dashboard/policies",
  "dashboard/agents",
  "dashboard/circuit-breakers",
  "dashboard/concurrency",
  "dashboard/providers",
  "dashboard/observability",
  "dashboard/alerts",
  "dashboard/integrations",
  "dashboard/settings",
  "playground",
];

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: "/",
  resolve: {
    alias: {
      "@": resolve(root, "src"),
      // The fixture module is only in the graph when building the demo. A live
      // build resolves this to an empty adapter, so no fixture code is emitted.
      "@workspace": resolve(root, "src/data", mode === "live" ? "live" : "demo"),
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    assetsDir: "console-assets",
    rollupOptions: {
      input: Object.fromEntries(
        routes.map((route) => [
          route.replaceAll("/", "-"),
          resolve(root, route, "index.html"),
        ]),
      ),
    },
  },
}));
