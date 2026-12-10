import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";
import { afterEach, describe, expect, it, vi } from "vitest";

const LANDING_DIR = resolve(process.cwd(), "landing/public");
const JS_PATH = resolve(LANDING_DIR, "assets/interactive.js");
const CSS_PATH = resolve(LANDING_DIR, "assets/interactive.css");
const HEADERS_PATH = resolve(LANDING_DIR, "_headers");

function loadInteractiveScript() {
  const source = readFileSync(JS_PATH, "utf8");
  const script = new vm.Script(source, { filename: "interactive.js" });
  script.runInThisContext();
  return (globalThis as unknown as {
    __rewardsproInteractive: {
      initRewardsProInteractive: (doc: Document) => void;
      computeCashbackEconomics: (input: Record<string, unknown>) => Record<string, number>;
      resolveTier: (spend: number) => {
        current: { name: string; minSpend: number; rate: number };
        next: { name: string; minSpend: number; rate: number } | null;
        progressPct: number;
        remaining: number;
      };
    };
  }).__rewardsproInteractive;
}

describe("rewardspro.io interactive assets, CSP, and privacy contract", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();
  });

  it("tightens CSP to script-src 'self' without unsafe-inline and keeps assets self-contained", () => {
    const headers = readFileSync(HEADERS_PATH, "utf8");
    const cspLine = headers
      .split("\n")
      .find((line) => line.trim().startsWith("Content-Security-Policy:"));
    expect(cspLine).toBeDefined();
    expect(cspLine).toContain("script-src 'self';");
    expect(cspLine).not.toMatch(/script-src[^;]*'unsafe-inline'/);
    expect(cspLine).toContain("font-src 'self'");
    expect(cspLine).toContain("connect-src 'self'");

    const css = readFileSync(CSS_PATH, "utf8");
    expect(css).not.toMatch(/url\(\s*["']?(https?:)?\/\//i);
    expect(css).not.toContain("@import");

    const js = readFileSync(JS_PATH, "utf8");
    expect(js).not.toMatch(/\b(document\.cookie|localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|sendBeacon)\b/);
    expect(js).not.toContain("Rewards Pro");
    expect(js).not.toMatch(/\b(free forever|points|raffle)\b/i);
  });

  it("mounts the live widget playground, toggles guest/signed-in/dark/accent/spend, and makes zero network or storage calls", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const lsSetSpy = vi.spyOn(Storage.prototype, "setItem");

    document.body.innerHTML = `<div data-rp-widget-playground><p>Fallback</p></div>`;
    const api = loadInteractiveScript();
    api.initRewardsProInteractive(document);

    const root = document.querySelector("[data-rp-widget-playground]")!;
    expect(root.getAttribute("data-rp-mounted")).toBe("true");
    expect(root.textContent).toContain("Gold");
    expect(root.textContent).toContain("8% back as store credit on paid orders");

    // Toggle to dark look
    const darkBtn = root.querySelector<HTMLButtonElement>('[data-rpi-look="dark"]')!;
    darkBtn.click();
    expect(root.querySelector(".rpi-rw")?.getAttribute("data-look")).toBe("dark");
    expect(darkBtn.getAttribute("aria-pressed")).toBe("true");

    // Toggle to guest view
    const guestBtn = root.querySelector<HTMLButtonElement>('[data-rpi-visitor="guest"]')!;
    guestBtn.click();
    expect(root.textContent).toContain("Earn 5% back");
    expect(root.textContent).toContain("sends no request to RewardsPro");

    // Drag spend slider to Platinum (900)
    const slider = root.querySelector<HTMLInputElement>("#rpi-widget-spend")!;
    slider.value = "900";
    slider.dispatchEvent(new Event("input", { bubbles: true }));
    expect(root.textContent).toContain("Platinum");
    expect(root.textContent).toContain("Top tier reached");

    // Toggle launcher open/closed
    const launcher = root.querySelector<HTMLButtonElement>(".rpi-rw-button")!;
    const panel = root.querySelector<HTMLElement>("#rpi-widget-panel")!;
    expect(panel.hidden).toBe(false);
    launcher.click();
    expect(panel.hidden).toBe(true);
    expect(launcher.getAttribute("aria-expanded")).toBe("false");

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(lsSetSpy).not.toHaveBeenCalled();
    expect(document.cookie).toBe("");
  });

  it("calculates cashback economics accurately including store-credit exclusion and post-12-May-2025 fees", () => {
    document.body.innerHTML = `
      <div data-rp-calculator></div>
      <div data-rp-readiness></div>
    `;
    const api = loadInteractiveScript();
    api.initRewardsProInteractive(document);

    // Default: 300 orders * £70 * 5% = £1,050.00 issued, £0.00 Shopify fee
    expect(document.querySelector('[data-rpi-kpi="issued"]')?.textContent).toBe("£1,050.00");
    expect(document.querySelector('[data-rpi-kpi="shopify-fee"]')?.textContent).toBe("£0.00");
    // Single-order rule check: £70 * 5% = £3.50 card vs (£70 - £17.50) * 5% = £2.63
    expect(document.querySelector('[data-rpi-cell="card-earned"]')?.textContent).toBe("£3.50");
    expect(document.querySelector('[data-rpi-cell="credit-earned"]')?.textContent).toBe("£2.63");

    // Select "On or after 12 May 2025" in readiness check -> syncs post-May-2025 fee into calculator
    const afterRadio = document.querySelector<HTMLInputElement>('input[name="rpi-ready-created"][value="after"]')!;
    afterRadio.checked = true;
    afterRadio.dispatchEvent(new Event("change", { bubbles: true }));

    // Redeemed credit = £1,050 * 65% = £682.50; Basic 2.0% fee = £13.65
    expect(document.querySelector('[data-rpi-kpi="shopify-fee"]')?.textContent).toBe("£13.65");
    expect(document.querySelector(".rpi-verdict")?.textContent).toContain("post-12-May-2025 fee rule");

    // Select Legacy customer accounts -> verdict switches to action-needed with guide link
    const legacyRadio = document.querySelector<HTMLInputElement>('input[name="rpi-ready-accounts"][value="legacy"]')!;
    legacyRadio.checked = true;
    legacyRadio.dispatchEvent(new Event("change", { bubbles: true }));

    const verdict = document.querySelector(".rpi-verdict")!;
    expect(verdict.getAttribute("data-status")).toBe("action-needed");
    expect(verdict.textContent).toContain("Legacy to New Customer Accounts");
    expect(verdict.querySelector('a[href="/guides/shopify-new-customer-accounts/"]')).not.toBeNull();
  });

  it("mounts cleanly on standalone guide pages with only one interactive widget", () => {
    document.body.innerHTML = `<div data-rp-readiness><p>Fallback checklist</p></div>`;
    const api = loadInteractiveScript();
    api.initRewardsProInteractive(document);

    const afterRadio = document.querySelector<HTMLInputElement>('input[name="rpi-ready-created"][value="after"]')!;
    afterRadio.checked = true;
    afterRadio.dispatchEvent(new Event("change", { bubbles: true }));

    const verdict = document.querySelector(".rpi-verdict")!;
    expect(verdict.getAttribute("data-status")).toBe("ready");
    expect(verdict.textContent).not.toContain("synced to the calculator above");
    expect(verdict.querySelector('a[href="/#calculator"]')).not.toBeNull();
  });
});
