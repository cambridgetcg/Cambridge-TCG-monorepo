// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fieldsOf, letFetchersPost } from "../helpers/fetcher-posts";

// The pages' loaders are replaced by the stub's hydration data; nothing here
// reaches Shopify or the database. The panel's answers post to a stand-in
// action that records them (letFetchersPost); what the loaders read and how
// the answers act are in the Postgres suite (orders-page).
vi.mock("~/db.server", () => ({ default: {}, databaseSchema: "rewards" }));
vi.mock("~/shopify.server", () => ({ authenticate: {}, unauthenticated: {} }));
// Whether a page navigation is loading, set by a test (DESIGN-16)
const navigation = { state: "idle" as "idle" | "loading" };
vi.mock("react-router", async (original) => ({
  ...(await original<typeof import("react-router")>()),
  useNavigation: () => navigation,
}));

const { default: Orders } = await import("~/routes/app.orders._index");
const { default: Order } = await import("~/routes/app.orders.$id");

const LIST = {
  page: 1,
  query: "",
  needsLookOnly: false,
  needsLook: 1,
  hasNext: false,
  hasPrevious: false,
  rows: [
    {
      id: "o2",
      name: "#1002",
      buyer: "Ann Smith",
      customerId: "c1",
      tierName: "Gold",
      ratePercent: "10",
      total: "£60.00",
      cashback: "£6.00",
      status: "Needs a look",
      tone: "warning" as const,
      detail: "Shopify refused it.",
    },
    {
      id: "o1",
      name: "#1001",
      buyer: "Erased buyer",
      customerId: null,
      tierName: null,
      ratePercent: null,
      total: "£30.00",
      cashback: null,
      status: "No cashback",
      tone: "neutral" as const,
      detail: "Cashback was off",
    },
  ],
};

/** Renders the list and waits for `ready` to show. */
async function renderList(data: typeof LIST, ready: string) {
  const Stub = createRoutesStub([{ id: "routes/app.orders._index", path: "/app/orders", Component: Orders }]);
  render(<Stub initialEntries={["/app/orders"]} hydrationData={{ loaderData: { "routes/app.orders._index": data } }} />);
  await screen.findByText(ready);
}

const PANEL = {
  id: "o2",
  name: "#1002",
  buyer: "Ann Smith",
  customerId: "c1",
  buyerAdminUrl: "shopify://admin/customers/8001",
  processed: "June 1, 2026",
  total: "£60.00",
  productValue: "£50.00",
  storeCreditUsed: "£10.00" as string | null,
  giftCardUsed: null as string | null,
  cashbackBase: "£40.00",
  status: { key: "needs_look" as const, label: "Needs a look", detail: "RewardsPro couldn't confirm it arrived." },
  notes: [] as string[],
  entries: [
    {
      date: "June 6, 2026",
      orderId: "o2",
      orderName: "#1002",
      label: "Taken back for a refund",
      amount: "-£1.00",
      tierName: "Gold",
      ratePercent: "10",
      status: "Taken back",
      tone: "neutral" as const,
      detail: "Took back £0.40 of £1.00; the buyer had spent the rest",
      payoutId: "p2",
      payout: "Taken back June 6, 2026",
      look: null,
    },
    {
      date: "June 1, 2026",
      orderId: "o2",
      orderName: "#1002",
      label: "Cashback",
      amount: "£4.00",
      tierName: "Gold",
      ratePercent: "10",
      status: "Needs a look",
      tone: "warning" as const,
      detail: "RewardsPro couldn't confirm it arrived.",
      payoutId: "p1",
      payout: "Not confirmed",
      look: {
        heading: "Cashback of £4.00 needs a look",
        text: "RewardsPro couldn't confirm it arrived.",
        hint: "Check the buyer's store credit in Shopify first. If you already added it by hand, choose It arrived.",
        version: "2026-06-01T09:00:00.000Z",
        answers: [
          {
            answer: "arrived" as const,
            label: "It arrived",
            confirm: {
              heading: "Mark it as arrived?",
              text: "RewardsPro counts this £4.00 as given and won't send it. If it didn't arrive, the buyer won't get it.",
              critical: false,
            },
          },
          {
            answer: "not_arrived" as const,
            label: "It didn't arrive, send it",
            confirm: { heading: "Send it again?", text: "This sends £4.00 again. If the first one arrived, the buyer gets it twice.", critical: false },
          },
        ],
      } as Look | null,
    },
  ],
  refunds: [
    { date: "June 6, 2026", productValue: "£20.00", takenBack: "£0.40", note: null },
    { date: "June 5, 2026", productValue: "£5.00", takenBack: null, note: null },
  ],
};

