/**
 * POST-CLOSURE FINDINGS (2027-01-02 — owner order «ابدأ مهمة مستقلة لمعالجة
 * اكتشافات ما بعد إغلاق المرحلة 623»): the two residuals the
 * CONTENT-REVIEW-CLOSURE plan recorded under «تُركت موثّقًا (خارج الأمر،
 * لأمر المالك)» (docs/SITE-PAGES-REWRITING-PLAN.md §12.5), now examined.
 *
 * What this canary pins (behavior + structure, never cosmetic counts):
 *   A. LANGUAGE-TREE LINKS — `/plans` and `/profile` are SPECIAL surfaces (no
 *      `/ar` twin — their chrome follows the RECORDED CHOICE, 450 law in
 *      src/lib/surface-locale.ts), so a link into a PUBLIC tree must be emitted
 *      in the user's tree. Before: PlansView built `/exercises/<slug>`
 *      un-prefixed and the profile page carried nine unguarded public hrefs
 *      while its own recipes links were guarded — «latent stray links» the
 *      UrlLocaleSync safety net replaced only AFTER an English first paint.
 *      The systematic scan of the special surfaces found the same class in
 *      three forms: the JSX attribute (PlansView · profile sections), the
 *      object-literal `href:` (the profile quick-links) and a
 *      `router.replace` (checkout's invalid-tier exit) — plus the auth
 *      footer's two links. All ride the tree now. The actual source lines are
 *      EXECUTED here for both languages and the results must equal the
 *      central mirror resolver's answer.
 *   B. MEAL-TITLE CONTRACT — the generator's snack title «سناك» is a
 *      COMPATIBLE CONTRACT (TITLES LAW, owner order P1-3 2026-10-25): the
 *      base-title constant, the canonicalizer's outputs, the slot detector
 *      and the prompt law stay byte-identical (the owner: «لا تغيّر قيمة
 *      ثابتة أو عقدًا متوافقًا لمجرد توحيد النصوص»), and the client surfaces
 *      never import the local food database to reach them (BUNDLE LAW).
 *   C. MEAL-TITLE DISPLAY BRIDGE — the member-facing plan surfaces render the
 *      canonical snack titles as the MSA «الوجبة الخفيفة» (the diary label —
 *      plan §12.5 item 4-أ) through the pure presenter, render-time only;
 *      every other title passes through byte-identical; the operator surfaces
 *      (coach editor · admin) keep showing the stored contract.
 *   D. INTENTIONAL PAIR — the admin recipes table's «EN»/«AR» link pair is
 *      deliberate (one link per tree): its un-prefixed EN href is NOT a
 *      finding and must not be "unified".
 */
import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { BASE_MEAL_TITLES, canonicalMealTitle, canonicalizeMealTitles, detectMealSlot } from "@/lib/ai-local";
import { displayMealTitle } from "@/lib/meal-title-display";
import { mirrorPath, isSpecialSurface } from "@/lib/surface-locale";

const repoRoot = process.cwd();
const src = (rel: string) => readFileSync(resolve(repoRoot, rel), "utf8");
const has = (rel: string) => existsSync(resolve(repoRoot, rel));
const plans = src("src/components/views/PlansView.tsx");
const profile = src("src/app/(app)/profile/page.tsx");

/** The first source line that starts with `prefix` (trimmed). */
function line(source: string, prefix: string): string {
  const found = source.split("\n").map((l) => l.trim()).find((l) => l.startsWith(prefix));
  expect(found, `source line «${prefix}…» must exist`).toBeDefined();
  return found!;
}

/** Run consecutive `const x = …;` source lines (found by prefix) with the
 * given names bound, and return `varName`. */
function runAssign<T>(source: string, prefixes: string[], names: Record<string, unknown>, varName: string): T {
  const body = prefixes.map((prefix) => line(source, prefix)).join("\n");
  return new Function(Object.keys(names).join(", "), `${body}\nreturn ${varName};`)(...Object.values(names));
}

/** Evaluate a JSX `href={EXPR}` expression from source with names bound. */
function evalHref(expr: string, names: Record<string, unknown>): string {
  return new Function(Object.keys(names).join(", "), `return ${expr};`)(...Object.values(names));
}

