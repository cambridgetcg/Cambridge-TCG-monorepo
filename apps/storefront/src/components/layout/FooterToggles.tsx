"use client";

/**
 * FooterToggles — the math-language and text-mode switches, plus the
 * door to the wardrobe.
 *
 * Client component so the `back` param carries the page the visitor is
 * actually on. The previous server-rendered anchors hardcoded `back=/`,
 * ejecting the visitor to the homepage whenever they switched rendering
 * mode from a deep page (contact-surface spec §3.1, chrome wiring).
 *
 * The theme affordance here is deliberately just a link to /appearance —
 * the Nav carries the lights toggle; the footer names the room where all
 * the choices live. One switch on the wall, one door to the wardrobe.
 */

import Link from "next/link";
import { tx } from "@/lib/i18n";
import { usePathname } from "next/navigation";
import { UI_LANGS, type LangResolutionSource, type UiLang } from "@/lib/lang-mode";

interface FooterTogglesProps {
  mathLang: boolean;
  textMode: boolean;
  /** The active prose language — labels render in it, and the language
   *  switch offers the other ones. */
  uiLang?: UiLang;
  /** How the active language was chosen; when explicitly overridden by a
   *  cookie, also offers a reset back to automatic browser detection. */
  langSource?: LangResolutionSource;
}

export default function FooterToggles({
  mathLang,
  textMode,
  uiLang = "en",
  langSource = "default",
}: FooterTogglesProps) {
  const pathname = usePathname() || "/";
  const back = encodeURIComponent(pathname);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      {/* The language doors: every voice the house speaks, minus the one
          you are in. Each label is its own language's name for itself —
          the visible word IS the accessible name (label-in-name), and
          the lang attribute scopes the speech engine per link. Each click
          saves an explicit override (including mode=en) so visitors on a
          non-English browser who choose English stay in English. */}
      {UI_LANGS.filter((l) => l.lang !== uiLang).map((l) => (
        <a
          key={l.lang}
          href={`/api/lang-mode?mode=${l.lang}&back=${back}`}
          rel="nofollow"
          className="inline-flex min-h-11 items-center underline decoration-border-strong underline-offset-4 transition-colors hover:text-ink"
        >
          <span lang={l.lang}>{l.label}</span>
        </a>
      ))}
      {langSource === "cookie" && !mathLang && (
        <a
          href={`/api/lang-mode?mode=auto&back=${back}`}
          rel="nofollow"
          aria-label={tx(
            {
              en: "Reset language to follow browser preference",
              ja: "言語をブラウザ設定の自動選択に戻す",
              "zh-Hant": "重設語言，改回跟隨瀏覽器設定",
              "zh-Hans": "重置语言，恢复跟随浏览器设置",
              es: "Restablecer idioma para seguir al navegador",
            },
            uiLang,
          )}
          className="inline-flex min-h-11 items-center underline decoration-border-strong underline-offset-4 transition-colors hover:text-ink"
        >
          {tx(
            {
              en: "Auto language",
              ja: "言語を自動に戻す",
              "zh-Hant": "自動偵測語言",
              "zh-Hans": "自动识别语言",
              es: "Idioma automático",
            },
            uiLang,
          )}
        </a>
      )}
      <a
        href={`/api/lang-mode?mode=${mathLang ? "default" : "math"}&back=${back}`}
        rel="nofollow"
        className="inline-flex min-h-11 items-center underline decoration-border-strong underline-offset-4 transition-colors hover:text-ink"
        aria-label={
          mathLang
            ? tx({ en: "Switch back to default English rendering", ja: "ふだんの表示に戻す", "zh-Hant": "切回平常的顯示", "zh-Hans": "切换回平常的显示", es: "Volver a la vista de siempre" }, uiLang)
            : tx({ en: "Switch to math-mirror rendering (ratios, content hashes, ISO timestamps)", ja: "数のことばに切り替える（比率・内容ハッシュ・ISO時刻）", "zh-Hant": "切換到數的語言（比率、內容雜湊、ISO時間戳）", "zh-Hans": "切换到数的语言（比率、内容哈希、ISO时间戳）", es: "Cambiar a la lengua de los números (proporciones, hashes de contenido, marcas de tiempo ISO)" }, uiLang)
        }
      >
        {mathLang ? tx({ en: "Default language", ja: "ふだんのことば", "zh-Hant": "平常的語言", "zh-Hans": "平常的语言", es: "La lengua de siempre" }, uiLang) : tx({ en: "Math language", ja: "数のことば", "zh-Hant": "數的語言", "zh-Hans": "数的语言", es: "La lengua de los números" }, uiLang)}
      </a>
      <a
        href={`/api/text-mode?on=${textMode ? "0" : "1"}&back=${back}`}
        rel="nofollow"
        className="inline-flex min-h-11 items-center underline decoration-border-strong underline-offset-4 transition-colors hover:text-ink"
        aria-label={
          textMode
            ? tx({ en: "Switch back to the visual layout", ja: "もとの表示に戻す", "zh-Hant": "切回原本的版面", "zh-Hans": "切换回图文显示", es: "Volver a la vista original" }, uiLang)
            : tx({ en: "Switch to a text-only reading layout", ja: "文字だけの表示に切り替える", "zh-Hant": "切換到純文字閱讀版面", "zh-Hans": "切换到纯文字显示", es: "Cambiar a la vista de solo texto" }, uiLang)
        }
      >
        {textMode ? tx({ en: "Visual layout", ja: "もとの表示", "zh-Hant": "原本的版面", "zh-Hans": "图文显示", es: "Vista original" }, uiLang) : tx({ en: "Text-only layout", ja: "文字だけの表示", "zh-Hant": "純文字版面", "zh-Hans": "纯文字显示", es: "Solo texto" }, uiLang)}
      </a>
      <Link
        href="/appearance"
        prefetch={false}
        className="inline-flex min-h-11 items-center underline decoration-border-strong underline-offset-4 transition-colors hover:text-ink"
        aria-label={tx({ en: "Choose a theme and tone — light, dark, follow system, and more", ja: "表示設定（ライト・ダーク・端末に合わせる、ほか）", es: "Elegir tema y tono: claro, oscuro, según el sistema, y más", "zh-Hans": "选一个主题和色调（亮、暗、跟随系统，还有别的）", "zh-Hant": "選擇主題與色調（淺色、深色、跟隨系統等）" }, uiLang)}
      >
        {tx({ en: "Appearance", ja: "表示設定", es: "Apariencia", "zh-Hans": "外观", "zh-Hant": "外觀" }, uiLang)}
      </Link>
    </div>
  );
}