type Look = {
  heading: string;
  text: string;
  hint: string | null;
  version: string;
  answers: Array<{ answer: "arrived" | "not_arrived" | "retry" | "close"; label: string; confirm: { heading: string; text: string; critical: boolean } | null }>;
};

/** A refused credit: Retry, or Close after the modal asks. */
const REFUSED: Look = {
  heading: "Cashback of £4.20 needs a look",
  text: "Shopify refused it.",
  hint: null,
  version: "2026-06-02T10:00:00.000Z",
  answers: [
    { answer: "retry", label: "Retry", confirm: null },
    {
      answer: "close",
      label: "Close without sending",
      confirm: {
        heading: "Close without sending?",
        text: "RewardsPro won't send this £4.20. You can still add credit by hand in Shopify.",
        critical: true,
      },
    },
  ],
};

/** The panel, with the cashback's look replaced by `look` when given; every post goes to `posted`. */
async function renderPanel(look?: Look, posted: Array<Record<string, string>> = []) {
  const data = look ? { ...PANEL, entries: PANEL.entries.map((entry) => (entry.look ? { ...entry, look } : entry)) } : PANEL;
  const Stub = createRoutesStub([
    {
      id: "routes/app.orders.$id",
      path: "/app/orders/:id",
      Component: Order,
      // What the revalidation after an answer reads
      loader: () => data,
      action: async ({ request }) => {
        posted.push(await fieldsOf(request));
        return { ok: true };
      },
    },
  ]);
  render(<Stub initialEntries={["/app/orders/o2"]} hydrationData={{ loaderData: { "routes/app.orders.$id": data } }} />);
  await screen.findByText((look ?? PANEL.entries[1].look!).answers[0].label, { selector: "s-banner s-button" });
}

const bannerButton = (label: string) => screen.getByText(label, { selector: "s-banner s-button" });

const cells = (scope: ParentNode = document) =>
  [...scope.querySelectorAll("s-table-body s-table-row")].map((row) =>
    [...row.querySelectorAll("s-table-cell")].map((cell) => cell.textContent?.trim()),
  );

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  navigation.state = "idle";
});

describe("Orders list", () => {
  it("shows each order's buyer, tier chip, total, cashback and status, and points to the ones that need a look", async () => {
    await renderList(LIST, "#1002");
    expect(cells()).toEqual([
      ["#1002", "Ann Smith", "Gold 10%", "£60.00", "£6.00", "Needs a lookShopify refused it."],
      ["#1001", "Erased buyer", "", "£30.00", "None", "No cashbackCashback was off"],
    ]);
    expect(document.querySelector('s-link[href="/app/orders/o2"]')).not.toBeNull();
    // DESIGN-12: one control for the filter, carrying the count
    expect([...document.querySelectorAll("s-select s-option")].map((o) => [o.getAttribute("value"), o.textContent])).toEqual([
      ["", "All orders"],
      ["look", "Needs a look (1)"],
    ]);
    expect(document.querySelector("s-banner")).toBeNull();
    expect(document.querySelectorAll('s-link[href*="look"]')).toHaveLength(0);
  });

  // DESIGN-16
  it("says the table is loading while the next page loads", async () => {
    await renderList(LIST, "#1002");
    expect(document.querySelector("s-table")?.hasAttribute("loading")).toBe(false);
    cleanup();

    navigation.state = "loading";
    await renderList(LIST, "#1002");
    expect(document.querySelector("s-table")?.hasAttribute("loading")).toBe(true);
  });

  it("says when no order needs a look", async () => {
    await renderList({ ...LIST, needsLookOnly: true, needsLook: 0, rows: [] }, "No orders need a look.");
    expect(document.querySelector("s-banner")).toBeNull();
    // M3d-F5: no count of none
    expect([...document.querySelectorAll("s-select s-option")].map((o) => o.textContent)).toEqual(["All orders", "Needs a look"]);
  });

  // M3d-F7: the pages' one empty-state pattern
  it("says when there are no orders yet", async () => {
    await renderList({ ...LIST, needsLook: 0, rows: [] }, "No orders yet. They appear here after a buyer's first paid order.");
  });

  it("renders order number search, preserves filters across search and pagination, and shows empty match state", async () => {
    letFetchersPost();
    const visited: string[] = [];
    const Stub = createRoutesStub([
      {
        id: "routes/app.orders._index",
        path: "/app/orders",
        Component: Orders,
        loader: ({ request }) => {
          const search = new URL(request.url).search;
          visited.push(search);
          const params = new URLSearchParams(search);
          return {
            ...LIST,
            page: Number(params.get("page") || "1"),
            query: params.get("q") ?? "",
            needsLookOnly: params.get("look") === "1",
            hasNext: true,
          };
        },
      },
    ]);
    render(
      <Stub
        initialEntries={["/app/orders?look=1&page=2"]}
        hydrationData={{ loaderData: { "routes/app.orders._index": { ...LIST, page: 2, needsLookOnly: true, hasNext: true } } }}
      />,
    );
    await screen.findByText("#1002");

    const search = document.querySelector("s-search-field")!;
    expect(search.getAttribute("placeholder")).toBe("Search by order number");

    await act(async () => {
      Object.defineProperty(search, "value", { value: " #1002 ", configurable: true, writable: true });
      fireEvent.change(search);
    });
    expect(visited).toContain("?q=%231002&look=1");

    const table = document.querySelector("s-table")!;
    await act(async () => {
      table.dispatchEvent(new Event("NextPage", { bubbles: true }));
    });
    expect(visited).toContain("?q=%231002&look=1&page=2");

    cleanup();
    await renderList({ ...LIST, query: "#9999", rows: [] }, "No orders match.");
  });
});

