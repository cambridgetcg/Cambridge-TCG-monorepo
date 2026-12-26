import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const dbSource = readFileSync(
  fileURLToPath(new URL("./db.ts", import.meta.url)),
  "utf8",
);

describe("Coverage Hunt persistence boundary", () => {
  it("does not import a data writer, classifier, source adapter or pricing module", () => {
    expect(dbSource).not.toMatch(
      /from\s+["'][^"']*(?:wholesale|data-ingest|pricing|classif|archive|source)[^"']*["']/i,
    );
  });

  it("mutates only its own three tables", () => {
    const mutationTargets = Array.from(
      dbSource.matchAll(/\b(?:INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+([a-z_]+)/gi),
      (match) => match[1].toLowerCase(),
    );
    expect(new Set(mutationTargets)).toEqual(
      new Set([
        "coverage_hunt_cases",
        "coverage_hunt_turns",
        "coverage_hunt_chronicle",
      ]),
    );
  });
});