describe("A · language-tree links on the special member surfaces", () => {
  it("the surfaces are special (no /ar twin) — the premise of the law", () => {
    for (const p of ["/plans", "/profile"]) {
      expect(isSpecialSurface(p)).toBe(true);
      expect(mirrorPath(p, "ar")).toBeNull();
    }
  });

  it("PlansView emits the exercise link in the user's tree (the actual source line, both languages)", () => {
    const slug = "barbell-bench-press-medium-grip";
    const tree = "const exTree =";
    const hrefLine = "const exHref =";
    for (const isAr of [true, false]) {
      // the tree prefix comes from the component's own isAr (recorded choice)
      expect(runAssign(plans, [tree], { isAr }, "exTree")).toBe(isAr ? "/ar" : "");
      // the plan-slug branch and the library-fallback branch of the SAME line
      const bySlug = runAssign<string>(plans, [tree, hrefLine], { isAr, ex: { exerciseSlug: slug }, exLib: null }, "exHref");
      const byLib = runAssign<string>(plans, [tree, hrefLine], { isAr, ex: {}, exLib: { slug } }, "exHref");
      for (const href of [bySlug, byLib]) {
        expect(href!.startsWith(isAr ? "/ar/exercises/" : "/exercises/")).toBe(true);
        // the idiom equals the central mirror resolver for the same path
        expect(href).toBe(mirrorPath(`/exercises/${slug}`, "ar")?.replace(/^\/ar/, isAr ? "/ar" : ""));
      }
    }
    // the exercise lookup miss stays a non-link (name rendered as text)
    expect(runAssign(plans, [tree, hrefLine], { isAr: true, ex: {}, exLib: null }, "exHref")).toBeNull();
    // no un-prefixed exercise template survives in the member plan view
    expect(plans).not.toMatch(/`\/exercises\//);
  });

  it("the Arabic exercise route twin exists for the slugs the plans carry", () => {
    expect(has("src/app/(ar)/ar/exercises/[slug]/page.tsx")).toBe(true);
    expect(has("src/app/(en)/exercises/[slug]/page.tsx")).toBe(true);
    expect(mirrorPath("/exercises/barbell-bench-press-medium-grip", "ar")).toBe("/ar/exercises/barbell-bench-press-medium-grip");
  });

  it("the profile page guards every public href by tree (nine sites) and matches the mirror map", () => {
    // un-prefixed literals are gone
    for (const path of ["memberships", "tools", "meal-planner", "workout-planner"]) {
      expect(profile, `un-prefixed /${path}`).not.toContain(`href="/${path}"`);
    }
    expect(profile).not.toContain("href={`/tools/${r.tool_slug}`}");
    // the quick-links object literal (the tenth site — a `href:` entry, not a
    // JSX attribute; the first scan missed it and the live AR read caught it)
    expect(profile).not.toContain('href: "/meal-planner"');
    expect(profile).toContain('href: isAr ? "/ar/meal-planner" : "/meal-planner"');
    // the guarded forms: literal ternaries per path (the recipes guard pre-dates
    // this frame — it was the page's own correct idiom) + two templated tool links
    const ternary = [...profile.matchAll(/href=\{(isAr \? "(\/ar\/[^"]+)" : "(\/[^"]+)")\}/g)];
    const enTargets = ternary.map((m) => m[3]);
    for (const [path, n] of [["/memberships", 2], ["/tools", 1], ["/meal-planner", 2], ["/workout-planner", 2]] as const) {
      expect(enTargets.filter((t) => t === path), `${path} guarded sites`).toHaveLength(n);
    }
    expect(enTargets).toContain("/recipes"); // the pre-existing guard stays
    for (const m of ternary) expect(m[2], `${m[1]} is a mirror pair`).toBe(`/ar${m[3]}`);
    const templated = [...profile.matchAll(/href=\{(`[^`]+`)\}/g)];
    expect(templated.map((m) => m[1])).toEqual([
      "`${isAr ? \"/ar\" : \"\"}/tools/${r.tool_slug}`",
      "`${isAr ? \"/ar\" : \"\"}/tools/${r.tool_slug}`",
    ]);
    for (const m of [...ternary, ...templated]) {
      const en = evalHref(m[1], { isAr: false, r: { tool_slug: "bmi-calculator" } });
      const ar = evalHref(m[1], { isAr: true, r: { tool_slug: "bmi-calculator" } });
      expect(en.startsWith("/ar/")).toBe(false);
      expect(ar.startsWith("/ar/")).toBe(true);
      // the two forms are each other's structural mirror in the central map
      expect(mirrorPath(en, "ar"), `${m[1]} en→ar`).toBe(ar);
      expect(mirrorPath(ar, "en"), `${m[1]} ar→en`).toBe(en);
    }
  });

  it("the auth footer links ride the tree (a special surface leaving into public trees)", () => {
    const auth = src("src/components/views/AuthView.tsx");
    expect(auth).not.toContain('href="/tools"');
    expect(auth).not.toContain('href="/blog"');
    const ternary = [...auth.matchAll(/href=\{(isAr \? "(\/ar\/[^"]+)" : "(\/[^"]+)")\}/g)];
    expect(ternary.map((m) => m[3]).sort()).toEqual(["/blog", "/tools"]);
    for (const m of ternary) {
      expect(m[2]).toBe(`/ar${m[3]}`);
      const en = evalHref(m[1], { isAr: false });
      const ar = evalHref(m[1], { isAr: true });
      expect(en.startsWith("/ar/")).toBe(false);
      expect(ar.startsWith("/ar/")).toBe(true);
      expect(mirrorPath(en, "ar")).toBe(ar);
      expect(mirrorPath(ar, "en")).toBe(en);
    }
  });

  it("the checkout invalid-tier exit replaces into the user's tree", () => {
    const checkout = src("src/app/(app)/checkout/page.tsx");
    expect(checkout).not.toContain('router.replace("/memberships")');
    expect(checkout).toContain('router.replace(lang === "ar" ? "/ar/memberships" : "/memberships")');
    // the page reads the recorded choice from the provider (in scope)
    expect(checkout).toContain('const { lang } = useI18n();');
    expect(checkout).toMatch(/\}, \[loading, profile, isValid, router, authHref, lang\]\);/);
    expect(mirrorPath("/memberships", "ar")).toBe("/ar/memberships");
  });

  it("every tool slug the profile links to has an Arabic tool page", () => {
    const slugs = ["calorie-calculator", "bmi-calculator", "macro-calculator", "body-fat-calculator", "water-tracker"];
    for (const slug of slugs) {
      expect(has(`src/app/(ar)/ar/tools/${slug}/page.tsx`), `missing /ar/tools/${slug}`).toBe(true);
      expect(mirrorPath(`/tools/${slug}`, "ar")).toBe(`/ar/tools/${slug}`);
    }
  });

  it("isAr is in scope where the guards live", () => {
    expect(profile).toContain('const isAr = lang === "ar";');
    for (const section of ["SavedResultsSection", "SavedMealPlansSection", "SavedWorkoutPlansSection"]) {
      expect(profile).toMatch(new RegExp(`function ${section}\\(\\{ isAr`));
    }
    expect(plans).toMatch(/function WorkoutContent[\s\S]*?const isAr = lang === "ar";[\s\S]*?const exTree = isAr/);
  });
});

