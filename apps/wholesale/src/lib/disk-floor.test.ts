/** The free-disk check itself is tested in the storefront, src/lib/disk-floor.test.ts. */
import { existsSync } from "node:fs";
import { isAbsolute } from "node:path";
import { expect, it } from "vitest";
import vitestConfig from "../../vitest.config";

it("vitest finds the check from any folder", () => {
  // Vitest looks for a relative path from the folder it runs in, not from the config.
  const file = String(vitestConfig.test?.globalSetup);
  expect(isAbsolute(file)).toBe(true);
  expect(existsSync(file)).toBe(true);
});
