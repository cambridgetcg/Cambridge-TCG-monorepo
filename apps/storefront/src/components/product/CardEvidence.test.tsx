import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { buildCardEvidence } from "@/lib/evidence/card";

vi.mock("@/lib/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/ui")>()),
  MoneyDisplay: ({ value }: { value: number }) => `[£${value}]`,
  Provenance: ({ kind }: { kind: string }) => `[${kind}]`,
}));
import CardEvidence from "./CardEvidence";

async function referenceBox(amount: number | null) {
  const model = buildCardEvidence({
    sku: "OP-OP01-001-JP", game: "op", referenceAmountGbp: amount, referenceObservedAt: "2026-07-11T22:02:28.000Z", market: null, sources: [],
  });
  const html = renderToStaticMarkup(await CardEvidence({ model }));
  return html.slice(html.indexOf("Computed reference"), html.indexOf("Open collector asks and bids"));
}

it("says a missing reference is withheld, and does not also call its source unavailable", async () => {
  expect(await referenceBox(12.34)).toContain("[synced]");
  const withheld = await referenceBox(null);
  expect(withheld).toContain("Withheld");
  expect(withheld).not.toMatch(/unavailable/i);
});
