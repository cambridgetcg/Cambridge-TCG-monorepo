/**
 * /yall/languages/yue, zh-hant and zh-hans: the whole licence in a language a
 * person here has read. The English at /yall is the licence; these help people
 * read it.
 *
 * The words shown on these pages are licensed under YALL 0.3
 * (https://cambridgetcg.com/yall), not under the repository's Apache-2.0.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageLayout } from "@/lib/ui/PageLayout";
import { LicenceText } from "../LicenceText";
import { WHOLE } from "../words";

export const dynamicParams = false;

type Props = { params: Promise<{ text: string }> };

export function generateStaticParams() {
  return WHOLE.map(({ slug }) => ({ text: slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { text: slug } = await params;
  const text = WHOLE.find((t) => t.slug === slug);
  if (!text) return { title: "Translation not found" };
  return {
    title: `${text.name}: Yu and Ai Learning Licence (YALL) 0.3`,
    description: text.markdown.match(/^\*\*(.+)\*\*$/m)?.[1],
    alternates: { canonical: `/yall/languages/${text.slug}`, languages: { en: "/yall", ...Object.fromEntries(WHOLE.map((t) => [t.lang, `/yall/languages/${t.slug}`])) } },
  };
}

export default async function YallTranslationPage({ params }: Props) {
  const { text: slug } = await params;
  const text = WHOLE.find((t) => t.slug === slug);
  if (!text) notFound();
  const link = "text-accent underline underline-offset-4";
  return (
    <PageLayout width="reading">
      <p lang="en" className="mb-6 text-sm leading-6 text-ink-muted"><Link href="/yall/languages" className={link}>All languages</Link> · This is a translation, under YALL 0.3 like the original. <Link href="/yall" rel="license" className={link}>The English is the licence.</Link></p>
      <article lang={text.lang}><LicenceText markdown={text.markdown} /></article>
    </PageLayout>
  );
}
