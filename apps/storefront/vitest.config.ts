import { defineConfig } from "vitest/config";
import path from "path";
import { testWorkers } from "../../scripts/disk-floor";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    globalSetup: path.resolve(__dirname, "../../scripts/disk-floor.ts"),
    maxWorkers: testWorkers(),
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
