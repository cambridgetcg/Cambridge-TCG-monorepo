import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ query: vi.fn(), auth: vi.fn() }));
vi.mock("@/lib/db", () => ({ query: mocks.query, transaction: vi.fn() }));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/admin/auth", () => ({ isAdmin: async () => false }));

const ID = "123e4567-e89b-42d3-a456-426614174000";
const OTHER = "123e4567-e89b-42d3-a456-426614174111";
const MEMBER = "123e4567-e89b-42d3-a456-426614174099";

// The routes, the data layer and the presign step are the real ones; signing needs no network.
const surfaces = [
  {
    name: "auction image", folder: ID, other: OTHER, insert: "INSERT INTO auction_images",
    register: async () => (await import("@/app/api/auctions/[id]/images/route")).POST,
    presign: async () => (await import("@/lib/auction/s3")).getPresignedUploadUrl(ID, "image/jpeg"),
  },
  {
    name: "trade photo", folder: `trade-photos/${ID}`, other: `trade-photos/${OTHER}`, insert: "INSERT INTO trade_photos",
    register: async () => (await import("@/app/api/market/trades/[id]/photos/route")).POST,
    presign: async () => (await import("@/lib/market/photos")).getTradePhotoUploadUrl(ID, "image/jpeg"),
  },
  {
    name: "dispute evidence", folder: `disputes/${ID}`, other: `disputes/${OTHER}`, insert: "INSERT INTO dispute_evidence",
    register: async () => (await import("@/app/api/trust/disputes/[id]/evidence/route")).POST,
    presign: async () => (await import("@/lib/auction/s3")).getPresignedUploadUrl(`disputes/${ID}`, "image/jpeg"),
  },
];

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("AWS_ACCESS_KEY_ID", "test-access-key");
  vi.stubEnv("AWS_SECRET_ACCESS_KEY", "test-secret-key");
  mocks.auth.mockReset().mockResolvedValue({ user: { id: MEMBER } });
  mocks.query.mockReset().mockResolvedValue({ rows: [{ id: "row", seller_user_id: MEMBER, seller_id: MEMBER, buyer_id: MEMBER }] });
});
afterEach(() => { vi.unstubAllEnvs(); });

describe.each(surfaces)("registering an uploaded $name", ({ folder, other, insert, register, presign }) => {
  const send = async (body: Record<string, unknown>) => {
    const request = new Request("https://cambridgetcg.com/x", { method: "POST", body: JSON.stringify(body) });
    return (await register())(request as never, { params: Promise.resolve({ id: ID }) });
  };
  const stored = () => mocks.query.mock.calls.filter(([sql]) => String(sql).includes(insert)).map(([, params]) => params as unknown[]);

  it.each([
    ["the default bucket", undefined, undefined],
    ["a configured bucket and region", " another-bucket\n", "eu-west-2 "],
  ])("stores the issued key and the address the presign step gave, on %s", async (_, bucket, region) => {
    vi.stubEnv("AUCTION_S3_BUCKET", bucket);
    vi.stubEnv("AWS_REGION", region);
    const { s3Key, imageUrl } = await presign();
    const response = await send({ s3Key, url: "https://tracker.example/pixel.gif" });
    expect(response.ok).toBe(true);
    expect(stored()).toHaveLength(1);
    expect(stored()[0]).toEqual(expect.arrayContaining([s3Key, imageUrl]));
    expect(JSON.stringify(stored())).not.toContain("tracker.example");
  });

  it("refuses a key from anywhere else, and stores nothing", async () => {
    const keys = [
      `${other}/photo.jpg`, `avatars/${MEMBER}/photo.jpg`, "photo.jpg", folder, `${folder}/`,
      `${folder}/../photo.jpg`, `${folder}/%2e%2e/photo.jpg`, `${folder}/..\\photo.jpg`, 7,
    ];
    for (const s3Key of keys) {
      const response = await send({ s3Key, url: "https://tracker.example/pixel.gif" });
      expect(response.status, String(s3Key)).toBe(400);
    }
    expect(stored()).toEqual([]);
  });
});
