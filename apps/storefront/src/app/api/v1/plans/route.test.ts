import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ query: vi.fn(), transaction: vi.fn() }));
import { GET } from "./route";

type Plan = { id: string; sign_ups: string; new_accounts: string };
const plans = async () => (await (await GET()).json()).data.plans as Plan[];

beforeEach(() => {
  vi.stubEnv("DATA_API_PLANS_PUBLISHED", "on");
  vi.stubEnv("DATA_API_CHECKOUT_INTAKE", "live");
  vi.stubEnv("DATA_API_COLLECTOR_SIGN_UPS", "open");
});
afterEach(() => vi.unstubAllEnvs());

describe("GET /api/v1/plans and new accounts", () => {
  it("says beside each plan's sign_ups whether anyone new can get an account first", async () => {
    vi.stubEnv("ACCOUNT_ADMISSION_MODE", "paused");
    const closed = await plans();
    expect(closed.map((plan) => plan.new_accounts)).toEqual(["closed", "closed", "closed", "closed"]);
    vi.stubEnv("ACCOUNT_ADMISSION_MODE", "reviewed-adult-terms-v1");
    const open = await plans();
    expect(open.map((plan) => plan.new_accounts)).toEqual(["open", "open", "open", "open"]);
    // The switch moves nothing a reader already relies on: sign_ups is about people who have an account.
    const rest = (list: Plan[]) => list.map((plan) => ({ ...plan, new_accounts: null }));
    expect(rest(closed)).toEqual(rest(open));
    expect(closed.find((plan) => plan.id === "free")!.sign_ups).toBe("open");
  });
});
