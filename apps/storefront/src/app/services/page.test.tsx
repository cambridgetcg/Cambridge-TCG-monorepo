import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { DATA_API_PLANS } from "@/lib/data-api/plans";
import type { UiLang } from "@/lib/lang-mode";

const mocks = vi.hoisted(() => ({ uiLang: "en" as UiLang }));
vi.mock("@/lib/lang-mode-server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/lang-mode-server")>()),
  getUiLang: async () => mocks.uiLang,
}));

import ServicesPage from "./page";

const free = DATA_API_PLANS.free;
const requests = free.requestsPerMonthPerAccount.toLocaleString("en-GB");

// The page writes the Free limits by hand; plans.ts is what is enforced.
it.each<[UiLang, string]>([
  ["en", `Start on Free (${requests} req/mo, ${free.historyDays}-day history)`],
  ["ja", `まずはFree（月${requests}件・${free.historyDays}日履歴）`],
  ["zh-Hant", `可由Free（每月${requests}次請求、${free.historyDays}天歷史）`],
  ["zh-Hans", `可从Free（每月${requests}次请求、${free.historyDays}天历史）`],
  ["es", `Empieza en Free (${requests.replaceAll(",", ".")} pet./mes, historial de ${free.historyDays} días)`],
])("gives the Free plan's limits in force in %s", async (lang, limits) => {
  mocks.uiLang = lang;
  const html = renderToStaticMarkup(await ServicesPage());
  expect(html).toContain(limits);
  // Collector takes no new sign-ups from 2027 (dataApiSignUps), and this page doesn't know the date.
  expect(html).not.toMatch(/Collector\s*[（(]?£/);
});
