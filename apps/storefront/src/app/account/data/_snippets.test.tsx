// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { DATA_MCP_CLIENTS } from "@/lib/agents/data-mcp-clients";
import { DATA_MCP_PATH, DATA_MCP_VERSION } from "@/lib/agents/data-mcp-contract";
import { DATA_OPERATION_PATH } from "@/lib/datafeed/data-operation-contracts";
import { MemberDataSnippets } from "./_snippets";

it("the apps tab gives every app's own steps in place of one snippet for all", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(async () => root.render(<MemberDataSnippets dataOperationPath={DATA_OPERATION_PATH} dataMcpPath={DATA_MCP_PATH} dataMcpVersion={DATA_MCP_VERSION} />));
  const panel = () => container.querySelector('[role="tabpanel"]')!;
  const copy = () => [...panel().querySelectorAll("button")].filter((button) => button.textContent === "Copy snippet");
  expect(copy()).toHaveLength(1);

  const tab = [...container.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find((one) => one.id.endsWith("-apps"))!;
  await act(async () => tab.click());

  expect(copy()).toHaveLength(0);
  const apps = [...panel().querySelectorAll("details")];
  for (const app of DATA_MCP_CLIENTS) {
    const shown = apps.find((one) => one.querySelector("summary")!.textContent === app.label)!;
    expect([...shown.querySelectorAll("pre")].map((block) => block.textContent)).toEqual(app.steps.flatMap((step) => step.code ?? []));
    expect(shown.textContent).toContain(app.checked);
  }
  await act(async () => root.unmount());
});
