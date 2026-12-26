/** Existing material class names remain usable after the plain UI redesign. */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const read = (name: string) => readFileSync(join(here, name), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const globals = read("globals.css");

describe("plain shared materials", () => {

  it("preserves keyboard focus, explicit text mode and reduced motion", () => {
    expect(globals).toMatch(/:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--color-accent\)/);
    expect(globals).toMatch(/body\.text-mode\s*\{[^}]*color-scheme:\s*light/);
    expect(globals).toMatch(/body\.text-mode :focus-visible\s*\{[^}]*outline-color:\s*black !important/);
    expect(globals).toContain("@media (prefers-reduced-motion: reduce)");
    expect(globals).toContain("scroll-behavior: auto !important");
  });
});
