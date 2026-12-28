import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  UNIQUE_CELLS_EN,
  UNIQUE_CELLS_AR,
  uniqueCellFor,
} from "@/lib/diet-plan-unique-cells";
import { solveDayPlan, getDietSystem, macroTargets, LEVEL_GUIDANCE_EN, SYSTEM_GUIDANCE_EN } from "@/lib/diet-plan-matrix";

/**
 * DIET-PLAN UNIQUE CELLS — the D-1/P0-A batch 0 canary (owner order
 * 2026-12-28): the four owner-reviewed drafts (03-CONTENT-DRAFTS.md)
 * replacing the five shared blocks that made the matrix 70–79%
 * textually identical (the measured CNI root cause). Pinned here:
 *
 *   1. THE BATCH — exactly the 4 reviewed cells (2 EN + 2 AR), keyed
 *      `${level}/${system}`.
 *   2. THE SHAPE — every cell carries exactly 5 FAQs and all the
 *      card/macros/closing parts (the page templates inject the links
 *      between them — a missing part would render a broken sentence).
 *   3. THE NUMBERS — the engine numbers the prose cites are pinned to
 *      the ACTUAL solve (solveDayPlan): if the engine changes, the
 *      unique prose must be rewritten, not silently drift.
 *   4. THE MSA LAW — the AR surface carries ZERO bare Latin letters
 *      (digits and punctuation are fine — the Phase-176 law applied to
 *      the matrix).
 *   5. THE SUBSTITUTION — the unique texts are NOT the legacy shared
 *      blocks (the experiment's whole point) and the page templates
 *      actually consume uniqueCellFor (the wiring pin).
 */

const EN_PAGE = readFileSync(
  resolve(process.cwd(), "src/app/(en)/diet-plan/[level]/[system]/page.tsx"),
  "utf-8",
);
const AR_PAGE = readFileSync(
  resolve(process.cwd(), "src/app/(ar)/ar/diet-plan/[level]/[system]/page.tsx"),
  "utf-8",
);

describe("D-1/P0-A batch 0 — the four owner-reviewed unique cells", () => {
  it("THE BATCH: exactly 2 EN + 2 AR cells, keyed level/system", () => {
    expect(Object.keys(UNIQUE_CELLS_EN).sort()).toEqual(["2500/balanced", "2500/keto"]);
    expect(Object.keys(UNIQUE_CELLS_AR).sort()).toEqual(["2500/balanced", "3000/balanced"]);
  });

  it("THE LOOKUP: the four cells resolve; any other cell stays legacy (null)", () => {
    expect(uniqueCellFor("en", 2500, "balanced")).not.toBeNull();
    expect(uniqueCellFor("en", 2500, "keto")).not.toBeNull();
    expect(uniqueCellFor("ar", 2500, "balanced")).not.toBeNull();
    expect(uniqueCellFor("ar", 3000, "balanced")).not.toBeNull();
    expect(uniqueCellFor("en", 1200, "balanced")).toBeNull();
    expect(uniqueCellFor("ar", 2000, "keto")).toBeNull();
    expect(uniqueCellFor("en", 3000, "vegetarian")).toBeNull();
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
});
