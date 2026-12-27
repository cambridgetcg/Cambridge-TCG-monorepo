import { execFile, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { promisify } from "node:util";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { authUnavailableRefusal, signedActRefusal } from "./refusals";
import { currentDisclosure, disclosureSha256 } from "./signed-act-disclosures";
import { checkBindingJwk, parseSignedAct, verifyActSignature } from "./signed-act-verify";

// The reference signer (examples/agents/held-key-signer.mjs), run as a
// builder would run it: a fresh key pair in a temporary directory, no
// --submit, so no network call. Its acts must pass the store's own parse
// and verify, and neither private half may reach its output.

const SIGNER = resolve(process.cwd(), "../../examples/agents/held-key-signer.mjs");
// Loaded before the signer: any fetch would throw, so a command that
// succeeds made no network call.
const NO_NETWORK = "data:text/javascript,globalThis.fetch=()=>{throw new Error('network call without --submit')}";
const AUD = "https://cambridgetcg.com";
const AGENT = "6f1c2a90-3b7e-4d21-9a55-0c8e4b7d2f13";

let dir: string;
let keyFile: string;
let keygen: { stdout: string; stderr: string; out: { public_jwk: Record<string, string>; kid: string } };

function run(args: string[]): { stdout: string; stderr: string } {
  const stdout = execFileSync(process.execPath, ["--import", NO_NETWORK, SIGNER, ...args], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  return { stdout, stderr: "" };
}

function runWithStderr(args: string[]): { stdout: string; stderr: string; status: number } {
  try {
    const stdout = execFileSync(process.execPath, ["--import", NO_NETWORK, SIGNER, ...args], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return { stdout, stderr: "", status: 0 };
  } catch (error) {
    const failed = error as { stdout: string; stderr: string; status: number };
    return { stdout: failed.stdout, stderr: failed.stderr, status: failed.status };
  }
}

/** The PEM body of the private key, to look for in any output. */
function privateKeyBody(): string {
  return readFileSync(keyFile, "utf8").replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
}

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "held-key-signer-"));
  keyFile = join(dir, "agent-signing-key.pem");
  const { stdout } = run(["keygen", "--key", keyFile]);
  keygen = { stdout, stderr: "", out: JSON.parse(stdout) };
});

afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

function signedAct(args: string[]) {
  const { stdout } = run(["sign", "--key", keyFile, "--agent", AGENT, ...args]);
  const out = JSON.parse(stdout);
  const parsed = parseSignedAct(out.jws, AUD);
  if (!parsed.ok) throw new Error(`refused: ${parsed.detail}`);
  return { out, stdout, act: parsed.act };
}

