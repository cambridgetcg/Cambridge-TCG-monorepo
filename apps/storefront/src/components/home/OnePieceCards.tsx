import Image from "next/image";
import Link from "next/link";
import { tx } from "@/lib/i18n";
import type { UiLang } from "@/lib/lang-mode";
import { ONE_PIECE_CARDS, type OnePieceEditorialCard } from "@/content/art/one-piece";

/** Bounded editorial card samples framed inside the dark tech-vault card grid. */
export default function OnePieceCards({
  cards = ONE_PIECE_CARDS,
  uiLang = "en",
}: {
  cards?: readonly OnePieceEditorialCard[];
  uiLang?: UiLang;
} = {}) {
  const visible = cards.filter((card) => card.visible);
  if (visible.length === 0) return null;
  const credits = [...new Set(visible.map((card) => card.attribution))];

  return (
    <section
      lang={uiLang}
      aria-labelledby="one-piece-cards-heading"
      className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-7"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-5">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
            {tx(
              {
                en: "Official English samples · BANDAI",
                ja: "英語版公式サンプル・BANDAI",
                "zh-Hant": "官方英文樣本・BANDAI",
                "zh-Hans": "官方英文样本 · BANDAI",
                es: "Muestras oficiales en inglés · BANDAI",
              },
              uiLang,
            )}
          </p>
          <h2
            id="one-piece-cards-heading"
            className="brand-editorial mt-2 text-2xl tracking-[-0.025em] text-ink sm:text-3xl"
          >
            {tx(
              {
                en: "The crew, in cards.",
                ja: "仲間たちを、カードで見る。",
                "zh-Hant": "一夥人，收進卡裡。",
                "zh-Hans": "一伙人，落在卡面上。",
                es: "La tripulación, en cartas.",
              },
              uiLang,
            )}
          </h2>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-ink-muted">
            {tx(
              {
                en: "Three verified One Piece TCG card specimens linked directly into our structural price search and official publisher records.",
                ja: "確認済みのOne Piece TCGカード見本3枚。構造検索と公式カード記録へそのまま辿れます。",
                "zh-Hant": "三張已核對的One Piece TCG卡片樣本，直連結構化價格搜尋與官方發佈紀錄。",
                "zh-Hans": "三张已核对的One Piece TCG卡牌样本，直连结构化价格搜索与官方发布记录。",
                es: "Tres muestras verificadas de One Piece TCG enlazadas directamente con la búsqueda de precios y los registros oficiales de la editorial.",
              },
              uiLang,
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          <Link
            href="/prices/one-piece"
            prefetch={false}
            className="inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-4 hover:text-accent-strong"
          >
            {tx(
              {
                en: "Browse One Piece sets →",
                ja: "One Pieceのセット一覧 →",
                "zh-Hant": "瀏覽One Piece系列 →",
                "zh-Hans": "浏览One Piece系列 →",
                es: "Explorar colecciones de One Piece →",
              },
              uiLang,
            )}
          </Link>
          <Link
            href="/media"
            prefetch={false}
            className="inline-flex min-h-11 items-center text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            {tx(
              {
                en: "Full art vault →",
                ja: "アート書庫へ →",
                "zh-Hant": "完整藝術館藏 →",
                "zh-Hans": "完整艺术馆藏 →",
                es: "Archivo completo de arte →",
              },
              uiLang,
            )}
          </Link>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((card) => (
          <figure
            key={card.cardNumber}
            className="tech-card-frame flex flex-col overflow-hidden rounded-xl p-4 sm:p-5"
          >
            <div className="mb-3 flex items-center justify-between gap-2 font-mono text-[11px]">
              <span className="rounded border border-border-strong bg-page px-2 py-0.5 font-semibold text-accent">
                {card.cardNumber}
              </span>
              <span className="uppercase tracking-[0.1em] text-ink-faint">{card.setLabel}</span>
            </div>

            <Link
              href={`/prices/search?game=op&q=${encodeURIComponent(card.cardNumber)}`}
              prefetch={false}
              aria-label={`Look up ${card.name} (${card.cardNumber})`}
              className="block rounded-lg border border-border-subtle bg-page p-3 transition hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            >
              <Image
                src={card.src}
                width={card.width}
                height={card.height}
                alt={card.alt}
                unoptimized
                loading="lazy"
                sizes="(max-width: 639px) 220px, (max-width: 1023px) 26vw, 260px"
                className="mx-auto h-auto w-full max-w-[220px] object-contain sm:max-w-[260px]"
              />
            </Link>

            <figcaption className="mt-4 flex flex-1 flex-col">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
                {card.setLabel}
              </p>
              <h3 className="mt-1 text-lg font-semibold text-ink">{card.name}</h3>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 border-t border-border-subtle pt-3">
                <p className="font-mono text-xs text-ink-muted">{card.cardNumber}</p>
                <a
                  href={card.sourceUrl}
                  aria-label={`Official card record for ${card.name}`}
                  className="inline-flex min-h-11 items-center text-xs font-medium text-accent underline underline-offset-4 hover:text-accent-strong"
                >
                  {tx(
                    {
                      en: "Official card record ↗",
                      ja: "公式カード記録 ↗",
                      "zh-Hant": "官方卡片紀錄 ↗",
                      "zh-Hans": "官方卡牌记录 ↗",
                      es: "Registro oficial ↗",
                    },
                    uiLang,
                  )}
                </a>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="mt-6 border-t border-border-subtle pt-4 font-mono text-[11px] leading-6 text-ink-faint">
        {credits.map((credit) => (
          <p key={credit}>{credit}</p>
        ))}
        <p>
          {tx(
            {
              en: "Cambridge TCG is independent and is not affiliated with BANDAI or ONE PIECE.",
              ja: "Cambridge TCGは独立したプロジェクトであり、BANDAIおよびONE PIECEとは提携していません。",
              "zh-Hant": "Cambridge TCG為獨立項目，與BANDAI及ONE PIECE並無隸屬關係。",
              "zh-Hans": "Cambridge TCG为独立项目，与BANDAI及ONE PIECE无隶属关系。",
              es: "Cambridge TCG es independiente y no está afiliada a BANDAI ni a ONE PIECE.",
            },
            uiLang,
          )}
        </p>
      </div>
    </section>
  );
}