describe("B · the meal-title contract («سناك») is compatible and untouched", () => {
  it("BASE_MEAL_TITLES is the TITLES LAW set, byte-identical", () => {
    expect(BASE_MEAL_TITLES).toEqual({ breakfast: "الفطار", lunch: "الغداء", dinner: "العشاء", snack: "سناك" });
  });

  it("the canonicalizer still emits the stored snack titles (plain · morning · evening · numbered)", () => {
    expect(canonicalMealTitle("سناك صباحي", 1, 5)).toBe("سناك صباحي");
    expect(canonicalMealTitle("سناك مسائي", 5, 6)).toBe("سناك مسائي");
    expect(canonicalMealTitle(undefined, 2, 4)).toBe("سناك");
    const numbered = canonicalizeMealTitles([
      { name: "الفطار" },
      { name: "سناك" },
      { name: "الغداء" },
      { name: "سناك" },
    ]);
    expect(numbered.filter((t) => /^سناك \d$/.test(t))).toEqual(["سناك 1", "سناك 2"]);
  });

  it("the slot detector reads BOTH wordings — the MSA label canonicalizes back onto the stored «سناك»", () => {
    expect(detectMealSlot("سناك")).toBe("snack");
    expect(detectMealSlot("وجبة خفيفة")).toBe("snack");
    // a plan re-saved with the INDEFINITE light-meal label keeps writing the
    // contract value. The DEFINITE «الوجبة الخفيفة» the surfaces DISPLAY joined
    // the same slot keyword in the 624 final closure — covered by
    // post-closure-residuals-closure.test.ts; the bridge never feeds display
    // output back into a name.
    expect(canonicalMealTitle("وجبة خفيفة", 2, 4)).toBe("سناك");
    expect(canonicalMealTitle("وجبة خفيفة صباحية", 1, 5)).toBe("سناك صباحي");
  });

  it("the nutrition prompt still teaches the owner's base-title list", () => {
    const gen = src("src/lib/plan-generator.ts");
    expect(gen).toContain("«الفطار/الإفطار، الغداء، العشاء، سناك (صباحي/مسائي عند التعدد)»");
    expect(gen).toContain("(الفطار/الغداء/العشاء/سناك)");
  });

  it("BUNDLE LAW — the client plan view never imports the local food database", () => {
    expect(src("src/components/views/PlansView.tsx")).not.toMatch(/from "@\/lib\/ai-local"/);
  });
});

