"use client";

import { useState } from "react";
import Link from "next/link";

interface AddToPortfolioProps {
  sku: string;
  name: string;
  cardNumber?: string | null;
  setCode?: string | null;
  setName?: string | null;
  imageUrl?: string | null;
  rarity?: string | null;
  price?: number | null;
}

export default function AddToPortfolio({
  sku,
  name,
  cardNumber,
  setCode,
  setName,
  imageUrl,
  rarity,
  price,
}: AddToPortfolioProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "added" | "error" | "needsAuth">("idle");

  async function handleClick() {
    setStatus("loading");
    try {
      const res = await fetch("/api/portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sku,
          cardName: name,
          cardNumber: cardNumber || null,
          setCode: setCode || null,
          setName: setName || null,
          imageUrl: imageUrl || null,
          rarity: rarity || null,
          condition: "NM",
          quantity: 1,
          acquisitionPrice: price ?? null,
          acquiredAt: null,
        }),
      });
      if (res.ok) {
        setStatus("added");
        setTimeout(() => setStatus("idle"), 3000);
      } else if (res.status === 401) {
        setStatus("needsAuth");
      } else {
        const data = await res.json().catch(() => null);
        console.error("Failed to add to portfolio:", data);
        setStatus("error");
        setTimeout(() => setStatus("idle"), 2000);
      }
    } catch {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 2000);
    }
  }

  if (status === "needsAuth") {
    return (
      <Link
        href={`/login?return=${encodeURIComponent(`/product/${sku}`)}`}
        className="text-center text-sm font-medium text-accent hover:underline"
      >
        Sign in to track this card
      </Link>
    );
  }

  return (
    <button
      onClick={handleClick}
      disabled={status === "loading"}
      className={`text-sm font-medium transition ${
        status === "added"
          ? "text-ok"
          : status === "error"
            ? "text-danger"
            : "text-ink-muted hover:text-accent"
      } disabled:opacity-50`}
    >
      {status === "idle" && "Track in Portfolio"}
      {status === "loading" && "Adding..."}
      {status === "added" && "Added!"}
      {status === "error" && "Failed — try again"}
    </button>
  );
}
