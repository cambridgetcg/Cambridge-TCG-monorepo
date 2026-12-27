/**
 * /api/play/load-starter — a starter deck in game-ready shape.
 *
 * The action half of the starter catalog: /api/v1/play/starters/[id] is
 * the read view; this endpoint returns the same starter flattened into
 * the card-list shape the game engines use. PVE and multiplayer writes are
 * currently paused; this endpoint is a read-only deck preparation surface.
 *
 *   GET /api/play/load-starter            → default rookie starter (ST-15)
 *   GET /api/play/load-starter?id=<id>    → a specific starter
 *
 * Public, no auth — guests load starters too.
 */

import { NextResponse } from "next/server";
import { resolveStarter } from "@/lib/play/starter-resolve";
import { getDefaultRookieDeck } from "@/lib/play/starter-decks";
import { PVE_AVAILABILITY } from "@/lib/game/pve-availability";
import { projectStarterCardDetails } from "@/lib/play/practice-decks";
import type { SetupCard } from "@/lib/game/engine-setup";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id") || getDefaultRookieDeck().id;

  const resolved = await resolveStarter(id);
  if (!resolved) {
    return NextResponse.json(
      { error: `Starter '${id}' not found. See /api/v1/play/starters.` },
      { status: 404 },
    );
  }
  if (!resolved.leader.resolved) {
    return NextResponse.json(
      { error: `Starter '${id}' leader card could not be resolved against the catalog right now.` },
      { status: 503 },
    );
  }

  // This deck is dealt as it comes: in an outage it would be short of cards.
  if (resolved.catalog_unavailable && resolved.cards.some((card) => !card.resolved)) {
    return NextResponse.json(
      { error: `The card catalogue could not be read, so starter '${id}' would be missing cards. Try again later.` },
      { status: 503 },
    );
  }

  const details = projectStarterCardDetails(resolved);
  const media = (cardNumber: string) => ({
    imageUrl: details.images[cardNumber] ?? null,
    imageAttribution: details.imageAttributions?.[cardNumber] ?? null,
    imageReference: details.imageReferences?.[cardNumber] ?? null,
    textEn: details.texts[cardNumber]?.text ?? null,
    textAttribution: details.texts[cardNumber]?.attribution ?? null,
    artist: details.artists[cardNumber] ?? null,
  });
  const deck: SetupCard[] = [
    {
      sku: resolved.leader.sku!,
      name: resolved.leader.name!,
      cardNumber: resolved.leader.card_number,
      ...media(resolved.leader.card_number),
      rarity: resolved.leader.rarity,
      isLeader: true,
    },
  ];
  for (const card of resolved.cards) {
    if (!card.resolved || !card.sku) continue;
    for (let i = 0; i < card.quantity; i++) {
      deck.push({
        sku: card.sku,
        name: card.name ?? card.card_number,
        cardNumber: card.card_number,
        ...media(card.card_number),
        rarity: card.rarity,
      });
    }
  }

  return NextResponse.json({
    starter_id: resolved.deck.id,
    display_name: resolved.deck.display_name,
    deck_size: deck.length,
    cards_unresolved: resolved.cards.filter((c) => !c.resolved).length,
    deck,
    start_pve: null,
    pve: PVE_AVAILABILITY,
    catalog_url: "/api/v1/play/starters",
  });
}
