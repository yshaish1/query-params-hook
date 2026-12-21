import { existsSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// In the repo, use the source. On StackBlitz this folder stands alone and uses the npm package.
const source = `${import.meta.dirname}/../src/index.ts`;

export default defineConfig({
  plugins: [react()],
  base: "./",
  resolve: { alias: existsSync(source) ? { "query-params-hook": source } : {} },
});
