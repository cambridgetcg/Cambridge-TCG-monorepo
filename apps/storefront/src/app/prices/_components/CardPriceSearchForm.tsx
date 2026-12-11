"use client";

import Link from "next/link";
import { useState } from "react";
import { sp, tx } from "@/lib/i18n";
import type { UiLang } from "@/lib/lang-mode";
import type { GameItem } from "@/lib/wholesale/client";
import { Button } from "@/lib/ui/Button";
import { Field, Input, Select } from "@/lib/ui/Input";

/** An example card number, only for a game whose numbers it shows: a One
 *  Piece number under Pokémon would teach the wrong shape. "OP01-001" with
 *  One Piece resolves exactly (checked on cambridgetcg.com, 2026-11-10). */
function cardNumberExample(gameCode: string, uiLang: UiLang): string | undefined {
  if (gameCode !== "op") return undefined;
  return tx(
    {
      en: "e.g. OP01-001",
      ja: "例：OP01-001",
      "zh-Hant": "例：OP01-001",
      "zh-Hans": "例：OP01-001",
      es: "p. ej. OP01-001",
    },
    uiLang,
  );
}

interface CardPriceSearchFormProps {
  games: GameItem[];
  game?: string;
  query?: string;
  language?: string;
  autoFocus?: boolean;
  browseHref?: string;
  uiLang?: UiLang;
}

