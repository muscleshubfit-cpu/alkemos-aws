/**
 * CONTENT-REVIEW-CLOSURE (2027-01-02 — owner order «إغلاق المتبقي من
 * مراجعة المحتوى والتحقق النهائي»: the six residuals the four editorial
 * phases recorded as «خارج نطاق التحرير — لأمر المالك», now executed).
 *
 * What this canary pins (behavior + structure, never cosmetic counts):
 *   1. EQUIPMENT SAFETY RULE — the inverted collars clause is gone from
 *      the EN FAQ and both language twins carry the usual guidance
 *      (outside the rack: no maximal bench press, collars off so a failed
 *      rep keeps an escape); the «1–2» reps-in-reserve number is intact.
 *   2. AUDIT-LEAK — the 34-sit-up intro no longer narrates the internal
 *      audit in either language, while the referenced number (360) stays
 *      byte-preserved (the owner's «احمِ الرقم المشار إليه من التغيير»).
 *   3. TIER LADDER — one wording source (`accuracy-tier.ts`) feeds
 *      MicrosPanel, DiaryView and the catalog badges, and the
 *      data-credits FAQ prose names the same four rungs in both
 *      languages (no «3 reference», no «2 مرجعي», no «4 community»).
 *   4. ARABIC DIARY LABELS — the dialectal «سناك» is gone from the four
 *      meal-period label tables and the MSA «الوجبة الخفيفة» is there.
 *   5. AR HUB CARDS — the Arabic equipment/muscle hubs render the
 *      primary-muscle line through the shared Arabic glossary (the same
 *      pre-localization the «show more» island already gets), never the
 *      raw English join.
 *   6. ENRICHMENT LINKS — every enrichment link keeps its language tree
 *      (AR href under /ar/, EN href outside it); the live resolution of
 *      the five batches' blog links was measured on production
 *      (13/13 — plan §12.5) and stays a measurement, not a unit pin.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { EQUIPMENT_DEPTH } from "@/lib/hub-depth-equipment";
import { BATCH_11 } from "@/lib/exercises-enrichment-batch11";
import {
  ACCURACY_TIER_LABELS,
  ACCURACY_TIER_ORDER,
  accuracyTierText,
} from "@/lib/accuracy-tier";
import { CATALOG_TIER_LABELS } from "@/lib/foods-shared";
import { DATA_CREDITS_FAQ_AR, DATA_CREDITS_FAQ_EN } from "@/lib/data-credits-content";
import { EXERCISES_ENRICHMENT } from "@/lib/exercises-enrichment";
import { MUSCLE_LABELS } from "@/lib/exercises-shared";

const repoRoot = process.cwd();
const src = (rel: string) => readFileSync(resolve(repoRoot, rel), "utf8");

describe("content-review closure — the six residuals stay closed", () => {
  it("1 · equipment safety: the collars rule matches the usual guidance in both languages", () => {
    const barbell = EQUIPMENT_DEPTH.barbell;
    const safe = barbell.faq.find((f) => f.qEn.startsWith("How do I stay safe training with a barbell"));
    expect(safe).toBeDefined();
    const en = safe!.aEn;
    const ar = safe!.aAr;
    // the inverted clause is gone
    expect(en).not.toMatch(/collars-free/i);
    // the usual guidance is stated: outside the rack, collars stay off
    expect(en).toMatch(/leave the collars off/i);
    expect(en).toMatch(/never take a maximal bench press/i);
    expect(ar).toMatch(/أطواق البار/);
    expect(ar).toMatch(/لا تجري أبدًا محاولة أقصى/);
    // the protected number is intact in both twins
    expect(en).toContain("1–2 reps in reserve");
    expect(ar).toContain("1–2 تكرار احتياط");
    // the three-rule structure is preserved
    expect(en).toMatch(/^Three rules cover most of the risk\./);
    expect(ar).toMatch(/^ثلاث قواعد تغطي أغلب الخطر\./);
  });

  it("2 · audit leak: the 34-sit-up intro is reader-facing in both languages and keeps 360", () => {
    const intro = BATCH_11["34-sit-up"].intro;
    expect(intro.en).not.toMatch(/audit/i);
    expect(intro.en).not.toMatch(/thin-content/i);
    expect(intro.ar).not.toMatch(/التدقيق/);
    expect(intro.ar).not.toMatch(/المحتوى الرقيق/);
    // the referenced number is protected from change
    expect(intro.en).toContain("360");
    expect(intro.ar).toContain("360");
    // the correct exercise information is preserved
    expect(intro.en).toContain("three-quarters");
    expect(intro.ar).toContain("ثلاثة أرباع");
  });

  it("3 · tier ladder: one source, every surface, both languages", () => {
    // the documented ladder order and the four rungs
    expect(ACCURACY_TIER_ORDER).toEqual([1, 2, 3, 4]);
    expect(ACCURACY_TIER_LABELS[2].en).toBe("Foundation/Survey");
    expect(ACCURACY_TIER_LABELS[3].en).toBe("SR-Legacy/CNF");
    expect(ACCURACY_TIER_LABELS[2].ar).toBe("أساسي/مسحي");
    expect(ACCURACY_TIER_LABELS[3].ar).toBe("تراثي/كندي");
    // the catalog badges are the same object (one wording, no fork)
    expect(CATALOG_TIER_LABELS).toBe(ACCURACY_TIER_LABELS);
    // the sentence formatter names every rung in the chosen language
    for (const tier of ACCURACY_TIER_ORDER) {
      const en = accuracyTierText(tier, false);
      const ar = accuracyTierText(tier, true);
      expect(en).toContain(`accuracy tier ${tier} of 4 (`);
      expect(ar).toContain(`مستوى دقة ${tier} من 4 (`);
      for (const n of ACCURACY_TIER_ORDER) {
        expect(en).toContain(`${n} ${ACCURACY_TIER_LABELS[n].en}`);
        expect(ar).toContain(`${n} ${ACCURACY_TIER_LABELS[n].ar}`);
      }
    }
    // both diary surfaces render the shared implementation, not a copy
    const micros = src("src/components/foods/MicrosPanel.tsx");
    const diary = src("src/components/views/DiaryView.tsx");
    expect(micros).toMatch(/import \{ accuracyTierText \} from "@\/lib\/accuracy-tier"/);
    expect(diary).toMatch(/import \{ accuracyTierText \} from "@\/lib\/accuracy-tier"/);
    expect(micros).toContain("const TIER_TEXT = accuracyTierText;");
    expect(diary).toContain("const TIER_TEXT = accuracyTierText;");
    for (const surface of [micros, diary]) {
      expect(surface).not.toMatch(/\(1 curated · 2 foundation\/survey/);
      expect(surface).not.toMatch(/1 منسّق · 2 أساسي\/مسحي · 3 مرجعي/);
    }
    // the data-credits FAQ prose names the same four rungs and no stale ones
    const faqEn = DATA_CREDITS_FAQ_EN.map((f) => f.a).join("\n");
    const faqAr = DATA_CREDITS_FAQ_AR.map((f) => f.a).join("\n");
    const ladderEn = faqEn.match(/documented accuracy tier — ([^—]+) — mirroring/);
    const ladderAr = faqAr.match(/مستوى دقة موثقًا — ([^—]+) — يعكس/);
    expect(ladderEn?.[1].trim()).toBe("1 curated, 2 foundation/survey, 3 SR-Legacy/CNF, 4 crowd data");
    expect(ladderAr?.[1].trim()).toBe("1 منسّق، 2 أساسي/مسحي، 3 تراثي/كندي، 4 بيانات المجتمع");
    expect(faqEn).not.toMatch(/3 reference|4 community\b|community-entered/);
    expect(faqAr).not.toMatch(/3 مرجعي|4 جمهور|مدخلات الجمهور|2 مرجعي/);
    // the range sentence (the explorer's FAQ block) names tier 4 the same way
    const file = src("src/lib/data-credits-content.ts");
    expect(file).toContain("to tier 4 (crowd data)");
    expect(file).toContain("إلى المستوى 4 (بيانات المجتمع)");
    expect(file).not.toContain("community-entered");
    expect(file).not.toContain("مدخلات الجمهور");
  });

  it("4 · the meal-period label tables say «الوجبة الخفيفة», never «سناك»", () => {
    const tables = [
      "src/components/views/DiaryView.tsx",
      "src/components/foods/InPlaceAddPanel.tsx",
      "src/lib/meal-ideas.ts",
      "src/components/diary/MealIdeasPanel.tsx",
    ];
    for (const rel of tables) {
      const text = src(rel);
      expect(text, `${rel} still carries the dialectal label`).not.toContain('ar: "سناك"');
      expect(text, `${rel} still carries the dialectal label`).not.toContain('snack: "سناك"');
      expect(text, `${rel} lacks the MSA label`).toContain("الوجبة الخفيفة");
    }
  });

  it("5 · the Arabic hub cards localize the primary-muscle line through the shared glossary", () => {
    const pages = [
      "src/app/(ar)/ar/equipment/[type]/page.tsx",
      "src/app/(ar)/ar/muscles/[group]/page.tsx",
    ];
    for (const rel of pages) {
      const page = src(rel);
      expect(page, `${rel} renders raw English muscle names`).not.toContain(
        'العضلات الأساسية: {ex.primaryMuscles.join("، ")}',
      );
      expect(page).toContain('العضلات الأساسية: {localizedMuscleList(ex.primaryMuscles, "ar")}');
    }
    // the glossary resolves the source dataset's most frequent keys
    for (const key of ["Quads", "Shoulders", "Abs", "Chest", "Hamstrings", "Triceps", "Lats"]) {
      expect(MUSCLE_LABELS[key]?.ar, `MUSCLE_LABELS[${key}].ar`).toBeTruthy();
      expect(MUSCLE_LABELS[key]?.ar).not.toMatch(/[A-Za-z]/);
    }
  });

  it("6 · enrichment links keep their language tree (the five reviewed batches and all others)", () => {
    const reviewed = ["11", "16", "17", "18", "24"];
    const slugsByBatch: Record<string, string[]> = {};
    for (const [slug, e] of Object.entries(EXERCISES_ENRICHMENT)) {
      for (const l of e.links) {
        expect(l.hrefAr.startsWith("/ar/"), `${slug}: AR href ${l.hrefAr}`).toBe(true);
        expect(l.hrefEn.startsWith("/ar/"), `${slug}: EN href ${l.hrefEn}`).toBe(false);
        expect(l.labelAr, `${slug}: AR label is Arabic`).toMatch(/[\u0600-\u06FF]/);
        expect(l.labelEn, `${slug}: EN label is English`).toMatch(/[A-Za-z]/);
        if (/\/blog\//.test(l.hrefEn)) {
          (slugsByBatch[slug] ||= []).push(l.hrefEn);
        }
      }
    }
    // the five batches the closure measured live still carry blog links
    for (const n of reviewed) {
      const batch = src(`src/lib/exercises-enrichment-batch${n}.ts`);
      expect(batch).toMatch(/hrefAr: "\/ar\/blog\//);
      expect(batch).toMatch(/hrefEn: "\/blog\//);
    }
    expect(Object.keys(slugsByBatch).length).toBeGreaterThan(0);
  });
});
