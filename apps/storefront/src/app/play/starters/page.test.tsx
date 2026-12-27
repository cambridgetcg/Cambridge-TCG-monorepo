// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
import StartersPage from "./page";

const tile = {
  id: "st-15", product_code: "ST-15", display_name: "Red Newgate", leader_name: "Edward.Newgate", color: "red",
  color_label: "Red", playstyle_short: "Aggro", one_paragraph: "Hits hard.", complexity: 1, era: "2024", tier: 1,
  decklist_source: "bandai-official", source_url: null,
};
const card = { card_number: "ST15-002", name: "Ace", sku: "ST-ST15-002-JP", quantity: 4, role: null, resolved: true, set_code: "ST15-20", rarity: "C", image_url: null };
let detail: object;
let container: HTMLDivElement;
let root: Root;
const play = () => [...container.querySelectorAll("button")].find((button) => button.textContent!.includes("Play with this deck"))!;

async function openStarter(over: object) {
  detail = {
    ...tile, main_deck_cards_declared: 50, leader: { ...card, card_number: "ST15-001" }, cards_resolved: 1, cards_unresolved: 1,
    cards: [card, { ...card, card_number: "ST15-003", sku: null, name: null, resolved: false }], ...over,
  };
  await act(async () => root.render(<StartersPage />));
  await act(async () => [...container.querySelectorAll("button")].find((button) => button.textContent!.includes("Edward.Newgate"))!.click());
}

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.stubGlobal("fetch", vi.fn(async (url: string) =>
    new Response(JSON.stringify({ data: url.endsWith("/starters") ? { starters: [tile] } : detail }))));
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

it("does not offer a deck cut short by a catalogue outage", async () => {
  await openStarter({ catalog_unavailable: true });
  expect(container.textContent).toContain("Some of this deck's cards can't be loaded right now.");
  expect(play().disabled).toBe(true);
});

it("still offers a deck with a card the catalogue does not list", async () => {
  await openStarter({ catalog_unavailable: false });
  expect(container.textContent).toContain("Ace");
  expect(play().disabled).toBe(false);
});
