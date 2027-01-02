import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * POST-RENDERING-FIX VERIFICATION (2026-12-26) — escaping pins for the
 * member-facing plan print/PDF handout (PlansView).
 *
 * THE DEFECT (measured live in the deployed 6aa1003 bundle, chunk
 * 08zfw-1oj9kh5.js): the SITE-WIDE-CONTENT-RENDERING-AUDIT fixed the
 * COACH print twin (src/lib/coach-plan-print-html.ts) and recorded the
 * claim «the member-facing PlansView print already escaped» — that claim
 * was FALSE for twelve content fields: data_analysis display values,
 * supplement name/dose/timing/purpose, health-note items, water_target,
 * meal notes, weekly_volume, progression, workout day/focus and the
 * exercise-image src interpolated RAW into the print-window HTML — the
 * same handout-tearing/markup-injection class the audit closed on the
 * coach side. A note or dose containing `<`, `>` or `"` tore the member's
 * printed plan apart; injected markup executed in the same-origin
 * print window.
 *
 * These pins follow the repo's established source-canary pattern
 * (notif-plan-fixes-pins.test.ts / workout-periodization.test.ts — the
 * builder lives inside a huge authed client component, so its wiring is
 * pinned at source level): every content-bearing interpolation in the
 * print builder must go through escapeHtml, and the exact raw forms that
 * shipped in production must never come back.
 */

const src = readFileSync(
  join(process.cwd(), "src/components/views/PlansView.tsx"),
  "utf8",
);

describe("PlansView print builder — every content field escapes (root-fix pins)", () => {
  it("data_analysis display values escape (gender/weight/height/age/neck/waist/hip/activity/health/body_fat)", () => {
    expect(src).toContain("${escapeHtml(val)}");
    expect(src).not.toContain("analysis-label\">${label}:</span> ${val}<");
  });

  it("supplement name/dose/timing/purpose escape", () => {
    expect(src).toContain("supplement-name\">${escapeHtml(s.name)}");
    expect(src).toContain("الجرعة: ${escapeHtml(s.dose)}");
    expect(src).toContain("الموعد: ${escapeHtml(s.timing)}");
    expect(src).toContain("الهدف: ${escapeHtml(s.purpose)}");
    expect(src).not.toContain("الجرعة: ${s.dose}");
    expect(src).not.toContain("الموعد: ${s.timing}");
    expect(src).not.toContain("الهدف: ${s.purpose}");
  });

  it("health-note items escape", () => {
    expect(src).toContain("health-note\">${escapeHtml(n)}");
    expect(src).not.toContain("health-note\">${n}");
  });

  it("water_target escapes", () => {
    expect(src).toContain("استهلاك الماء</h2><p>${escapeHtml(content.water_target)}");
    expect(src).not.toContain("استهلاك الماء</h2><p>${content.water_target}");
  });

  it("meal notes escape", () => {
    expect(src).toContain('color:#666"> ${escapeHtml(m.notes)}');
    expect(src).not.toContain('color:#666"> ${m.notes}');
  });

  it("workout weekly_volume + progression escape", () => {
    expect(src).toContain("الحجم الأسبوعي:</strong> ${escapeHtml(content.weekly_volume)}");
    expect(src).toContain("طريقة التقدم:</strong> ${escapeHtml(content.progression)}");
    expect(src).not.toContain("الحجم الأسبوعي:</strong> ${content.weekly_volume}");
    expect(src).not.toContain("طريقة التقدم:</strong> ${content.progression}");
  });

  it("workout day + focus escape (rest-day and training-day headers)", () => {
    expect(src).toContain("<h3>${escapeHtml(d.day)} — راحة </h3>");
    expect(src).toContain("<h3>${escapeHtml(d.day)} — ${escapeHtml(d.focus || \"\")}</h3>");
    expect(src).not.toContain("<h3>${d.day} — راحة </h3>");
    expect(src).not.toContain("<h3>${d.day} — ${d.focus || \"\"}</h3>");
  });

  it("exercise image src escapes (coach-twin parity)", () => {
    expect(src).toContain("<img src=\"${escapeHtml(url)}\"");
    expect(src).not.toContain("<img src=\"${url}\"");
  });

  it("meal-total protein escapes (coach-twin parity) and the helper accepts numbers", () => {
    expect(src).toContain("${escapeHtml(m.total_protein_g || \"\")}");
    expect(src).toContain("function escapeHtml(str: string | number | undefined | null): string");
  });
});

describe("PlansView print builder — the pre-fix fields stay covered (no regression gap)", () => {
  it("the historically-escaped fields keep their escapeHtml wrapper", () => {
    expect(src).toContain("${escapeHtml(plan.title)}");
    expect(src).toContain("${escapeHtml(content.overview)}");
    expect(src).toContain('white-space:pre-line">${escapeHtml(content.overview)}');
    // 2027-01-02: the meal title now rides the display bridge (the stored
    // «سناك» shown as «الوجبة الخفيفة») — the escapeHtml wrapper is intact
    // and still receives a string.
    expect(src).toContain("${escapeHtml(displayMealTitle(m.name))}");
    expect(src).not.toContain("${escapeHtml(m.name)}");
    expect(src).toContain("${escapeHtml(m.time)}");
    expect(src).toContain("${escapeHtml(it.food)}");
    expect(src).toContain("${escapeHtml(it.amount)}");
    expect(src).toContain("${escapeHtml(String(it.calories))}");
    expect(src).toContain('${escapeHtml(it.alternatives) || "—"}');
    expect(src).toContain('${escapeHtml(a.name || "بديل")}');
    expect(src).toContain("${escapeHtml(ex.name)}");
    expect(src).toContain("${escapeHtml(ex.notes)}");
    expect(src).toContain("${escapeHtml(String(ex.sets))}");
    expect(src).toContain("${escapeHtml(String(ex.reps))}");
    expect(src).toContain("${escapeHtml(ex.rest)}");
    expect(src).toContain("${escapeHtml(w.label)}");
    expect(src).toContain("${escapeHtml(w.intent)}");
    expect(src).toContain("${escapeHtml(w.prescription)}");
    expect(src).toContain("${escapeHtml(per.volumeNote)}");
    expect(src).toContain("${escapeHtml(per.warmUp)}");
    expect(src).toContain("${escapeHtml(per.coolDown)}");
    expect(src).toContain("${escapeHtml(md.warning)}");
  });
});