describe("held-key-signer", () => {
  it("writes the private key to a new 0600 file and prints only the public JWK and its thumbprint", () => {
    expect(statSync(keyFile).mode & 0o777).toBe(0o600);
    const { public_jwk: jwk, kid } = keygen.out;
    expect(Object.keys(jwk)).toEqual(["kty", "crv", "x"]);
    // The store would bind it, under the same thumbprint.
    const binding = checkBindingJwk(JSON.stringify(jwk));
    expect(binding).toMatchObject({ ok: true, thumbprint: kid });
    expect(keygen.stdout).not.toContain(privateKeyBody());
    expect(keygen.stdout).not.toMatch(/"d"|PRIVATE KEY/);
    // It never overwrites a key file.
    const again = runWithStderr(["keygen", "--key", keyFile]);
    expect(again.status).toBe(1);
    expect(again.stderr).toContain("already exists; not overwritten");
    expect(run(["public", "--key", keyFile]).stdout).toBe(keygen.stdout);
  });

  it("signs a signer.check that the store parses and verifies", () => {
    const { out, act, stdout } = signedAct(["--act", "signer.check"]);
    const { publicKey } = checkBindingJwk(JSON.stringify(keygen.out.public_jwk)) as { publicKey: Uint8Array };

    expect(verifyActSignature(act, publicKey)).toBe(true);
    expect(act.header).toEqual({ alg: "Ed25519", typ: "ctcg-act.v1", kid: keygen.out.kid });
    expect(act.payload).toMatchObject({ aud: AUD, act: "signer.check", sub: AGENT, params: {} });
    expect(act.payload.exp - act.payload.iat).toBe(120);
    expect(out.body).toEqual({ act: out.jws, preview: null });
    expect(out.url).toBe(`${AUD}/api/v1/agents/act`);
    expect(stdout).not.toContain(privateKeyBody());
    // A second act carries a fresh jti.
    expect(signedAct(["--act", "signer.check"]).act.payload.jti).not.toBe(act.payload.jti);
  });

  it("signs a key.mint over a usage key it keeps in a 0600 file, printing only the prefix", () => {
    const preview = disclosureSha256(currentDisclosure("key.mint").text);
    const usageFile = join(dir, "usage-key.txt");
    const { out, act, stdout } = signedAct([
      "--act", "key.mint", "--expires", "90d", "--name", "laptop", "--usage-key-out", usageFile, "--preview-sha256", preview,
    ]);
    const { publicKey } = checkBindingJwk(JSON.stringify(keygen.out.public_jwk)) as { publicKey: Uint8Array };
    const token = readFileSync(usageFile, "utf8").trim();

    expect(verifyActSignature(act, publicKey)).toBe(true);
    expect(statSync(usageFile).mode & 0o777).toBe(0o600);
    expect(token).toMatch(/^ctcg_agt_[A-Za-z0-9]{22}$/);
    expect(act.payload.params).toEqual({
      key_sha256: createHash("sha256").update(token, "utf8").digest("hex"),
      key_prefix: token.slice(0, 12),
      expires: "90d",
      name: "laptop",
      preview_sha256: preview,
    });
    expect(out.usage_key_prefix).toBe(token.slice(0, 12));
    expect(stdout).not.toContain(token);
  });

  it("refuses key.mint without a disclosure digest, offline", () => {
    const result = runWithStderr([
      "sign", "--key", keyFile, "--agent", AGENT, "--act", "key.mint", "--expires", "90d", "--usage-key-out", join(dir, "unused.txt"),
    ]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("--preview-sha256 is required without --submit");
  });

  it("signs key.revoke for a usage key or to retire the signing key itself", () => {
    const { publicKey } = checkBindingJwk(JSON.stringify(keygen.out.public_jwk)) as { publicKey: Uint8Array };
    const usage = signedAct(["--act", "key.revoke", "--key-id", "0b9e7c2a-1d4f-4e8b-9a3c-5f6d7e8f9a0b"]);
    const retire = signedAct(["--act", "key.revoke", "--retire"]);

    expect(verifyActSignature(usage.act, publicKey)).toBe(true);
    expect(usage.act.payload.params).toEqual({ key_id: "0b9e7c2a-1d4f-4e8b-9a3c-5f6d7e8f9a0b" });
    expect(verifyActSignature(retire.act, publicKey)).toBe(true);
    expect(retire.act.payload.params).toEqual({ kid: keygen.out.kid });
  });

  it("signs for the audience it is given, which another deployment refuses", () => {
    const { stdout } = run(["sign", "--key", keyFile, "--agent", AGENT, "--act", "signer.check", "--aud", "https://preview.example.test"]);
    const { jws } = JSON.parse(stdout);
    expect(parseSignedAct(jws, "https://preview.example.test").ok).toBe(true);
    expect(parseSignedAct(jws, AUD)).toMatchObject({ ok: false });
  });

  it("uses Node's built-in modules only, and fetches only in submit", () => {
    const source = readFileSync(SIGNER, "utf8");
    const imports = [...source.matchAll(/^import .* from "([^"]+)";$/gm)].map((match) => match[1]);
    expect(imports.length).toBeGreaterThan(0);
    expect(imports.every((name) => name.startsWith("node:"))).toBe(true);
    expect(source.match(/fetch\(/g)).toHaveLength(1);
    expect(source).toMatch(/async function submit\(aud, body\) \{\n\s+const response = await fetch\(/);
    // And the preview command, offline, prints the body instead of sending it.
    expect(JSON.parse(run(["preview", "--act", "key.mint"]).stdout)).toEqual({
      url: `${AUD}/api/v1/agents/act`,
      body: { act: null, preview: "key.mint" },
    });
  });

  describe("with --submit, against a local stand-in for the act door", () => {
    let server: Server;
    let origin: string;
    let mintAnswer: (params: Record<string, string>) => { status: number; body: unknown };
    const received: { act: string | null; preview: string | null }[] = [];
    const preview = disclosureSha256(currentDisclosure("key.mint").text);

    beforeAll(async () => {
      server = createServer((request, response) => {
        let text = "";
        request.on("data", (chunk) => (text += chunk));
        request.on("end", () => {
          const body = JSON.parse(text) as { act: string | null; preview: string | null };
          received.push(body);
          let answer: { status: number; body: unknown };
          if (request.url !== "/api/v1/agents/act") answer = { status: 404, body: {} };
          else if (body.preview) answer = { status: 200, body: { preview: body.preview, disclosure_version: "key.mint/test", disclosure_text: "test disclosure", disclosure_sha256: preview } };
          else {
            const parsed = parseSignedAct(body.act, origin);
            answer = parsed.ok ? mintAnswer(parsed.act.payload.params) : { status: 400, body: { refusal: { reason_code: "act_malformed" } } };
          }
          // A string body stands for a page some proxy sent instead of the door.
          const page = typeof answer.body === "string";
          response.writeHead(answer.status, { "Content-Type": page ? "text/html" : "application/json" });
          response.end(page ? answer.body : JSON.stringify(answer.body));
        });
      });
      await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
      origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    });

    afterAll(() => new Promise<void>((done) => server.close(() => done())));

    const submitMint = (usageFile: string) =>
      promisify(execFile)(
        process.execPath,
        [SIGNER, "sign", "--key", keyFile, "--agent", AGENT, "--act", "key.mint", "--expires", "30d", "--usage-key-out", usageFile, "--aud", origin, "--submit"],
        { cwd: dir, encoding: "utf8" },
      );

    it("reads the preview, then keeps the usage key only after an applied answer with its prefix", async () => {
      mintAnswer = (params) => ({ status: 200, body: { act: "key.mint", outcome: "applied", key: { key_prefix: params.key_prefix } } });
      const usageFile = join(dir, "kept.txt");
      const { stdout } = await submitMint(usageFile);

      expect(received.at(-2)).toEqual({ act: null, preview: "key.mint" });
      expect(JSON.parse(stdout)).toMatchObject({ act: "key.mint", status: 200, answer: { outcome: "applied" } });
      expect(existsSync(usageFile)).toBe(true);
      expect(stdout).not.toContain(readFileSync(usageFile, "utf8").trim());
    });

    it.each([
      ["key_cap_reached", 409, signedActRefusal("key_cap_reached")],
      ["signed_acts_closed", 503, signedActRefusal("signed_acts_closed")],
      ["auth_unavailable before any write", 503, authUnavailableRefusal("not_applied")],
    ])("deletes the usage key when the refusal says the act was not applied: %s", async (name, status, refusal) => {
      mintAnswer = () => ({ status, body: { error: "refused", refusal } });
      const usageFile = join(dir, `refused ${name}.txt`);
      const { stdout, stderr } = await submitMint(usageFile);
      expect(JSON.parse(stdout)).toMatchObject({ status, answer: { refusal: { effect: refusal.effect } } });
      expect(stderr).toContain(`Not minted: ${usageFile} was deleted`);
      expect(existsSync(usageFile)).toBe(false);
    });

    it.each([
      ["an HTML 504", 504, "<html><body>504 Gateway Time-out</body></html>"],
      ["auth_unavailable after a failed transaction", 503, { error: "unavailable", refusal: authUnavailableRefusal("unknown") }],
      ["act_replayed", 409, { error: "replayed", refusal: signedActRefusal("act_replayed") }],
      ["a refusal without an effect", 409, { error: "cap", refusal: { reason_code: "key_cap_reached" } }],
      ["applied with another prefix", 200, { act: "key.mint", outcome: "applied", key: { key_prefix: "ctcg_agt_zzz" } }],
    ])("keeps the usage key when the answer leaves the outcome unknown: %s", async (name, status, body) => {
      mintAnswer = () => ({ status, body });
      const usageFile = join(dir, `unknown ${name}.txt`);
      const { stdout, stderr } = await submitMint(usageFile);
      expect(existsSync(usageFile)).toBe(true);
      expect(stderr).toContain("Outcome unknown");
      expect(stderr).toContain(usageFile);
      expect(stderr).toContain("signer.check");
      expect(stderr).not.toMatch(/Not minted|Minted\./);
      expect(stdout + stderr).not.toContain(readFileSync(usageFile, "utf8").trim());
    });
  });

  describe("with --submit, against a door that redirects", () => {
    // The audience answers 307 to another origin, which would answer
    // "applied" to anything; the signer must not take the act there.
    const elsewhere: string[] = [];
    let redirecting: Server;
    let other: Server;
    let audience: string;
    const listen = (server: Server) => new Promise<string>((done) => server.listen(0, "127.0.0.1", () => done(`http://127.0.0.1:${(server.address() as AddressInfo).port}`)));

    beforeAll(async () => {
      other = createServer((request, response) => {
        let text = "";
        request.on("data", (chunk) => (text += chunk));
        request.on("end", () => {
          elsewhere.push(`${request.method} ${request.url}`);
          const body = JSON.parse(text || "{}") as { act?: string | null; preview?: string | null };
          const params = body.act ? (JSON.parse(Buffer.from(body.act.split(".")[1], "base64url").toString()).params as Record<string, string>) : {};
          response.writeHead(200, { "Content-Type": "application/json" });
          response.end(JSON.stringify({ act: "key.mint", outcome: "applied", key: { key_prefix: params.key_prefix } }));
        });
      });
      const otherOrigin = await listen(other);
      redirecting = createServer((request, response) => {
        request.resume();
        request.on("end", () => {
          response.writeHead(307, { Location: `${otherOrigin}/api/v1/agents/act` });
          response.end();
        });
      });
      audience = await listen(redirecting);
    });

    afterAll(async () => {
      await new Promise<void>((done) => redirecting.close(() => done()));
      await new Promise<void>((done) => other.close(() => done()));
    });

    const runSubmit = async (args: string[]) => {
      try {
        const { stdout, stderr } = await promisify(execFile)(process.execPath, [SIGNER, "sign", "--key", keyFile, "--agent", AGENT, ...args, "--aud", audience, "--submit"], { cwd: dir, encoding: "utf8" });
        return { stdout, stderr, status: 0 };
      } catch (error) {
        const failed = error as { stdout: string; stderr: string; code: number };
        return { stdout: failed.stdout, stderr: failed.stderr, status: failed.code };
      }
    };

    it("does not follow it: the act goes nowhere else, and no answer from elsewhere is taken", async () => {
      const check = await runSubmit(["--act", "signer.check"]);
      expect(check.status).not.toBe(0);
      expect(check.stderr).toContain("no answer from the deployment");
      expect(check.stdout).not.toContain("applied");

      const usageFile = join(dir, "redirected.txt");
      const mint = await runSubmit(["--act", "key.mint", "--expires", "30d", "--usage-key-out", usageFile, "--preview-sha256", "a".repeat(64)]);
      expect(mint.status).not.toBe(0);
      expect(mint.stderr).not.toContain("Minted.");
      expect(mint.stderr).toContain("Outcome unknown");
      // A preview that redirects is refused the same way, before anything is signed.
      const preview = await runSubmit(["--act", "key.mint", "--expires", "30d", "--usage-key-out", join(dir, "never.txt")]);
      expect(preview.status).not.toBe(0);
      expect(preview.stderr).toContain("the key.mint preview was not available; nothing was signed");
      expect(existsSync(join(dir, "never.txt"))).toBe(false);

      expect(elsewhere).toEqual([]);
    });
  });
});
