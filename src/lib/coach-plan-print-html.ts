/**
 * src/lib/coach-plan-print-html.ts — the coach client-plan print/PDF
 * handout builder (SITE-WIDE-CONTENT-RENDERING-AUDIT 2026-12-25).
 *
 * THE DEFECT THIS CLOSES (measured against the sibling implementation):
 * PlansView.tsx's member-facing print builds its window HTML through
 * `escapeHtml(...)` on every content field, while CoachClientView.tsx's
 * coach-facing print interpolated the SAME plan fields RAW — a coach
 * note / meal item / exercise note containing `<`, `>` or `"` tore the
 * printed handout's HTML apart (invalid structure in the print window;
 * markup injection from stored plan content). The builder moved VERBATIM
 * from the component closure into this pure, directive-free module (the
 * repo's established extraction pattern — e.g. ./blog-search.ts) so it
 * is unit-testable, and EVERY content-bearing interpolation is now
 * escaped with the same helper PlansView uses. Structural literals
 * (labels, CSS, fixed Arabic section headings, the footer) stay literal
 * by design.
 *
 * Pure leaf: no React, no window access — the component keeps ownership
 * of window.open/document.write/print; this module only builds the
 * string. `displayCalories` (nutrition-totals, the shared pure math)
 * and `getExerciseImages` (exercise-images, pure URL builder) are the
 * only runtime imports.
 */
import { displayCalories } from "@/lib/nutrition-totals";
import { getExerciseImages } from "@/lib/exercise-images";
import type { ExerciseMini } from "@/lib/exercises-shared";
import type { PlanContent } from "@/lib/data/plans";

/** Escape HTML special characters (the PlansView print helper, verbatim). */
function escapeHtml(str: string | number | undefined | null): string {
 return String(str ?? "")
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#39;");
}

export type CoachPlanPrintInput = {
 /** Plan title (the component's editable `title` state). */
 title: string;
 /** General notes (the component's `notes` state). */
 notes: string | null | undefined;
 /** The plan's content JSON (meal plan or workout plan). */
 content: PlanContent | null;
 /** True when the plan type is "workout". */
 isWorkout: boolean;
 /** The lazy-loaded exercise mini records (for print images). */
 exercises: ExerciseMini[];
};

/**
 * Build the complete print-window HTML document for a coach client plan.
 * Byte-compatible with the pre-fix builder for HTML-clean content — the
 * ONLY behavioral change is that content fields are HTML-escaped.
 */
