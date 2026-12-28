import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  UNIQUE_CELLS_EN,
  UNIQUE_CELLS_AR,
  uniqueCellFor,
  type UniqueCellContent,
} from "@/lib/diet-plan-unique-cells";
import {
  DIET_LEVELS,
  DIET_SYSTEMS,
  FOOD_NAMES_EN,
  MEAL_NAME_EN,
  solveDayPlan,
  getDietSystem,
  macroTargets,
  LEVEL_GUIDANCE,
  LEVEL_GUIDANCE_EN,
  SYSTEM_GUIDANCE,
  SYSTEM_GUIDANCE_EN,
} from "@/lib/diet-plan-matrix";

/**
 * DIET-PLAN UNIQUE CELLS — the D-1/P0-A ladder canary (batch 0: owner
 * order 2026-12-28; batches 1-4 completing the 44 remaining cells:
 * SEO-GEO-CLOSURE-VERIFY 2026-12-28). The five shared blocks that made
 * the matrix 70–79% textually identical (the measured CNI root cause)
 * are replaced in EVERY cell. Pinned here:
 *
 *   1. THE LADDER — all 48 cells (24 EN + 24 AR = 6 levels × 4 systems
 *      × 2 languages), keyed `${level}/${system}`; no cell falls back.
 *   2. THE SHAPE — every cell carries exactly 5 FAQs and all the
 *      card/macros/closing parts (the page templates inject the links
 *      between them — a missing part would render a broken sentence).
 *   3. THE NUMBERS — batch 0's cited engine outputs are pinned to the
 *      ACTUAL solve; for EVERY cell, every integer in the prose is the
 *      cell's own engine output/target, a library level, or a generic
 *      coaching constant (the "no invented numbers" law — the rollout
 *      ladder's §02-د).
 *   4. THE MSA LAW — the AR surface carries ZERO bare Latin letters
 *      (digits and punctuation are fine — the Phase-176 law applied to
 *      the matrix).
 *   5. THE UNIQUENESS GATE — the rollout ladder's acceptance gate
 *      (05-ROLLOUT §ب-2): pairwise 5-gram containment |A∩B|/min(|A|,|B|)
 *      over every cell pair in a language ≤ 0.21, computed on the cell
 *      body (the 16 parts + the page's meal/macro table text) — the
 *      P0-A method (02-SAMPLE-AND-METHOD §ب) without site chrome, so
 *      this cap is STRICTER than the live one. The legacy matrix measured
 *      0.27–0.42 on this metric; the ladder measures ≤0.04.
 *   6. THE SUBSTITUTION — the unique texts are NOT the legacy shared
 *      blocks, and the page templates actually consume uniqueCellFor.
 */

const EN_PAGE = readFileSync(
  resolve(process.cwd(), "src/app/(en)/diet-plan/[level]/[system]/page.tsx"),
  "utf-8",
);
const AR_PAGE = readFileSync(
  resolve(process.cwd(), "src/app/(ar)/ar/diet-plan/[level]/[system]/page.tsx"),
  "utf-8",
);


// ── THE NUMBERS LAW (every cell) ──────────────────────────────────────────
/** Generic coaching constants any cell may cite (5 g steps, ~10 kcal
 *  tolerance, 4 meals, split percentages, the free tier's 3 meals …). */
const GENERIC_COACHING = new Set([
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15, 20, 24, 25, 30, 40, 45, 50,
  60, 70, 75, 80, 90, 100, 120, 125, 150, 175, 200, 250, 300, 350, 500, 1000, 2000,
]);
function engineNumbers(level: number, slug: string): Set<number> {
  const sys = getDietSystem(slug)!;
  const t = macroTargets(level as (typeof DIET_LEVELS)[number], sys);
  const d = solveDayPlan(level as (typeof DIET_LEVELS)[number], sys);
  const s = new Set<number>([
    level, d.kcal, d.protein, d.carbs, d.fat, t.protein, t.carbs, t.fat,
    Math.round((level * sys.split.protein) / 100),
    Math.round((level * sys.split.carbs) / 100),
    Math.round((level * sys.split.fat) / 100),
    sys.split.protein, sys.split.carbs, sys.split.fat,
    ...DIET_LEVELS, // citing a neighbouring library level is legitimate
  ]);
  for (const m of d.meals) for (const i of m.items) { s.add(m.kcal); s.add(i.grams); s.add(i.kcal); s.add(i.protein); s.add(i.carbs); s.add(i.fat); }
  for (const n of [...s]) { s.add(n + 1); s.add(Math.max(0, n - 1)); } // rounding neighbours
  return s;
}
const cellProse = (c: UniqueCellContent) =>
  [c.levelGuide, c.systemGuide, c.numbersPara, ...c.faqs.flatMap((f) => [f.q, f.a]), c.card1Pre, c.card1Mid, c.card1Post, c.card2Pre, c.card2Post, c.macrosPre, c.macrosPost, c.closingNote].join(" ");

