import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/lib/ui/PageHeader";

/**
 * /wholesale — who we are, for card businesses.
 *
 * Someone who gets a message from us, or hears of the introduction service,
 * looks here first. It says how introductions work and that they are only
 * starting. It takes no orders and collects nothing: the only way in is the
 * email address. Yu decided on 27 December 2026: introductions only, free for
 * now, for smaller wholesalers and resellers rather than official
 * distributors, and singles as well as sealed products. When any of that
 * changes, change these words in the same release.
 */

export const metadata: Metadata = {
  title: "For card shops, resellers and wholesalers — Cambridge TCG",
  description:
    "Cambridge TCG is starting a free service that introduces card shops to smaller wholesalers and resellers, for singles as well as sealed products. Tell us by email what you have or need.",
};

const heading = "text-lg font-display font-semibold text-ink mb-3";
const link = "text-accent underline underline-offset-4 hover:text-accent-strong";
const EMAIL = "contact@cambridgetcg.com";

export default function WholesalePage() {
  return (
    <main lang="en" className="min-h-screen bg-page">
      <div className="max-w-2xl mx-auto px-4 py-12">
        <PageHeader
          title="For card shops, resellers and wholesalers"
          description="We’re starting a free service that introduces card shops to smaller wholesalers and resellers, and to each other. It covers singles as well as sealed products. It’s new, and a person will make every introduction."
        />

        <div className="space-y-10 text-sm leading-relaxed text-ink-muted">
          <section aria-labelledby="wholesale-how">
            <h2 id="wholesale-how" className={heading}>How it works</h2>
            <ol className="list-decimal pl-5 space-y-2">
              <li>You tell us what you have, or what you need.</li>
              <li>
                We look up each business on its own website and, where we can, in public company records. We don&rsquo;t
                check the goods, so make your own checks before you pay or ship.
              </li>
              <li>When a seller and a shop match, we ask both first. We give your name to the other only if you say yes.</li>
              <li>You deal with each other directly, and agree the price, payment and delivery yourselves.</li>
            </ol>
          </section>

          <section aria-labelledby="wholesale-tell">
            <h2 id="wholesale-tell" className={heading}>Tell us what you have or need</h2>
            <p>
              Email{" "}
              <a href={`mailto:${EMAIL}`} className={link}>
                {EMAIL}
              </a>{" "}
              with your business name and website.
            </p>
            <ul className="list-disc pl-5 mt-3 space-y-2">
              <li>
                <strong className="text-ink">Buying?</strong>{" "}
                Name the products or cards, and about how many.
              </li>
              <li>
                <strong className="text-ink">Selling?</strong>{" "}
                Tell us the games, whether it&rsquo;s singles, sealed or both, your smallest order, and where you ship.
                If you have a stock list, attach it as it is.
              </li>
            </ul>
            <p className="mt-3">
              Small sellers are welcome, in any country, and there&rsquo;s no account to open. If you&rsquo;re a sole
              trader, please write to us, because we don&rsquo;t email sole traders first. Here is{" "}
              <Link href="/privacy#trade-contacts" className={link}>what we keep, and for how long</Link>.
            </p>
          </section>

          <section aria-labelledby="wholesale-who">
            <h2 id="wholesale-who" className={heading}>Who we are, and what this isn&rsquo;t</h2>
            <p>
              Cambridge TCG publishes trading card data and free tools on this website. We used to sell to shops
              ourselves, and no longer do. We aren&rsquo;t an official distributor for any card publisher.
            </p>
            <p className="mt-3">
              This isn&rsquo;t a shop. We don&rsquo;t hold the stock, take the payment or charge a fee. If we ever want
              to charge for introductions, we&rsquo;ll tell you first. We can&rsquo;t promise you a buyer or a seller.
            </p>
            <p className="mt-3">
              Please offer only genuine cards that you&rsquo;re allowed to sell to other businesses. If you own a brand
              and have a concern, write to the address above.
            </p>
          </section>

          <section aria-labelledby="wholesale-wrote">
            <h2 id="wholesale-wrote" className={heading}>If we wrote to you</h2>
            <p>
              We found your address on your own website. If you don&rsquo;t answer, we write once more at most. Reply
              &ldquo;no&rdquo; and we won&rsquo;t write again.
            </p>
          </section>

          <p className="border-t border-border-subtle pt-6 text-ink-faint">
            Cambridge TCG Limited, company number 15680297, registered in England and Wales.
            <br />
            Registered office: 60 Tottenham Court Road, Suite 4583a, Fitzrovia, London, W1T 2EW.
          </p>
        </div>
      </div>
    </main>
  );
}
