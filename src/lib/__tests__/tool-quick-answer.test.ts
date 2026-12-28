import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { toolQuickAnswer, type QuickAnswerTool } from "@/lib/tool-quick-answer";
import { calculateCalorieTargets } from "@/lib/fitness-math";
import { scanArabicDialect, scanLatinContamination } from "@/lib/blog-msa";

/**
 * SEO_GEO_AUDIT_2026-12 §4-3 (GEO lever 3) — answer-first on the tool pages.
 * Measured live 2026-12-28: the five calculators opened with a generic
 * description and form labels; the first text carried no number. The law
 * pinned here: (1) every calculator prints its quick-answer line between
 * the H1 and the form, (2) every number is the tool's OWN math on the
 * fixed reference profile (independently recomputed here), (3) the Arabic
 * line is MSA with zero Latin letters.
 */

const REPO = resolve(process.cwd());
const TOOLS: QuickAnswerTool[] = [
  "calorie-calculator",
  "bmi-calculator",
  "macro-calculator",
  "body-fat-calculator",
  "water-tracker",
];

describe("tool quick-answer lines (audit §4-3 answer-first)", () => {
  it.each(TOOLS)("%s: the page renders ToolQuickAnswer between the H1 and the form", (tool) => {
    const src = readFileSync(
      resolve(REPO, `src/app/(en)/tools/${tool}/page.tsx`),
      "utf8",
    );
    const h1 = src.indexOf("<h1");
    const line = src.indexOf(`<ToolQuickAnswer tool="${tool}" />`);
    const firstLabel = src.indexOf("<label", h1);
    expect(h1).toBeGreaterThan(-1);
    expect(line).toBeGreaterThan(h1);
    // before the first form control of the calculator
    if (firstLabel > -1) expect(line).toBeLessThan(firstLabel);
  });

  it("calorie: the maintenance and deficit figures are the tool's own Mifflin-St Jeor math", () => {
    const en = toolQuickAnswer("calorie-calculator", "en");
    const maintain = calculateCalorieTargets({
      gender: "male",
      age: 30,
      weightKg: 75,
      heightCm: 175,
      activity: "moderate",
      goal: "maintain",
    });
    const lose = calculateCalorieTargets({
      gender: "male",
      age: 30,
      weightKg: 75,
      heightCm: 175,
      activity: "moderate",
      goal: "lose",
    });
    expect(en.text).toContain(`about ${maintain.tdee.toLocaleString("en-US")} kcal a day`);
    expect(en.text).toContain(`about ${lose.target.toLocaleString("en-US")} kcal`);
    // independent arithmetic: 10w + 6.25h − 5a + 5 = 1698.75 → 1699; × 1.55 = 2633
    expect(maintain.bmr).toBe(1699);
    expect(maintain.tdee).toBe(2633);
    expect(lose.target).toBe(2133);
  });

  it("bmi: 75 kg at 175 cm reads 24.5 (weight ÷ height²)", () => {
    const en = toolQuickAnswer("bmi-calculator", "en");
    expect(en.text).toContain("gives 24.5");
    expect(Math.round((75 / 1.75 ** 2) * 10) / 10).toBe(24.5);
  });

  it("macro: the balanced 2000 kcal split matches the page's own integer math", () => {
    const en = toolQuickAnswer("macro-calculator", "en");
    // the page: Math.round(cal × pct / 100) then / 4 or / 9
    expect(en.text).toContain("150 g protein, 200 g carbs and 67 g fat");
    expect(Math.round(Math.round(2000 * 0.3) / 9)).toBe(67);
  });

  it("body fat: the Navy tape example reproduces the calculator's formula", () => {
    const en = toolQuickAnswer("body-fat-calculator", "en");
    const bf =
      495 / (1.0324 - 0.19077 * Math.log10(85 - 38) + 0.15456 * Math.log10(175)) - 450;
    const pct = Math.max(2, Math.round(bf * 10) / 10);
    expect(en.text).toContain(`about ${pct}% body fat`);
    expect(pct).toBeGreaterThan(10);
    expect(pct).toBeLessThan(25);
  });

  it("water: 35 ml per kg — 75 kg reads 2.6 litres", () => {
    const en = toolQuickAnswer("water-tracker", "en");
    expect(en.text).toContain("35 ml per kilogram");
    expect(en.text).toContain(`${((75 * 35) / 1000).toFixed(1)} litres`);
    expect(((75 * 35) / 1000).toFixed(1)).toBe("2.6");
  });

  it.each(TOOLS)("%s: the Arabic line is MSA with zero Latin letters", (tool) => {
    const ar = toolQuickAnswer(tool, "ar");
    expect(ar.lead).toBe("الإجابة السريعة:");
    expect(ar.text).toMatch(/[0-9]/); // the key number is present
    expect(ar.text).not.toMatch(/[A-Za-z]/);
    expect(scanLatinContamination(`${ar.lead} ${ar.text}`).count).toBe(0);
    const dialect = scanArabicDialect(ar.text);
    expect(dialect.strong).toBe(0);
  });
});
