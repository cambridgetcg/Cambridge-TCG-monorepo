import { describe, expect, it } from "vitest";
import { dataApiAsksBusinessUse, dataApiSignUps } from "./posture";

const live = { DATA_API_CHECKOUT_INTAKE: "live" } as unknown as NodeJS.ProcessEnv;
const at = (iso: string) => Date.parse(iso);

describe("dataApiSignUps", () => {
  it("pauses new Collector sign-ups early enough that no Checkout page can be paid in 2027", () => {
    expect(dataApiSignUps("collector", live, at("2026-12-22T12:00:00Z"))).toBe("open");
    expect(dataApiSignUps("collector", live, at("2026-12-31T22:59:59Z"))).toBe("open");
    expect(dataApiSignUps("collector", live, at("2026-12-31T23:00:00Z"))).toBe("paused");
    expect(dataApiSignUps("collector", live, at("2027-06-01T00:00:00Z"))).toBe("paused");
  });

  it("pauses no other plan", () => {
    for (const plan of ["free", "pro", "business"] as const) expect(dataApiSignUps(plan, live, at("2027-01-15T00:00:00Z"))).toBe("open");
  });

  it("lifts only on the exact word", () => {
    const now = at("2027-01-15T00:00:00Z");
    expect(dataApiSignUps("collector", { ...live, DATA_API_COLLECTOR_SIGN_UPS: "open " }, now)).toBe("open");
    for (const value of ["", "on", "true", "closed"]) expect(dataApiSignUps("collector", { ...live, DATA_API_COLLECTOR_SIGN_UPS: value }, now)).toBe("paused");
  });

  it("calls paid plans closed while live checkout is, whatever the date", () => {
    for (const intake of [undefined, "closed", "test"]) {
      const env = { DATA_API_CHECKOUT_INTAKE: intake } as unknown as NodeJS.ProcessEnv;
      expect(dataApiSignUps("collector", env, at("2027-01-15T00:00:00Z"))).toBe("closed");
      expect(dataApiSignUps("pro", env, at("2026-12-22T00:00:00Z"))).toBe("closed");
      expect(dataApiSignUps("free", env, at("2026-12-22T00:00:00Z"))).toBe("open");
    }
  });
});

describe("dataApiAsksBusinessUse", () => {
  it("asks Pro and Business buyers from the moment Collector pauses, and nobody else", () => {
    const [before, from] = [at("2026-12-31T22:59:59Z"), at("2026-12-31T23:00:00Z")];
    for (const plan of ["pro", "business"] as const) {
      expect(dataApiAsksBusinessUse(plan, live, before)).toBe(false);
      expect(dataApiAsksBusinessUse(plan, live, from)).toBe(true);
      // Reopening Collector does not stop the question.
      expect(dataApiAsksBusinessUse(plan, { ...live, DATA_API_COLLECTOR_SIGN_UPS: "open" }, from)).toBe(true);
    }
    for (const plan of ["free", "collector"] as const) expect(dataApiAsksBusinessUse(plan, live, from)).toBe(false);
  });

  it("asks early in test mode only", () => {
    const early = at("2026-12-23T00:00:00Z");
    for (const [intake, asks] of [["test", true], ["live", false], ["closed", false]] as const) {
      expect(dataApiAsksBusinessUse("pro", { DATA_API_CHECKOUT_INTAKE: intake } as unknown as NodeJS.ProcessEnv, early)).toBe(asks);
    }
  });
});
