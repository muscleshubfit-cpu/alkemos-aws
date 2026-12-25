/**
 * Coach client-plan print/PDF handout regression battery
 * (SITE-WIDE-CONTENT-RENDERING-AUDIT 2026-12-25, owner order — site-wide
 * content rendering audit).
 *
 * The defect (measured against the sibling implementation): PlansView's
 * member-facing print escaped every content field through escapeHtml,
 * while CoachClientView's coach-facing print interpolated the SAME plan
 * fields raw — a coach note / meal item / exercise note containing
 * `<`, `>` or `"` tore the printed handout's HTML apart. The builder now
 * lives in the pure src/lib/coach-plan-print-html.ts and escapes every
 * content-bearing interpolation. These tests pin: (1) poison content
 * never injects markup (no raw `<script>`, no broken attributes, the
 * `<h1>`/`<h3>`/`<tr>` structure stays intact); (2) clean content keeps
 * the exact section structure (brand, overview, meals, days, footer);
 * (3) the escape is the standard 5-entity escapeHtml (PlansView parity).
 */
import { describe, expect, it } from "vitest";
import { buildCoachPlanPrintHtml } from "../coach-plan-print-html";
import type { NutritionPlanContent, WorkoutPlanContent } from "../plan-generator";

/** Meal-plan fixture with HTML-hostile content in EVERY interpolated field. */
function poisonMealContent(): NutritionPlanContent {
 return {
  overview: 'خطة <"قص"> & تحديد مقصود <b>غامق</b>',
  data_analysis: {
   gender: 'ذكر <span onmouseover="alert(1)">',
   weight: '82 <كجم>',
   health: 'حساسية "ألبان"',
   bmr: 1790,
   tdee: 2775,
  },
  daily_calories: 2200,
  macros: { protein_g: 165, carbs_g: 220, fat_g: 61 },
  supplements: [{ name: 'كرياتين "مونوهيدرات"', dose: "<5 جم>", timing: "بعد التمرين", purpose: "طاقة & قوة" }],
  health_notes: ['استشر <طبيبك> قبل "البدء"'],
  water_target: "3.5 لتر <تقريبًا>",
  meals: [
   {
    name: "فطور <مغربي>",
    time: "8:00",
    items: [{ food: 'بيض & جبن', amount: "<100 جم>", calories: 320, alternatives: 'بدائل "متاحة"' }],
    notes: 'ملاحظة <كوتش> & "توقيت"',
    meal_alternatives: [{ name: 'شوفان <باللبن>', items: [], total_calories: 380 }],
   },
  ],
 };
}

/** Workout fixture with HTML-hostile content. */
function poisonWorkoutContent(): WorkoutPlanContent {
 return {
  overview: 'برنامج <"قوة"> & تحمل',
  weekly_volume: "20 <مجموعة>",
  progression: 'زيادة "الحمولة" & 2.5%',
  periodization: {
   weeks: [
    { week: 1, label: "الأسبوع 1", intent: "تأسيس <قاعدة>", prescription: "3×(8-12) & إتقان", isDeload: false },
    { week: 4, label: "الأسبوع 4", intent: "تفريغ", prescription: "خفّف 40%", isDeload: true },
   ],
   volumeNote: "10-20 <مجموعة>",
   warmUp: 'إحماء <5> دقائق',
   coolDown: 'تهدئة "مشي"',
   cardio: { sessionsPerWeek: "2", minutesPerSession: "25", modality: 'مشي <مائل>', placement: 'بعد "التمرين"' },
  },
  days: [
   {
    day: "السبت",
    focus: 'دفع <"صدر">',
    exercises: [
     { name: 'ضغط <صدر> بالبار', sets: 4, reps: "8-10", rest: "90 ث", notes: 'ثبّت & "الكتفين"' },
    ],
   },
  ],
 };
}

