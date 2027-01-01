"use client";

// WORKOUT-PLANNER — RESOURCES-UNIFY-INPLACE-USE (2026-12-11, owner order
// «نفّذ مرحلة التوسع الشامل لتجربة الإضافة والاستخدام داخل Alkemos»):
// the manual workout planner — the /meal-planner TWIN for the training
// domain. The exercise library's «أضِف إلى خطة التمرين» buttons, the
// program pages' «ابدأ هذا البرنامج», and this page's own search all
// converge on ONE draft (mhe:workout-planner-draft — the exact shape
// workout-inplace-add.ts appends to), so every add surface and the
// builder share the SAME data path (the foods unify law, translated
// to training).
//
// ARCHITECTURE (mirroring meal-planner one-for-one):
//   • draft restore on mount (lazy useState) + debounced 500ms persist;
//   • ?add=exercise:<slug> one-shot deep link (fetched from
//     /api/exercises-search?slug=, appended to the FIRST day, param
//     stripped after — the planner's own ?add= law);
//   • in-page exercise search through /api/exercises-search?q= (SERVER-
//     side over the 868-exercise library — the bundle law);
//   • days CRUD with tier caps (workoutPlannerMaxDays — the meal
//     planner's own values, translated);
//   • items carry name + exerciseSlug + sets/reps (the member edits
//     sets/reps inline — the library documents no prescription);
//   • save → POST /api/tools/save-workout-plan (login gate + ≥1 item +
//     tier caps, the meal-planner save law);
//   • JSON export tier-gated (workoutPlannerExport — the PHASE-69 law).
//
// WHAT IT HONESTLY DOES NOT DO (no invented features): no per-session
// set/rep logging (the /workout-tracker page's documented scope), no
// rest timers, no AI generation (that's /ai-workout-planner — linked).

import { useState, useEffect } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { useNav } from "@/hooks/use-nav";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AdSenseAd } from "@/components/AdSenseAd";
import { OtherTools } from "@/components/OtherTools";
import { ShareButtons } from "@/components/ShareButtons";
import { ReviewInviteCard } from "@/components/ReviewInviteCard";
import { SessionBasketBar } from "@/components/foods/SessionBasketBar";
// SEO-GEO-PHASE2 (SEO_GEO_AUDIT_2026-12 P1-6): the deep reference layer
// every standalone tool page carries (§12.19 P1-6) — this page shipped
// as a bare interactive tool (513 visible words, zero H2) and now gains
// the calculator.net-standard reference below it.
import { ToolReferenceContent } from "@/components/ToolReferenceContent";
import { WORKOUT_PLANNER_CONTENT } from "@/lib/content/workout-planner";
import {
  Plus,
  Trash2,
  Search,
  Loader2,
  Bookmark,
  Check,
  Download,
  X,
  Dumbbell,
} from "lucide-react";
import { toast } from "sonner";
import { getLimits, type MembershipTier } from "@/lib/memberships";
import { fireOncePerSession, trackGa4Event } from "@/lib/analytics";

// Content-strategy terminology law: bare Latin tier slugs never appear
// inside Arabic sentences — map to the canonical AR tier names.
const TIER_NAME_AR: Record<MembershipTier, string> = {
  free: "مجاني",
  premium: "بريميوم",
  pro: "برو",
  coaching: "التدريب الأونلاين",
};

// ===== Types =====

type WorkoutItem = {
  id: string;
  name: string;
  exerciseSlug: string | null;
  sets: number;
  reps: string;
};

type WorkoutDay = {
  id: string;
  name: string;
  items: WorkoutItem[];
};

type SearchRow = {
  slug: string;
  nameAr: string;
  nameEn: string;
};

// ===== Helpers =====

const newId = () =>
  Math.random().toString(36).slice(2, 9) + Date.now().toString(36);

const DAY_NAME_PRESETS_AR = ["يوم 1: دفع", "يوم 2: سحب", "يوم 3: أرجل", "يوم 4: دفع", "يوم 5: سحب", "يوم 6: أرجل", "يوم 7: راحة"];
const DAY_NAME_PRESETS_EN = ["Day 1: Push", "Day 2: Pull", "Day 3: Legs", "Day 4: Push", "Day 5: Pull", "Day 6: Legs", "Day 7: Rest"];

