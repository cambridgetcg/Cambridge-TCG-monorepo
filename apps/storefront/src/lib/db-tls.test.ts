import { X509Certificate } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createDb } from "@cambridge-tcg/db";
import { RDS_US_EAST_1_CA, rdsTls } from "@cambridge-tcg/db/tls";

const rds = "postgresql://u@example.abc123.us-east-1.rds.amazonaws.com:5432/app";
const verified = { ca: RDS_US_EAST_1_CA, rejectUnauthorized: true };

describe("rdsTls", () => {
  it("verifies the server on RDS hosts, whatever the URL's sslmode says", () => {
    expect(rdsTls(rds)).toEqual(verified);
    expect(rdsTls(`${rds}?sslmode=no-verify`)).toEqual(verified);
  });

  it("leaves other hosts to the caller", () => {
    for (const url of [
      "postgres://u@127.0.0.1:5432/app",
      "postgres://u@db.example.com/app",
      "postgres://u@x.eu-west-2.rds.amazonaws.com/app",
      "postgres://u@x.proxy-abc123.us-east-1.rds.amazonaws.com/app",
      "postgres://u@us-east-1.rds.amazonaws.com.example.com/app",
      "not a url",
    ]) {
      expect(rdsTls(url), url).toBeUndefined();
    }
  });

  it("carries three self-signed Amazon roots with years left", () => {
    const pems = RDS_US_EAST_1_CA.match(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/g) ?? [];
    const certs = pems.map((pem) => new X509Certificate(pem));
    expect(certs).toHaveLength(3);
    for (const cert of certs) {
      expect(cert.ca).toBe(true);
      expect(cert.subject).toContain("Amazon RDS us-east-1 Root CA");
      expect(cert.verify(cert.publicKey)).toBe(true);
      expect(new Date(cert.validTo).getUTCFullYear()).toBeGreaterThan(2060);
    }
  });
});

describe("createDb", () => {
  // postgres.js connects lazily, so building a client opens no connection.
  const sslOf = (options: Parameters<typeof createDb>[0]) => createDb(options).client.options.ssl;

  it("uses verified TLS for RDS even when the URL asks for less", () => {
    expect(sslOf({ url: rds })).toEqual(verified);
    expect(sslOf({ url: `${rds}?sslmode=require` })).toEqual(verified);
  });

  it("keeps the old default elsewhere and still honours an explicit choice", () => {
    expect(sslOf({ url: "postgres://u@db.example.com/app" })).toBe("require");
    expect(sslOf({ url: rds, ssl: false })).toBe(false);
  });
});
