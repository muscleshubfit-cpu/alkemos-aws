import { describe, it, expect } from "vitest";
import { EXERCISES, EQUIPMENT_LABELS, type Exercise } from "@/lib/exercises";

/**
 * EXERCISE EQUIPMENT TRUTH (SEO/GEO closure 4 — owner order 2026-12-31
 * «راجع التمارين الستة المذكورة في الوثائق. تحقق من القيم الفعلية، واستخدم
 * bodyweight فقط عندما يكون الوصف الأدق، دون اختلاق معدات»).
 *
 * The six exercises the closure flagged (§10-ز-7) carry `equipment: "bodyweight"`
 * while their steps name a bike / sled / ball / board. The decision, measured on
 * the whole library (868 rows) and pinned here:
 *   • The field's vocabulary (8 values) classifies the RESISTANCE SOURCE
 *     (barbell · dumbbell · cable · machine · kettlebell · band) vs bodyweight
 *     (the load is your own body) — accessory apparatus (exercise ball ×10,
 *     medicine ball ×9, balance board ×1, sled ×10) is `bodyweight` across the
 *     ENTIRE library, so for the ball/board/sled five `bodyweight` IS the most
 *     accurate of the eight values (no value is invented; a "sled/ball" value
 *     would be a new hub page — an owner decision, recorded in the closure).
 *   • `bicycling` was the ONE outlier: its two bike siblings
 *     (bicycling-stationary, recumbent-bike) are `machine`, its first step
 *     says "seat yourself on the bike", and its meta description said
 *     "Equipment: Bodyweight" — a false statement on a live page. It is now
 *     `machine` (the most accurate existing value).
 *   • Translation defects found during the review are fixed library-wide:
 *     «ابدل التمرين» (swap — for Begin/Initiate the exercise, 5×), «اربط جذعك»
 *     (tie — for Rotate your torso), «لو التوازن» (board typo).
 */

const bySlug = Object.fromEntries(EXERCISES.map((e) => [e.slug, e]));
const SIX = ["bicycling", "sled-push", "backward-drag", "balance-board", "torso-rotation", "downward-facing-balance"];

function mentionsApparatus(en: string[]): RegExp[] {
  const hits: RegExp[] = [];
  for (const re of [/\bbike\b/i, /\bsled\b/i, /\bexercise ball\b/i, /\bbalance board\b/i]) if (en.some((s) => re.test(s))) hits.push(re);
  return hits;
}

describe("EXERCISE EQUIPMENT TRUTH — the six flagged exercises", () => {
  it("all six exist in the library", () => {
    for (const s of SIX) expect(bySlug[s], s).toBeTruthy();
  });

  it("bicycling → machine: its step names the bike and its two siblings are machines (the bodyweight outlier is closed)", () => {
    expect(bySlug["bicycling"].equipment).toBe("machine");
    expect(bySlug["bicycling-stationary"].equipment).toBe("machine");
    expect(bySlug["recumbent-bike"].equipment).toBe("machine");
    expect(bySlug["bicycling"].instructionsEn[0]).toMatch(/\bbike\b/i);
  });

  it("every exercise whose steps name a bike is `machine` — no bike exercise claims bodyweight", () => {
    const bikes = EXERCISES.filter((e) => mentionsApparatus(e.instructionsEn).some((r) => r.source.includes("bike")));
    expect(bikes.length).toBeGreaterThanOrEqual(3);
    for (const e of bikes) expect(e.equipment, e.slug).toBe("machine");
  });

  it("ball / board / sled five → bodyweight: the LIBRARY-WIDE convention (accessory apparatus, resistance = the body), measured not assumed", () => {
    for (const s of ["sled-push", "backward-drag", "balance-board", "torso-rotation", "downward-facing-balance"]) {
      expect(bySlug[s].equipment, s).toBe("bodyweight");
    }
    const withApparatus = (re: RegExp) => EXERCISES.filter((e) => e.instructionsEn.some((s) => re.test(s)));
    for (const [re, min] of [[/\bexercise ball\b/i, 10], [/medicine ball/i, 9], [/balance board/i, 1], [/\bsled\b/i, 10]] as const) {
      const set = withApparatus(re);
      expect(set.length, re.source).toBeGreaterThanOrEqual(min);
      // The convention holds for every row EXCEPT the bike (fixed above) — the
      // sled/ball/board rows carry no "bike" step, so all of them are bodyweight.
      for (const e of set) if (!/\bbike\b/i.test(e.instructionsEn.join(" "))) expect(e.equipment, `${e.slug} (${re.source})`).toBe("bodyweight");
    }
  });

  it("the vocabulary is still the eight values — adding a sled/ball value is a hub-page decision that must re-open this law", () => {
    expect(Object.keys(EQUIPMENT_LABELS).sort()).toEqual(
      ["band", "barbell", "bodyweight", "cable", "dumbbell", "kettlebell", "machine", "none"].sort(),
    );
  });
});

describe("EXERCISE EQUIPMENT TRUTH — translation defects found in the review (library-wide)", () => {
  const allArabic = (e: Exercise) => [...e.instructionsAr, ...e.tipsAr].join("\n");

  it("«ابدل التمرين» (swap) is gone — every 'Begin/Initiate the exercise' step reads «ابدأ التمرين»", () => {
    expect(EXERCISES.filter((e) => allArabic(e).includes("ابدل التمرين"))).toEqual([]);
    expect(EXERCISES.filter((e) => allArabic(e).includes("ابدأ التمرين")).length).toBeGreaterThanOrEqual(5);
    // The EN counterpart of every «ابدأ التمرين» step is a begin/initiate verb.
    for (const e of EXERCISES) {
      e.instructionsAr.forEach((a, i) => {
        if (a.includes("ابدأ التمرين")) expect(e.instructionsEn[i], e.slug).toMatch(/^(Begin|Initiate|Start)\b/);
      });
    }
  });

  it("torso-rotation: 'Rotate your torso' is «دوّر جذعك» — never «اربط» (tie)", () => {
    expect(allArabic(bySlug["torso-rotation"])).not.toContain("اربط");
    expect(bySlug["torso-rotation"].instructionsAr[1]).toContain("دوّر جذعك");
    expect(bySlug["torso-rotation"].instructionsAr[1]).toContain("أثناء الحركة");
  });

  it("balance-board: «لوح التوازن» (board) — the «لو» typo is gone; backward-drag: «مدّ ساقيك» is spaced", () => {
    expect(EXERCISES.some((e) => allArabic(e).includes("لو التوازن"))).toBe(false);
    expect(bySlug["balance-board"].instructionsAr[0]).toBe("ضع لوح التوازن أمامك.");
    expect(bySlug["backward-drag"].instructionsAr.join(" ")).toContain("مدّ ساقيك بخطوات قصيرة");
    expect(bySlug["backward-drag"].instructionsAr.join(" ")).not.toContain("مدّرجلك");
  });

  it("the six stay pure Arabic (law 176) and instruction-count parity AR=EN holds", () => {
    for (const s of SIX) {
      const e = bySlug[s];
      expect(e.instructionsAr.length, s).toBe(e.instructionsEn.length);
      expect(/[A-Za-z]/.test(e.instructionsAr.join(" ")), s).toBe(false);
    }
  });
});
