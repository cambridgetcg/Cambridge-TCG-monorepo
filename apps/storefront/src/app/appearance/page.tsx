import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { tx, type Poly } from "@/lib/i18n";
import { UI_LANGS, type UiLang } from "@/lib/lang-mode";
import { getUiLang, langStateFromRequest } from "@/lib/lang-mode-server";
import { PageLayout } from "@/lib/ui/PageLayout";
import { PageHeader } from "@/lib/ui/PageHeader";
import { Section } from "@/lib/ui/Section";
import { WhyLink } from "@/lib/ui/WhyLink";
import { THEMES, SYSTEM_THEME, themeAttr, getTheme, type ThemeChoice } from "@/lib/wardrobe/themes";
import { appearanceFromCookies } from "@/lib/wardrobe/server";

export async function generateMetadata(): Promise<Metadata> {
  const uiLang = await getUiLang();
  return {
    title: tx(
      {
        en: "Appearance — Cambridge TCG",
        ja: "表示設定 — Cambridge TCG",
        "zh-Hant": "外觀與語言設定｜Cambridge TCG",
        "zh-Hans": "外观与语言设置 · Cambridge TCG",
        es: "Apariencia — Cambridge TCG",
      },
      uiLang,
    ),
    description: tx(
      {
        en: "Choose language, light, dark, high contrast and reading preferences. No account required.",
        ja: "言語、ライト・ダーク・ハイコントラスト、読書表示を選べます。アカウントは不要です。",
        "zh-Hant": "選擇語言、淺色、深色、高對比與閱讀偏好，無須帳戶。",
        "zh-Hans": "选择语言、浅色、深色、高对比度与阅读偏好，无需登录。",
        es: "Elige idioma, tema claro, oscuro, alto contraste y preferencias de lectura. Sin necesidad de cuenta.",
      },
      uiLang,
    ),
  };
}

const BACK = "/appearance";
const linkClass = "inline-flex min-h-11 items-center text-sm font-medium text-accent underline underline-offset-4";

const THEME_I18N: Record<ThemeChoice, { label: Poly; gloss: Poly }> = {
  system: {
    label: {
      en: "Default (Obsidian Dark)",
      ja: "標準（オブシディアン・ダーク）",
      "zh-Hant": "預設（黑曜深色）",
      "zh-Hans": "默认（黑曜深色）",
      es: "Predeterminado (Obsidiana oscuro)",
    },
    gloss: {
      en: "Dark-first Obsidian Vault default with no theme cookie stored.",
      ja: "テーマCookieを保存せず、標準のダーク表示を使います。",
      "zh-Hant": "深色優先的黑曜館藏預設外觀，不寫入主題 Cookie。",
      "zh-Hans": "深色优先的黑曜馆藏默认外观，不写入主题 Cookie。",
      es: "Tema oscuro predeterminado sin guardar cookie de tema.",
    },
  },
  gallery: {
    label: {
      en: "Light",
      ja: "ライト",
      "zh-Hant": "淺色",
      "zh-Hans": "浅色",
      es: "Claro",
    },
    gloss: {
      en: "Precision alabaster ground, slate text, and blueprint cyan accents.",
      ja: "落ち着いた白地、スレート文字、設計図シアンの差し色。",
      "zh-Hant": "潔淨雪花石底色、深灰文字與藍圖青色點綴。",
      "zh-Hans": "清透雪花石底色、石板灰文字与蓝图青色点缀。",
      es: "Fondo alabastro nítido, texto pizarra y acentos cian.",
    },
  },
  terminal: {
    label: {
      en: "Terminal",
      ja: "ターミナル",
      "zh-Hant": "終端機",
      "zh-Hans": "终端",
      es: "Terminal",
    },
    gloss: {
      en: "Carbon-black trading desk with amber accents and emerald market ticks.",
      ja: "カーボンブラックの相場デスク、アンバーの強調とエメラルドの指標。",
      "zh-Hant": "碳黑行情工作台配色，搭配琥珀強調與翡翠色漲幅標示。",
      "zh-Hans": "碳黑行情工作台配色，搭配琥珀强调与翡翠色涨跌标识。",
      es: "Mesa de negociación negro carbón con acentos ámbar y marcas esmeralda.",
    },
  },
  midnight: {
    label: {
      en: "Dark",
      ja: "ダーク",
      "zh-Hant": "深色",
      "zh-Hans": "深色",
      es: "Oscuro",
    },
    gloss: {
      en: "Obsidian vault ground, crisp slate surfaces, and precision cyan telemetry.",
      ja: "深い黒曜の背景、端正なスレート面、精密シアンの指標。",
      "zh-Hant": "黑曜深色基底、俐落石板面板與精準青色數據顯示。",
      "zh-Hans": "黑曜深色基底、利落石板面板与精准青色数据显示。",
      es: "Fondo obsidiana, superficies pizarra definidas y telemetría cian.",
    },
  },
  "high-contrast": {
    label: {
      en: "High contrast",
      ja: "ハイコントラスト",
      "zh-Hant": "高對比度",
      "zh-Hans": "高对比度",
      es: "Alto contraste",
    },
    gloss: {
      en: "Maximum legibility — pure black on white, hard borders. Always free.",
      ja: "最大の視認性。純白の地に黒文字とくっきりした境界線。いつでも無料。",
      "zh-Hant": "最高可讀性：白底純黑與清晰邊框，永久免費。",
      "zh-Hans": "最高可读性：白底纯黑与清晰边框，永久免费。",
      es: "Máxima legibilidad: negro puro sobre blanco y bordes marcados. Siempre gratis.",
    },
  },
};

