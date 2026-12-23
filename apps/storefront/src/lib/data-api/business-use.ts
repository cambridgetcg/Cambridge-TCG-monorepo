import type { Poly } from "@/lib/i18n";

/**
 * What a Pro or Business buyer confirms before checkout opens
 * (dataApiAsksBusinessUse in posture.ts says when it is asked).
 *
 * The first half follows the Act's own test (section 280): a consumer is "an
 * individual acting for purposes that are wholly or mainly outside the
 * individual's business", and a business includes a trade or profession. The
 * second half is ours, for someone buying for an employer or another business.
 * It says business, not organisation, because a member who signs up for a hobby
 * club may still be a consumer.
 *
 * Stripe keeps the version on the checkout and the subscription; it is the one
 * live when checkout opens. Change it whenever any wording below changes, and
 * from then on have the pages send the version they showed.
 */
export const BUSINESS_USE_VERSION = "2026-12-23";

export const BUSINESS_USE_STATEMENT: Poly = {
  en: "I'm buying this wholly or mainly for my business, trade or profession, or on behalf of my employer or another business.",
  ja: "この購入は、もっぱら、または主に、自分の事業・商売・職業のため、または勤務先やほかの事業者の代理として行うものです。",
  "zh-Hant": "這次購買完全或主要是為了我自己的生意、行業或專業工作，或是為了僱主或我所代表的其他商業機構。",
  "zh-Hans": "这次购买完全或主要是为了我自己的生意、行业或专业工作，或是为了雇主或我所代表的其他企业。",
  es: "Hago esta compra total o principalmente para mi negocio, oficio o profesión, o en nombre de mi empleador o de otra empresa.",
};

export const BUSINESS_USE_NOTE: Poly = {
  en: "Pro and Business are for business buyers. For personal collecting, the Free plan stays open.",
  ja: "ProとBusinessは事業向けのプランです。個人の収集には、無料のFreeプランが使えます。",
  "zh-Hant": "Pro 與 Business 是業務用途的方案。個人收藏可用免費的 Free 方案。",
  "zh-Hans": "Pro 和 Business 是业务用途的方案。个人收藏可用免费的 Free 方案。",
  es: "Pro y Business son para uso profesional. Para coleccionar a título personal, el plan Free sigue abierto.",
};
