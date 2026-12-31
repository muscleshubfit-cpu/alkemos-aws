/**
 * GEO SAMPLE QUERIES — the FIXED 36-query measurement set (single source).
 *
 * The same 36 queries feed every GEO reading so month-over-month numbers
 * stay comparable (docs/SEO-GEO-MASTER-PLAN.md §8.4 / §8.5):
 *   • 24 content-intent queries (12 EN + 12 AR — calories · protein ·
 *     home workouts · sleep/recovery · supplements) — the original
 *     2026-09-29 baseline sample;
 *   • 12 tool/service-intent queries (6 EN + 6 AR — GSC-A1-PHASE3 §7),
 *     added by the owner order 2026-12-28.
 *
 * Consumers: `scripts/geo/answer-visibility-probe.mts` (the LLM-chain
 * mention proxy) and `scripts/geo/retrieval-presence-probe.mts` (the
 * retrieval-presence arm L8 — Tavily/Exa top-10). NEVER edit a query:
 * a changed sample is a NEW baseline, never a comparable reading.
 */

export type GeoQueryLang = "en" | "ar";

export type GeoSampleQuery = { lang: GeoQueryLang; q: string };

export const GEO_SAMPLE_QUERIES: readonly GeoSampleQuery[] = [
  { lang: "en", q: "how many calories should I eat to lose weight and build muscle" },
  { lang: "en", q: "how much protein do I need per day to build muscle" },
  { lang: "en", q: "best home workout to build muscle without equipment" },
  { lang: "en", q: "how many hours of sleep do I need for muscle growth" },
  { lang: "en", q: "is creatine safe to take every day" },
  { lang: "en", q: "how to use a foam roller for muscle recovery" },
  { lang: "en", q: "how much water should I drink during workout" },
  { lang: "en", q: "best time to take protein after workout" },
  { lang: "en", q: "how to calculate my macros for fat loss" },
  { lang: "en", q: "does sauna help muscle recovery" },
  { lang: "en", q: "how long does muscle soreness last after workout" },
  { lang: "en", q: "push pull legs routine for beginners at home" },
  { lang: "ar", q: "كم سعرة أحتاج يوميا لخسارة الوزن وبناء العضلات" },
  { lang: "ar", q: "كم بروتين أحتاج يوميا لبناء العضلات" },
  { lang: "ar", q: "أفضل تمارين منزلية لبناء العضلات بدون معدات" },
  { lang: "ar", q: "كم ساعة نوم أحتاج لنمو العضلات" },
  { lang: "ar", q: "هل الكرياتين آمن للاستخدام اليومي" },
  { lang: "ar", q: "أفضل وقت لتناول البروتين بعد التمرين" },
  { lang: "ar", q: "كيف أحسب السعرات والمكرونات لتخسيس الوزن" },
  { lang: "ar", q: "تمارين البطن للحرق للمبتدئين في المنزل" },
  { lang: "ar", q: "هل الاستشفاء مهم لبناء العضلات" },
  { lang: "ar", q: "أفضل مكملات لزيادة الكتلة العضلية للمبتدئين" },
  { lang: "ar", q: "فوائد النوم العميق للاستشفاء بعد التمرين" },
  { lang: "ar", q: "خطة تمرين 4 أيام لبناء العضلات وحرق الدهون" },
  // ── the 12 tool/service-intent queries (GSC-A1-PHASE3 §7) ──
  { lang: "en", q: "free workout plan builder" },
  { lang: "en", q: "calorie calculator online free" },
  { lang: "en", q: "workout plan for muscle gain at home" },
  { lang: "en", q: "personal online fitness coach arabic" },
  { lang: "en", q: "meal plan generator free" },
  { lang: "en", q: "best body fat calculator" },
  { lang: "ar", q: "مخطط تمارين مجاني" },
  { lang: "ar", q: "حاسبة سعرات حرارية" },
  { lang: "ar", q: "خطة تمارين لبناء العضلات" },
  { lang: "ar", q: "مدرب لياقة أونلاين" },
  { lang: "ar", q: "منشئ خطة وجبات" },
  { lang: "ar", q: "حاسبة نسبة الدهون في الجسم" },
];

/** The site's registrable domain — the ONLY host that counts as presence. */
export const GEO_PRESENCE_HOST = "alkemos.com";