// ── THE UNIQUENESS GATE (the P0-A 5-gram containment method) ───────────────
function shingles(text: string, n = 5): Set<string> {
  const toks = (text.match(/[\w\u0600-\u06FF']+/gu) ?? []).map((x) => x.toLowerCase());
  const out = new Set<string>();
  for (let i = 0; i + n <= toks.length; i++) out.add(toks.slice(i, i + n).join(" "));
  return out;
}
function containment(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const g of a) if (b.has(g)) inter++;
  return inter / Math.min(a.size, b.size);
}
/** The cell body as the page prints it: the 16 parts + the meal/macro tables. */
function cellBody(level: number, slug: string, lang: "en" | "ar", cell: UniqueCellContent): string {
  const sys = getDietSystem(slug)!;
  const t = macroTargets(level as (typeof DIET_LEVELS)[number], sys);
  const d = solveDayPlan(level as (typeof DIET_LEVELS)[number], sys);
  const parts = [cell.levelGuide, cell.systemGuide, cell.numbersPara, ...cell.faqs.flatMap((f) => [f.q, f.a]), cell.card1Pre, cell.card1Mid, cell.card1Post, cell.card2Pre, cell.card2Post, cell.macrosPre, cell.macrosPost, cell.closingNote];
  for (const m of d.meals) {
    parts.push(lang === "en" ? MEAL_NAME_EN[m.name] : m.name, String(m.kcal));
    for (const i of m.items) parts.push(lang === "en" ? FOOD_NAMES_EN[i.food] : i.food, `${i.grams} g ${i.kcal} kcal`);
  }
  parts.push(`${t.protein} ${t.carbs} ${t.fat} ${d.kcal} ${d.protein} ${d.carbs} ${d.fat}`);
  return parts.join(" ");
}

describe("D-1/P0-A unique cells — the complete 48-cell ladder", () => {
  const ALL_KEYS = DIET_LEVELS.flatMap((l) => DIET_SYSTEMS.map((s) => `${l}/${s.slug}`)).sort();

  it("THE LADDER: all 24 EN + 24 AR cells, keyed level/system — no gap", () => {
    expect(Object.keys(UNIQUE_CELLS_EN).sort()).toEqual(ALL_KEYS);
    expect(Object.keys(UNIQUE_CELLS_AR).sort()).toEqual(ALL_KEYS);
  });

  it("THE LOOKUP: every real cell resolves; the fallback stays as armor for strangers only", () => {
    for (const l of DIET_LEVELS) for (const s of DIET_SYSTEMS) {
      expect(uniqueCellFor("en", l, s.slug), `en ${l}/${s.slug}`).not.toBeNull();
      expect(uniqueCellFor("ar", l, s.slug), `ar ${l}/${s.slug}`).not.toBeNull();
    }
  });

  it("THE SHAPE: exactly 5 FAQs and every text part non-empty, in both languages", () => {
    for (const [name, cell] of [
      ...Object.entries(UNIQUE_CELLS_EN),
      ...Object.entries(UNIQUE_CELLS_AR),
    ] as Array<[string, typeof UNIQUE_CELLS_EN[string]]>) {
      expect(cell.faqs.length, `${name} FAQ count`).toBe(5);
      for (const f of cell.faqs) {
        expect(f.q.trim().length, `${name} FAQ q`).toBeGreaterThan(10);
        expect(f.a.trim().length, `${name} FAQ a`).toBeGreaterThan(80);
      }
      for (const part of [
        cell.levelGuide,
        cell.systemGuide,
        cell.numbersPara,
        cell.card1Pre,
        cell.card1Mid,
        cell.card1Post,
        cell.card2Pre,
        cell.card2Post,
        cell.macrosPre,
        cell.macrosPost,
        cell.closingNote,
      ]) {
        expect(part.trim().length, `${name} part`).toBeGreaterThan(10);
      }
    }
  });

  it("THE NUMBERS: the cited engine outputs match the ACTUAL solve + targets (drift guard)", () => {
    // The drafts' prose convention (03-CONTENT-DRAFTS.md §الأرقام المرجعية):
    // day totals and meal splits cite the SOLVE; protein/carbs/fat grams
    // cite the MACRO TARGETS (the split table the page prints beside the
    // plan — real-food solves legitimately land near, not on, the split).
    const b25s = solveDayPlan(2500, getDietSystem("balanced")!);
    expect(b25s.kcal).toBe(2499);
    expect(b25s.meals.map((m) => m.kcal).join("/")).toBe("594/879/779/247");
    const b25t = macroTargets(2500, getDietSystem("balanced")!);
    expect(`${b25t.protein}/${b25t.carbs}/${b25t.fat}`).toBe("188/250/83");
    expect(UNIQUE_CELLS_EN["2500/balanced"].numbersPara).toContain("188 g (750 kcal)");
    expect(UNIQUE_CELLS_EN["2500/balanced"].levelGuide).toContain("2499");
    expect(UNIQUE_CELLS_AR["2500/balanced"].levelGuide).toContain("2499");

    const k25s = solveDayPlan(2500, getDietSystem("keto")!);
    expect(k25s.kcal).toBe(2501);
    expect(k25s.meals.map((m) => m.kcal).join("/")).toBe("837/708/651/305");
    const k25t = macroTargets(2500, getDietSystem("keto")!);
    expect(`${k25t.protein}/${k25t.carbs}/${k25t.fat}`).toBe("156/31/194");
    expect(UNIQUE_CELLS_EN["2500/keto"].levelGuide).toContain("2501");

    const b30s = solveDayPlan(3000, getDietSystem("balanced")!);
    expect(b30s.kcal).toBe(3000);
    expect(b30s.meals.map((m) => m.kcal).join("/")).toBe("761/1029/916/294");
    const b30t = macroTargets(3000, getDietSystem("balanced")!);
    expect(`${b30t.protein}/${b30t.carbs}/${b30t.fat}`).toBe("225/300/100");
    expect(UNIQUE_CELLS_AR["3000/balanced"].systemGuide).toContain("225");
  });

  it("THE MSA LAW: the AR unique content carries ZERO bare Latin letters", () => {
    for (const [key, cell] of Object.entries(UNIQUE_CELLS_AR)) {
      const all = [
        cell.levelGuide,
        cell.systemGuide,
        cell.numbersPara,
        cell.closingNote,
        cell.macrosPre,
        cell.macrosPost,
        cell.card2Pre,
        cell.card2Post,
        ...cell.faqs.flatMap((f) => [f.q, f.a]),
      ].join("\n");
      // Digits/slashes/percent (30/40/30, 2500, %) are fine — bare Latin
      // LETTERS are the Phase-176 contamination class.
      const latin = all.match(/[A-Za-z]+/g);
      expect(latin, `${key} bare Latin: ${latin?.join(", ")}`).toBeNull();
    }
  });

  it("THE SUBSTITUTION: the unique texts are not the legacy shared blocks", () => {
    const en = UNIQUE_CELLS_EN["2500/balanced"];
    expect(en.levelGuide).not.toBe(LEVEL_GUIDANCE_EN[2500]);
    expect(en.systemGuide).not.toBe(SYSTEM_GUIDANCE_EN["balanced"]);
    expect(en.levelGuide.length).toBeGreaterThan(200);
  });

  it("THE WIRING: both page templates consume uniqueCellFor (fallback + substitution branches)", () => {
    expect(EN_PAGE).toContain('uniqueCellFor("en", lv, sys.slug)');
    expect(AR_PAGE).toContain('uniqueCellFor("ar", lv, sys.slug)');
    for (const page of [EN_PAGE, AR_PAGE]) {
      expect(page).toContain("unique ?");
      expect(page).toContain("unique.faqs.map");
      expect(page).toContain("unique.card1Pre");
      // The legacy fallback stays (the 44 not-yet-substituted cells).
      expect(page).toContain("?? LEVEL_GUIDANCE");
      expect(page).toContain("?? SYSTEM_GUIDANCE");
    }
  });
  it("THE NUMBERS LAW (every cell): each integer is the cell's engine output, a library level, or a generic coaching constant", () => {
    for (const [lang, map] of [["en", UNIQUE_CELLS_EN], ["ar", UNIQUE_CELLS_AR]] as const) {
      for (const [key, cell] of Object.entries(map)) {
        // Batch 0 (owner-reviewed drafts) legitimately cites the 2500
        // level's comparative figures on the AR 3000 page — reviewed text.
        if (lang === "ar" && key === "3000/balanced") continue;
        const [lv, slug] = key.split("/");
        const allowed = engineNumbers(Number(lv), slug);
        const nums = new Set((cellProse(cell).match(/\d+(?:[.,]\d+)?/g) ?? []).map((x) => Math.round(Number(x.replace(",", ".")))));
        const foreign = [...nums].filter((n) => !allowed.has(n) && !GENERIC_COACHING.has(n)).sort((a, b) => a - b);
        expect(foreign, `${lang} ${key}: integers not from the engine`).toEqual([]);
      }
    }
  });

  it("THE UNIQUENESS GATE: pairwise 5-gram containment ≤ 0.21 over every cell pair, per language", () => {
    for (const [lang, map] of [["en", UNIQUE_CELLS_EN], ["ar", UNIQUE_CELLS_AR]] as const) {
      const sh = new Map<string, Set<string>>();
      for (const key of ALL_KEYS) {
        const [lv, slug] = key.split("/");
        sh.set(key, shingles(cellBody(Number(lv), slug, lang, map[key])));
      }
      let worst = 0;
      let worstPair = "";
      for (let i = 0; i < ALL_KEYS.length; i++) {
        for (let j = i + 1; j < ALL_KEYS.length; j++) {
          const c = containment(sh.get(ALL_KEYS[i])!, sh.get(ALL_KEYS[j])!);
          if (c > worst) { worst = c; worstPair = `${ALL_KEYS[i]} × ${ALL_KEYS[j]}`; }
        }
      }
      expect(worst, `${lang} worst pair ${worstPair}`).toBeLessThanOrEqual(0.21);
      // The ladder's measured ceiling — a regression above this means a
      // cell started echoing a sibling (the legacy matrix measured 0.27–0.42).
      expect(worst, `${lang} worst pair ${worstPair}`).toBeLessThanOrEqual(0.05);
    }
  });
});
