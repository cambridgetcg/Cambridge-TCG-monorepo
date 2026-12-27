import Link from "next/link";
import { PageHeader } from "@/lib/ui/PageHeader";
import { PageLayout } from "@/lib/ui/PageLayout";
import { OFFICIAL_IMAGE_LANES } from "@/lib/cards/official-image-lanes";

export const metadata = {
  title: "Card images and text — Cambridge TCG",
  description: "How Cambridge labels official English and Japanese card images, carries publisher credit and handles the limits of its existing image and text publication rules.",
};

const headingClass = "mb-3 font-display text-xl font-semibold text-ink";
const linkClass = "text-accent underline underline-offset-4 hover:text-accent-strong";

export default function CardImagesPolicyPage() {
  return (
    <PageLayout width="reading">
      <div lang="en">
        <PageHeader title="Card images and text" description="A picture can help identify a card without proving which printing it shows. Publisher credit and image context belong beside it." />
        <p className="mb-8 text-sm text-ink-faint">Implementation reviewed 29 September 2026; the section on linked CardRush listing images was added 29 October 2026, and the note on member price page labels and the section on official Japanese images 30 October 2026; the notes that Japanese images are switched off and that copied CardRush photos are labelled, 24 November 2026; the note that linked CardRush images are no longer shown, 27 December 2026. This records existing project decisions; it is not a new legal review or reuse licence.</p>

        <div className="space-y-8 text-sm leading-7 text-ink-muted">
          <section>
            <h2 className={headingClass}>Official English references</h2>
            <p>Our shared English image reader covers recorded official sources for One Piece and Dragon Ball Fusion World. It serves eligible images from a Cambridge host, with publisher credit and a clear takedown state. The publisher source link records provenance; it is not used as the image address.</p>
            <p className="mt-3">An English base image may accompany a card listed in another language or as another variant. We label it as a reference image; member price pages label it instead by how it relates to the row, saying when the row&apos;s language differs or its art may. It does not verify the requested printing, artwork variant, physical condition or authenticity.</p>
            <p className="mt-3">Practice decks request a card number without choosing a printing. Their reference images keep the selected English reprint or parallel identifier and publisher credit. Cards remain playable as text faces when eligible art is unavailable.</p>
          </section>

          <section>
            <h2 className={headingClass}>Official Japanese images</h2>
            <p className="mb-3">These are switched off. No Cambridge page or API shows one: a Japanese card is shown the English reference instead, where there is one. Showing them waits for a separate decision by the project owner. The copies already made stay stored at public addresses.</p>
            <p>On 30 October 2026 the project owner chose to host official Japanese sample images for One Piece and Dragon Ball Fusion World in the same way as the English ones: a copy on a Cambridge host, with the publisher&apos;s Japanese credit line and a clear takedown state. Bandai&apos;s Japanese card lists, like the English ones, ask that their images not be reproduced without permission; this is Cambridge&apos;s own decision, not a permission from Bandai.</p>
            <p className="mt-3">While they are switched on, a Japanese card is shown the base print of the same card in Japanese when one is hosted, labelled by how it relates to the card: the same printing matched by its identifier, never checked against a physical card, or the base print beside a parallel, whose art may differ. Without a hosted Japanese image it is shown the English reference as before. The credit appears as the site prints it:</p>
            <ul className="mt-3 list-disc pl-5">
              <li>One Piece: <span lang="ja">{OFFICIAL_IMAGE_LANES.ja.credits.op}</span></li>
              <li>Dragon Ball Fusion World: <span lang="ja">{OFFICIAL_IMAGE_LANES.ja.credits.dbf}</span></li>
            </ul>
            <p className="mt-3">While they are switched on, these images appear on Cambridge pages that print their label and credit beside them, in the universal card API as one separate field, and in the data the market pages load. They are not part of member price data, downloads or the market data API. Collecting and hosting them are separate manual steps, each run only with the owner&apos;s word for it.</p>
          </section>

          <section>
            <h2 className={headingClass}>Recorded publication decisions</h2>
            <p>On 13 July 2026, the project owner approved self-hosted, attributed official images, recording a nominative-use rationale for identifying cards for trade. A later decision that day added official structured card details and attributed effect text. The earlier images-only statement on this page did not reflect that later decision.</p>
            <p className="mt-3">The artwork and text remain their rightsholders&apos; material. Cambridge does not claim ownership or grant permission to reuse them. Attribution, hosting and access to an API do not establish a redistribution licence.</p>
          </section>

          <section>
            <h2 className={headingClass}>Other image paths</h2>
            <p>The homepage&apos;s One Piece card examples are a manually selected editorial set, sourced from the official English card list on 9 October 2026. Complete sample images are hosted locally with their source links, card numbers and publisher credit. Their local editorial record controls visibility; it does not read the database takedown state. Removal requires updating that record and removing the local image and any cached copies.</p>
            <p className="mt-3">The editorial tech-vault plates hosted under <code>/images/media/</code> (and earlier sea-and-ship illustrations) are AI-created original illustrations for Cambridge TCG, separate from official card samples. They contain no third-party characters or publisher logos. Exportable SVG and PNG graphics from <Link href="/infographics" className={linkClass}>/infographics</Link> use Cambridge-authored vector graphics only and never embed publisher card artwork. Cambridge is an independent project and is not affiliated with any game publisher.</p>
            <p className="mt-3">A separate decision on 16 July retained catalogue photos as a market fallback. Those copied from CardRush listings are labelled as CardRush listing photos; any other is labelled unverified. The legacy record does not establish the source and printing evidence required by the official-reference reader.</p>
            <p className="mt-3">No official image is offered as a page&apos;s share image: a social platform would show and keep it without its credit.</p>
            <p className="mt-3">Gallery, artist and retained multiplayer readers still have separate limitations. Starter and browser-practice images now use the shared source checks and carry reference context. The <Link href="/roadmap#images" className={linkClass}>image roadmap</Link> tracks the remaining work.</p>
          </section>

          <section>
            <h2 className={headingClass}>Linked CardRush listing images</h2>
            <p>Since 27 December 2026, member price pages do not show CardRush prices, so they no longer offer a CardRush listing&apos;s own image beside one. Until then that image was linked, not hosted: the page pointed at CardRush&apos;s own address, credited it &ldquo;Image: CardRush&rdquo; and linked to the listing. A member&apos;s browser loaded it from CardRush only when the member chose to show it, and then CardRush saw their IP address; the request named no Cambridge page. The link holds no copy: Cambridge did not copy, mirror, proxy or cache the image for it, and it was not part of any Cambridge API or download. The image belongs to CardRush and shows what the listing shows; Cambridge does not verify it. On request, Cambridge stops linking it: the listing&apos;s link is marked withdrawn, and price pages read afterwards no longer show it.</p>
            <p className="mt-3">Withdrawing a link does not reach the older catalogue photos under Other image paths. Some of those are CardRush images that were copied into Cambridge&apos;s storage before this lane existed, and removing them is a separate step.</p>
          </section>

          <section>
            <h2 className={headingClass}>Text and acquisition</h2>
            <p>Existing English effect text is published with its copyright line under the later July decision. Structured card details also remain available where stored. The automated Bandai ingestion route remains paused; this review did not fetch new publisher material or run manual import scripts.</p>
          </section>

          <section>
            <h2 className={headingClass}>Removal and cached copies</h2>
            <p>Removal is per card: a request about one card&apos;s image covers its English and Japanese images and every variant, so the same art does not stay up in another language. Official-image readers exclude disputed or removed rows on a fresh database read. Previously cached responses and image objects require separate removal or invalidation. A database change does not immediately remove every cached copy or previously issued image URL. Consistent removal across all readers, text and caches remains part of the roadmap.</p>
          </section>

          <section>
            <h2 className={headingClass}>Contact</h2>
            <p>Rightsholders can identify the material and the rights they hold through the <Link href="/contact" className={linkClass}>contact page</Link>. Include the page or image address so the relevant publication path can be reviewed.</p>
          </section>
        </div>
      </div>
    </PageLayout>
  );
}
