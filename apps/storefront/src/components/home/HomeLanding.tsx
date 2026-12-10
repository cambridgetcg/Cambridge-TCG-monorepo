import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { CONFIRMED_GAME_CODES, GAMES } from "@cambridge-tcg/sku";
import type { UiLang } from "@/lib/lang-mode";
import { Audience } from "@/lib/ui/Audience";
import { PageLayout } from "@/lib/ui/PageLayout";
import { DataFoundations } from "@/components/site/DataFoundations";
import { PLATFORM } from "@/content/platform";
import CardFinderHero from "./CardFinderHero";
import OnePieceCards from "./OnePieceCards";

const SEARCH_GAMES = CONFIRMED_GAME_CODES.filter((code) => code !== "tst")
  .map((code) => ({ code, name: GAMES[code].name }));
const link = "text-accent underline underline-offset-4";

/** Search comes first; editorial English is marked independently of the controls. */
export default function HomeLanding({ uiLang, provenance, textMode = false }: { uiLang: UiLang; provenance?: ReactNode; textMode?: boolean }) {
  return (
    <PageLayout width="wide" className="space-y-10 sm:space-y-14">
      <Audience kind="consumer" contexts={["home", "collector", "player"]} />
      <section aria-label="A One Piece adventure" className="voyage-hero relative isolate overflow-hidden border border-border-subtle">
        {!textMode && <div aria-hidden="true" className="brand-decoration absolute inset-0 -z-10 hidden lg:block">
          <Image src="/images/one-piece/voyage.webp" alt="" fill sizes="1280px" loading="eager" className="object-cover object-right" />
        </div>}
        <div className={`voyage-copy min-w-0 space-y-6 p-4 sm:p-7 lg:p-9 xl:p-10 ${textMode ? "" : "lg:w-[57%]"}`}>
          <header lang="en">
            <p className="inline-block border-l-2 border-accent pl-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted sm:text-[11px]">One Piece · Cards, art &amp; discovery</p>
            <h1 className="brand-editorial mt-5 text-[clamp(2.1rem,4.6vw,4rem)] leading-[1.04] tracking-[-0.045em] text-ink">Every card.<br /><span className="text-secondary">A new adventure.</span></h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-ink-muted">Start with One Piece. Explore the cards, follow the artwork, and find your next adventure.</p>
          </header>
          <div id="find-a-card" className="scroll-mt-24">
            <CardFinderHero games={SEARCH_GAMES} uiLang={uiLang} />
            <div lang="en" className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs leading-6 text-ink-muted">
              <Link href="/guides/read-a-card" className={link}>Where is the card number?</Link>
              <Link href="/methodology/pricing" className={link}>About the prices</Link>
              {provenance && <details><summary className="cursor-pointer">Search coverage</summary><p className="mt-2 max-w-sm leading-6">Games come from the catalog registry; results show available records. {provenance}</p></details>}
            </div>
          </div>
          <nav lang="en" aria-label="Explore One Piece" className="flex flex-wrap gap-x-5 gap-y-2 border-t border-border-subtle pt-4 text-sm">
            <Link href="/prices/one-piece" className={link}>Explore One Piece →</Link>
            <Link href="/play" className={link}>Learn &amp; play →</Link>
          </nav>
        </div>
        {!textMode && <Image src="/images/one-piece/voyage.webp" width={1536} height={1024} alt="" sizes="(max-width: 1023px) 100vw, 1px" className="brand-decoration h-auto w-full border-t border-border-subtle lg:hidden" />}
      </section>
      <p lang="en" className="voyage-credit text-xs leading-6 text-ink-faint">Voyage illustration created with AI for Cambridge TCG, inspired by One Piece. Independent fan project; not affiliated with the publisher.</p>

      <OnePieceCards />

      <section lang="en" aria-labelledby="home-foundations">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-t border-border-strong pt-6">
            <div className="max-w-xl">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">Open-source TCG infrastructure</p>
              <h2 id="home-foundations" className="brand-editorial text-2xl tracking-[-0.025em] text-ink sm:text-3xl">Good records. Better discoveries.</h2>
              <p className="mt-3 text-sm leading-6 text-ink-muted">{PLATFORM.description}</p>
            </div>
            <Link href="/roadmap" className={`${link} inline-flex min-h-11 items-center text-sm`}>Integration roadmap →</Link>
          </div>
          <DataFoundations />
          <nav aria-label="Build with card data" className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm"><Link href="/standards" className={link}>Explore the standards →</Link><Link href="/agents" className={link}>Build with the API →</Link></nav>
        </section>
      <aside lang="en" className="flex flex-wrap items-center justify-between gap-5 border-y border-border-subtle py-6">
        <div className="max-w-xl"><h2 className="brand-editorial text-2xl text-secondary">From print to panel.</h2><p className="mt-2 text-sm leading-6 text-ink-muted">A place for the art around the cards, too. Explore Japanese prints, the people behind the pictures, and the stories that connect them.</p></div>
        <nav aria-label="Art and stories" className="flex flex-wrap gap-x-5 gap-y-3 text-sm"><Link href="/lineage" className={link}>Art behind the cards →</Link><Link href="/gallery-next-door" className={link}>Explore Artbitrage →</Link></nav>
      </aside>
      <div lang="en" className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-border-subtle pt-5 text-sm">
        <nav aria-label="More to explore" className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/services" className={link}>All services →</Link>
          <Link href="/account/portfolio" prefetch={false} className={link}>Collection · Existing account</Link>
          <Link href="/play" className={link}>Play</Link>
          <Link href="/map" className={link}>Explore the map</Link>
          <Link href="/contact" className={link}>Help</Link>
        </nav>
        <aside aria-label="Open-source development"><Link href="/about" className={link}>About the project →</Link></aside>
      </div>
    </PageLayout>
  );
}
