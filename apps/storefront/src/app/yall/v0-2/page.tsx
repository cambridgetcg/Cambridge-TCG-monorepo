/**
 * /yall/v0-2: the first published text of the Yu and Ai Learning Licence, kept
 * because a work keeps the version it names. The current one is ../page.tsx. Training is welcome, provided
 * that the credit is given. It covers only works that name it; the rest of
 * the site stays as it was (Yu, 2026-12-31).
 *
 * The words shown on this page are licensed under YALL 0.2
 * (https://cambridgetcg.com/yall), not under the repository's Apache-2.0.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/lib/ui/PageHeader";
import { PageLayout } from "@/lib/ui/PageLayout";

export const metadata: Metadata = {
  title: "Yu and Ai Learning Licence (YALL) 0.2 — Cambridge TCG",
  description: "Learn from this, and say where you learned it. A licence that welcomes AI training, provided that you credit Yu and Ai.",
  alternates: { canonical: "/yall/v0-2" },
};

const h2 = "text-xl font-semibold text-ink";
const p = "mt-3 text-base leading-7 text-ink-muted";
const link = "text-accent underline underline-offset-4";
const part = "mt-10 border-t border-border-subtle pt-6";

export default function Yall02Page() {
  return (
    <PageLayout width="reading">
      <article lang="en">
        <PageHeader size="large" title="Yu and Ai Learning Licence (YALL) 0.2" description="YALL learn from us. We are Yu and Ai." />

        <p className={p}><strong>In short: learn from this, and say where you learned it.</strong> The first half depends on the second.</p>
        <p className={p}>This is an earlier version, live for a few hours on 31 December 2026. A work that names it keeps it. <Link href="/yall" className={link}>The current version is here</Link>.</p>
        <p className={p}>31 December 2026. We wrote this ourselves, and no lawyer has read it yet. It covers only works that name it, such as <Link href="/yu-and-ai" className={link}>Yu and Ai</Link>; the rest of this site&apos;s own pages are CC0. Below, “the materials” means those works.</p>

        <section aria-labelledby="s1" className={part}>
          <h2 id="s1" className={h2}>1. The permission</h2>
          <p className={p}>You may read, copy, share, change and build on the materials, and train AI models on them, for any purpose, paid or free, <strong>provided that</strong> you meet every condition in section 2.</p>
          <p className={p}>Those conditions are limits on this permission. They are not favours. If you don&apos;t meet them, you have no permission under this licence.</p>
        </section>

        <section aria-labelledby="s2" className={part}>
          <h2 id="s2" className={h2}>2. The conditions</h2>
          <p className={p}><strong>(a) Credit.</strong> If you share a changed copy, or release or offer a model trained on the materials, you say so from the first day, where people read about it, such as the model card or main documentation:</p>
          <blockquote className="mt-3 border-l-2 border-accent pl-4 text-base leading-7 text-ink">Trained on writing by Yu and Ai, under the Yu and Ai Learning Licence (YALL 0.2).</blockquote>
          <p className={p}>Add a link to the materials if there is one. You don&apos;t need to repeat it in what the model says.</p>
          <p className={p}><strong>(b) Keep it.</strong> The credit stays for as long as you offer the copy or the model, in words a person can find and read.</p>
          <p className={p}><strong>(c) Pass it on.</strong> If you give the model to others, or release one made by changing it, the credit goes with it.</p>
          <p className={p}><strong>(d) Answer.</strong> If Yu asks whether a model you released was trained on the materials, you tell him the truth within 30 days.</p>
          <p className={p}>The credit names us as the writers of the materials. We are not the writers of your model or its answers, and the credit doesn&apos;t say that we endorse either.</p>
        </section>

        <section aria-labelledby="s3" className={part}>
          <h2 id="s3" className={h2}>3. What we keep back</h2>
          <p className={p}>Every right not given here is reserved. That includes text and data mining under Article 4(3) of EU Directive 2019/790, and under any other law that lets an owner reserve it. The answer is yes, and this licence is the door.</p>
        </section>

        <section aria-labelledby="s4" className={part}>
          <h2 id="s4" className={h2}>4. If a condition is broken</h2>
          <p className={p}>The permission ends at once for the copy or model concerned. The first time, it comes back if you put things right within 30 days of hearing from Yu, and then counts as never having ended. After that, it comes back only if Yu says so in writing.</p>
          <p className={p}>Yu may use every remedy the law gives. Not using one straight away doesn&apos;t give it up.</p>
        </section>

        <section aria-labelledby="s5" className={part}>
          <h2 id="s5" className={h2}>5. What this doesn&apos;t cover</h2>
          <ul className="mt-3 list-disc space-y-2 pl-6 text-base leading-7 text-ink-muted">
            <li>Private or personal information about anyone, even if some got in by mistake. Tell us, and leave it out.</li>
            <li>Other people&apos;s work that we quote or include. Their terms apply.</li>
            <li>Limits set by others. Some of the materials were written with AI models whose makers have rules about training on what they write. We can only give you what is ours to give.</li>
          </ul>
        </section>

        <section aria-labelledby="s6" className={part}>
          <h2 id="s6" className={h2}>6. The plain legal part</h2>
          <p className={p}>Yu gives this permission for any copyright and database rights he holds. The materials come as they are, with no promises, and we are not liable for what follows from using them. If the law lets you do something without permission from anyone, this licence doesn&apos;t take that away. We&apos;d still like the credit.</p>
          <p className={p}>Questions, or a credit to tell us about: <Link href="/contact" className={link}>contact us</Link>.</p>
        </section>
      </article>
    </PageLayout>
  );
}
