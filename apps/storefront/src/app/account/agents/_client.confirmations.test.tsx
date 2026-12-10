// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  router: { refresh: vi.fn() },
  createAgent: vi.fn(),
  mintKey: vi.fn(),
  revokeKey: vi.fn(),
  archiveAgent: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => mocks.router }));
vi.mock("@/lib/agents/operator-actions", () => ({
  createAgent: mocks.createAgent,
  mintKey: mocks.mintKey,
  revokeKey: mocks.revokeKey,
  archiveAgent: mocks.archiveAgent,
}));
vi.mock("@/lib/agents/signing-key-actions", () => ({
  bindSigningKey: vi.fn(),
  removeSigningKey: vi.fn(),
  listSigningKeys: vi.fn(),
}));

import { AgentsClient } from "./_client";
import type { AgentRow, KeyRow } from "./page";

const AGENT: AgentRow = {
  id: "a1",
  public_handle: "quiet-agent",
  display_name: "Quiet Agent",
  model_tag: "example-model",
  description: null,
  rating: 1500,
  rating_deviation: 350,
  matches_played: 0,
  matches_won: 0,
  status: "active",
  suspended_reason: null,
  registered_via: "operator",
  created_at: "2026-10-29T10:00:00Z",
};

const LIVE_KEY: KeyRow = {
  id: "k1",
  agent_id: "a1",
  key_prefix: "ctcg_agt_abc",
  name: "laptop",
  rate_limit_tier: "free",
  last_used_at: null,
  revoked_at: null,
  revoked_by: null,
  expires_at: null,
  expired: false,
  minted_by_signed_act: false,
  minted_by_kid: null,
  created_at: "2026-10-29T10:00:00Z",
};

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.clearAllMocks();
  vi.spyOn(window, "confirm").mockImplementation(() => {
    throw new Error("window.confirm was called");
  });
  vi.spyOn(window, "prompt").mockImplementation(() => {
    throw new Error("window.prompt was called");
  });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.restoreAllMocks();
});

const button = (label: string) => {
  const found = Array.from(container.querySelectorAll("button")).find((b) => b.textContent?.trim() === label);
  if (!found) throw new Error(`no button "${label}"`);
  return found;
};

describe("/account/agents inline confirmations and token copy", () => {
  it("revokes a usage key via an inline confirmation form with optional reason", async () => {
    mocks.revokeKey.mockResolvedValue({ ok: true, data: { revoked: true } });
    await act(async () => root.render(<AgentsClient agents={[AGENT]} keys={[LIVE_KEY]} />));

    await act(async () => button("revoke").click());
    expect(mocks.revokeKey).not.toHaveBeenCalled();
    expect(container.textContent).toContain("Any agent using this token will start getting 401 immediately.");

    await act(async () => button("Cancel").click());
    expect(mocks.revokeKey).not.toHaveBeenCalled();

    await act(async () => button("revoke").click());
    const form = container.querySelector<HTMLFormElement>('form[aria-label^="Confirm revoking key"]')!;
    const input = form.querySelector<HTMLInputElement>('input[name="reason"]')!;
    const nativeSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    await act(async () => {
      nativeSetter.call(input, "rotated laptop");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => form.requestSubmit());

    expect(mocks.revokeKey).toHaveBeenCalledWith({ key_id: "k1", reason: "rotated laptop" });
    expect(mocks.router.refresh).toHaveBeenCalledTimes(1);
  });

  it("archives an agent via an inline confirmation panel without blocking dialogs", async () => {
    mocks.archiveAgent.mockResolvedValue({ ok: true, data: { archived: true } });
    await act(async () => root.render(<AgentsClient agents={[AGENT]} keys={[LIVE_KEY]} />));

    await act(async () => button("archive").click());
    expect(mocks.archiveAgent).not.toHaveBeenCalled();
    expect(container.textContent).toContain("This revokes all keys and removes the agent from matchmaking.");

    await act(async () => button("Cancel").click());
    expect(mocks.archiveAgent).not.toHaveBeenCalled();

    await act(async () => button("archive").click());
    await act(async () => button("Confirm archive").click());

    expect(mocks.archiveAgent).toHaveBeenCalledWith({ agent_id: "a1" });
    expect(mocks.router.refresh).toHaveBeenCalledTimes(1);
  });

  it("copies a freshly minted token to the clipboard without dismissing it", async () => {
    const token = "ctcg_agt_" + "z".repeat(22);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    mocks.mintKey.mockResolvedValue({
      ok: true,
      data: { key_id: "k2", token, key_prefix: token.slice(0, 12), key_expires_at: null },
    });

    await act(async () => root.render(<AgentsClient agents={[AGENT]} keys={[]} />));
    await act(async () => button("+ mint key").click());
    const mintForm = container.querySelector<HTMLFormElement>('form[aria-label^="Mint a key"]')!;
    await act(async () => mintForm.requestSubmit());

    await act(async () => button("Copy key").click());
    expect(writeText).toHaveBeenCalledWith(token);
    expect(container.textContent).toContain("Key copied. Keep it private.");
    expect(container.textContent).toContain(token);
    expect(mocks.router.refresh).not.toHaveBeenCalled();
  });
});
