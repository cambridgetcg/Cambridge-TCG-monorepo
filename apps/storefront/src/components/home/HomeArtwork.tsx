import Image from "next/image";
import Link from "next/link";
import { tx } from "@/lib/i18n";
import type { UiLang } from "@/lib/lang-mode";
import { HOME_ARTWORK, HOME_ARTWORK_REVIEW } from "@/content/art/featured";

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

/** A local, credited public-domain woodblock artwork framed for the dark vault. */
export default function HomeArtwork({ uiLang = "en" }: { uiLang?: UiLang } = {}) {
  return (
    <figure
      lang={uiLang}
      className="tech-card-frame mx-auto flex w-full max-w-[460px] flex-col overflow-hidden rounded-xl p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-3 font-mono text-[11px] font-semibold uppercase tracking-[0.12em]">
        <span className="rounded border border-warning/40 bg-surface-subtle px-2.5 py-1 text-warning">
          {tx(
            {
              en: "Japanese woodblock",
              ja: "日本の木版画",
              "zh-Hant": "日本木版畫",
              "zh-Hans": "日本木版画",
              es: "Grabado japonés",
            },
            uiLang,
          )}
        </span>
        <span className="text-ink-faint">
          {HOME_ARTWORK.date} ·{" "}
          {tx(
            {
              en: "PUBLIC DOMAIN",
              ja: "パブリックドメイン",
              "zh-Hant": "公有領域",
              "zh-Hans": "公有领域",
              es: "DOMINIO PÚBLICO",
            },
            uiLang,
          )}
        </span>
      </div>

      <div className="rounded-lg border border-border-subtle bg-page p-4">
        <Link
          href={HOME_ARTWORK.contentHref}
          prefetch={false}
          aria-label={tx(
            {
              en: "Explore the art behind the cards",
              ja: "カードの奥にある絵を見る",
              "zh-Hant": "探索卡片背後的藝術",
              "zh-Hans": "探索卡牌背后的艺术",
              es: "Explorar el arte detrás de las cartas",
            },
            uiLang,
          )}
          className="relative mx-auto block max-w-[250px] border border-border-strong bg-surface p-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent sm:max-w-[270px]"
        >
          <span aria-hidden="true" className="brand-decoration absolute -left-1.5 -top-1.5 h-3 w-3 border-l-2 border-t-2 border-accent" />
          <span aria-hidden="true" className="brand-decoration absolute -bottom-1.5 -right-1.5 h-3 w-3 border-b-2 border-r-2 border-accent" />
          <Image
            src={HOME_ARTWORK.src}
            width={HOME_ARTWORK.width}
            height={HOME_ARTWORK.height}
            alt={HOME_ARTWORK.alt}
            sizes="(max-width: 640px) 226px, 256px"
            loading="lazy"
            className="h-auto w-full object-contain"
          />
        </Link>
      </div>

      <figcaption className="mt-4 text-xs leading-6 text-ink-muted">
        <p className="flex flex-wrap justify-between gap-x-4">
          <span className="font-semibold text-ink">{HOME_ARTWORK.makerShort}</span>
          <span className="font-mono text-ink-faint">{HOME_ARTWORK.date}</span>
        </p>
        <p>
          {HOME_ARTWORK.displayTitle} ·{" "}
          <a href={HOME_ARTWORK.sourceUrl} className={link}>
            {tx(
              {
                en: "Museum record",
                ja: "美術館レコード",
                "zh-Hant": "館藏紀錄",
                "zh-Hans": "馆藏记录",
                es: "Registro de museo",
              },
              uiLang,
            )}
          </a>
        </p>
        <details className="mt-1">
          <summary className="min-h-11 cursor-pointer py-2 text-ink underline decoration-border-strong underline-offset-4">
            {tx(
              {
                en: "Artwork details & credit",
                ja: "作品情報と出典",
                "zh-Hant": "作品資料與出處",
                "zh-Hans": "作品信息与出处",
                es: "Detalles y crédito de la obra",
              },
              uiLang,
            )}
          </summary>
          <dl className="space-y-2 border-l border-border-subtle pb-3 pl-3">
            <div><dt className="font-medium text-ink">{tx({ en: "Title", ja: "題名", "zh-Hant": "題名", "zh-Hans": "题名", es: "Título" }, uiLang)}</dt><dd>{HOME_ARTWORK.title}</dd></div>
            <div><dt className="font-medium text-ink">{tx({ en: "Maker", ja: "作者", "zh-Hant": "作者", "zh-Hans": "作者", es: "Autor" }, uiLang)}</dt><dd>{HOME_ARTWORK.artist}</dd></div>
            <div><dt className="font-medium text-ink">{tx({ en: "Date", ja: "制作年", "zh-Hant": "年代", "zh-Hans": "年代", es: "Fecha" }, uiLang)}</dt><dd>{HOME_ARTWORK.date}</dd></div>
            <div><dt className="font-medium text-ink">{tx({ en: "Medium", ja: "技法", "zh-Hant": "媒材", "zh-Hans": "媒材", es: "Técnica" }, uiLang)}</dt><dd>{HOME_ARTWORK.medium}</dd></div>
            <div><dt className="font-medium text-ink">{tx({ en: "Credit", ja: "所蔵表記", "zh-Hant": "館藏署名", "zh-Hans": "馆藏署名", es: "Crédito" }, uiLang)}</dt><dd>{HOME_ARTWORK.credit}</dd></div>
            <div>
              <dt className="font-medium text-ink">{tx({ en: "Source and rights", ja: "出典と権利", "zh-Hant": "來源與權利", "zh-Hans": "来源与权利", es: "Fuente y derechos" }, uiLang)}</dt>
              <dd>
                <a href={HOME_ARTWORK.sourceUrl} className={link}>{HOME_ARTWORK.sourceName}</a> · {HOME_ARTWORK.rights}
                {tx(
                  {
                    en: ", as declared by the museum.",
                    ja: "（美術館の公開表記による）。",
                    "zh-Hant": "（依館方聲明）。",
                    "zh-Hans": "（按馆方声明）。",
                    es: ", según declara el museo.",
                  },
                  uiLang,
                )}
              </dd>
            </div>
          </dl>
          <p className="pb-3">
            {tx(
              {
                en: `Source record checked ${HOME_ARTWORK_REVIEW.checkedOn}. This record concerns this artwork only.`,
                ja: `出典確認日：${HOME_ARTWORK_REVIEW.checkedOn}。この記録は本作品のみを対象としています。`,
                "zh-Hant": `來源紀錄核對日期：${HOME_ARTWORK_REVIEW.checkedOn}。此紀錄僅對應此件作品。`,
                "zh-Hans": `来源记录核对日期：${HOME_ARTWORK_REVIEW.checkedOn}。此记录仅对应这一件作品。`,
                es: `Registro verificado el ${HOME_ARTWORK_REVIEW.checkedOn}. Este registro corresponde únicamente a esta obra.`,
              },
              uiLang,
            )}
          </p>
        </details>
        <nav
          aria-label={tx(
            {
              en: "Art and stories",
              ja: "アートと物語",
              "zh-Hant": "藝術與故事",
              "zh-Hans": "艺术与故事",
              es: "Arte e historias",
            },
            uiLang,
          )}
          className="mt-2 flex flex-wrap gap-x-5 border-t border-border-subtle pt-2"
        >
          <Link href="/lineage" prefetch={false} className={`${link} inline-flex min-h-11 items-center`}>
            {tx(
              {
                en: "Art behind the cards",
                ja: "絵の来た道",
                "zh-Hant": "卡片背後的藝術",
                "zh-Hans": "卡牌背后的艺术",
                es: "El arte tras las cartas",
              },
              uiLang,
            )}
          </Link>
          <Link href="/gallery-next-door" prefetch={false} className={`${link} inline-flex min-h-11 items-center`}>
            {tx(
              {
                en: "Explore Artbitrage",
                ja: "Artbitrageを見る",
                "zh-Hant": "瀏覽Artbitrage",
                "zh-Hans": "浏览Artbitrage",
                es: "Explorar Artbitrage",
              },
              uiLang,
            )}
          </Link>
        </nav>
      </figcaption>
    </figure>
  );
}
