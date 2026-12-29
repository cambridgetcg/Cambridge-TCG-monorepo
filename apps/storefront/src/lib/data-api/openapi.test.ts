import { describe, expect, it } from "vitest";
import { MEMBER_KEY_EXPIRES_HEADER } from "./key-refusal";
import { DATA_API_OPENAPI_PATHS, DATA_API_OPENAPI_TAGS, withDataApiOperations } from "./openapi";

const spec = { tags: [] as { name: string; description: string }[], paths: {}, components: { schemas: {} } };
const tag = (env: Record<string, string | undefined>) => withDataApiOperations(spec, env as NodeJS.ProcessEnv).tags.find((entry) => entry.name === "market-data");

// The plan catalogue can be published before the reads (DATA_API_PLANS_PUBLISHED
// without DATA_API_READS); its tag must not offer keyed reads that answer 404.
describe("market-data tag", () => {
  it("describes keyed derived reads only while they are published", () => {
    expect(tag({})).toBeUndefined();
    expect(tag({ DATA_API_PLANS_PUBLISHED: "on" })).toEqual(DATA_API_OPENAPI_TAGS.catalogue);
    expect(tag({ DATA_API_PLANS_PUBLISHED: "on" })!.description).not.toMatch(/member data key|reference prices|indices|premiums/);
    for (const env of [{ DATA_API_READS: "on" }, { DATA_API_READS: "on", DATA_API_PLANS_PUBLISHED: "on" }]) {
      expect(tag(env)).toEqual(DATA_API_OPENAPI_TAGS.reads);
      expect(tag(env)!.description).toContain("read with a member data key");
    }
  });
});

// authenticateDataApi stands before each of them, and rateLimitHeaders sends it.
it("names the key's end header at every address that takes a key", () => {
  const keyed = Object.entries(DATA_API_OPENAPI_PATHS).flatMap(([path, methods]) =>
    Object.values(methods).filter((operation) => operation.security.length > 0).map((operation) => [path, operation.description] as const));
  expect(keyed.length).toBeGreaterThan(5);
  for (const [path, description] of keyed) expect(description, path).toContain(MEMBER_KEY_EXPIRES_HEADER);
});