describe("C · the display bridge shows «الوجبة الخفيفة» without touching the contract", () => {
  it("maps the closed set of stored snack titles and passes everything else through", () => {
    expect(displayMealTitle("سناك")).toBe("الوجبة الخفيفة");
    expect(displayMealTitle("سناك صباحي")).toBe("وجبة خفيفة صباحية");
    expect(displayMealTitle("سناك مسائي")).toBe("وجبة خفيفة مسائية");
    expect(displayMealTitle("سناك 1")).toBe("وجبة خفيفة 1");
    expect(displayMealTitle("سناك 2")).toBe("وجبة خفيفة 2");
    // untouched: base titles, the MSA label already, unknown legacy compounds
    for (const t of ["الفطار", "الغداء", "العشاء", "وجبة خفيفة", "الوجبة الخفيفة", "سناك قبل النوم", "وجبة 1", "", "Snack"]) {
      expect(displayMealTitle(t)).toBe(t);
    }
    expect(displayMealTitle(undefined)).toBe("");
    expect(displayMealTitle(null)).toBe("");
    // the bridge is MSA — no Latin letters in any mapped label
    for (const t of ["سناك", "سناك صباحي", "سناك مسائي", "سناك 3"]) {
      expect(displayMealTitle(t)).not.toMatch(/[A-Za-z]/);
    }
  });

  it("every title the canonicalizer can emit for the snack slot is bridged (no «سناك» reaches the member)", () => {
    const raws = ["سناك", "سناك صباحي", "سناك مسائي", "وجبة خفيفة", "سندويتش", "وجبة 2"];
    for (const count of [2, 3, 4, 5, 6]) {
      const titles = canonicalizeMealTitles(raws.slice(0, count).map((name) => ({ name })));
      for (const t of titles) expect(displayMealTitle(t)).not.toMatch(/سناك/);
    }
  });

  it("PlansView renders meal titles through the bridge (card + print) and never raw", () => {
    expect(plans).toContain('import { displayMealTitle } from "@/lib/meal-title-display";');
    expect(plans).toContain("{displayMealTitle(m.name)}");
    expect(plans).toContain("escapeHtml(displayMealTitle(m.name))");
    expect(plans).not.toMatch(/\{m\.name\}/);
    expect(plans).not.toContain("escapeHtml(m.name)");
  });

  it("the operator surfaces keep the stored contract (no bridge in the coach editor or admin)", () => {
    for (const rel of ["src/components/views/CoachClientView.tsx", "src/components/views/AdminExternalPlansView.tsx"]) {
      expect(src(rel)).not.toContain("meal-title-display");
    }
  });

  it("the bridge module stays tiny and data-free (it rides the client bundle)", () => {
    const mod = src("src/lib/meal-title-display.ts");
    expect(mod).not.toMatch(/^import /m);
    expect(mod).not.toContain("@/lib/ai-local");
  });
});

describe("D · the admin recipes EN/AR link pair is intentional and stays", () => {
  it("the un-prefixed «EN» href and the /ar «AR» href are one pair per tree", () => {
    const admin = src("src/components/views/RecipesAdminView.tsx");
    expect(admin).toContain("href={`/recipes/${r.pair_slug}`}");
    expect(admin).toContain("href={`/ar/recipes/${r.pair_slug}`}");
    expect(admin).not.toContain('isAr ? "/ar" : ""}/recipes/');
  });
});
