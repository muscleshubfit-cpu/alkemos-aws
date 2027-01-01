/**
 * ACCURACY-TIER LADDER — the ONE wording of the catalog's documented
 * accuracy ladder (content-review closure 2027-01-02, owner order
 * «حدد مصدر الحقيقة الصحيح ووحّد العرض دون تغيير تصنيف المصادر أو
 * بياناتها اعتباطيًا»).
 *
 * Source of truth: the `food_catalog.accuracy_tier` column contract
 * (migration 0123 — the F3-a contract comment):
 *   1 curated-quality database · 2 foundation/survey · 3 sr-legacy/cnf
 *   · 4 openfoodfacts crowd data.
 * The classification itself lives in the data and the import pipeline —
 * this module only NAMES the four rungs, once, bilingually, so every
 * surface that words the ladder (MicrosPanel · DiaryView · the catalog
 * badges via foods-shared · the data-credits FAQ prose, pinned by the
 * ladder-consistency canary) renders the same labels. Before this
 * module the surfaces disagreed: the catalog badges called tier 2
 * «مرجعي» (a mistranslation of foundation/survey) while the diary and
 * the FAQ called tier 3 «مرجعي»/«reference», and tier 4 was «crowd» /
 * «community» / «جمهور» / «بيانات مجتمع» depending on the surface.
 *
 * Client-safe by construction (the foods-shared bundle law): zero data
 * imports, two constants and one pure formatter — safe for the client
 * components that must never import the catalog bundle.
 */

/** The four rungs, bilingual (labels only — never the classification). */
export const ACCURACY_TIER_LABELS: Record<number, { ar: string; en: string }> = {
  1: { ar: "منسّق", en: "Curated" },
  2: { ar: "أساسي/مسحي", en: "Foundation/Survey" },
  3: { ar: "تراثي/كندي", en: "SR-Legacy/CNF" },
  4: { ar: "بيانات المجتمع", en: "Crowd data" },
};

/** The rung order of the documented ladder. */
export const ACCURACY_TIER_ORDER: readonly number[] = [1, 2, 3, 4];

/** The ladder as one parenthetical fragment: «1 curated · 2 … · 4 …». */
export function accuracyTierLadderFragment(isAr: boolean): string {
  return ACCURACY_TIER_ORDER.map(
    (n) => `${n} ${isAr ? ACCURACY_TIER_LABELS[n].ar : ACCURACY_TIER_LABELS[n].en}`,
  ).join(" · ");
}

/**
 * The full sentence a row carries: «accuracy tier 3 of 4 (1 Curated ·
 * 2 Foundation/Survey · 3 SR-Legacy/CNF · 4 Crowd data)» / «مستوى دقة 3
 * من 4 (1 منسّق · 2 أساسي/مسحي · 3 تراثي/كندي · 4 بيانات المجتمع)».
 * One implementation for every surface (the MicrosPanel and DiaryView
 * copies were two hand-maintained strings that drifted).
 */
export function accuracyTierText(tier: number, isAr: boolean): string {
  const fragment = accuracyTierLadderFragment(isAr);
  return isAr
    ? `مستوى دقة ${tier} من 4 (${fragment})`
    : `accuracy tier ${tier} of 4 (${fragment})`;
}
