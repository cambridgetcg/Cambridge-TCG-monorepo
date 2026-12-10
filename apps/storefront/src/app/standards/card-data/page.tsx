import type { Metadata } from "next";
import Link from "next/link";
import { SKU_IDENTITY_CONTRACT } from "@cambridge-tcg/sku";
import { CARD_DATA_CONTRACT } from "@/lib/contracts/card-data";
import { MEDIA_REASON_MEANINGS } from "@/lib/cards/media-reasons";
import { PageLayout } from "@/lib/ui/PageLayout";
import { PageHeader } from "@/lib/ui/PageHeader";

export const metadata: Metadata = {
  title: "SKU, image & price contracts — Cambridge TCG",
  description:
    "How Cambridge represents card identifiers, official reference images and price observations, with explicit identity, source and rights boundaries.",
};

const navLink = "text-accent underline underline-offset-4 hover:text-accent-strong";

export default function CardDataStandard() {
  return (
    <PageLayout width="reading">
      <div lang="en" className="space-y-8">
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            <Link href="/standards" className="hover:underline">
              Standards
            </Link>{" "}
            / Data contracts
          </p>
          <PageHeader
            size="large"
            title="SKU, image & price contracts"
            description="Keep card identifiers, reference images and prices attached to their source and meaning."
          />
          <nav
            aria-label="Contract resources"
            className="flex flex-wrap gap-x-6 gap-y-2 border-y border-border-subtle py-3 text-sm"
          >
            <Link href="/api/v1/contracts/card-data" prefetch={false} className={navLink}>
              Machine-readable contract
            </Link>
            <a href="/api/openapi.json" className={navLink}>
              OpenAPI
            </a>
            <Link href="/standards/validator" className={navLink}>
              Try an identifier →
            </Link>
            <Link href="/agents" className={navLink}>
              Build with Cambridge →
            </Link>
          </nav>
        </div>

        <article className="prose prose-sm sm:prose-base max-w-none">
          <h2>One identity, with an explicit scope</h2>
          <p>
            The SKU contract is <code>{SKU_IDENTITY_CONTRACT.version}</code>. Its structure is{" "}
            <code>game-set-number-language[-variant]</code>. Preserve the returned legacy{" "}
            <code>sku</code> for existing URLs and lookups; the additive <code>identity</code>{" "}
            object carries its normalized spelling and parsed fields.
          </p>
          <pre>
            <code>{"PK-SV2A-011-JP-V4K5\n→ pkm-sv2a-011-ja-v4k5"}</code>
          </pre>
          <p>
            This example demonstrates normalization only. Registered game aliases and Japanese language aliases normalize; set and number padding, and the order of variant tokens, stay significant. A two-letter language segment is a syntax check, not proof of an assigned language code.
          </p>
          <p>
            Keep three questions separate: is the identifier well formed, does a catalogue record match it, and is an upstream observation mapped to that printing? Syntax does not answer the last two. Ambiguous and unmapped records remain explicit.
          </p>

          <h2>English reference images</h2>
          <p>
            The implemented <code>ImageReference</code> contract describes a selected English base-image row for One Piece or Fusion World. It preserves the requested identifier and the selected row’s identifier, each with its normalized syntax candidate. The relationship is always{" "}
            <code>reference</code> with <code>syntax_only</code> scope, including when the two canonical keys match. It never verifies an exact printing.
          </p>
          <pre>
            <code>{JSON.stringify(CARD_DATA_CONTRACT.images.english_base_reference.example, null, 2)}</code>
          </pre>
          <p>
            This is an illustrative Japanese-variant request linked to an English base key. No image row or provider was queried for this example. The resolver validates the complete identifiers and their supported base-key relationship; the{" "}
            <a href="/spec/v1/ImageReference.schema.json">JSON Schema</a> checks structural shape only.
          </p>
          <p>
            Eligible English references in market and universal-card responses carry{" "}
            <code>image_url</code>, <code>image_attribution</code> and{" "}
            <code>image_reference</code> together. Universal sparse responses omit all three. A retained catalogue fallback has no English-reference claim; a null reference does not prove that card art does not exist.
          </p>
          <p>
            Publication permission is a separate decision. A valid reference, a hosted URL and a copyright caption do not grant reuse rights. This narrow contract does not implement the planned cross-source image record, verified printing crosswalk or rights-evidence model. See the{" "}
            <Link href="/legal/card-images">image policy</Link> and{" "}
            <Link href="/roadmap">integration roadmap</Link>.
          </p>

          <h2>Why a picture or text is missing</h2>
          <p>
            The universal card&apos;s <code>publication_boundary</code> gives one reason for its image and one for its text. Only one of them is about rights; a failed read is never written as a rights decision.
          </p>
          <ul>
            {Object.entries(MEDIA_REASON_MEANINGS).map(([reason, meaning]) => (
              <li key={reason}>
                <code>{reason}</code>: {meaning}
              </li>
            ))}
          </ul>

          <h2>Same-language images</h2>
          <p>
            These are switched off: <code>image_same_language</code> is null and market responses keep the English reference. The contract stays published for when they are on. A Japanese One Piece or Fusion World request can then also have an official image in its own language: the Japanese base print, self-hosted with the Japanese copyright line. Its separate{" "}
            <a href="/spec/v1/SameLanguageImageReference.schema.json">
              <code>SameLanguageImageReference</code> schema
            </a>{" "}
            keeps both identifiers, with <code>language: &quot;ja&quot;</code> and reason{" "}
            <code>same_language_base_reference</code>. A requested parallel or variant still depicts the base print, so it is a reference too, never a verified printing.
          </p>
          <pre>
            <code>{JSON.stringify(CARD_DATA_CONTRACT.images.same_language_reference.example, null, 2)}</code>
          </pre>
          <p>
            The universal card carries it as one unit, <code>image_same_language</code> (URL, credit, language and reference), beside the unchanged English fields. Market responses carry{" "}
            <code>image_language</code> and <code>image_same_language_reference</code>; the market catalogue gives the Japanese image only to a request with{" "}
            <code>images=same-language</code>. The existing <code>ImageReference</code> schema stays English-only.
          </p>
          <details>
            <summary>How practice cards use images</summary>
            <p>
              A practice deck requests a card number, such as <code>ST01-001</code>, without choosing a language or printing. Its separate{" "}
              <a href="/spec/v1/CardNumberImageReference.schema.json">
                CardNumberImageReference schema
              </a>{" "}
              preserves that request and the full selected English image key, including a parallel or reprint suffix. No requested printing SKU is invented. The existing base-image schema stays unchanged.
            </p>
            <p>
              Starter responses carry the image URL, copyright and reference together; game-ready cards use the camelCase names{" "}
              <code>imageUrl</code>, <code>imageAttribution</code> and <code>imageReference</code>. Practice still builds the full encoded deck when images or catalogue details are unavailable.
            </p>
          </details>

          <h2>Two existing price representations</h2>
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>Representation</th>
                  <th>Amount</th>
                  <th>Meaning</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    Legacy public fields such as <code>price_gbp</code>
                  </td>
                  <td>
                    Finite number or <code>null</code>, in pounds
                  </td>
                  <td>Compatibility fields; permitted values only. No change to pennies.</td>
                </tr>
                <tr>
                  <td>Member observations</td>
                  <td>Decimal string and explicit native currency</td>
                  <td>
                    Keep the source metric, mapping status, finish and source/retrieval times. No silent FX conversion.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            The money primitive accepts zero as a numeric amount. Native source observations require positive amounts and quarantine zero sentinels; the legacy retail selector treats non-positive asking prices as unavailable. Missing, invalid and withheld values never become an invented zero or a substitute price.
          </p>

          <h2>Read the whole observation</h2>
          <ul>
            <li>
              <strong>Identity:</strong> use the mapped SKU only when mapping is exact. Preserve upstream identifiers when it is not.
            </li>
            <li>
              <strong>Amount and currency:</strong> decimal text is in major units. Keep its original precision; do not use binary floating-point arithmetic to rewrite the observation.
            </li>
            <li>
              <strong>Source and metric:</strong> a low ask, trend and recorded sale are distinct measurements. Never average them merely because their currency matches.
            </li>
            <li>
              <strong>Time:</strong> source update time, retrieval time and pagination snapshot time describe different events. A freshly rendered response is not a freshly observed price.
            </li>
            <li>
              <strong>Access and reuse:</strong> inspect permitted uses and attribution. Login and schema validation do not grant publication rights.
            </li>
          </ul>

          <h2>Make a request</h2>
          <pre>
            <code>{`GET /api/v1/contracts/card-data

POST /api/v1/identifiers/validate
Content-Type: application/json

{"identifier":"OP-OP01-001-JP"}

GET /api/v1/search/cards?game=op&q=OP01-001`}</code>
          </pre>
          <p>
            Public search preserves the selected game and reports source unavailability separately from an empty result. Exact search results identify matching records; their syntax metadata still does not authenticate a physical copy.
          </p>
          <p>
            The <code>/api/v1/member-prices</code> feed and price-read operations on{" "}
            <code>/api/v1/data/operations</code> require an account-owned member data key and apply source-specific API-use rules. Provisioning belongs in{" "}
            <Link href="/account/data" prefetch={false}>
              your account
            </Link>
            . Keep credentials out of URLs and public examples.
          </p>

          <h2>Validation and compatibility</h2>
          <p>
            The machine contract includes JSON Schemas for SKU identity, English and same-language image references, money and member observations. Schemas check response structure; regression fixtures check game isolation, image-reference consistency, price validation and mapping behavior. Existing endpoint names and legacy amount units remain stable.
          </p>
        </article>

        <nav
          aria-label="Related guides and status"
          className="flex flex-wrap gap-x-6 gap-y-2 border-t border-border-subtle pt-5 text-sm"
        >
          <Link href="/guides/read-a-card" className={navLink}>
            Read the collector’s guide →
          </Link>
          <Link href="/data" className={navLink}>
            Source and publication status →
          </Link>
          <Link href="/datasets" className={navLink}>
            Dataset catalog →
          </Link>
          <Link href="/agents" className={navLink}>
            Agent workshop →
          </Link>
        </nav>
      </div>
    </PageLayout>
  );
}
