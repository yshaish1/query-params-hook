import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts"],
  // Same folder and file name as 1.x, so imports of query-params-hook/lib/index.js still work.
  outDir: "lib",
  format: ["esm", "cjs"],
  platform: "neutral",
  target: "es2017",
  dts: true,
  minify: true,
});