// ===== Main Component =====

export default function WorkoutPlannerPage() {
  const { lang } = useI18n();
  const { profile } = useAuth();
  const { navigate } = useNav();
  const isAr = lang === "ar";

  // Resolve tier + limits (the meal-planner law)
  const [tier, setTier] = useState<MembershipTier>("free");
  const limits = getLimits(tier);
  const maxDays = limits.workoutPlannerMaxDays;
  const maxSaved = limits.workoutPlannerMaxSaved;

  useEffect(() => {
    if (!profile) return;
    if (profile.role !== "client") {
      setTier("coaching");
      return;
    }
    import("@/lib/data")
      .then(({ getSubscriptionForClient }) => getSubscriptionForClient(profile.id))
      .then((sub: { tier?: string | null } | null) => {
        if (sub?.tier && ["free", "premium", "pro", "coaching"].includes(sub.tier)) {
          setTier(sub.tier as MembershipTier);
        }
      });
  }, [profile]);

  const DRAFT_KEY = "mhe:workout-planner-draft";

  // Days state — start with 1 empty day OR restore from localStorage
  const [days, setDays] = useState<WorkoutDay[]>(() => {
    if (typeof window === "undefined") {
      return [{ id: newId(), name: isAr ? "يوم 1" : "Day 1", items: [] }];
    }
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.days && Array.isArray(parsed.days) && parsed.days.length > 0) {
          return parsed.days;
        }
      }
    } catch {}
    return [{ id: newId(), name: isAr ? "يوم 1" : "Day 1", items: [] }];
  });
  const [planTitle, setPlanTitle] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.planTitle) return parsed.planTitle;
      }
    } catch {}
    return "";
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Debounced save to localStorage (the M43 law)
  useEffect(() => {
    const timeout = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ days, planTitle }));
      } catch {}
    }, 500);
    return () => clearTimeout(timeout);
  }, [days, planTitle]);

  const addItemToDay = (dayId: string, item: WorkoutItem) => {
    // ORGANIC-GROWTH-P0-G (08-§4): tool_result — the planner's REAL
    // result moment is the first exercise actually added. Once per
    // session; tool + lang only (zero PII).
    fireOncePerSession("tool_result:workout-planner", () =>
      trackGa4Event("tool_result", { tool: "workout-planner", lang }),
    );
    setDays(
      days.map((d) => (d.id === dayId ? { ...d, items: [...d.items, item] } : d)),
    );
  };

  // ?add=exercise:<slug> — the one-shot deep link (the library/detail
  // buttons' landing spot when a member arrives by link). The exercise
  // is fetched and ADDED to the first day right away with a neutral
  // 3×8-12 STARTING POINT the member is ASKED to adjust (the library
  // documents no prescription — the honest note says so). One-shot:
  // stripped after the add. A FAILED fetch is SHOWN, never silent.
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const add = sp.get("add");
    if (!add) return;
    sp.delete("add");
    const qs = sp.toString();
    window.history.replaceState(
      null,
      "",
      window.location.pathname + (qs ? `?${qs}` : "") + window.location.hash,
    );

    const sep = add.indexOf(":");
    const kind = sep > 0 ? add.slice(0, sep) : "";
    const ref = sep > 0 ? add.slice(sep + 1) : "";
    if (!ref || kind !== "exercise") return;

    let cancelled = false;
    (async () => {
      const failToast = () =>
        toast.error(
          isAr
            ? "تعذّر جلب التمرين المحدد. جرّب مرة أخرى أو ابحث عنه داخل الصفحة وأضفه"
            : "Couldn't load the selected exercise. Try again or add it through the search on this page",
        );
      try {
        const res = await fetch(
          `/api/exercises-search?slug=${encodeURIComponent(ref)}`,
        );
        if (!res.ok || cancelled) {
          if (!cancelled) failToast();
          return;
        }
        const data = (await res.json()) as { exercises?: SearchRow[] };
        const row = data.exercises?.[0];
        if (cancelled || !row) {
          if (!cancelled) failToast();
          return;
        }
        const day = days[0];
        if (!day) return;
        addItemToDay(day.id, {
          id: newId(),
          name: isAr ? row.nameAr : row.nameEn,
          exerciseSlug: row.slug,
          // A neutral starting point the member owns — the honest note
          // accompanies it (the library documents no prescription).
          sets: 3,
          reps: "8-12",
        });
        toast.message(
          isAr
            ? `أُضيف «${isAr ? row.nameAr : row.nameEn}» إلى «${day.name}» بنقطة بداية 3×8-12. عدّل المجموعات والتكرارات كما تريد (المكتبة لا تفرض جرعات)`
            : `Added "${row.nameEn}" to "${day.name}" at a 3×8-12 starting point. Adjust sets and reps as you like (the library does not prescribe doses)`,
        );
      } catch {
        if (!cancelled) failToast();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const removeItem = (dayId: string, itemId: string) => {
    setDays(
      days.map((d) =>
        d.id === dayId ? { ...d, items: d.items.filter((i) => i.id !== itemId) } : d,
      ),
    );
  };

  const updateItem = (dayId: string, itemId: string, patch: Partial<WorkoutItem>) => {
    setDays(
      days.map((d) =>
        d.id === dayId
          ? {
              ...d,
              items: d.items.map((i) => (i.id === itemId ? { ...i, ...patch } : i)),
            }
          : d,
      ),
    );
  };

  const addDay = () => {
    if (maxDays !== null && days.length >= maxDays) {
      toast.error(
        isAr
          ? `الحد الأقصى لحسابك ${maxDays} أيام`
          : `Max ${maxDays} days for your tier`,
      );
      return;
    }
    const idx = days.length;
    const preset =
      (isAr ? DAY_NAME_PRESETS_AR : DAY_NAME_PRESETS_EN)[idx] ||
      (isAr ? `يوم ${idx + 1}` : `Day ${idx + 1}`);
    setDays([...days, { id: newId(), name: preset, items: [] }]);
  };

  const removeDay = (dayId: string) => {
    setDays(days.filter((d) => d.id !== dayId));
  };

  const renameDay = (dayId: string, name: string) => {
    setDays(days.map((d) => (d.id === dayId ? { ...d, name } : d)));
  };

  // ===== Totals =====
  const dayTotals = days.map((d) => ({
    exercises: d.items.length,
    sets: d.items.reduce((acc, i) => acc + (i.sets > 0 ? i.sets : 0), 0),
  }));
  const grandTotal = dayTotals.reduce(
    (acc, t) => ({ exercises: acc.exercises + t.exercises, sets: acc.sets + t.sets }),
    { exercises: 0, sets: 0 },
  );

  // ===== Save =====
  const handleSave = async () => {
    if (!profile) {
      toast.error(isAr ? "سجّل الدخول للحفظ" : "Log in to save");
      navigate("auth", { mode: "login" });
      return;
    }
    const hasItems = days.some((d) => d.items.length > 0);
    if (!hasItems) {
      toast.error(
        isAr ? "أضِف تمرينًا واحدًا على الأقل" : "Add at least one exercise",
      );
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/tools/save-workout-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: planTitle || (isAr ? "خطة تمارين" : "Workout Plan"),
          plan_data: {
            days: days
              .filter((d) => d.items.length > 0)
              .map((d) => ({
                name: d.name,
                items: d.items.map((i) => ({
                  name: i.name,
                  exerciseSlug: i.exerciseSlug,
                  sets: i.sets,
                  reps: i.reps,
                })),
              })),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "Limit reached") {
          toast.error(
            isAr
              ? `وصلت إلى حد الحفظ (${data.limit}). طوّر باقتك للمزيد.`
              : `Save limit reached (${data.limit}). Upgrade for more.`,
          );
        } else if (data.error === "Too many days") {
          toast.error(
            isAr
              ? `الحد الأقصى لحسابك ${data.limit} أيام`
              : `Max ${data.limit} days for your tier`,
          );
        } else if (data.error === "Could not verify limit") {
          // FAIL-CLOSED (corrective review 2026-12-11): the server could
          // not read the saved-plan count — the save was refused so the
          // cap is never guessed. Tell the member honestly.
          toast.error(
            isAr
              ? "تعذّر التحقق من حد الحفظ الآن — لم يُحفظ شيء. أعد المحاولة بعد قليل."
              : "Could not verify your save limit right now — nothing was saved. Please try again shortly.",
          );
        } else {
          toast.error(data.error || (isAr ? "فشل الحفظ" : "Failed to save"));
        }
        return;
      }
      setSaved(true);
      // ORGANIC-GROWTH-P0-G (08-§4): save_result — ONLY after the server
      // confirmed the plan row. tool + lang only (zero PII).
      trackGa4Event("save_result", { tool: "workout-planner", lang });
      toast.success(isAr ? "تم حفظ الخطة ✅" : "Plan saved ✅");
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : isAr ? "فشل الحفظ" : "Failed to save",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadJson = () => {
    // The PHASE-69 gate law: JSON export is PREMIUM+ (the meal planner's
    // mealPlannerExport twin).
    if (!limits.workoutPlannerExport) {
      toast.error(
        isAr
          ? "التصدير متاح في باقات بريميوم وبرو وما فوقها. طوّر باقتك للمتابعة."
          : "Export is available on Premium and Pro. Upgrade to continue.",
      );
      navigate("memberships");
      return;
    }
    const exportData = {
      tool: "workout-planner",
      title: planTitle || (isAr ? "خطة تمارين" : "Workout Plan"),
      date: new Date().toISOString(),
      totals: grandTotal,
      days: days.filter((d) => d.items.length > 0),
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `workout-plan-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(isAr ? "تم التحميل" : "Downloaded");
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SiteHeader variant="landing" />

      <main className="mx-auto max-w-4xl px-4 py-12 md:py-16">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
            {isAr ? "مخطط التمارين" : "Workout Planner"}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-base font-normal text-[var(--muted-foreground)] md:text-lg">
            {isAr
              ? "ابنِ خطة تمارينك يومًا بعد يوم من مكتبة تضم 868+ تمرينًا، أو ابدأ من برنامج جاهز بنقرة واحدة، وحدّد المجموعات والتكرارات بنفسك. ثم احفظ الخطة وارجع إليها في ملفك الشخصي."
              : "Build your workout plan day by day from a library of 868+ exercises, or start from a ready-made program in one click and set your own sets and reps. Then save the plan and come back to it in your profile."}
          </p>
          {/* Tier badge (the meal-planner law) */}
          <div className="seal-chip mt-4 inline-flex items-center gap-2">
            <Dumbbell className="h-3.5 w-3.5 text-[var(--muted-2)]" />
            {isAr ? "عضويتك" : "Your plan"}: <span className="font-semibold">{isAr ? TIER_NAME_AR[tier] : tier}</span>
            {" · "}
            {maxDays === null
              ? isAr ? "أيام غير محدودة" : "unlimited days"
              : isAr ? `${maxDays} أيام كحد أقصى` : `max ${maxDays} days`}
            {" · "}
            {maxSaved === null
              ? isAr ? "حفظ غير محدود" : "unlimited saves"
              : isAr ? `${maxSaved} حفظ` : `${maxSaved} saves`}
          </div>
        </div>

        {/* The session basket bar — the live ledger + review chip (the
            unified surface across both libraries). */}
        <SessionBasketBar lang={lang} />

        {/* Plan title + actions */}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <input
            value={planTitle}
            onChange={(e) => setPlanTitle(e.target.value)}
            placeholder={isAr ? "اسم الخطة (اختياري)" : "Plan name (optional)"}
            className="flex-1 min-w-[200px] rounded-full border border-[var(--edge)] bg-[var(--card)] px-5 py-2.5 text-sm font-normal outline-none focus:border-[var(--chrome-edge)]"
          />
          <button
            onClick={addDay}
            disabled={maxDays !== null && days.length >= maxDays}
            className="btn-chrome inline-flex items-center gap-2 px-5 py-2.5 text-sm disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {isAr ? "يوم جديد" : "Add day"}
          </button>
        </div>

        {/* Days list */}
        <div className="mt-6 space-y-4">
          {days.map((day, idx) => (
            <DayCard
              key={day.id}
              day={day}
              index={idx}
              totals={dayTotals[idx]}
              isAr={isAr}
              onRename={(name) => renameDay(day.id, name)}
              onRemove={() => removeDay(day.id)}
              canRemove={days.length > 1}
              onAddItem={(item) => addItemToDay(day.id, item)}
              onRemoveItem={(itemId) => removeItem(day.id, itemId)}
              onUpdateItem={(itemId, patch) => updateItem(day.id, itemId, patch)}
            />
          ))}
        </div>

        {/* Grand total */}
        <div className="mt-8 rounded-[var(--radius-chrome)] bg-black p-6 text-white md:p-8">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold tracking-tight">
              {isAr ? "الإجمالي الكلي" : "Grand Total"}
            </h3>
            <span className="text-xs font-normal text-gray-400">
              {days.length} {isAr ? "أيام" : "days"}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-2xl font-semibold">{grandTotal.exercises}</p>
              <p className="text-xs text-gray-400">{isAr ? "تمرين" : "exercises"}</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-2xl font-semibold">{grandTotal.sets}</p>
              <p className="text-xs text-gray-400">{isAr ? "مجموعة" : "total sets"}</p>
            </div>
          </div>
        </div>

        {/* Save + Download (the meal-planner save law) */}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            onClick={handleSave}
            disabled={saving || saved}
            className="btn-chrome inline-flex items-center gap-2 px-5 py-2.5 text-sm disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : saved ? (
              <Check className="h-4 w-4" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
            {saved
              ? isAr ? "تم الحفظ" : "Saved"
              : isAr ? "حفظ الخطة" : "Save plan"}
          </button>
          <button
            onClick={handleDownloadJson}
            className="btn-outline inline-flex items-center gap-2 px-5 py-2.5 text-sm"
          >
            <Download className="h-4 w-4" />
            {isAr ? "تحميل JSON" : "Download JSON"}
          </button>
        </div>

        {/* Where the plan lives on (the destinations law) */}
        <div className="mt-6 rounded-3xl border border-[var(--edge)] bg-[var(--tint)] p-6 text-center">
          <p className="text-base font-normal text-[var(--text)]">
            {isAr
              ? "تظهر خطتك المحفوظة في ملفك الشخصي بجانب خطط وجباتك. وتوليد خطة كاملة بالذكاء الاصطناعي في ثوانٍ متاح لمشتركي بريميوم وما فوقها."
              : "Your saved plan appears in your profile next to your meal plans. Generating a full plan with AI in seconds is available to subscribers on Premium and above."}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={isAr ? "/ar/ai-workout-planner" : "/ai-workout-planner"}
              className="btn-chrome px-6 py-2.5 text-sm"
            >
              {isAr ? "مخطط التمارين بالذكاء الاصطناعي ›" : "AI Workout Planner ›"}
            </Link>
          </div>
        </div>

        {/* The sources (the cross-links law — where the adds come from) */}
        <div className="marble-card mt-6 p-5 md:p-6">
          <h3 className="text-lg font-semibold tracking-tight text-[var(--text)]">
            {isAr ? "أضِف تمارينك من المكتبة أو البرامج أو صفحات العضلات" : "Add exercises from the library, the programs, or the muscle pages"}
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <a
              href={isAr ? "/ar/exercises" : "/exercises"}
              className="rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-4 text-sm font-medium transition-colors hover:border-[var(--chrome-edge)]"
            >
              {isAr ? "مكتبة التمارين (868+)" : "Exercise Library (868+)"}
              <span className="mt-1 block text-xs font-normal text-[var(--muted-foreground)]">
                {isAr ? "زر «أضِف إلى خطة التمرين» على كل بطاقة" : "the add button on every card"}
              </span>
            </a>
            <a
              href={isAr ? "/ar/programs" : "/programs"}
              className="rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-4 text-sm font-medium transition-colors hover:border-[var(--chrome-edge)]"
            >
              {isAr ? "البرامج الجاهزة" : "Ready Programs"}
              <span className="mt-1 block text-xs font-normal text-[var(--muted-foreground)]">
                {isAr ? "«ابدأ هذا البرنامج» بزر واحد" : "start a whole program with one click"}
              </span>
            </a>
            <a
              href={isAr ? "/ar/muscles/chest" : "/muscles/chest"}
              className="rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-4 text-sm font-medium transition-colors hover:border-[var(--chrome-edge)]"
            >
              {isAr ? "مجموعات العضلات" : "Muscle Groups"}
              <span className="mt-1 block text-xs font-normal text-[var(--muted-foreground)]">
                {isAr ? "تصفّح حسب العضلة ثم أضِف" : "browse by muscle, then add"}
              </span>
            </a>
          </div>
        </div>

        {/* Deep reference content — SEO-GEO-PHASE2 (P1-6): the §12.19
            calculator.net-standard layer, bilingual, standalone for this
            tool (owner law «كل أداة صفحة مستقلة»). */}
        <ToolReferenceContent content={WORKOUT_PLANNER_CONTENT} />

        {/* Share */}
        <div className="marble-card mt-6 p-4">
          <ShareButtons
            path="/workout-planner"
            title={
              isAr
                ? `مخطط تماريني | ${grandTotal.exercises} تمرينًا | Alkemos`
                : `My workout plan | ${grandTotal.exercises} exercises | Alkemos`
            }
          />
        </div>

        {/* Review invite (the §12.22 law — slim, never blocks) */}
        <ReviewInviteCard />

        {/* AdSense */}
        <AdSenseAd format="auto" />

        <OtherTools current="workout-planner" />
      </main>

      <SiteFooter />
    </div>
  );
}

// ===== Day card =====

function DayCard({
  day,
  index,
  totals,
  isAr,
  onRename,
  onRemove,
  canRemove,
  onAddItem,
  onRemoveItem,
  onUpdateItem,
}: {
  day: WorkoutDay;
  index: number;
  totals: { exercises: number; sets: number };
  isAr: boolean;
  onRename: (name: string) => void;
  onRemove: () => void;
  canRemove: boolean;
  onAddItem: (item: WorkoutItem) => void;
  onRemoveItem: (itemId: string) => void;
  onUpdateItem: (itemId: string, patch: Partial<WorkoutItem>) => void;
}) {
  return (
    <div className="marble-card p-4 md:p-5" dir={isAr ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={day.name}
          onChange={(e) => onRename(e.target.value)}
          aria-label={isAr ? `اسم اليوم ${index + 1}` : `Day ${index + 1} name`}
          className="flex-1 min-w-[140px] rounded-full border border-[var(--edge)] bg-[var(--card)] px-4 py-2 text-sm font-semibold outline-none focus:border-[var(--chrome-edge)]"
        />
        <span className="text-xs font-normal text-[var(--muted-foreground)]">
          {totals.exercises} {isAr ? "تمرين" : "exercises"} · {totals.sets}{" "}
          {isAr ? "مجموعة" : "sets"}
        </span>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={isAr ? "حذف اليوم" : "Remove day"}
            className="rounded-lg p-2 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--tint)] hover:text-[#ff3b30]"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Items */}
      <div className="mt-3 space-y-2">
        {day.items.map((item) => (
          <div
            key={item.id}
            className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-3"
          >
            <div className="min-w-[140px] flex-1">
              {item.exerciseSlug ? (
                <a
                  href={`${isAr ? "/ar/exercises" : "/exercises"}/${item.exerciseSlug}`}
                  className="truncate text-sm font-medium hover:underline"
                >
                  {item.name}
                </a>
              ) : (
                <p className="truncate text-sm font-medium">{item.name}</p>
              )}
            </div>
            {/* Sets × Reps — the member's own prescription (inline edit) */}
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                max={99}
                value={item.sets || ""}
                onChange={(e) =>
                  onUpdateItem(item.id, { sets: parseInt(e.target.value, 10) || 0 })
                }
                aria-label={isAr ? "المجموعات" : "Sets"}
                className="w-16 rounded-lg border border-[var(--edge)] bg-[var(--card)] px-2 py-1.5 text-sm outline-none focus:border-[var(--chrome-edge)]"
              />
              <span className="text-xs text-[var(--muted-foreground)]">×</span>
              <input
                type="text"
                maxLength={12}
                value={item.reps}
                onChange={(e) => onUpdateItem(item.id, { reps: e.target.value })}
                aria-label={isAr ? "التكرارات" : "Reps"}
                className="w-20 rounded-lg border border-[var(--edge)] bg-[var(--card)] px-2 py-1.5 text-sm outline-none focus:border-[var(--chrome-edge)]"
              />
            </div>
            <button
              type="button"
              onClick={() => onRemoveItem(item.id)}
              aria-label={isAr ? "حذف التمرين" : "Remove exercise"}
              className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:text-[#ff3b30]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      {/* In-page search (the meal planner's own add path) */}
      <DaySearch isAr={isAr} onAdd={onAddItem} />
    </div>
  );
}

// ===== In-page exercise search =====

function DaySearch({ isAr, onAdd }: { isAr: boolean; onAdd: (item: WorkoutItem) => void }) {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<SearchRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  // Debounced search — SERVER-side over the library (the bundle law).
  useEffect(() => {
    const query = q.trim();
    if (query.length < 2) {
      setRows([]);
      setSearched(false);
      return;
    }
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/exercises-search?q=${encodeURIComponent(query)}&limit=12`,
        );
        if (res.ok) {
          const data = (await res.json()) as { exercises?: SearchRow[] };
          setRows(data.exercises ?? []);
        }
      } catch {
        /* offline-ish: keep the current rows */
      } finally {
        setLoading(false);
        setSearched(true);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div className="mt-3">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 text-[var(--muted-foreground)] ltr:left-3 rtl:right-3 h-4 w-4" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={
            isAr ? "ابحث في مكتبة التمارين وأضِف…" : "Search the exercise library to add…"
          }
          aria-label={isAr ? "بحث التمارين" : "Exercise search"}
          className="w-full rounded-full border border-[var(--edge)] bg-[var(--card)] py-2.5 text-sm font-normal outline-none focus:border-[var(--chrome-edge)] ltr:pl-9 ltr:pr-4 rtl:pr-9 rtl:pl-4"
        />
        {loading && (
          <Loader2 className="absolute top-1/2 -translate-y-1/2 animate-spin text-[var(--muted-foreground)] ltr:right-3 rtl:left-3 h-4 w-4" />
        )}
      </div>
      {rows.length > 0 && (
        <ul className="mt-2 max-h-64 space-y-1 overflow-y-auto rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-2">
          {rows.map((row) => (
            <li key={row.slug} className="flex items-center justify-between gap-2">
              <span className="truncate text-sm" dir={isAr ? "rtl" : "ltr"}>
                {isAr ? row.nameAr : row.nameEn}
              </span>
              <button
                type="button"
                onClick={() =>
                  onAdd({
                    id: newId(),
                    name: isAr ? row.nameAr : row.nameEn,
                    exerciseSlug: row.slug,
                    // A neutral starting point the member owns — the
                    // honest note under the search says the library
                    // documents no prescription.
                    sets: 3,
                    reps: "8-12",
                  })
                }
                className="shrink-0 rounded-full bg-[var(--tint)] px-3 py-1 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--bg)]"
              >
                <Plus className="mr-0.5 inline h-3 w-3" aria-hidden="true" />
                {isAr ? "أضِف" : "Add"}
              </button>
            </li>
          ))}
        </ul>
      )}
      {searched && !loading && rows.length === 0 && q.trim().length >= 2 && (
        <p className="mt-2 text-xs text-[var(--muted-foreground)]">
          {isAr ? "لا توجد نتائج. جرّب كلمة أخرى" : "No results. Try another word"}
        </p>
      )}
      <p className="mt-2 text-[11px] font-normal text-[var(--muted-foreground)]">
        {isAr
          ? "يُضاف كل تمرين جديد عند 3×8-12 بوصفها نقطة بداية. المكتبة لا تفرض جرعات؛ فعدّل المجموعات والتكرارات لكل تمرين."
          : "New exercises start at 3×8-12. The library does not prescribe doses; adjust sets and reps for each exercise."}
      </p>
    </div>
  );
}
