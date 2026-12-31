/** Renders the small part of Markdown our translations use: headings, paragraphs, lists, quotes, bold, italics and bare links. */
import type { ReactNode } from "react";

const p = "mt-3 text-base leading-7 text-ink-muted";

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*.+?\*\*|\*.+?\*|<https:\/\/[^>]+>)/).map((part, i) => {
    if (part.startsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.length > 1) return <em key={i} lang="en">{part.slice(1, -1)}</em>;
    if (part.startsWith("<https://")) return <a key={i} href={part.slice(1, -1)} className="text-accent underline underline-offset-4">{part.slice(9, -1)}</a>;
    return part;
  });
}

export function LicenceText({ markdown }: { markdown: string }) {
  return markdown.split(/\n\s*\n/).map((block, i) => {
    if (block.startsWith("# ")) return <h1 key={i} className="font-display text-3xl font-semibold leading-9 text-ink sm:text-4xl sm:leading-10">{inline(block.slice(2))}</h1>;
    if (block.startsWith("## ")) return <h2 key={i} className="mt-10 border-t border-border-subtle pt-6 text-xl font-semibold text-ink">{inline(block.slice(3))}</h2>;
    if (block.startsWith("- ")) return <ul key={i} className="mt-3 list-disc space-y-2 pl-6 text-base leading-7 text-ink-muted">{block.split("\n").map((line, n) => <li key={n}>{inline(line.slice(2))}</li>)}</ul>;
    if (block.startsWith(">")) return <blockquote key={i} className="mt-3 border-l-2 border-accent pl-4">{block.replace(/^> ?/gm, "").split(/\n\s*\n/).map((line, n) => <p key={n} className={p}>{inline(line)}</p>)}</blockquote>;
    return <p key={i} className={p}>{inline(block)}</p>;
  });
}
