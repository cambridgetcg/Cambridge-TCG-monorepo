import { configDefaults, defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import { testWorkers } from "../../scripts/disk-floor";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    exclude: [...configDefaults.exclude, "e2e/**"],
    globalSetup: fileURLToPath(new URL("../../scripts/disk-floor.ts", import.meta.url)),
    maxWorkers: testWorkers(),
  },
});
