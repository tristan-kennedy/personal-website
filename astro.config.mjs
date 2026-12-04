// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import agents from "./src/agents/integration.ts";
import feed from "./src/lib/feed.ts";
import { site } from "./src/lib/site.ts";

export default defineConfig({
  site: site.origin,
  compressHTML: true,
  trailingSlash: "always",
  prefetch: { prefetchAll: true },
  integrations: [agents(), feed()],
  vite: {
    plugins: [tailwindcss()],
  },
});
