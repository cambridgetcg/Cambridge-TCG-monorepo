import { assertCardmarketPublicFileUrl } from "@cambridge-tcg/data-ingest/cardmarket";
import { assertScryfallBulkUrl } from "@cambridge-tcg/data-ingest/scryfall/member-prices";
import type { NativePriceObservation } from "@cambridge-tcg/data-spec";

/**
 * A URI-shaped string is not necessarily safe public provenance. Reuse source
 * acquisition allowlists to keep private object locations and credential/query
 * URLs out of display, API, exports and tools, including historical storage.
 */
export function assertMemberPricePublicProvenance(
  observation: Pick<
    NativePriceObservation,
    "source" | "sourceUrl" | "catalogSourceUrl"
  >,
): void {
  try {
    if (observation.source === "cardmarket") {
      assertCardmarketPublicFileUrl(observation.sourceUrl, "price-guide");
      if (observation.catalogSourceUrl !== null) {
        assertCardmarketPublicFileUrl(observation.catalogSourceUrl, "product-list");
      }
    } else if (observation.source === "scryfall") {
      assertScryfallBulkUrl(observation.sourceUrl);
      if (observation.catalogSourceUrl !== null) throw new Error();
    } else {
      throw new Error();
    }
  } catch {
    throw new TypeError("Invalid public price provenance.");
  }
}
