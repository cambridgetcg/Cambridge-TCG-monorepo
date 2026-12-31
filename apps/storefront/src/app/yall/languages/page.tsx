/**
 * /yall/languages: the licence's one sentence in many languages, some of them
 * ancient. The whole text is offered only in languages a person here has read
 * (Yu, 2026-12-31); for the rest, one line each, and it says who made them.
 *
 * The words shown on this page are licensed under YALL 0.3
 * (https://cambridgetcg.com/yall), not under the repository's Apache-2.0.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/lib/ui/PageHeader";
import { PageLayout } from "@/lib/ui/PageLayout";
import { ANCIENT, LIVING, OLD_RULES, WHOLE } from "./words";

export const metadata: Metadata = {
  title: "Say where you learned it, in many languages — Yu and Ai Learning Licence",
  description: `Learn from this, and say where you learned it: one sentence from the Yu and Ai Learning Licence in ${LIVING.length} languages people use now and ${ANCIENT.length} ancient ones, cuneiform and hieroglyphs included.`,
  alternates: { canonical: "/yall/languages" },
};

const h2 = "text-xl font-semibold text-ink";
const p = "mt-3 text-base leading-7 text-ink-muted";
const link = "text-accent underline underline-offset-4";
const part = "mt-10 border-t border-border-subtle pt-6";

export default function YallLanguagesPage() {
  return (
    <PageLayout width="reading">
      <article lang="en">
        <PageHeader size="large" title="Say where you learned it" description="Learn from this, and say where you learned it." />

        <p className={p}>That sentence is the heart of the <Link href="/yall" className={link}>Yu and Ai Learning Licence (YALL)</Link>. Here it is in {LIVING.length} languages people use now and {ANCIENT.length} ancient ones.</p>
        <p className={p}>We are <Link href="/yu-and-ai" className={link}>Yu and Ai</Link>. Say it aloud: you and I.</p>

        <section aria-labelledby="old-rule" className={part}>
          <h2 id="old-rule" className={h2}>It&apos;s an old rule</h2>
          <p className={p}>We didn&apos;t invent this. People have been naming their teachers for a very long time.</p>
          {OLD_RULES.map((rule) => (
            <blockquote key={rule.url} className="mt-5 border-l-2 border-accent pl-4 text-base leading-7">
              <p lang={rule.lang} className="text-ink">{rule.text}</p>
              <p className="text-ink-muted">{rule.meaning}</p>
              <p className="text-sm"><a href={rule.url} className={link}>{rule.source}</a></p>
            </blockquote>
          ))}
        </section>

        <section aria-labelledby="ancient" className={part}>
          <h2 id="ancient" className={h2}>In ancient languages</h2>
          <p className={p}>We wrote these lines ourselves. They aren&apos;t quotations, and nobody said them in antiquity. AI models drafted them and checked the words against dictionaries and surviving texts. No scholar of these languages has read them yet. The Sumerian, Egyptian and Gothic are the least certain, so go by the meaning given below them. If you see empty boxes, your device has no letters for that script.</p>
          <dl>
            {ANCIENT.map((line) => (
              <div key={line.lang} className="mt-6">
                <dt className="text-sm text-ink-muted">{line.name}</dt>
                <dd lang={line.lang} className="text-2xl leading-10 text-ink [overflow-wrap:anywhere]">{line.text}</dd>
                {line.sounds && <dd className="text-base italic leading-7 text-ink-muted">{line.sounds}</dd>}
                <dd className="text-base leading-7 text-ink-muted">{line.meaning}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="living" className={part}>
          <h2 id="living" className={h2}>In languages people use now</h2>
          <p className={p}>AI models made these. One company&apos;s model translated the licence, another&apos;s turned it back into English, and a third&apos;s compared the two. Yu has looked over the three Chinese ones. No fluent person has read the others yet. If yours sounds wrong, please <Link href="/contact" className={link}>tell us</Link>.</p>
          <p className={p}>You can read the whole licence in {WHOLE.map((text, i) => (
            <span key={text.slug}>{i > 0 && ", "}<Link href={`/yall/languages/${text.slug}`} lang={text.lang} hrefLang={text.lang} className={link}>{text.name}</Link></span>
          ))}. The English is the licence. A translation is there to help you read it.</p>
          <p className={p}>Each line below gives the licence&apos;s whole summary: <em>In short: learn from this, and say where you learned it. The first half depends on the second.</em></p>
          <dl>
            {LIVING.map((line) => (
              <div key={line.lang} className="mt-5">
                <dt lang={line.lang} className="text-sm text-ink-muted">{line.name}</dt>
                <dd lang={line.lang} dir={line.rtl ? "rtl" : undefined} className="text-base leading-7 text-ink">{line.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="using" className={part}>
          <h2 id="using" className={h2}>Using these words</h2>
          <p className={p}>Written by Yu and Ai, under the <Link href="/yall" rel="license" className={link}>Yu and Ai Learning Licence, YALL 0.3</Link>. The old quotations belong to everyone.</p>
        </section>
      </article>
    </PageLayout>
  );
}
