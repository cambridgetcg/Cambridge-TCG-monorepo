"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { formatPrice } from "@/lib/format";
import { SKU_GAMES, type SkuGameSlug } from "@/lib/games/sku-game";

import { Audience } from "@/lib/ui";
import { Button } from "@/lib/ui/Button";
import { ErrorAlert } from "@/lib/ui/ErrorAlert";
interface SearchResult {
  sku: string;
  card_name: string;
  card_number: string | null;
  set_code: string | null;
  set_name: string | null;
  image_url: string | null;
  rarity: string | null;
  price: number | null;
  stock: number | null;
}

export default function AddToPortfolioPage() {
  const router = useRouter();
  const [authed, setAuthed] = useState(false);
  const [query, setQuery] = useState("");
  // Name searches need an explicit game (the wholesale search is
  // per-game); SKU-shaped queries override it server-side via the SKU
  // prefix. Without this the search was silently one-piece-locked.
  const [game, setGame] = useState<SkuGameSlug>("one-piece");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [selectedSku, setSelectedSku] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  // Form state
  const [quantity, setQuantity] = useState(1);
  const [acquisitionPrice, setAcquisitionPrice] = useState("");
  const [condition, setCondition] = useState("NM");
  const [acquiredAt, setAcquiredAt] = useState("");
  const [notes, setNotes] = useState("");

  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((data) => {
        if (!data?.user?.email) {
          router.push("/login");
          return;
        }
        setAuthed(true);
      });
  }, [router]);

  const search = useCallback((q: string, g: SkuGameSlug) => {
    setSearchFailed(false);
    if (!q.trim()) {
      setResults([]);
      return;
    }
    setSearching(true);
    fetch(`/api/portfolio/search?q=${encodeURIComponent(q)}&game=${encodeURIComponent(g)}`)
      .then((r) => {
        if (!r.ok) throw new Error(`card search answered ${r.status}`);
        return r.json();
      })
      .then((data) => {
        setResults(data.results || []);
        setSearching(false);
      })
      .catch(() => {
        setResults([]);
        setSearchFailed(true);
        setSearching(false);
      });
  }, []);

  function handleQueryChange(val: string) {
    setQuery(val);
    setSelectedSku(null);
    setSuccess(null);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(val, game), 300);
  }

  function handleGameChange(g: SkuGameSlug) {
    setGame(g);
    setSelectedSku(null);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim()) search(query, g);
  }

  function selectCard(card: SearchResult) {
    if (selectedSku === card.sku) {
      setSelectedSku(null);
      return;
    }
    setSelectedSku(card.sku);
    setQuantity(1);
    // Never pre-fill cost basis from today's retail price — that fabricates
    // acquisition data the customer didn't give us. Blank means "not told".
    setAcquisitionPrice("");
    setCondition("NM");
    setAcquiredAt("");
    setNotes("");
    setSuccess(null);
  }

  async function addCard(card: SearchResult) {
    setAdding(true);
    try {
      const res = await fetch("/api/portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sku: card.sku,
          cardName: card.card_name,
          cardNumber: card.card_number,
          setCode: card.set_code,
          setName: card.set_name,
          imageUrl: card.image_url,
          rarity: card.rarity,
          condition,
          quantity,
          acquisitionPrice: acquisitionPrice || null,
          acquiredAt: acquiredAt || null,
        }),
      });
      if (res.ok) {
        setSuccess(card.card_name);
        setSelectedSku(null);
      }
    } finally {
      setAdding(false);
    }
  }

  if (!authed) {
    return (
      <div className="flex items-center justify-center py-12">
      <Audience kind="consumer" />
        <p className="text-ink-faint">Loading...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/account/portfolio"
          className="text-ink-faint hover:text-ink transition text-sm"
        >
          &larr; Portfolio
        </Link>
        <h1 className="text-2xl font-bold text-ink">Add Cards</h1>
      </div>

      {/* Success message */}
      {success && (
        <div className="bg-ok/10 border border-ok/30 rounded-lg p-4 mb-6 flex items-center justify-between">
          <p className="text-ok text-sm font-medium">
            Added &ldquo;{success}&rdquo; to your portfolio!
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => setSuccess(null)}
              className="text-sm text-ok hover:text-ok transition"
            >
              Add more
            </button>
            <Link
              href="/account/portfolio"
              className="text-sm text-ink-muted hover:text-ink transition"
            >
              View portfolio
            </Link>
          </div>
        </div>
      )}

      {/* Game tabs — the search is per-game; SKU queries override via prefix */}
      <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="Game">
        {SKU_GAMES.map((g) => (
          <button
            key={g.slug}
            type="button"
            onClick={() => handleGameChange(g.slug)}
            aria-pressed={game === g.slug}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition ${
              game === g.slug
                ? "bg-ink text-page"
                : "bg-surface border border-border-subtle text-ink-muted hover:text-ink"
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <input
          type="text"
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          placeholder="Search for cards (e.g. Luffy, Charizard)..."
          className="w-full bg-surface border border-border-subtle rounded-lg px-4 py-3 text-ink placeholder:text-ink-faint focus:outline-none focus:border-accent/50 transition"
          autoFocus
        />
        {searching && (
          <div className="absolute right-4 top-1/2 -translate-y-1/2 text-ink-faint text-sm">
            Searching...
          </div>
        )}
      </div>

      {/* Results Grid */}
      {results.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {results.map((card) => (
            <div
              key={card.sku}
              className={`bg-surface rounded-lg overflow-hidden transition cursor-pointer border ${
                selectedSku === card.sku
                  ? "border-accent/30"
                  : "border-transparent hover:border-border-strong"
              }`}
              onClick={() => selectCard(card)}
            >
              {/* Card Preview */}
              <div className="flex gap-3 p-3">
                <div className="relative w-16 h-[90px] bg-surface-subtle rounded shrink-0 overflow-hidden">
                  {card.image_url ? (
                    <Image
                      src={card.image_url}
                      alt={card.card_name}
                      fill
                      className="object-contain"
                      sizes="64px"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-ink-faint text-[10px]">
                      No Img
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-ink truncate">{card.card_name}</h3>
                  <p className="text-xs text-ink-faint truncate">
                    {card.set_name || card.set_code}
                    {card.card_number ? ` #${card.card_number}` : ""}
                  </p>
                  {card.rarity && (
                    <span className="inline-block mt-1 text-[10px] px-1.5 py-0.5 rounded bg-accent-wash text-accent font-medium uppercase">
                      {card.rarity}
                    </span>
                  )}
                  {card.price != null && (
                    <p className="text-sm font-semibold text-accent mt-1">{formatPrice(card.price)}</p>
                  )}
                </div>
              </div>

              {/* Add Form (expanded) */}
              {selectedSku === card.sku && (
                <div
                  className="px-3 pb-3 pt-1 border-t border-border-subtle space-y-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <label className="text-[10px] text-ink-faint block mb-0.5">Quantity</label>
                      <input
                        type="number"
                        min={1}
                        value={quantity}
                        onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                        className="w-full bg-surface-subtle border border-border-subtle rounded px-2 py-1.5 text-sm text-ink"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="text-[10px] text-ink-faint block mb-0.5">Cost per card</label>
                      <input
                        type="text"
                        value={acquisitionPrice}
                        onChange={(e) => setAcquisitionPrice(e.target.value)}
                        placeholder="What you paid (optional)"
                        className="w-full bg-surface-subtle border border-border-subtle rounded px-2 py-1.5 text-sm text-ink"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <label className="text-[10px] text-ink-faint block mb-0.5">Condition</label>
                      <select
                        value={condition}
                        onChange={(e) => setCondition(e.target.value)}
                        className="w-full bg-surface-subtle border border-border-subtle rounded px-2 py-1.5 text-sm text-ink"
                      >
                        <option value="NM">Near Mint</option>
                        <option value="LP">Lightly Played</option>
                        <option value="MP">Moderately Played</option>
                        <option value="HP">Heavily Played</option>
                      </select>
                    </div>
                    <div className="flex-1">
                      <label className="text-[10px] text-ink-faint block mb-0.5">Date acquired</label>
                      <input
                        type="date"
                        value={acquiredAt}
                        onChange={(e) => setAcquiredAt(e.target.value)}
                        className="w-full bg-surface-subtle border border-border-subtle rounded px-2 py-1.5 text-sm text-ink"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] text-ink-faint block mb-0.5">Notes (optional)</label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Pulled from booster pack"
                      className="w-full bg-surface-subtle border border-border-subtle rounded px-2 py-1.5 text-sm text-ink"
                    />
                  </div>
                  <button
                    onClick={() => addCard(card)}
                    disabled={adding}
                    className="w-full py-2 bg-ink text-page font-semibold rounded-lg text-sm hover:opacity-90 transition disabled:opacity-50"
                  >
                    {adding ? "Adding..." : "Add to Portfolio"}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {query && searchFailed && (
        <ErrorAlert
          title="Card search isn't working right now"
          description="Your card may still be listed. Try again in a minute."
          action={<Button variant="secondary" size="sm" onClick={() => search(query, game)}>Try again</Button>}
        />
      )}

      {/* Empty search state */}
      {query && !searching && !searchFailed && results.length === 0 && (
        <div className="bg-surface rounded-lg p-8 text-center">
          <p className="text-ink-muted">No cards found for &ldquo;{query}&rdquo;</p>
        </div>
      )}

      {/* Initial state */}
      {!query && (
        <div className="bg-surface rounded-lg p-8 text-center">
          <p className="text-ink-faint">Start typing to search for cards to add to your portfolio.</p>
        </div>
      )}
    </div>
  );
}
