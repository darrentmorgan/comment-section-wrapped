import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  esbuild: { jsx: "automatic" },
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  // most tests cover the live tool; demoOnly.test.ts turns the switch off
  test: { include: ["src/**/*.test.ts"], environment: "node", env: { NEXT_PUBLIC_LIVE_TOOL: "on" } },
});