describe("Order panel", () => {
  it("shows the order, the shortfall in words, payouts and refunds, and the answers with the check to make first", async () => {
    await renderPanel();
    const text = document.body.textContent ?? "";
    expect(document.querySelector("s-banner")?.getAttribute("heading")).toBe("Cashback of £4.00 needs a look");
    expect(text).toContain("Check the buyer's store credit in Shopify first. If you already added it by hand, choose It arrived.");
    expect(document.querySelector('s-banner s-link[href="shopify://admin/customers/8001"]')?.getAttribute("target")).toBe("_top");
    expect(text).toContain("Took back £0.40 of £1.00; the buyer had spent the rest");
    expect(text).toContain("Earns cashback on: £40.00");
    expect(text).toContain("Paid with store credit: £10.00");
    // Nothing paid with gift cards: no line for it (DESIGN-13)
    expect(text).not.toContain("Paid with gift cards");
    expect([...document.querySelectorAll('s-banner s-button[slot="secondary-actions"]')].map((button) => button.textContent)).toEqual([
      "It arrived",
      "It didn't arrive, send it",
    ]);
    // Each payout once, in its entry's row, its status a badge as on the lists
    expect(document.querySelector('s-section[heading="Payouts"]')).toBeNull();
    expect(text).not.toContain("Tries");
    const entries = document.querySelector('s-section[heading="Cashback and take-backs"]')!;
    expect(cells(entries).map((row) => row.at(-1))).toEqual(["Taken backTaken back June 6, 2026", "Needs a lookNot confirmed"]);
    expect([...entries.querySelectorAll("s-badge")].map((badge) => [badge.textContent, badge.getAttribute("tone")])).toEqual([
      ["Taken back", "neutral"],
      ["Needs a look", "warning"],
    ]);
    expect(document.querySelector('s-section[heading="Order"] s-badge')?.getAttribute("tone")).toBe("warning");
    expect(cells(document.querySelector('s-section[heading="Refunds"]')!)).toEqual([
      ["June 6, 2026", "£20.00", "£0.40"],
      ["June 5, 2026", "£5.00", "None"],
    ]);
  });
});

