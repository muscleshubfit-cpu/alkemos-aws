/**
 * TOOL QUICK-ANSWER LINES — SEO_GEO_AUDIT_2026-12 §4-3 (GEO lever 3)
 *
 * «عمّم نمط Answer-First على صفحات الأدوات: أول جملة نصية = الرقم
 * المفتاحي» — measured live 2026-12-28: the five calculators opened with
 * a generic one-line description followed by form labels, so the first
 * text a non-JS crawler (or an answer engine) met carried NO number at
 * all. Each tool now prints ONE answer-first sentence directly under its
 * subtitle.
 *
 * LAW — the numbers are COMPUTED from the same math the tool itself runs
 * (fitness-math for calories, the US Navy tape formula, the 35 ml/kg
 * water rule, the macro presets), on a FIXED reference profile, so the
 * sentence can never drift from the calculator's own result and no
 * figure is ever hand-typed. Arabic copy carries zero Latin letters
 * (the tool-MSA surface law); digits stay Western like every other AR
 * surface. Pure module — client-safe, no React.
 */
import { ACTIVITY_FACTORS, calculateCalorieTargets } from "@/lib/fitness-math";

export type QuickAnswerTool =
  | "calorie-calculator"
  | "bmi-calculator"
  | "macro-calculator"
  | "body-fat-calculator"
  | "water-tracker";

/** Fixed reference profile — the sentence must read identically every render. */
const REFERENCE = { age: 30, weightKg: 75, heightCm: 175 } as const;
/** The macro page's own default preset (balanced 30/40/30) at a round intake. */
const MACRO_REFERENCE_KCAL = 2000;
const MACRO_BALANCED = { protein: 30, carbs: 40, fat: 30 } as const;
/** US Navy tape example (men): height / neck / waist in cm. */
const NAVY_REFERENCE = { heightCm: 175, neckCm: 38, waistCm: 85 } as const;
const WATER_ML_PER_KG = 35;

export type QuickAnswer = { lead: string; text: string };

export function toolQuickAnswer(tool: QuickAnswerTool, lang: "en" | "ar"): QuickAnswer {
  const isAr = lang === "ar";
  const lead = isAr ? "الإجابة السريعة:" : "Quick answer:";
  const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

  switch (tool) {
    case "calorie-calculator": {
      const maintain = calculateCalorieTargets({
        gender: "male",
        age: REFERENCE.age,
        weightKg: REFERENCE.weightKg,
        heightCm: REFERENCE.heightCm,
        activity: "moderate",
        goal: "maintain",
      });
      const lose = calculateCalorieTargets({
        gender: "male",
        age: REFERENCE.age,
        weightKg: REFERENCE.weightKg,
        heightCm: REFERENCE.heightCm,
        activity: "moderate",
        goal: "lose",
      });
      return isAr
        ? {
            lead,
            text: `رجل عمره ${REFERENCE.age} عامًا ووزنه ${REFERENCE.weightKg} كجم وطوله ${REFERENCE.heightCm} سم بنشاط معتدل يحافظ على وزنه عند نحو ${fmt(
              maintain.tdee,
            )} سعرة يوميًا (معادلة ميفلين وسانت جور مضروبة في ${ACTIVITY_FACTORS.moderate})، وعجز يومي قدره 500 سعرة — أي نحو ${fmt(
              lose.target,
            )} سعرة — يُنقص وزنه قرابة نصف كجم كل أسبوع.`,
          }
        : {
            lead,
            text: `A ${REFERENCE.age}-year-old man, ${REFERENCE.weightKg} kg and ${REFERENCE.heightCm} cm with moderate activity maintains weight at about ${fmt(
              maintain.tdee,
            )} kcal a day (Mifflin-St Jeor × ${ACTIVITY_FACTORS.moderate}); a daily 500 kcal deficit — about ${fmt(
              lose.target,
            )} kcal — loses roughly 0.5 kg a week.`,
          };
    }
    case "bmi-calculator": {
      const m = REFERENCE.heightCm / 100;
      const bmi = Math.round((REFERENCE.weightKg / (m * m)) * 10) / 10;
      return isAr
        ? {
            lead,
            text: `مؤشر كتلة الجسم = الوزن بالكيلوجرام ÷ مربع الطول بالمتر، والمدى الصحي له من 18.5 إلى 24.9 — فوزن ${REFERENCE.weightKg} كجم مع طول ${REFERENCE.heightCm} سم يعطي ${bmi}.`,
          }
        : {
            lead,
            text: `BMI = weight in kg ÷ height in metres squared, and the healthy range is 18.5–24.9 — ${REFERENCE.weightKg} kg at ${REFERENCE.heightCm} cm gives ${bmi}.`,
          };
    }
    case "macro-calculator": {
      const cal = MACRO_REFERENCE_KCAL;
      const proteinG = Math.round(Math.round((cal * MACRO_BALANCED.protein) / 100) / 4);
      const carbsG = Math.round(Math.round((cal * MACRO_BALANCED.carbs) / 100) / 4);
      const fatG = Math.round(Math.round((cal * MACRO_BALANCED.fat) / 100) / 9);
      return isAr
        ? {
            lead,
            text: `عند ${fmt(cal)} سعرة يوميًا يقسم التوزيع المتوازن (30% بروتين و40% كربوهيدرات و30% دهون) إلى ${proteinG} جم بروتين و${carbsG} جم كربوهيدرات و${fatG} جم دهون.`,
          }
        : {
            lead,
            text: `At ${fmt(cal)} kcal a day the balanced split (30% protein, 40% carbs, 30% fat) works out to ${proteinG} g protein, ${carbsG} g carbs and ${fatG} g fat.`,
          };
    }
    case "body-fat-calculator": {
      // US Navy tape formula (men) — verbatim from the calculator's own step.
      const { heightCm, neckCm, waistCm } = NAVY_REFERENCE;
      const bf =
        495 /
          (1.0324 - 0.19077 * Math.log10(waistCm - neckCm) + 0.15456 * Math.log10(heightCm)) -
        450;
      const pct = Math.max(2, Math.round(bf * 10) / 10);
      return isAr
        ? {
            lead,
            text: `تُقدّر طريقة الشريط المعتمدة في البحرية الأمريكية نسبة الدهون من الطول ومحيطي الرقبة والخصر (ويُضاف محيط الورك للنساء) — رجل طوله ${heightCm} سم ومحيط رقبته ${neckCm} سم وخصره ${waistCm} سم تُقدَّر نسبة دهونه بنحو ${pct}%.`,
          }
        : {
            lead,
            text: `The US Navy tape method estimates body fat from height, neck and waist (plus hip for women) — a man at ${heightCm} cm with a ${neckCm} cm neck and an ${waistCm} cm waist measures about ${pct}% body fat.`,
          };
    }
    case "water-tracker": {
      const litres = (REFERENCE.weightKg * WATER_ML_PER_KG) / 1000;
      return isAr
        ? {
            lead,
            text: `القاعدة العملية نحو ${WATER_ML_PER_KG} ملليلترًا لكل كيلوجرام من وزن الجسم — فوزن ${REFERENCE.weightKg} كجم يحتاج قرابة ${litres.toFixed(1)} لتر من الماء يوميًا.`,
          }
        : {
            lead,
            text: `The practical rule is about ${WATER_ML_PER_KG} ml per kilogram of body weight — ${REFERENCE.weightKg} kg needs roughly ${litres.toFixed(1)} litres of water a day.`,
          };
    }
  }
}
