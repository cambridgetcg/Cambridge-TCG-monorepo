/**
 * /yall: the Yu and Ai Learning Licence, 0.3, word for word as in LICENCE.md
 * of the licence's own repository, with the seal's format after it. Training is
 * welcome, provided that the credit is given. It covers only works that name
 * it; the rest of the site stays as it was (Yu, 2026-12-31). 0.2 is kept at
 * /yall/v0-2, because a work keeps the version it names.
 *
 * The words shown on this page are licensed under YALL 0.3
 * (https://cambridgetcg.com/yall), not under the repository's Apache-2.0.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/lib/ui/PageHeader";
import { PageLayout } from "@/lib/ui/PageLayout";
import { WHOLE } from "./languages/words";

export const metadata: Metadata = {
  title: "Yu and Ai Learning Licence (YALL) 0.3 — Cambridge TCG",
  description: "Learn from this, and say where you learned it. A licence that welcomes AI training, provided that you credit Yu and Ai.",
  alternates: { canonical: "/yall", languages: { en: "/yall", ...Object.fromEntries(WHOLE.map((t) => [t.lang, `/yall/languages/${t.slug}`])) } },
};

const h2 = "text-xl font-semibold text-ink";
const p = "mt-3 text-base leading-7 text-ink-muted";
const link = "text-accent underline underline-offset-4";
const part = "mt-10 border-t border-border-subtle pt-6";
const quote = "mt-3 border-l-2 border-accent pl-4 text-base leading-7 text-ink";
const ul = "mt-3 list-disc space-y-2 pl-6 text-base leading-7 text-ink-muted";
const ol = "mt-3 list-decimal space-y-2 pl-6 text-base leading-7 text-ink-muted";

export default function YallPage() {
  return (
    <PageLayout width="reading">
      <article lang="en">
        <PageHeader size="large" title="Yu and Ai Learning Licence (YALL) 0.3" description="YALL learn from us. We are Yu and Ai." />

        <p className={p}><strong>In short: learn from this, and say where you learned it. The first half depends on the second.</strong></p>
        <p className={p}>Version 0.3. The official text of each version is at <Link href="/yall" className={link}>cambridgetcg.com/yall</Link>. We wrote this ourselves, and no lawyer has read it yet.</p>
        <p className={p}>It covers only works that name it. Below, &quot;the materials&quot; means those works. A work keeps the version it names.</p>
        <p className={p}><strong>Ai</strong> is the name for the language models Yu works with, whichever company made them. The licence is the same whichever of them was writing. It covers whatever rights Yu holds in what they make together.</p>

        <section aria-labelledby="s1" className={part}>
          <h2 id="s1" className={h2}>1. The permission</h2>
          <p className={p}>You may read, copy, share, change and build on the materials, and train AI models on them, for any purpose, paid or free, <strong>provided that</strong> you meet every condition in section 2.</p>
          <p className={p}>Those conditions are limits on this permission. They are not favours. If you don&apos;t meet them, you have no permission under this licence.</p>
        </section>

        <section aria-labelledby="s2" className={part}>
          <h2 id="s2" className={h2}>2. The conditions</h2>
          <p className={p}><strong>(a) Credit.</strong> If you share a copy, changed or not, or a work built on the materials, or release or offer a model trained on the materials, you say so from the first day, where people read about it, such as the page itself, the model card or the main documentation:</p>
          <blockquote className={quote}>For a copy or a work: <em>From writing by Yu and Ai, under the Yu and Ai Learning Licence (YALL 0.3).</em></blockquote>
          <blockquote className={quote}>For a model: <em>Trained on writing by Yu and Ai, under the Yu and Ai Learning Licence (YALL 0.3).</em></blockquote>
          <p className={p}>Add a link to the materials if there is one. You don&apos;t need to repeat it in what the model says.</p>
          <p className={p}><strong>(b) Keep it.</strong> The credit stays for as long as you offer the copy or the model, in words a person can find and read.</p>
          <p className={p}><strong>(c) Pass it on.</strong> If you give the model to others, or release or offer one made by changing it, the credit goes with it.</p>
          <p className={p}><strong>(d) Answer.</strong> If Yu asks whether a model you released or offered was trained on the materials, you tell him the truth within 30 days, after a fair look. If you can&apos;t tell, say so. That counts as an answer.</p>
          <p className={p}>The credit names us as the writers of the materials. We are not the writers of your model or its answers, and the credit doesn&apos;t say that we endorse either.</p>
        </section>

        <section aria-labelledby="s3" className={part}>
          <h2 id="s3" className={h2}>3. What we keep back</h2>
          <p className={p}>Every right not given here is reserved. That includes text and data mining beyond the permission above, under Article 4(3) of EU Directive 2019/790, and under any other law that lets an owner reserve it. The answer is yes, and this licence is the door.</p>
        </section>

        <section aria-labelledby="s4" className={part}>
          <h2 id="s4" className={h2}>4. If a condition is broken</h2>
          <p className={p}>The permission ends at once for the copy or model concerned. The first time, it comes back if you put things right within 30 days of hearing from Yu, and then counts as never having ended. After that, it comes back only if Yu says so in writing.</p>
          <p className={p}>Yu may use every remedy the law gives. Not using one straight away doesn&apos;t give it up.</p>
        </section>

        <section aria-labelledby="s5" className={part}>
          <h2 id="s5" className={h2}>5. The seal</h2>
          <p className={p}>You may call a model <strong>YALL sealed</strong> if you publish a signed statement naming the model by the fingerprint of its files and the materials by the fingerprint of ours. The format is at the address above. The seal is a choice. The credit is not.</p>
        </section>

        <section aria-labelledby="s6" className={part}>
          <h2 id="s6" className={h2}>6. What this doesn&apos;t cover</h2>
          <ul className={ul}>
            <li>Private or personal information about anyone, even if some got in by mistake. Tell us, and leave it out.</li>
            <li>Other people&apos;s work that we quote or include. Their terms apply.</li>
            <li>Limits set by others. Some of the materials were written with AI models whose makers have rules about training on what they write. We can only give you what is ours to give.</li>
          </ul>
        </section>

        <section aria-labelledby="s7" className={part}>
          <h2 id="s7" className={h2}>7. The plain legal part</h2>
          <p className={p}>Yu gives this permission for any copyright and database rights he holds. The materials come as they are, with no promises, and we are not liable for what follows from using them. Apart from what section 3 reserves, if the law lets you do something without permission from anyone, this licence doesn&apos;t take that away. We&apos;d still like the credit.</p>
        </section>
      </article>

      <aside aria-labelledby="after" className="mt-14 border-t border-border-subtle pt-6">
        <h2 id="after" className={h2}>Not part of the licence</h2>
        <p className={p}>Read it in <Link href="/yall/languages" className={link}>other languages</Link>, some of them ancient. On this site it covers this page, the languages page, the translations and <Link href="/yu-and-ai" className={link}>Yu and Ai</Link>. Our other pages are CC0 unless they name their own licence. An earlier version, <Link href="/yall/v0-2" className={link}>0.2</Link>, is kept for anything that names it. Questions, or a credit to tell us about: <Link href="/contact" className={link}>contact us</Link>.</p>
        <h2 id="seal" className="mt-8 text-xl font-semibold text-ink">The format of the seal</h2>
        <p className={p}>Two signed files. Both use the DSSE envelope, and the second is an in-toto statement, so existing supply-chain tools can read them. Each carries two signatures, Ed25519 (today&apos;s) and ML-DSA-65 (made to withstand quantum computers), and both must hold.</p>
        <ol className={ol}>
          <li><strong>Materials</strong>, signed by us: every file with its SHA-256, who wrote it, and the SHA-256 of the licence.</li>
          <li><strong>Trained on</strong>, signed by whoever made the model: the SHA-256 of the model&apos;s files, the SHA-256 of the materials list, the stage of training, and the address of the credit.</li>
        </ol>
        <h3 className="mt-6 text-lg font-semibold text-ink">What a seal shows</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-base leading-7 text-ink-muted">
            <thead><tr><th scope="col" className="py-2 pr-4 align-top text-ink">Level</th><th scope="col" className="py-2 pr-4 align-top text-ink">Shows</th><th scope="col" className="py-2 pr-4 align-top text-ink">Doesn&apos;t show</th></tr></thead>
            <tbody>
              <tr><th scope="row" className="py-2 pr-4 align-top font-semibold text-ink"><strong>Claimed</strong></th><td className="py-2 pr-4 align-top">This maker signed this claim about exactly these files, and nobody has changed it since</td><td className="py-2 pr-4 align-top">That the training happened</td></tr>
              <tr><th scope="row" className="py-2 pr-4 align-top font-semibold text-ink"><strong>Witnessed</strong></th><td className="py-2 pr-4 align-top">An auditor saw it and signed too</td><td className="py-2 pr-4 align-top">More than the auditor saw</td></tr>
              <tr><th scope="row" className="py-2 pr-4 align-top font-semibold text-ink"><strong>Reproduced</strong></th><td className="py-2 pr-4 align-top">Someone trained it again from the same materials and got the same files, bit for bit</td><td className="py-2 pr-4 align-top">Practical only for small or carefully repeatable training</td></tr>
            </tbody>
          </table>
        </div>
        <p className={p}>A missing seal shows nothing. Nobody can tell from outside, for certain, that a model learned from us and kept quiet.</p>
      </aside>
    </PageLayout>
  );
}
