import { CopyCodeBlock } from "@/components/agents/CopyCodeBlock";
import { DATA_MCP_ADDRESS, DATA_MCP_CLIENTS, dataMcpClientNamed, KEY_QUESTION } from "@/lib/agents/data-mcp-clients";

const row = "border-b border-border-subtle last:border-b-0";
const summary = "min-h-12 cursor-pointer px-4 py-3 text-base font-medium text-ink";
const inside = "space-y-3 px-4 pb-4 text-sm leading-6 text-ink";

/** Where a key goes, app by app. An app that has the key's name starts open. */
export function AppSteps({ keyName = "" }: { keyName?: string }) {
  const named = dataMcpClientNamed(keyName);
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-muted">Pick your app. Your agent can open a file for you, but put the key in yourself: that keeps it out of the chat.</p>
      <p className="text-sm text-ink-muted">Replacing a key? In Claude Code, Grok Build and Codex, change only the key in the first step, then start the app again. In the Claude apps, remove the connector and add it again.</p>
      <div className="rounded-lg border border-border-subtle bg-surface">
        {DATA_MCP_CLIENTS.map((app) => (
          <details key={app.id} open={app === named} className={row}>
            <summary className={summary}>{app.label}</summary>
            <div className={inside}>
              <ol className="list-decimal space-y-3 pl-5">
                {app.steps.map((step) => (
                  <li key={step.text} className="wrap-anywhere">
                    {step.text}
                    {step.code && <CopyCodeBlock code={step.code} label="Copy this" className="mt-2" />}
                  </li>
                ))}
              </ol>
              <p className="text-ink-muted">{app.checked}</p>
            </div>
          </details>
        ))}
        <details className={row}>
          <summary className={summary}>Another app or a script</summary>
          <div className={inside}>
            <p>Look in its settings for MCP servers, connectors or tools, and give it this address.</p>
            <CopyCodeBlock code={DATA_MCP_ADDRESS} label="Copy this" />
            <p>The key goes with it as a header. The header’s name is Authorization, and its value is the word Bearer, a space, then your key.</p>
            <p>To check it, ask your agent: {KEY_QUESTION}</p>
            <p className="text-ink-muted">Apps differ, and we have only tried the ones above that say so.</p>
          </div>
        </details>
      </div>
      <p className="text-sm text-ink-muted">~ stands for your home folder. Whoever can read the file that holds your key can use the key, so keep that file to yourself.</p>
    </div>
  );
}
