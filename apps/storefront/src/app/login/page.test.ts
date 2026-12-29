import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NEW_ACCOUNTS_CLOSED } from "@/lib/release/production-gates";
import CheckEmailPage from "./check-email/page";
import LoginPage from "./page";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
afterEach(() => vi.unstubAllEnvs());

/** The form, which is where the words are; page.tsx only reads the account switch. */
const FORM = "src/app/login/_client.tsx";

describe("login account-enumeration boundary", () => {
  it("uses a generic confirmation without claiming that a link was sent", () => {
    const page = readFileSync(resolve(process.cwd(), FORM), "utf8");

    expect(page).toContain("If an eligible account can sign in with");
    expect(page).toContain("a sign-in");
    expect(page).toContain("link will arrive");
    expect(page).not.toContain("We sent a sign-in link");
    expect(page).toContain("const failure = await messageFor(res)");
  });

  it("does not expose admission or address-specific capacity decisions", () => {
    const page = readFileSync(resolve(process.cwd(), FORM), "utf8");

    expect(page).not.toContain('body.code === "ACCOUNT_ADMISSION_PAUSED"');
    expect(page).not.toContain('body.code === "magic_link_email_limit"');
    expect(page).not.toContain('body.code === "magic_link_global_limit"');
    expect(page).toContain("Email sign-in requests always receive the same confirmation");
    expect(page).not.toContain("Sign-in requests always receive the same confirmation");
    expect(page).not.toContain("One will be created automatically");
  });

  it("renders an opaque support reference only after pure UUID validation", () => {
    const page = readFileSync(resolve(process.cwd(), FORM), "utf8");

    expect(page).toContain('import { isSupportId } from "@/lib/verification/events"');
    expect(page).toContain('isSupportId(params.get("support"))');
    expect(page).toContain("Support reference:");
    expect(page).not.toContain("verification-observer");
  });
});

describe("/login while new accounts are closed", () => {
  it("says so above everything a person can press or type in, and with the field itself", () => {
    vi.stubEnv("ACCOUNT_ADMISSION_MODE", "paused");
    const html = renderToStaticMarkup(LoginPage());
    const notice = html.indexOf(NEW_ACCOUNTS_CLOSED.en);
    expect(notice).toBeGreaterThan(-1);
    for (const control of ["<form", "<input", "<button"]) expect(notice, control).toBeLessThan(html.indexOf(control));
    const id = /aria-describedby="([^"]+)"/.exec(html)![1];
    expect(html).toContain(`id="${id}">${NEW_ACCOUNTS_CLOSED.en}<`);
    expect(renderToStaticMarkup(CheckEmailPage())).toContain("New accounts are closed for now");
  });

  it("changes nothing while they are open", () => {
    vi.stubEnv("ACCOUNT_ADMISSION_MODE", "reviewed-adult-terms-v1");
    const html = renderToStaticMarkup(LoginPage());
    expect(html).toContain("Request an email sign-in link");
    for (const words of [html, renderToStaticMarkup(CheckEmailPage())]) expect(words).not.toMatch(/accounts are closed|aria-describedby/);
    expect(renderToStaticMarkup(CheckEmailPage())).toContain("A sign-in link has been sent to your email address.");
  });
});
