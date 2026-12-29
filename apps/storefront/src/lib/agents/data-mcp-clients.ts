/** How a person gives their key to each app: the steps on /key and in the code
 * tabs of /account/data. Every app keeps its settings in its own place and
 * reads a key in its own spelling, so each has its own steps. `checked` says
 * what was run and what was only read in the app's own documentation, and on
 * which day. */
export type DataMcpClientId = "claude-code" | "claude-apps" | "cursor" | "codex";

export interface DataMcpStep {
  text: string;
  /** Something to copy. YOUR KEY in it stands for the key. */
  code?: string;
}

export interface DataMcpClient {
  id: DataMcpClientId;
  label: string;
  steps: readonly DataMcpStep[];
  checked: string;
}

const NAME = "cambridge-tcg-data";
/** Written out, so that a page showing it doesn't load every data contract.
 * The test holds it to DATA_MCP_PATH. */
export const DATA_MCP_ADDRESS = "https://cambridgetcg.com/api/mcp/data";

const json = (value: unknown) => JSON.stringify(value, null, 2);

export const DATA_MCP_CLIENTS: readonly DataMcpClient[] = [
  {
    // https://code.claude.com/docs/en/mcp and https://code.claude.com/docs/en/settings
    id: "claude-code",
    label: "Claude Code",
    steps: [
      {
        text: "Open Claude Code’s settings file, ~/.claude/settings.json, and add this, with your key where it says YOUR KEY. If the file isn’t there, make it. If it already holds settings, add the env part beside them.",
        code: json({ env: { CTCG_MEMBER_TOKEN: "YOUR KEY" } }),
      },
      {
        text: "In a terminal, run this exactly as it is. It saves the name CTCG_MEMBER_TOKEN and not your key, so your agent can run it for you.",
        code: `claude mcp add --transport http --scope user ${NAME} ${DATA_MCP_ADDRESS} \\
  --header 'Authorization: Bearer \${CTCG_MEMBER_TOKEN}'`,
      },
      { text: `Start Claude Code again, and type /mcp to see that ${NAME} is connected.` },
    ],
    checked: "Checked on 26 December 2026 with Claude Code 2.1.354 and a local copy of this server: it listed every tool and read a price. On 29 December the same version also sent a key from its settings file to a small test server.",
  },
  {
    // https://claude.com/docs/connectors/custom/add-unlisted
    id: "claude-apps",
    label: "Claude apps and claude.ai",
    steps: [
      { text: "In Claude, open Customize, then Connectors. Choose Add, then Add custom connector." },
      { text: "Paste this address and continue.", code: DATA_MCP_ADDRESS },
      { text: "For sign-in choose API key, enter your key, and send it as Authorization: Bearer. If API key isn’t offered, choose No sign-in and add a request header instead: its name is authorization, and its value is the word Bearer, a space, then your key." },
      { text: "Choose Add. Claude’s Free plan allows one custom connector. On Team and Enterprise an Owner adds it, and everyone there then uses that one key." },
    ],
    checked: "Written from Anthropic’s documentation, read on 29 December 2026; we have not tried it yet.",
  },
  {
    // https://docs.grok.com/build/agents-window/mcp, where cursor.com/docs/mcp has led since the app's new name
    id: "cursor",
    label: "Grok Build (formerly Cursor)",
    steps: [
      {
        text: "Open ~/.cursor/mcp.json, a file in your home folder that kept its old name, and add this, with your key where it says YOUR KEY. If the file already lists servers, put this one beside them. Don’t use the mcp.json inside a project: other people often get that one.",
        code: json({ mcpServers: { [NAME]: { url: DATA_MCP_ADDRESS, headers: { Authorization: "Bearer YOUR KEY" } } } }),
      },
      { text: "Start Grok Build again." },
    ],
    checked: "Written from Grok Build’s documentation, read on 29 December 2026; we have not tried the app. That day its terminal version 1.0.13, from September, did send a key from this file to a small test server.",
  },
  {
    // https://learn.chatgpt.com/docs/extend/mcp, where developers.openai.com/codex/mcp now leads
    id: "codex",
    label: "Codex",
    steps: [
      {
        text: "Put this line in a file called .env in Codex’s folder, ~/.codex, with your key where it says YOUR KEY. If the file isn’t there, make it.",
        code: "CTCG_MEMBER_TOKEN=YOUR KEY",
      },
      {
        text: "In a terminal, run this exactly as it is. It saves the name CTCG_MEMBER_TOKEN and not your key, so your agent can run it for you.",
        code: `codex mcp add ${NAME} --url ${DATA_MCP_ADDRESS} --bearer-token-env-var CTCG_MEMBER_TOKEN`,
      },
      { text: `Start Codex again, and type /mcp to see that ${NAME} is there.` },
    ],
    checked: "Checked on 26 December 2026 with Codex CLI 0.179.0 and a local copy of this server: it listed every tool and read a price. On 29 December the same version also sent a key from the .env file to a small test server. OpenAI’s page on connecting servers doesn’t mention that file; setting CTCG_MEMBER_TOKEN where you start Codex works too.",
  },
];