function applyThemeLinkLabel(label: string, uiLang: UiLang): string {
  return tx(
    {
      en: `Use ${label.toLowerCase()}`,
      ja: `${label}を使う`,
      "zh-Hant": `套用${label}`,
      "zh-Hans": `使用${label}`,
      es: `Usar ${label.toLowerCase()}`,
    },
    uiLang,
  );
}

export default async function AppearancePage() {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const appearance = appearanceFromCookies(cookieStore);
  const textMode = cookieStore.get("text-mode")?.value === "1";
  const langState = langStateFromRequest(cookieStore, headerStore);
  const { langMode, uiLang, source: langSource } = langState;
  const mathLang = langMode === "math";
  const selected = themeAttr(appearance.theme);
  const dark = getTheme("midnight");
  const options = [
    {
      id: SYSTEM_THEME as ThemeChoice,
      label: "Default (Obsidian Dark)",
      gloss: "Dark-first Obsidian Vault default with no theme cookie stored.",
      swatches: dark.swatches,
    },
    ...THEMES,
  ];

  const activeLangName = UI_LANGS.find((l) => l.lang === uiLang)?.label ?? "English";
  const langStatusLine =
    langSource === "accept-language"
      ? tx(
          {
            en: `Auto-detected from browser: ${activeLangName}.`,
            ja: `ブラウザ設定から自動選択中：${activeLangName}。`,
            "zh-Hant": `依瀏覽器語言自動偵測：${activeLangName}。`,
            "zh-Hans": `已按浏览器语言自动识别：${activeLangName}。`,
            es: `Detectado automáticamente desde el navegador: ${activeLangName}.`,
          },
          uiLang,
        )
      : langSource === "cookie" && !mathLang
        ? tx(
            {
              en: `Saved preference on this device: ${activeLangName}.`,
              ja: `この端末に保存中の言語：${activeLangName}。`,
              "zh-Hant": `此裝置已儲存語言偏好：${activeLangName}。`,
              "zh-Hans": `此设备已保存语言偏好：${activeLangName}。`,
              es: `Preferencia guardada en este dispositivo: ${activeLangName}.`,
            },
            uiLang,
          )
        : mathLang
          ? tx(
              {
                en: "Math notation mode is active (English prose wrapper). Choose a language below or reset to Auto.",
                ja: "数式表記モードが有効です（文章枠は英語）。下の言語を選ぶか自動へ戻せます。",
                "zh-Hant": "目前啟用數的語言標記（英文外框）；可在下方選擇語言或切回自動偵測。",
                "zh-Hans": "当前启用数学记法模式（英文外框）；可在下方选择语言或恢复自动识别。",
                es: "El modo de notación matemática está activo (marco en inglés). Elige un idioma abajo o vuelve a Automático.",
              },
              uiLang,
            )
          : tx(
              {
                en: `Auto (browser) active · currently ${activeLangName}.`,
                ja: `自動（ブラウザ）が有効・現在は${activeLangName}。`,
                "zh-Hant": `自動（瀏覽器）啟用中・目前為 ${activeLangName}。`,
                "zh-Hans": `自动（浏览器）已启用 · 当前为 ${activeLangName}。`,
                es: `Automático (navegador) activo · actualmente ${activeLangName}.`,
              },
              uiLang,
            );

  return (
    <PageLayout className="space-y-8">
      <div lang={uiLang} className="space-y-8">
        <PageHeader
          title={tx(
            {
              en: "Appearance",
              ja: "表示設定",
              "zh-Hant": "外觀與語言設定",
              "zh-Hans": "外观与语言设置",
              es: "Apariencia",
            },
            uiLang,
          )}
          size="large"
          description={tx(
            {
              en: "Choose the display and language that work for you. Preferences are saved on this device. No account or payment required.",
              ja: "読みやすい表示と言語を選べます。設定はこの端末だけに保存され、アカウントや料金はかかりません。",
              "zh-Hant": "選擇適合你的顯示方式與語言。偏好僅儲存在這部裝置，不需帳戶也不收費。",
              "zh-Hans": "选择适合你的显示方式与语言。偏好仅保存在当前设备，无需账户也不收费。",
              es: "Elige el aspecto y el idioma que prefieras. Las preferencias se guardan en este dispositivo, sin cuenta ni pago.",
            },
            uiLang,
          )}
          action={
            <WhyLink
              href="/methodology/appearance"
              label={tx(
                {
                  en: "About these settings",
                  ja: "この設定について",
                  "zh-Hant": "關於這些設定",
                  "zh-Hans": "关于这些设置",
                  es: "Sobre estos ajustes",
                },
                uiLang,
              )}
            />
          }
        />

        <Section
          title={tx(
            {
              en: "Language",
              ja: "言語",
              "zh-Hant": "語言",
              "zh-Hans": "语言",
              es: "Idioma",
            },
            uiLang,
          )}
          id="appearance-language"
          description={langStatusLine}
        >
          <div className="flex flex-wrap gap-3">
            <a
              href={`/api/lang-mode?mode=auto&back=${BACK}`}
              rel="nofollow"
              aria-current={langSource !== "cookie" ? "true" : undefined}
              className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 py-3 text-sm transition ${
                langSource !== "cookie"
                  ? "border-accent bg-accent-wash font-semibold text-accent"
                  : "border-border-strong bg-surface text-ink hover:border-accent"
              }`}
            >
              <span>
                {tx(
                  {
                    en: "Auto (browser)",
                    ja: "自動（ブラウザ）",
                    "zh-Hant": "自動（瀏覽器）",
                    "zh-Hans": "自动（浏览器）",
                    es: "Automático (navegador)",
                  },
                  uiLang,
                )}
              </span>
              {langSource !== "cookie" && (
                <span aria-hidden="true" className="text-xs">
                  ✓
                </span>
              )}
            </a>

            {UI_LANGS.map((item) => {
              const isActive = item.lang === uiLang;
              const isExplicitSaved = langSource === "cookie" && langMode === item.lang;
              return (
                <a
                  key={item.lang}
                  href={`/api/lang-mode?mode=${item.lang}&back=${BACK}`}
                  rel="nofollow"
                  aria-current={isActive ? "true" : undefined}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 py-3 text-sm transition ${
                    isActive
                      ? "border-accent bg-accent-wash font-semibold text-accent"
                      : "border-border-strong bg-surface text-ink hover:border-accent"
                  }`}
                >
                  <span lang={item.lang}>{item.label}</span>
                  {isExplicitSaved && (
                    <span className="font-mono text-[10px] uppercase opacity-80">
                      · {tx({ en: "Saved", ja: "保存済み", "zh-Hant": "已儲存", "zh-Hans": "已保存", es: "Guardado" }, uiLang)}
                    </span>
                  )}
                  {isActive && (
                    <span aria-hidden="true" className="text-xs">
                      ✓
                    </span>
                  )}
                </a>
              );
            })}
          </div>
          <p className="mt-3 text-xs leading-5 text-ink-faint">
            {tx(
              {
                en: "Cambridge TCG reads your browser's Accept-Language header automatically unless you save an explicit choice here or from the top bar.",
                ja: "ここで明示的に選ぶか上部メニューから切り替えない限り、ブラウザのAccept-Language設定にあわせて自動で言語を選びます。",
                "zh-Hant": "除非你在此處或頂部選單儲存指定語言，Cambridge TCG 會自動依瀏覽器的 Accept-Language 設定顯示對應語言。",
                "zh-Hans": "除非你在此处或顶部菜单保存指定语言，Cambridge TCG 会自动根据浏览器的 Accept-Language 设置显示对应语言。",
                es: "Cambridge TCG lee automáticamente la cabecera Accept-Language de tu navegador salvo que guardes una elección explícita aquí o en la barra superior.",
              },
              uiLang,
            )}
          </p>
        </Section>

        <Section
          title={tx(
            {
              en: "Color theme",
              ja: "配色テーマ",
              "zh-Hant": "色彩主題",
              "zh-Hans": "色彩主题",
              es: "Tema de color",
            },
            uiLang,
          )}
          id="appearance-theme"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {options.map((option) => {
              const copy = THEME_I18N[option.id];
              const label = copy ? tx(copy.label, uiLang) : option.label;
              const gloss = copy ? tx(copy.gloss, uiLang) : option.gloss;
              return (
                <div
                  key={option.id}
                  className={`flex flex-col gap-3 rounded-lg border bg-surface p-5 ${selected === option.id ? "border-accent" : "border-border-subtle"}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-ink">{label}</h3>
                    {selected === option.id && (
                      <span className="text-sm font-medium text-accent">
                        {tx(
                          {
                            en: "Selected",
                            ja: "選択中",
                            "zh-Hant": "已選用",
                            "zh-Hans": "已选用",
                            es: "Seleccionado",
                          },
                          uiLang,
                        )}
                      </span>
                    )}
                  </div>
                  <div className="flex h-7 overflow-hidden rounded border border-border-subtle" aria-hidden="true">
                    {option.swatches.map((hex, i) => (
                      <span key={i} className="flex-1" style={{ backgroundColor: hex }} />
                    ))}
                  </div>
                  <p className="text-sm leading-6 text-ink-muted">{gloss}</p>
                  <div className="mt-auto">
                    {selected === option.id ? (
                      <span className="inline-flex min-h-11 items-center text-sm text-ink-muted">
                        {tx(
                          {
                            en: "Current theme",
                            ja: "現在のテーマ",
                            "zh-Hant": "目前主題",
                            "zh-Hans": "当前主题",
                            es: "Tema actual",
                          },
                          uiLang,
                        )}
                      </span>
                    ) : (
                      <a href={`/api/appearance?theme=${option.id}&back=${BACK}`} rel="nofollow" className={linkClass}>
                        {applyThemeLinkLabel(label, uiLang)}
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Section>

        <Section
          title={tx(
            {
              en: "Reading preferences",
              ja: "読書と表示の好み",
              "zh-Hant": "閱讀偏好",
              "zh-Hans": "阅读偏好",
              es: "Preferencias de lectura",
            },
            uiLang,
          )}
          id="appearance-reading"
        >
          <ul className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface px-5">
            <li className="py-4">
              <a href={`/api/text-mode?on=${textMode ? "0" : "1"}&back=${BACK}`} rel="nofollow" className={linkClass}>
                {textMode
                  ? tx(
                      {
                        en: "Turn off text-only layout",
                        ja: "文字だけの表示をオフにする",
                        "zh-Hant": "關閉純文字版面",
                        "zh-Hans": "关闭纯文字布局",
                        es: "Desactivar vista de solo texto",
                      },
                      uiLang,
                    )
                  : tx(
                      {
                        en: "Turn on text-only layout",
                        ja: "文字だけの表示をオンにする",
                        "zh-Hant": "開啟純文字版面",
                        "zh-Hans": "开启纯文字布局",
                        es: "Activar vista de solo texto",
                      },
                      uiLang,
                    )}
              </a>
              <p className="text-sm leading-6 text-ink-muted">
                {tx(
                  {
                    en: `A simple reading layout with fewer visual styles. Current setting: ${textMode ? "on" : "off"}.`,
                    ja: `装飾を抑えたシンプルな読書レイアウトです。現在の設定：${textMode ? "オン" : "オフ"}。`,
                    "zh-Hant": `減少視覺裝飾的簡潔閱讀版面。目前設定：${textMode ? "開啟" : "關閉"}。`,
                    "zh-Hans": `减少视觉装饰的简洁阅读布局。当前设置：${textMode ? "开启" : "关闭"}。`,
                    es: `Un diseño de lectura sencillo con menos estilos visuales. Ajuste actual: ${textMode ? "activado" : "desactivado"}.`,
                  },
                  uiLang,
                )}
              </p>
            </li>
            <li className="py-4">
              <a href={`/api/lang-mode?mode=${mathLang ? "default" : "math"}&back=${BACK}`} rel="nofollow" className={linkClass}>
                {mathLang
                  ? tx(
                      {
                        en: "Turn off math notation",
                        ja: "数のことばをオフにする",
                        "zh-Hant": "關閉數的語言標記",
                        "zh-Hans": "关闭数学记法",
                        es: "Desactivar notación matemática",
                      },
                      uiLang,
                    )
                  : tx(
                      {
                        en: "Turn on math notation",
                        ja: "数のことばをオンにする",
                        "zh-Hant": "開啟數的語言標記",
                        "zh-Hans": "开启数学记法",
                        es: "Activar notación matemática",
                      },
                      uiLang,
                    )}
              </a>
              <p className="text-sm leading-6 text-ink-muted">
                {tx(
                  {
                    en: `Show supported values as ratios, identifiers and timestamps. Current setting: ${mathLang ? "on" : "off"}.`,
                    ja: `対応する値を比率・識別子・ISO時刻の構造形式で表示します。現在の設定：${mathLang ? "オン" : "オフ"}。`,
                    "zh-Hant": `以比率、識別碼與時間戳等結構形式顯示支援的數值。目前設定：${mathLang ? "開啟" : "關閉"}。`,
                    "zh-Hans": `以比率、标识符和时间戳等结构形式显示支持的数值。当前设置：${mathLang ? "开启" : "关闭"}。`,
                    es: `Muestra los valores compatibles como proporciones, identificadores y marcas de tiempo. Ajuste actual: ${mathLang ? "activado" : "desactivado"}.`,
                  },
                  uiLang,
                )}
              </p>
            </li>
            <li className="py-5">
              <h3 className="text-sm font-semibold text-ink">
                {tx(
                  {
                    en: "Reduced motion",
                    ja: "視差効果を減らす",
                    "zh-Hant": "減少動態效果",
                    "zh-Hans": "减弱动态效果",
                    es: "Movimiento reducido",
                  },
                  uiLang,
                )}
              </h3>
              <p className="mt-1 text-sm leading-6 text-ink-muted">
                {tx(
                  {
                    en: "Follows your device’s reduced-motion preference.",
                    ja: "お使いの端末のアニメーション軽減設定に従います。",
                    "zh-Hant": "跟隨你裝置的減少動態偏好設定。",
                    "zh-Hans": "跟随你设备的减弱动态效果设置。",
                    es: "Sigue la preferencia de movimiento reducido de tu dispositivo.",
                  },
                  uiLang,
                )}
              </p>
            </li>
          </ul>
        </Section>

        <Section
          title={tx(
            {
              en: "Wording",
              ja: "ことばづかい",
              "zh-Hant": "措辭風格",
              "zh-Hans": "措辞风格",
              es: "Redacción",
            },
            uiLang,
          )}
          description={tx(
            {
              en: "Some pages support a shorter wording option. Facts and permissions stay the same.",
              ja: "一部のページでは短めの表現に切り替えられます。事実と許諾の範囲は変わりません。",
              "zh-Hant": "部分頁面提供較簡潔的措辭選項；事實與授權範圍維持不變。",
              "zh-Hans": "部分页面支持更简洁的措辞选项；事实与权限边界保持不变。",
              es: "Algunas páginas admiten una redacción más breve. Los hechos y permisos siguen siendo los mismos.",
            },
            uiLang,
          )}
        >
          <div className="flex flex-wrap gap-3">
            {[
              {
                id: "standard",
                label: tx(
                  {
                    en: "Standard wording",
                    ja: "ふつうの表現",
                    "zh-Hant": "標準措辭",
                    "zh-Hans": "标准措辞",
                    es: "Redacción estándar",
                  },
                  uiLang,
                ),
              },
              {
                id: "plain",
                label: tx(
                  {
                    en: "Plain wording",
                    ja: "かんたんな表現",
                    "zh-Hant": "簡潔措辭",
                    "zh-Hans": "简洁措辞",
                    es: "Redacción sencilla",
                  },
                  uiLang,
                ),
              },
            ].map((tone) =>
              appearance.tone === tone.id ? (
                <span
                  key={tone.id}
                  className="rounded-lg border border-accent bg-accent-wash px-4 py-3 text-sm font-medium text-accent"
                >
                  {tone.label} ·{" "}
                  {tx(
                    {
                      en: "Selected",
                      ja: "選択中",
                      "zh-Hant": "已選用",
                      "zh-Hans": "已选用",
                      es: "Seleccionado",
                    },
                    uiLang,
                  )}
                </span>
              ) : (
                <a
                  key={tone.id}
                  href={`/api/appearance?tone=${tone.id}&back=${BACK}`}
                  rel="nofollow"
                  className="rounded-lg border border-border-strong bg-surface px-4 py-3 text-sm text-ink hover:border-accent"
                >
                  {tone.label}
                </a>
              ),
            )}
          </div>
        </Section>
      </div>
    </PageLayout>
  );
}
