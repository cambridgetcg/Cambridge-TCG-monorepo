import { describe, expect, it } from "vitest";
import { knownAgentName } from "@/lib/data-api/key-refusal";
import { DATA_MCP_ADDRESS, DATA_MCP_CLIENTS, dataMcpClientNamed, KEY_QUESTION } from "./data-mcp-clients";
import { DATA_MCP_PATH } from "./data-mcp-contract";

const code = Object.fromEntries(DATA_MCP_CLIENTS.map((client) => [client.id, client.steps.flatMap((step) => step.code ?? [])]));

describe("the steps for each app", () => {
  it("send every app to the address the server answers at", () => {
    expect(DATA_MCP_ADDRESS).toBe(`https://cambridgetcg.com${DATA_MCP_PATH}`);
    for (const [id, blocks] of Object.entries(code)) expect(blocks.join("\n"), id).toContain(DATA_MCP_ADDRESS);
  });

  it("give each app the key in its own spelling", () => {
    // Claude Code fills in ${VAR} in a saved header; the single quotes keep the shell from doing it first.
    const [settings, add] = code["claude-code"]!;
    expect(JSON.parse(settings!)).toEqual({ env: { CTCG_MEMBER_TOKEN: "YOUR KEY" } });
    expect(add).toContain("claude mcp add --transport http");
    expect(add).toContain("'Authorization: Bearer ${CTCG_MEMBER_TOKEN}'");
    // Grok Build, once Cursor, keeps its servers in one JSON file.
    expect(JSON.parse(code.cursor![0]!)).toEqual({
      mcpServers: { "cambridge-tcg-data": { url: DATA_MCP_ADDRESS, headers: { Authorization: "Bearer YOUR KEY" } } },
    });
    // Codex takes the variable's name.
    expect(code.codex).toEqual([
      "CTCG_MEMBER_TOKEN=YOUR KEY",
      `codex mcp add cambridge-tcg-data --url ${DATA_MCP_ADDRESS} --bearer-token-env-var CTCG_MEMBER_TOKEN`,
    ]);
    // The Claude apps take an address in a dialog, not a file.
    expect(code["claude-apps"]).toEqual([DATA_MCP_ADDRESS]);
  });

  it("give a command as one line, without the key itself", () => {
    const commands = Object.values(code).flat().filter((block) => /^(?:claude|codex) /.test(block));
    expect(commands).toHaveLength(2);
    for (const command of commands) {
      // PowerShell runs a second line by itself, and what is saved then has no key.
      expect(command).not.toMatch(/[\n\\]/);
      // A shell would remember it.
      expect(command).not.toMatch(/YOUR KEY|ctcg_member_/);
    }
  });

  it("end, for every app, with a question that only a working key can answer", () => {
    for (const { id, steps } of DATA_MCP_CLIENTS) expect(steps.at(-1)!.text, id).toContain(KEY_QUESTION);
  });

  it("say of every app, with a day, whether it was run or only read about", () => {
    for (const { id, checked } of DATA_MCP_CLIENTS) {
      expect(checked, id).toMatch(/^Checked on \d+ \w+ \d{4} with .+|read on \d+ \w+ \d{4}; we have not tried /);
    }
  });
});

it("an app is known by its whole name, however it is written, and so is every app our refusals name", () => {
  expect(dataMcpClientNamed("claude code")?.id).toBe("claude-code");
  for (const agent of ["claude-code/2.1.354 (cli)", "codex_cli_rs/0.179.0"]) expect(dataMcpClientNamed(knownAgentName(agent)!), agent).toBeDefined();
  for (const name of ["", "Claude Code support", "Codex.", "My price sheet"]) expect(dataMcpClientNamed(name), name).toBeUndefined();
});