export function buildCoachPlanPrintHtml(input: CoachPlanPrintInput): string {
 const { title, notes, content: c, isWorkout, exercises: EXERCISES } = input;
 let html = `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
 *{box-sizing:border-box}
 body{font-family:'Cairo',sans-serif;padding:32px;color:#141414;margin:0;line-height:1.7}
 h1{font-size:24px;margin:0 0 6px;color:#1F8FFF}
 h2{font-size:18px;margin:20px 0 10px;border-bottom:2px solid #1F8FFF;padding-bottom:4px}
 h3{font-size:15px;margin:14px 0 6px}
 p{color:#333}
 table{width:100%;border-collapse:collapse;margin:8px 0 16px;font-size:13px}
 th,td{border:1px solid #e2e2e2;padding:8px 10px;text-align:right}
 th{background:#f4f9ff;color:#1F8FFF;font-weight:700}
 tr:nth-child(even){background:#fafafa}
 .brand{display:flex;align-items:center;gap:8px;margin-bottom:16px;border-bottom:3px solid #1F8FFF;padding-bottom:12px}
 .brand-logo{width:36px;height:36px;background:#1F8FFF;border-radius:8px;display:flex;align-items:center;justify-content:center;color:white;font-weight:800;font-size:14px}
 .brand-name{font-size:18px;font-weight:800;color:#1F8FFF}
 .brand-tag{font-size:11px;color:#666;margin-top:2px}
 .stats{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
 .stat{background:#f0f7ff;padding:10px 18px;border-radius:10px;font-weight:700;text-align:center;min-width:80px}
 .stat-label{font-size:10px;color:#666;display:block;font-weight:400}
 .stat-value{font-size:18px;color:#1F8FFF}
 .analysis{background:#f9f9f9;border-radius:10px;padding:14px;margin:12px 0;font-size:12px}
 .analysis-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
 .analysis-item{padding:4px 0}
 .analysis-label{color:#666}
 .supplement{background:#fff;border:1px solid #e2e2e2;border-radius:8px;padding:10px;margin:6px 0;font-size:12px}
 .supplement-name{font-weight:700;color:#1F8FFF}
 .health-note{display:flex;gap:6px;margin:4px 0;font-size:12px}
 .health-note:before{content:"•";color:#1F8FFF}
 .meal-total{background:#f0f7ff;font-weight:700}
 .meal-total td{border-top:2px solid #1F8FFF}
 .rest-day{background:#fff3cd;text-align:center;padding:20px;font-style:italic;color:#856404}
 .footer{margin-top:30px;border-top:1px solid #e2e2e2;padding-top:12px;font-size:11px;color:#999;text-align:center}
 @media print{body{padding:20px}}
</style></head><body>
<div class="brand">
 <div class="brand-logo">MH</div>
 <div>
 <div class="brand-name">Alkemos</div>
 <div class="brand-tag">مدرب أونلاين للتغذية واللياقة | alkemos.com</div>
 </div>
</div>
<h1>${escapeHtml(title)}</h1>`;

 // Overview
 if (c?.overview) {
  html += `<p style="white-space:pre-line">${escapeHtml(c.overview)}</p>`;
 }

 if (!isWorkout && c && "meals" in c) {
 // Data analysis
 if (c.data_analysis) {
  const da = c.data_analysis;
  html += `<h2> تحليل البيانات</h2><div class="analysis"><div class="analysis-grid">`;
  if (da.gender) html += `<div class="analysis-item"><span class="analysis-label">الجنس:</span> ${escapeHtml(da.gender)}</div>`;
  if (da.weight) html += `<div class="analysis-item"><span class="analysis-label">الوزن:</span> ${escapeHtml(da.weight)}</div>`;
  if (da.height) html += `<div class="analysis-item"><span class="analysis-label">الطول:</span> ${escapeHtml(da.height)}</div>`;
  if (da.age) html += `<div class="analysis-item"><span class="analysis-label">العمر:</span> ${escapeHtml(da.age)}</div>`;
  if (da.neck) html += `<div class="analysis-item"><span class="analysis-label">الرقبة:</span> ${escapeHtml(da.neck)}</div>`;
  if (da.waist) html += `<div class="analysis-item"><span class="analysis-label">الخصر:</span> ${escapeHtml(da.waist)}</div>`;
  if (da.hip) html += `<div class="analysis-item"><span class="analysis-label">الورك:</span> ${escapeHtml(da.hip)}</div>`;
  if (da.activity) html += `<div class="analysis-item"><span class="analysis-label">النشاط:</span> ${escapeHtml(da.activity)}</div>`;
  if (da.health) html += `<div class="analysis-item"><span class="analysis-label">الصحة:</span> ${escapeHtml(da.health)}</div>`;
  if (da.body_fat_pct) html += `<div class="analysis-item"><span class="analysis-label">نسبة الدهون:</span> ${escapeHtml(da.body_fat_pct)}</div>`;
  if (da.bmr) html += `<div class="analysis-item"><span class="analysis-label">BMR:</span> ~${escapeHtml(da.bmr)} سعرة</div>`;
  if (da.tdee) html += `<div class="analysis-item"><span class="analysis-label">TDEE:</span> ~${escapeHtml(da.tdee)} سعرة</div>`;
  html += `</div></div>`;
 }

 // Macros
 const printCals = displayCalories(c);
 if (printCals > 0 || c.macros) {
  html += `<h2> السعرات والماكروز</h2><div class="stats">`;
  if (printCals > 0) html += `<div class="stat"><span class="stat-label">السعرات اليومية (مجموع الوجبات)</span><span class="stat-value">${escapeHtml(printCals)}</span></div>`;
  if (c.macros?.protein_g) html += `<div class="stat"><span class="stat-label">بروتين</span><span class="stat-value">${escapeHtml(c.macros.protein_g)}جم</span></div>`;
  if (c.macros?.carbs_g) html += `<div class="stat"><span class="stat-label">كربوهيدرات</span><span class="stat-value">${escapeHtml(c.macros.carbs_g)}جم</span></div>`;
  if (c.macros?.fat_g) html += `<div class="stat"><span class="stat-label">دهون</span><span class="stat-value">${escapeHtml(c.macros.fat_g)}جم</span></div>`;
  html += `</div>`;
 }

 // Supplements
 if ((c.supplements?.length ?? 0) > 0) {
  html += `<h2> المكملات والتوصيات الصحية</h2>`;
  for (const s of c.supplements ?? []) {
  html += `<div class="supplement"><div class="supplement-name">${escapeHtml(s.name)}</div>`;
  if (s.dose) html += `<div>الجرعة: ${escapeHtml(s.dose)}</div>`;
  if (s.timing) html += `<div>الموعد: ${escapeHtml(s.timing)}</div>`;
  if (s.purpose) html += `<div>الهدف: ${escapeHtml(s.purpose)}</div>`;
  html += `</div>`;
  }
 }

 // Health notes
 if ((c.health_notes?.length ?? 0) > 0) {
  html += `<h2> توصيات صحية خاصة</h2>`;
  for (const n of c.health_notes ?? []) {
  html += `<div class="health-note">${escapeHtml(n)}</div>`;
  }
 }

 // Water target
 if (c.water_target) {
  html += `<h2> استهلاك الماء</h2><p>${escapeHtml(c.water_target)}</p>`;
 }

 // Meals
 if (!isWorkout && c && "meals" in c && c.meals?.length > 0) {
  html += `<h2> النظام الغذائي</h2>`;
  for (const m of c.meals) {
  html += `<h3>${escapeHtml(m.name)}${m.time ? ` <span style="font-size:11px;color:#666;font-weight:400">${escapeHtml(m.time)}</span>` : ""}</h3>`;
  html += `<table><tr><th style="width:30px">#</th><th>المكون</th><th>الكمية</th><th>السعرات</th><th>البدائل</th></tr>`;
  (m.items || []).forEach((it, i) => {
  html += `<tr><td>${i + 1}</td><td>${escapeHtml(it.food)}</td><td>${escapeHtml(it.amount)}</td><td>${escapeHtml(it.calories)}</td><td style="font-size:11px;color:#666">${escapeHtml(it.alternatives) || "—"}</td></tr>`;
  });
  if (m.total_calories || m.total_protein_g) {
  html += `<tr class="meal-total"><td colspan="3">إجمالي الوجبة: ~${m.total_calories || (m.items || []).reduce((s, i) => s + (i.calories || 0), 0)} سعرة</td><td>${escapeHtml(m.total_protein_g || "")} ${m.total_protein_g ? "جم بروتين" : ""}</td><td></td></tr>`;
  }
  html += `</table>`;
  if (m.notes) html += `<p style="font-size:12px;color:#666"> ${escapeHtml(m.notes)}</p>`;
  // NUT-1: the whole-meal alternatives ride the coach print export too.
  if (Array.isArray(m.meal_alternatives) && m.meal_alternatives.length > 0) {
  html += `<p style="font-size:12px;color:#666">بدائل الوجبة الكاملة: ${m.meal_alternatives
  .map((a) => `${escapeHtml(a.name || "بديل")}${typeof a.total_calories === "number" && a.total_calories > 0 ? ` (~${a.total_calories} سعرة)` : ""}`)
  .join(" • ")}</p>`;
  }
  }
 }
 } else if (isWorkout && c && "days" in c) {
 // Workout volume + progression
 if (c.weekly_volume || c.progression) {
  html += `<h2> الحجم والتقدم</h2>`;
  if (c.weekly_volume) html += `<p><strong>الحجم الأسبوعي:</strong> ${escapeHtml(c.weekly_volume)}</p>`;
  if (c.progression) html += `<p><strong>طريقة التقدم:</strong> ${escapeHtml(c.progression)}</p>`;
 }
 // WOR-7 / P2-1: the deterministic 4-week training-intelligence stamp
 // rides the coach print/PDF export too (server constants — the same
 // block the modal renders, so the coach's printed handout carries the
 // full multi-week program).
 const per = c.periodization;
 if (per && Array.isArray(per.weeks) && per.weeks.length > 0) {
  html += `<h2> التدرج عبر 4 أسابيع</h2>`;
  html += `<table><tr><th style="width:110px">الأسبوع</th><th>التوجيه</th></tr>`;
  for (const w of per.weeks) {
  html += `<tr><td><strong>${escapeHtml(w.label)}${w.isDeload ? " — استشفاء" : ""}</strong><br><span style="font-size:11px;color:#666">${escapeHtml(w.intent)}</span></td><td style="font-size:12px">${escapeHtml(w.prescription)}</td></tr>`;
  }
  html += `</table>`;
  if (per.volumeNote) html += `<p><strong>نطاقات الحجم:</strong> ${escapeHtml(per.volumeNote)}</p>`;
  if (per.warmUp) html += `<p><strong>الإحماء:</strong> ${escapeHtml(per.warmUp)}</p>`;
  if (per.coolDown) html += `<p><strong>التهدئة:</strong> ${escapeHtml(per.coolDown)}</p>`;
  if (per.cardio) {
  html += `<p><strong>الكارديو حسب الهدف:</strong> ${escapeHtml(per.cardio.sessionsPerWeek)} × ${escapeHtml(per.cardio.minutesPerSession)} دقيقة · ${escapeHtml(per.cardio.modality)} · ${escapeHtml(per.cardio.placement)}</p>`;
  }
 }
 // Days
 html += `<h2> البرنامج الأسبوعي</h2>`;
 for (const d of c.days) {
  if (d.isRest) {
  html += `<h3>${escapeHtml(d.day)} — راحة </h3><div class="rest-day">يوم راحة — استشفِ وارتاح. اشرب ماء كافي ونم 7-9 ساعات.</div>`;
  } else {
  html += `<h3>${escapeHtml(d.day)} — ${escapeHtml(d.focus || "")}</h3>`;
  html += `<table><tr><th style="width:30px">#</th><th>التمرين</th><th>مجموعات</th><th>تكرارات</th><th>راحة</th></tr>`;
  (d.exercises || []).forEach((ex, i) => {
  // Find exercise in library for images
  const exLib = EXERCISES.find((e) => e.slug === ex.exerciseSlug || e.nameEn === ex.name || e.nameEn?.toLowerCase() === ex.name?.toLowerCase());
  const exImages = exLib ? getExerciseImages(exLib.imageKey) : [];
  let imgHtml = "";
  if (exImages.length > 0) {
  imgHtml = `<div style="display:flex;gap:4px;margin-bottom:4px">`;
  exImages.slice(0, 2).forEach((url: string) => {
  imgHtml += `<img src="${escapeHtml(url)}" alt="${escapeHtml(ex.name)}" style="width:60px;height:60px;object-fit:contain;border:1px solid #e2e2e2;border-radius:6px;background:#fafafa" onerror="this.style.display='none'">`;
  });
  imgHtml += `</div>`;
  }
  html += `<tr><td>${i + 1}</td><td>${imgHtml}<strong>${escapeHtml(ex.name)}</strong>${ex.notes ? `<br><span style="font-size:11px;color:#666">${escapeHtml(ex.notes)}</span>` : ""}</td><td style="color:#0071e3;font-weight:700">${escapeHtml(ex.sets)}</td><td style="color:#34c759;font-weight:700">${escapeHtml(ex.reps)}</td><td style="color:#ff9500;font-weight:700">${escapeHtml(ex.rest)}</td></tr>`;
  });
  html += `</table>`;
  }
 }
 }

 // General notes
 if (notes && notes !== "Generated by AI" && notes !== "Coach-added (structured)") {
  html += `<h2> ملاحظات عامة</h2><p>${escapeHtml(notes)}</p>`;
 }

 html += `<div class="footer">© ${new Date().getFullYear()} Alkemos | alkemos.com<br>هذا التقرير مُعد لأغراض إرشادية — يُرجى استشارة طبيب مختص قبل بدء أي نظام غذائي أو تناول مكملات.</div>`;
 html += `</body></html>`;
 return html;
}
