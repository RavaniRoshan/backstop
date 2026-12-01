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

export default defineConfig({
  plugins: [react()],
  base: "/",
  resolve: {
    alias: {
      "@": resolve(root, "src"),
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
});
