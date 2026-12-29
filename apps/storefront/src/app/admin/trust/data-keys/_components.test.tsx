// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const adminEndDataKey = vi.hoisted(() => vi.fn());
vi.mock("./_actions", () => ({ adminEndDataKey }));

import { SearchForm } from "@/lib/admin/ui";
import { CutPastedKey, EndKey } from "./_components";

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  adminEndDataKey.mockReset().mockResolvedValue({ ok: true });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.restoreAllMocks();
});

describe("ending a key", () => {
  const press = () => act(async () => container.querySelector("button")!.click());
  beforeEach(() => act(async () => root.render(<EndKey id="key-1" ownerId="owner-1" name="Claude Code" startsWith="ctcg_member_abcdefg" />)));

  it("asks for the reason, says which key, and does nothing without one", async () => {
    const prompt = vi.spyOn(window, "prompt").mockReturnValueOnce(null).mockReturnValueOnce("").mockReturnValueOnce("posted in a forum");
    await press();
    await press();
    expect(prompt.mock.calls[0]![0]).toMatch(/^End “Claude Code” \(ctcg_member_abcdefg…\)\? .*Reason, for the staff log:$/);
    expect(adminEndDataKey).not.toHaveBeenCalled();
    await press();
    expect(adminEndDataKey).toHaveBeenCalledWith({ id: "key-1", owner_id: "owner-1", reason: "posted in a forum" });
  });

  it("says when it did not work", async () => {
    vi.spyOn(window, "prompt").mockReturnValue("too late");
    const alert = vi.spyOn(window, "alert").mockImplementation(() => undefined);
    adminEndDataKey.mockResolvedValue({ ok: false, error: "Key not found, or it no longer works." });
    await press();
    expect(alert).toHaveBeenCalledWith("Key not found, or it no longer works.");
  });
});

it("cuts a pasted key to its first characters before the search leaves the page, and leaves an email alone", async () => {
  await act(async () => root.render(<CutPastedKey><SearchForm action="/admin/trust/data-keys" value="" clearHref="/admin/trust/data-keys" /></CutPastedKey>));
  const box = container.querySelector<HTMLInputElement>("input[name=q]")!;
  for (const [typed, sent] of [
    [`ctcg_member_${"aB3-_".repeat(8)}xyz`, "ctcg_member_aB3-_aB"],
    [`Authorization: Bearer ctcg_member_${"aB3-_".repeat(8)}xyz`, "ctcg_member_aB3-_aB"],
    [`ctcg_agt_${"a".repeat(22)}`, "ctcg_agt_aaaaaaa"],
    ["ctcg_member_aB", "ctcg_member_aB"],
    [" sam@example.test ", "sam@example.test"],
  ]) {
    box.value = typed!;
    await act(async () => { container.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
    expect(box.value).toBe(sent);
  }
});