export function CardPriceSearchForm({
  games,
  game = "",
  query = "",
  language = "",
  autoFocus = false,
  browseHref,
  uiLang = "en",
}: CardPriceSearchFormProps) {
  const sortedGames = [...games].sort(
    (firstGame, secondGame) => secondGame.card_count - firstGame.card_count,
  );
  const hasGames = sortedGames.length > 0;
  const [selectedGame, setSelectedGame] = useState(game || sortedGames[0]?.code || "");

  return (
    <div className="space-y-3">
      <form
        action="/prices/search"
        method="get"
        aria-label={tx(
          {
            en: "Find a card",
            ja: "カードをさがす",
            "zh-Hant": "搜尋卡片",
            "zh-Hans": "查找卡牌",
            es: "Buscar una carta",
          },
          uiLang,
        )}
        className="grid grid-cols-2 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,2fr)_auto] md:items-end"
      >
        <div className="min-w-0">
          <Field
            label={tx(
              {
                en: "Game",
                ja: "ゲーム",
                "zh-Hant": "遊戲",
                "zh-Hans": "游戏",
                es: "Juego",
              },
              uiLang,
            )}
            htmlFor="price-search-game"
          >
            <Select
              id="price-search-game"
              name="game"
              density="comfortable"
              defaultValue={game || sortedGames[0]?.code || ""}
              onChange={(event) => setSelectedGame(event.target.value)}
              disabled={!hasGames}
              aria-describedby={!hasGames ? "price-search-unavailable" : undefined}
            >
              {!hasGames && (
                <option value="">
                  {tx(
                    {
                      en: "Games unavailable",
                      ja: "ゲーム一覧を取得できません",
                      "zh-Hant": "目前無法載入遊戲清單",
                      "zh-Hans": "暂无法加载游戏列表",
                      es: "Juegos no disponibles",
                    },
                    uiLang,
                  )}
                </option>
              )}
              {sortedGames.map((gameItem) => (
                <option key={gameItem.code} value={gameItem.code}>
                  {gameItem.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="min-w-0">
          <Field
            label={tx(
              {
                en: "Language",
                ja: "言語",
                "zh-Hant": "卡片語言",
                "zh-Hans": "卡牌语言",
                es: "Idioma",
              },
              uiLang,
            )}
            htmlFor="price-search-language"
          >
            <Select
              id="price-search-language"
              name="lang"
              density="comfortable"
              defaultValue={language}
            >
              <option value="">
                {tx(
                  {
                    en: "Any language",
                    ja: "すべて",
                    "zh-Hant": "不限語言",
                    "zh-Hans": "不限语言",
                    es: "Cualquier idioma",
                  },
                  uiLang,
                )}
              </option>
              <option value="en">
                {tx(
                  {
                    en: "English",
                    ja: "英語版",
                    "zh-Hant": "英文",
                    "zh-Hans": "英文",
                    es: "Inglés",
                  },
                  uiLang,
                )}
              </option>
              <option value="ja">
                {tx(
                  {
                    en: "Japanese",
                    ja: "日本語版",
                    "zh-Hant": "日文",
                    "zh-Hans": "日文",
                    es: "Japonés",
                  },
                  uiLang,
                )}
              </option>
            </Select>
          </Field>
        </div>

        <div className="col-span-2 min-w-0 md:col-span-1">
          <Field
            label={tx(
              {
                en: "Card number",
                ja: "カード番号",
                "zh-Hant": "卡號",
                "zh-Hans": "卡牌编号",
                es: "Número de carta",
              },
              uiLang,
            )}
            htmlFor="price-search-query"
          >
            <Input
              id="price-search-query"
              type="text"
              name="q"
              density="comfortable"
              required
              autoFocus={autoFocus}
              defaultValue={query}
              placeholder={cardNumberExample(selectedGame, uiLang)}
            />
          </Field>
        </div>

        <Button
          type="submit"
          className="col-span-2 min-h-11 md:col-span-1"
          disabled={!hasGames}
        >
          {tx(
            {
              en: "Find card",
              ja: "さがす",
              "zh-Hant": "找卡",
              "zh-Hans": "查找",
              es: "Buscar carta",
            },
            uiLang,
          )}
        </Button>
      </form>

      {!hasGames && (
        <p id="price-search-unavailable" role="status" className="text-sm text-ink-muted">
          {tx(
            {
              en: "The game catalog is unavailable, so search cannot start yet. Try again later or check",
              ja: "ゲームの目録を読み込めないため、検索はまだ始められません。時間をおいて試すか、こちらを確認してください：",
              "zh-Hant": "目前無法載入遊戲目錄，暫時未能搜尋。請稍後再試或查看",
              "zh-Hans": "游戏目录暂不可用，暂时无法搜索。请稍后再试或查看",
              es: "El catálogo de juegos no está disponible, así que aún no se puede buscar. Vuelve a intentarlo más tarde o consulta la",
            },
            uiLang,
          )}{" "}
          <Link href="/prices/coverage" className="text-accent underline">
            {tx(
              {
                en: "source coverage",
                ja: "収録状況",
                "zh-Hant": "來源收錄範圍",
                "zh-Hans": "数据源覆盖情况",
                es: "cobertura de fuentes",
              },
              uiLang,
            )}
          </Link>
          {tx(
            {
              en: ".",
              ja: "。",
              "zh-Hant": "。",
              "zh-Hans": "。",
              es: ".",
            },
            uiLang,
          )}
        </p>
      )}

      <p className="text-sm leading-relaxed text-ink-muted">
        {tx(
          {
            en: "Use the small code printed on the card, usually near the bottom edge, such as",
            ja: "カードの下のほうに印字された番号を入力します。たとえばワンピースカードなら",
            "zh-Hant": "輸入印在卡面（通常位於底部邊緣）的編號，例如One Piece卡片上的",
            "zh-Hans": "输入印在卡面（通常靠近底边）的编号，例如One Piece卡牌上的",
            es: "Usa el pequeño código impreso en la carta, normalmente cerca del borde inferior, como",
          },
          uiLang,
        )}{" "}
        <span className="font-mono text-ink-muted">OP01-001</span>
        {sp(uiLang)}
        {tx(
          {
            en: "on a One Piece card.",
            ja: "の形式です。",
            "zh-Hant": "。",
            "zh-Hans": "。",
            es: "en una carta de One Piece.",
          },
          uiLang,
        )}
        {browseHref ? (
          <>
            {" "}
            <Link href={browseHref} className="text-accent underline underline-offset-4">
              {tx(
                {
                  en: "Browse by game",
                  ja: "ゲーム別にみる",
                  "zh-Hant": "按遊戲瀏覽",
                  "zh-Hans": "按游戏浏览",
                  es: "Explorar por juego",
                },
                uiLang,
              )}
            </Link>
          </>
        ) : null}
      </p>
    </div>
  );
}
