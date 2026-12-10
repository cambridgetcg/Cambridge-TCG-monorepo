import crypto from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { constantTimeCompare, decrypt, encrypt, needsReencryption } from "~/shopify/encryption.server";

// Legacy v1 stored-token format (written before v2 HKDF-SHA256):
// base64(salt 64 | iv 16 | tag 16 | ciphertext), AES-256-GCM, with the key
// PBKDF2-SHA256(master key, salt, 100000, 32) and the master key
// PBKDF2-SHA256(ENCRYPTION_SECRET, hex ENCRYPTION_SALT, 100000, 32).
// Kept here independently so decrypt() can never strand existing Session rows.
const ALGORITHM = "aes-256-gcm";
const V1_SALT_LENGTH = 64;
const V1_IV_LENGTH = 16;
const V2_SALT_LENGTH = 16;
const V2_IV_LENGTH = 12;
const TAG_LENGTH = 16;
const KEY_LENGTH = 32;
const ITERATIONS = 100000;

// The test secret and salt from test/setup.ts.
const SECRET = "test-encryption-secret";
const SALT_HEX = "00112233445566778899aabbccddeeff";

function masterKey(secret = SECRET, saltHex = SALT_HEX): Buffer {
  return crypto.pbkdf2Sync(secret, Buffer.from(saltHex, "hex"), ITERATIONS, KEY_LENGTH, "sha256");
}

function oldAppEncrypt(text: string, secret = SECRET, saltHex = SALT_HEX): string {
  const salt = crypto.randomBytes(V1_SALT_LENGTH);
  const iv = crypto.randomBytes(V1_IV_LENGTH);
  const key = crypto.pbkdf2Sync(masterKey(secret, saltHex), salt, ITERATIONS, KEY_LENGTH, "sha256");
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([salt, iv, cipher.getAuthTag(), ciphertext]).toString("base64");
}

describe("token encryption", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("runs on the test secret and salt", () => {
    expect(process.env.ENCRYPTION_SECRET).toBe(SECRET);
    expect(process.env.ENCRYPTION_SALT).toBe(SALT_HEX);
  });

  it("writes v2 HKDF-SHA256 envelopes with 12-byte GCM IVs and round-trips", () => {
    const token = "shpat_integration_test_token";
    const stored = encrypt(token);

    expect(stored.startsWith("v2:")).toBe(true);
    expect(stored).not.toContain(token);
    const payload = Buffer.from(stored.slice("v2:".length), "base64");
    expect(payload.length).toBe(V2_SALT_LENGTH + V2_IV_LENGTH + TAG_LENGTH + Buffer.byteLength(token));
    expect(decrypt(stored)).toBe(token);
    expect(needsReencryption(stored)).toBe(false);
    // Fresh salt & IV on every call produce distinct ciphertexts
    expect(encrypt(token)).not.toBe(stored);
  });

  it("reads legacy v1 tokens written by apps/rewardspro and marks them for re-encryption", () => {
    const token = "a stored token, with ünïcode";
    const legacy = oldAppEncrypt(token);
    expect(legacy.startsWith("v2:")).toBe(false);
    expect(decrypt(legacy)).toBe(token);
    expect(needsReencryption(legacy)).toBe(true);
  });

  it("supports zero-downtime key rotation via ENCRYPTION_SECRET_PREVIOUS for both v2 and v1", () => {
    const sampleV2 = "sample-test-value-v2";
    const sampleV1 = "sample-test-value-v1";
    const storedV2 = encrypt(sampleV2);
    const storedV1 = oldAppEncrypt(sampleV1);

    vi.stubEnv("ENCRYPTION_SECRET_PREVIOUS", SECRET);
    vi.stubEnv("ENCRYPTION_SALT_PREVIOUS", SALT_HEX);
    vi.stubEnv("ENCRYPTION_SECRET", "test-rotated-secret-2026");
    vi.stubEnv("ENCRYPTION_SALT", "ffeeddccbbaa99887766554433221100");

    expect(decrypt(storedV2)).toBe(sampleV2);
    expect(needsReencryption(storedV2)).toBe(true);
    expect(decrypt(storedV1)).toBe(sampleV1);
    expect(needsReencryption(storedV1)).toBe(true);

    const fresh = encrypt("sample-test-under-new-key");
    expect(decrypt(fresh)).toBe("sample-test-under-new-key");
    expect(needsReencryption(fresh)).toBe(false);
  });

  it("rejects tampered v2 ciphertexts", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const stored = encrypt("sample-test-tamper-check");
    const raw = Buffer.from(stored.slice("v2:".length), "base64");
    raw[raw.length - 1] ^= 0xff;
    const tampered = `v2:${raw.toString("base64")}`;
    expect(() => decrypt(tampered)).toThrow("Failed to decrypt data");
    expect(needsReencryption(tampered)).toBe(false);
  });

  it("does not stall the event loop with per-call PBKDF2", () => {
    // Prime master key cache once
    encrypt("warmup");
    const start = performance.now();
    for (let i = 0; i < 50; i++) {
      const c = encrypt(`sample-test-fast-${i}`);
      expect(decrypt(c)).toBe(`sample-test-fast-${i}`);
    }
    const elapsedMs = performance.now() - start;
    expect(elapsedMs).toBeLessThan(500);
  });
});

describe("constantTimeCompare", () => {
  it("matches equal strings and rejects unequal ones of any length or UTF-8 width without throwing", () => {
    expect(constantTimeCompare("Bearer secret-123", "Bearer secret-123")).toBe(true);
    expect(constantTimeCompare("", "")).toBe(true);
    expect(constantTimeCompare("Bearer secret-123", "Bearer secret-124")).toBe(false);
    expect(constantTimeCompare("short", "much-longer-value")).toBe(false);
    // Same JS string .length (1), different UTF-8 byte lengths (2 vs 1): must not throw RangeError
    expect(constantTimeCompare("é", "a")).toBe(false);
    expect(constantTimeCompare("🔐", "🔐")).toBe(true);
  });
});
