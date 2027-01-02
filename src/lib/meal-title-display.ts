/**
 * MEAL-TITLE DISPLAY BRIDGE (2027-01-02 — owner order «معالجة اكتشافات ما بعد
 * إغلاق المرحلة 623»).
 *
 * THE CONTRACT — never touched for wording. The TITLES LAW of 2026-10-25
 * (owner order P1-3) is the source of truth: `BASE_MEAL_TITLES` in
 * `src/lib/ai-local.ts` is the base-title set written into EVERY saved plan at
 * the single save-shaping chokepoint (`canonicalizeMealTitles`), and the
 * nutrition prompt teaches the same list (`plan-generator.ts`). Its snack slot
 * is «سناك» — plain, «سناك صباحي», «سناك مسائي», or numbered «سناك 1/2».
 * Every stored plan row (new and legacy) carries those exact bytes, the swap
 * flow reads the slot back from them (`detectMealSlot`), and the battery pins
 * them (`nutrition-fallback-titles-drafts`, `plan-generator-regen-quality`).
 *
 * THE DISPLAY — the member's Arabic chrome names the same meal period
 * «الوجبة الخفيفة» (the diary label tables — plan §12.5 item 4-أ, where
 * «سناك» was classified as the dialectal label). This pure presenter is the
 * compatibility bridge between the two: it re-labels the canonical snack
 * titles at render time ONLY — never persisted, never read by slot logic, and
 * TOTAL (any other title passes through byte-identical, including legacy
 * compounds it does not know).
 *
 * Deliberately NOT imported from ai-local.ts: that module carries the local
 * food database and the BUNDLE LAW (2026-09-05) keeps it out of client chunks
 * (PlansView is a client component). The tie to the contract is pinned by
 * `post-closure-links-meal-titles.test.ts` instead.
 */

/** The exact stored titles → the Arabic display label (MSA, feminine agreement
 * with «وجبة»). Keys are the closed set `slotTitle`/`canonicalizeMealTitles`
 * emit — see the header for why the stored value never changes. */
const SNACK_DISPLAY: Readonly<Record<string, string>> = {
  "سناك": "الوجبة الخفيفة",
  "سناك صباحي": "وجبة خفيفة صباحية",
  "سناك مسائي": "وجبة خفيفة مسائية",
};

/** Numbered plain snacks («سناك 1» → «وجبة خفيفة 1»). */
const NUMBERED_SNACK = /^سناك (\d{1,2})$/;

/**
 * The display form of a stored plan meal title.
 * - canonical snack titles → the MSA light-meal label;
 * - everything else (base titles, «وجبة خفيفة» already, legacy compounds,
 *   undefined/null) → unchanged (empty/missing → "").
 */
export function displayMealTitle(name: string | undefined | null): string {
  const raw = String(name ?? "");
  const mapped = SNACK_DISPLAY[raw];
  if (mapped) return mapped;
  const numbered = NUMBERED_SNACK.exec(raw);
  if (numbered) return `وجبة خفيفة ${numbered[1]}`;
  return raw;
}
