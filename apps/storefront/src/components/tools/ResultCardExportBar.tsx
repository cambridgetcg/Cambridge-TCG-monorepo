"use client";

import { useMemo, useState } from "react";
import { tx } from "@/lib/i18n";
import type { UiLang } from "@/lib/lang-mode";
import {
  renderResultCardSvg,
  resultCardDataUri,
  type ResultCardSpec,
  type ResultCardTheme,
} from "@/lib/calculators/result-card-svg";

interface ResultCardExportBarProps {
  spec: ResultCardSpec;
  copySummaryText: string;
  uiLang?: UiLang;
}

/**
 * Reusable share-card preview & export bar for Tier 1 TCG calculators.
 * Generates deterministic 16:9 SVG and 2400x1350 Hi-DPI PNG locally in the
 * browser — zero server round-trip, zero tracking, zero user inputs stored.
 */
export function ResultCardExportBar({
  spec,
  copySummaryText,
  uiLang = "en",
}: ResultCardExportBarProps) {
  const [theme, setTheme] = useState<ResultCardTheme>("dark");
  const [showPreview, setShowPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pngBusy, setPngBusy] = useState(false);
  const [exportNote, setExportNote] = useState<string | null>(null);

  const svgMarkup = useMemo(() => renderResultCardSvg(spec, theme), [spec, theme]);
  const previewUri = useMemo(() => resultCardDataUri(svgMarkup), [svgMarkup]);

  const downloadSvg = () => {
    const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${spec.filenameStem}-${theme}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setExportNote(
      tx(
        {
          en: "SVG downloaded.",
          ja: "SVGを保存しました。",
          "zh-Hant": "已下載 SVG。",
          "zh-Hans": "已下载 SVG。",
          es: "SVG descargado.",
        },
        uiLang,
      ),
    );
  };

  const downloadPng = async () => {
    setPngBusy(true);
    setExportNote(null);
    try {
      const img = new Image();
      img.decoding = "sync";
      const loaded = new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Could not render PNG preview."));
      });
      img.src = previewUri;
      await loaded;

      const canvas = document.createElement("canvas");
      canvas.width = 2400;
      canvas.height = 1350;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable in this browser.");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const pngUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = pngUrl;
      a.download = `${spec.filenameStem}-${theme}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setExportNote(
        tx(
          {
            en: "Hi-DPI PNG (2400×1350) downloaded.",
            ja: "高解像度PNG（2400×1350）を保存しました。",
            "zh-Hant": "已下載高解析 PNG（2400×1350）。",
            "zh-Hans": "已下载高清 PNG（2400×1350）。",
            es: "PNG de alta resolución (2400×1350) descargado.",
          },
          uiLang,
        ),
      );
    } catch {
      setExportNote(
        tx(
          {
            en: "PNG export unavailable here — download the SVG instead.",
            ja: "この環境ではPNG書き出しに対応していません。SVGをご利用ください。",
            "zh-Hant": "此瀏覽環境不支援PNG匯出，請改下載SVG。",
            "zh-Hans": "当前环境不支持PNG导出，请改为下载SVG。",
            es: "Exportación PNG no disponible aquí; descarga el SVG en su lugar.",
          },
          uiLang,
        ),
      );
    } finally {
      setPngBusy(false);
    }
  };

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(copySummaryText);
      setCopied(true);
      setExportNote(
        tx(
          {
            en: "Text summary copied to clipboard.",
            ja: "要約テキストをコピーしました。",
            "zh-Hant": "已複製文字摘要至剪貼簿。",
            "zh-Hans": "已复制文字摘要到剪贴板。",
            es: "Resumen de texto copiado al portapapeles.",
          },
          uiLang,
        ),
      );
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setExportNote(
        tx(
          {
            en: "Clipboard unavailable — select and copy the summary manually.",
            ja: "クリップボードが使えないため、手動でコピーしてください。",
            "zh-Hant": "無法存取剪貼簿，請手動選取並複製摘要。",
            "zh-Hans": "剪贴板不可用，请手动选中并复制摘要。",
            es: "Portapapeles no disponible; selecciona y copia el resumen manualmente.",
          },
          uiLang,
        ),
      );
    }
  };

  return (
    <section
      aria-label={tx(
        {
          en: "Share or export result card",
          ja: "結果カードの共有・書き出し",
          "zh-Hant": "分享或匯出結果卡",
          "zh-Hans": "分享或导出结果卡",
          es: "Compartir o exportar tarjeta de resultados",
        },
        uiLang,
      )}
      className="rounded-xl border border-border-subtle bg-surface p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
            {tx(
              {
                en: "Shareable result card · 16:9",
                ja: "共有用結果カード・16:9",
                "zh-Hant": "可分享結果卡・16:9",
                "zh-Hans": "可分享结果卡 · 16:9",
                es: "Tarjeta compartible · 16:9",
              },
              uiLang,
            )}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {tx(
              {
                en: "Rendered locally in your browser (nothing uploaded) — ready for X, Reddit, Discord, or YouTube.",
                ja: "ブラウザ内で直接生成します（送信なし）。X、Reddit、Discord、YouTubeへの共有にそのまま使えます。",
                "zh-Hant": "於瀏覽器本機繪製（不上傳任何資料），可直接分享至 X、Reddit、Discord 或 YouTube。",
                "zh-Hans": "在浏览器本地生成（不上传任何数据），可直接分享到 X、Reddit、Discord 或 YouTube。",
                es: "Generada localmente en tu navegador (sin subir nada), lista para X, Reddit, Discord o YouTube.",
              },
              uiLang,
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={tx(
              {
                en: "Result card theme",
                ja: "結果カードの配色",
                "zh-Hant": "結果卡配色",
                "zh-Hans": "结果卡配色",
                es: "Tema de la tarjeta de resultados",
              },
              uiLang,
            )}
            className="inline-flex rounded-lg border border-border-subtle bg-surface-subtle p-0.5 text-xs"
          >
            {(["dark", "light"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                aria-pressed={theme === t}
                className={`rounded-md px-2.5 py-1 font-mono uppercase tracking-wider transition-colors ${
                  theme === t
                    ? "bg-accent text-page font-semibold"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {t === "dark"
                  ? tx(
                      { en: "dark", ja: "ダーク", "zh-Hant": "深色", "zh-Hans": "深色", es: "oscuro" },
                      uiLang,
                    )
                  : tx(
                      { en: "light", ja: "ライト", "zh-Hant": "淺色", "zh-Hans": "浅色", es: "claro" },
                      uiLang,
                    )}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="rounded-lg border border-border-subtle bg-surface-subtle px-3 py-1.5 font-mono text-xs text-ink hover:border-border-strong transition-colors"
          >
            {showPreview
              ? tx(
                  {
                    en: "Hide preview",
                    ja: "プレビューを閉じる",
                    "zh-Hant": "隱藏預覽",
                    "zh-Hans": "隐藏预览",
                    es: "Ocultar vista previa",
                  },
                  uiLang,
                )
              : tx(
                  {
                    en: "Preview card",
                    ja: "プレビュー",
                    "zh-Hant": "預覽結果卡",
                    "zh-Hans": "预览卡片",
                    es: "Ver vista previa",
                  },
                  uiLang,
                )}
          </button>

          <button
            type="button"
            onClick={downloadPng}
            disabled={pngBusy}
            className="rounded-lg bg-accent px-3.5 py-1.5 font-mono text-xs font-semibold text-page hover:opacity-90 disabled:opacity-60 transition-opacity"
          >
            {pngBusy
              ? tx(
                  {
                    en: "Rendering…",
                    ja: "生成中…",
                    "zh-Hant": "繪製中…",
                    "zh-Hans": "生成中…",
                    es: "Generando…",
                  },
                  uiLang,
                )
              : tx(
                  {
                    en: "Download PNG",
                    ja: "PNGを保存",
                    "zh-Hant": "下載 PNG",
                    "zh-Hans": "下载 PNG",
                    es: "Descargar PNG",
                  },
                  uiLang,
                )}
          </button>

          <button
            type="button"
            onClick={downloadSvg}
            className="rounded-lg border border-accent/50 bg-accent-wash px-3.5 py-1.5 font-mono text-xs font-semibold text-accent hover:border-accent transition-colors"
          >
            {tx(
              {
                en: "Download SVG",
                ja: "SVGを保存",
                "zh-Hant": "下載 SVG",
                "zh-Hans": "下载 SVG",
                es: "Descargar SVG",
              },
              uiLang,
            )}
          </button>

          <button
            type="button"
            onClick={copySummary}
            className="rounded-lg border border-border-subtle bg-surface-subtle px-3 py-1.5 font-mono text-xs text-ink-muted hover:text-ink hover:border-border-strong transition-colors"
          >
            {copied
              ? tx(
                  {
                    en: "Copied ✓",
                    ja: "コピー済み ✓",
                    "zh-Hant": "已複製 ✓",
                    "zh-Hans": "已复制 ✓",
                    es: "Copiado ✓",
                  },
                  uiLang,
                )
              : tx(
                  {
                    en: "Copy text",
                    ja: "テキストをコピー",
                    "zh-Hant": "複製摘要",
                    "zh-Hans": "复制文字",
                    es: "Copiar texto",
                  },
                  uiLang,
                )}
          </button>
        </div>
      </div>

      {exportNote && (
        <p role="status" className="font-mono text-xs text-accent">
          {exportNote}
        </p>
      )}

      {showPreview && (
        <div className="overflow-hidden rounded-lg border border-border-subtle bg-page p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUri}
            alt={`${spec.title} — ${theme} result card preview`}
            width={1200}
            height={675}
            className="h-auto w-full rounded"
          />
        </div>
      )}
    </section>
  );
}