describe("coach plan print — poison content never breaks the handout HTML", () => {
 it("a poisoned MEAL plan escapes every field (no raw injection, structure intact)", () => {
  const html = buildCoachPlanPrintHtml({
   title: 'خطة <"تغذية"> & قوة',
   notes: 'ملاحظات <الكوتش> & "مهمة"',
   content: poisonMealContent(),
   isWorkout: false,
   exercises: [],
  });
  // no raw script/attribute injection anywhere
  expect(html).not.toContain("<script");
  expect(html).not.toContain("<b>غامق</b>");
  expect(html).not.toContain('onmouseover="alert(1)"');
  expect(html).not.toContain("<كجم>");
  // the dangerous characters arrive escaped, at their field positions
  expect(html).toContain("&lt;&quot;قص&quot;&gt; &amp; تحديد مقصود");
  expect(html).toContain("&lt;span onmouseover=&quot;alert(1)&quot;&gt;");
  expect(html).toContain("&lt;5 جم&gt;");
  expect(html).toContain("&lt;كوتش&gt; &amp; &quot;توقيت&quot;");
  // the structural skeleton stays exactly one of each
  expect((html.match(/<h1>/g) || []).length).toBe(1);
  expect((html.match(/<h3>/g) || []).length).toBe(1);
  expect((html.match(/<tr>/g) || []).length).toBeGreaterThanOrEqual(2);
  expect(html).toContain("</body></html>");
 });

 it("a poisoned WORKOUT plan escapes exercise notes/names and periodization", () => {
  const html = buildCoachPlanPrintHtml({
   title: "برنامج تمرين",
   notes: null,
   content: poisonWorkoutContent(),
   isWorkout: true,
   exercises: [],
  });
  expect(html).not.toContain("<صدر>");
  expect(html).not.toContain("<مجموعة>");
  expect(html).not.toContain("<قاعدة>");
  expect(html).toContain("&lt;صدر&gt;");
  expect(html).toContain("&lt;مجموعة&gt;");
  expect(html).toContain("&lt;قاعدة&gt;");
  expect(html).toContain("ضغط &lt;صدر&gt; بالبار");
  expect((html.match(/<h3>/g) || []).length).toBe(1); // the day heading
  expect(html).toContain("</body></html>");
 });

 it("the poison title is escaped in BOTH <title> and <h1>", () => {
  const html = buildCoachPlanPrintHtml({
   title: 'خطة <"قيمة">',
   notes: null,
   content: poisonMealContent(),
   isWorkout: false,
   exercises: [],
  });
  expect(html).toContain("<title>خطة &lt;&quot;قيمة&quot;&gt;</title>");
  expect(html).toContain("<h1>خطة &lt;&quot;قيمة&quot;&gt;</h1>");
 });
});

describe("coach plan print — clean content keeps the handout structure", () => {
 it("a clean MEAL plan renders every section (byte-stable skeleton)", () => {
  const html = buildCoachPlanPrintHtml({
   title: "خطة تغذية أسبوعية",
   notes: "التزم بالجرعات",
   content: {
    overview: "خطة متوازنة عالية البروتين.",
    daily_calories: 2200,
    macros: { protein_g: 165, carbs_g: 220, fat_g: 61 },
    meals: [
     {
      name: "الفطور",
      time: "8:00",
      items: [{ food: "بيض", amount: "100 جم", calories: 320, alternatives: "جبن" }],
      notes: "مع القهوة",
     },
    ],
   } as NutritionPlanContent,
   isWorkout: false,
   exercises: [],
  });
  expect(html).toContain("<h1>خطة تغذية أسبوعية</h1>");
  expect(html).toContain("السعرات والماكروز");
  expect(html).toContain("النظام الغذائي");
  expect(html).toContain("<h2> ملاحظات عامة</h2><p>التزم بالجرعات</p>");
  expect(html).toContain("<h3>الفطور <span");
  expect(html).toContain(">بيض<");
  expect(html).toContain("© ");
  expect(html.endsWith("</body></html>")).toBe(true);
 });

 it("a clean WORKOUT plan renders volume, periodization and days", () => {
  const html = buildCoachPlanPrintHtml({
   title: "برنامج 4 أسابيع",
   notes: null,
   content: {
    overview: "برنامج قوة.",
    weekly_volume: "18 مجموعة",
    progression: "زيادة تدريجية",
    days: [
     { day: "السبت", focus: "دفع", exercises: [{ name: "ضغط صدر", sets: 4, reps: "8-10", rest: "90 ث", notes: "ثبّت الكتفين" }] },
     { day: "الأحد", focus: "راحة", isRest: true, exercises: [] },
    ],
   } as WorkoutPlanContent,
   isWorkout: true,
   exercises: [],
  });
  expect(html).toContain("الحجم والتقدم");
  expect(html).toContain("البرنامج الأسبوعي");
  expect(html).toContain("<h3>السبت — دفع</h3>");
  expect(html).toContain("<h3>الأحد — راحة </h3>");
  expect(html).toContain("<strong>ضغط صدر</strong>");
 });
});