// Ruling 68 (DESIGN-3): answers ask first, except Retry
describe("Order panel answers", () => {
  it("asks before a guarded answer, posting nothing until its confirm, which posts the answer, the payout and its version", async () => {
    letFetchersPost();
    const posted: Array<Record<string, string>> = [];
    await renderPanel(REFUSED, posted);

    const close = bannerButton("Close without sending");
    const modal = document.querySelector("s-modal")!;
    expect(close.getAttribute("commandfor")).toBe(modal.id);
    expect(close.getAttribute("command")).toBe("--show");
    await act(async () => {
      fireEvent.click(close);
    });
    expect(posted).toEqual([]);
    expect(modal.getAttribute("heading")).toBe("Close without sending?");
    expect(modal.textContent).toContain("RewardsPro won't send this £4.20. You can still add credit by hand in Shopify.");
    const confirm = modal.querySelector('s-button[slot="primary-action"]')!;
    expect([confirm.textContent, confirm.getAttribute("tone")]).toEqual(["Close without sending", "critical"]);
    expect(modal.querySelector('s-button[slot="secondary-actions"]')?.textContent).toBe("Cancel");

    await act(async () => {
      fireEvent.click(confirm);
    });
    expect(posted).toEqual([{ intent: "close", payoutId: "p1", version: "2026-06-02T10:00:00.000Z" }]);
  });

  it("posts Retry at once, with the payout and its version", async () => {
    letFetchersPost();
    const posted: Array<Record<string, string>> = [];
    await renderPanel(REFUSED, posted);

    expect(bannerButton("Retry").hasAttribute("commandfor")).toBe(false);
    await act(async () => {
      fireEvent.click(bannerButton("Retry"));
    });
    expect(posted).toEqual([{ intent: "retry", payoutId: "p1", version: "2026-06-02T10:00:00.000Z" }]);
  });

  // M3b-F2: another answer on the order reloads the page while the modal is open
  it("posts the version the modal was opened on, after a reload brings a newer one", async () => {
    letFetchersPost();
    const posted: Array<Record<string, string>> = [];
    const takeBack: Look = {
      heading: "Take-back of £1.00 needs a look",
      text: "Shopify refused to take it back.",
      hint: null,
      version: "2026-06-06T10:00:00.000Z",
      answers: [
        { answer: "retry", label: "Retry", confirm: null },
        { answer: "close", label: "Close without taking back", confirm: { heading: "Close without taking back?", text: "RewardsPro won't take back this £1.00.", critical: true } },
      ],
    };
    const withLooks = (credit: Look) => ({
      ...PANEL,
      entries: [{ ...PANEL.entries[0], payout: "Not taken back", look: takeBack as Look | null }, { ...PANEL.entries[1], look: credit as Look | null }],
    });
    let data = withLooks(REFUSED);
    const Stub = createRoutesStub([
      {
        id: "routes/app.orders.$id",
        path: "/app/orders/:id",
        Component: Order,
        loader: () => data,
        action: async ({ request }) => {
          posted.push(await fieldsOf(request));
          return { ok: true };
        },
      },
    ]);
    render(<Stub initialEntries={["/app/orders/o2"]} hydrationData={{ loaderData: { "routes/app.orders.$id": data } }} />);
    await screen.findByText("Close without sending", { selector: "s-banner s-button" });
    const banner = (heading: string) => document.querySelector(`s-banner[heading="${heading}"]`)!;

    await act(async () => {
      fireEvent.click(bannerButton("Close without sending"));
    });
    // The credit was sent again meanwhile: the reload brings its newer version
    data = withLooks({ ...REFUSED, version: "2026-06-07T10:00:00.000Z" });
    await act(async () => {
      fireEvent.click(banner(takeBack.heading).querySelector("s-button")!);
    });
    expect(posted).toEqual([{ intent: "retry", payoutId: "p2", version: "2026-06-06T10:00:00.000Z" }]);

    const modal = document.querySelector('s-modal[id="confirm-p1"]')!;
    await act(async () => {
      fireEvent.click(modal.querySelector('s-button[slot="primary-action"]')!);
    });
    expect(posted[1]).toEqual({ intent: "close", payoutId: "p1", version: "2026-06-02T10:00:00.000Z" });
  });

  // M3d-F6: two banners at once stand apart, as on Home
  it("stacks the banners in the page's supplemental-start slot", async () => {
    await renderPanel(REFUSED);
    const stack = document.querySelector('s-stack[slot="supplemental-start"]');
    expect(stack?.getAttribute("gap")).toBe("base");
    expect(stack?.querySelectorAll("s-banner")).toHaveLength(1);
    expect(document.querySelectorAll("s-banner[slot]")).toHaveLength(0);
  });

  it("asks before It arrived and It didn't arrive, saying what each does", async () => {
    letFetchersPost();
    const posted: Array<Record<string, string>> = [];
    await renderPanel(undefined, posted);
    const modal = document.querySelector("s-modal")!;

    await act(async () => {
      fireEvent.click(bannerButton("It didn't arrive, send it"));
    });
    expect(posted).toEqual([]);
    expect(modal.getAttribute("heading")).toBe("Send it again?");
    expect(modal.textContent).toContain("This sends £4.00 again. If the first one arrived, the buyer gets it twice.");

    await act(async () => {
      fireEvent.click(bannerButton("It arrived"));
    });
    expect(posted).toEqual([]);
    expect(modal.getAttribute("heading")).toBe("Mark it as arrived?");
    const confirm = modal.querySelector('s-button[slot="primary-action"]')!;
    expect([confirm.textContent, confirm.getAttribute("tone")]).toEqual(["It arrived", "auto"]);
    await act(async () => {
      fireEvent.click(confirm);
    });
    expect(posted).toEqual([{ intent: "arrived", payoutId: "p1", version: "2026-06-01T09:00:00.000Z" }]);
  });
});
