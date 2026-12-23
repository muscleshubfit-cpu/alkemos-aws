/**
 * src/lib/__tests__/alkemos-content-layer.test.ts
 *
 * CONTENT-QUALITY-SKILLS COMPLETION (owner order 2026-12-23 — «إنشاء طبقة
 * تعليمات محلية خاصة بـ Alkemos… ولا تسمح بتغيير مفاتيح JSON أو وسوم
 * HTML/JSX أو بنية المخرجات»): the binding contract tests between the
 * LOCAL INSTRUCTION LAYER (`.agents/ALKEMOS-CONTENT-LAW.md`), the EIGHT
 * deterministic guards (`src/lib/style-audit-guards.ts`), and the P4
 * review-stage point-editing block (D-2, `src/lib/blog-editorial-law.ts`).
 * (MD-STRUCTURE round 2026-12-23: the guard set grew from six to eight —
 * `table-structure` + `list-structure` — and this file is the pin that
 * keeps the layer's documented guard table in lockstep with the code.)
 *
 * What this pins:
 *   1. THE LAYER EXISTS AND CARRIES ITS HARD CLAUSES — the owner-ordered
 *      protections (JSON keys · HTML/JSX tags · output structure ·
 *      calories · macros · quantities · exercise instructions · MSA-only
 *      Arabic) are present in the binding text, not just implied.
 *   2. LAYER ↔ GUARDS CONSISTENCY — every guard id the code actually
 *      enforces (ContentGuardId) is documented in the layer's table, and
 *      the layer never claims a guard the code does not have.
 *   3. LAYER ↔ P4 (D-2) CONSISTENCY — the P4 point-editing block's own
 *      PROTECTED clause stays a subset of the layer's protections: no
 *      future edit may weaken one side below the other.
 *   4. THE LAYER STAYS OUT OF THE ENGINE — the layer file is referenced
 *      by ZERO prompt-building code (it binds AGENTS, not System
 *      Prompts): no dispatchAI surface composes it, exactly like the D-2
 *      canary pins for the skills themselves.
 *
 * Pure file/text assertions — no network, no DB, no env, zero tokens.
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { EDITORIAL_POINT_EDITING } from "../blog-editorial-law";
import type { ContentGuardId } from "../style-audit-guards";

const repoRoot = process.cwd();
const layerPath = path.join(repoRoot, ".agents", "ALKEMOS-CONTENT-LAW.md");
const layer = readFileSync(layerPath, "utf-8");

/** The complete guard set the code enforces (single source: the union). */
const ALL_GUARD_IDS: ContentGuardId[] = [
  "link-multiset",
  "number-multiset",
  "heading-sequence",
  "integrity-degradation",
  "json-key-multiset",
  "html-tag-multiset",
  "table-structure",
  "list-structure",
];

describe("the Alkemos local instruction layer (2026-12-23) — hard clauses", () => {
  it("exists as the binding layer above the four installed skills", () => {
    expect(layer).toContain("ALKEMOS-CONTENT-LAW.md");
    expect(layer).toContain("طبقة التعليمات المحلية");
    // It cites its founding owner order date.
    expect(layer).toContain("2026-12-23");
  });

  it("carries the owner-ordered protections verbatim as binding rules", () => {
    // JSON keys, HTML/JSX tags, output structure — the ordered trio.
    expect(layer).toContain("مفاتيح JSON لا تُمسّ");
    expect(layer).toContain("وسوم HTML/JSX لا تُمسّ");
    expect(layer).toContain("بنية المخرجات لا تتغير");
    // The data-safety classes of the four content paths.
    expect(layer).toMatch(/السعرات/);
    expect(layer).toMatch(/الماكروز/);
    expect(layer).toMatch(/المقادير/);
    expect(layer).toContain("تعليمات التمارين نص محمي");
    // The language law: MSA-only Arabic + natural English.
    expect(layer).toContain("فصحى حديثة فقط");
    // Conflict resolution: the layer outranks the skill text.
    expect(layer).toContain("هذه الطبقة أولاً");
  });

  it("keeps the layer an AGENT-side law, never an engine surface", () => {
    // It must explicitly deny being a System Prompt / generation path.
    expect(layer).toContain("ليست System Prompt");
    expect(layer).toContain("لا تضيف استدعاء نموذج أو توكنز");
  });
});

describe("layer ↔ guards consistency (the eight deterministic guards)", () => {
  it("documents EVERY guard id the code enforces — no missing row", () => {
    for (const id of ALL_GUARD_IDS) {
      expect(layer).toContain(`\`${id}\``);
    }
  });

  it("claims no guard the code does not have (no doc-drift ids)", () => {
    // Every backticked token in the layer that looks like a guard id must
    // be a real ContentGuardId.
    const claimed = [...layer.matchAll(/`(link|number|heading|integrity|json-key|html-tag|table|list)-[a-z]+`/g)].map(
      (m) => m[0].slice(1, -1),
    );
    expect(claimed.length).toBeGreaterThanOrEqual(ALL_GUARD_IDS.length);
    for (const id of claimed) {
      expect(ALL_GUARD_IDS).toContain(id);
    }
  });
});

describe("layer ↔ P4 (D-2) consistency — the review stage", () => {
  it("the P4 point-editing block's PROTECTED clause stays a subset of the layer's protections", () => {
    const p4en = EDITORIAL_POINT_EDITING.en;
    // The P4 block protects exactly these classes; each must appear in
    // the layer's hard-protection section too (§3) — neither side may
    // be weakened below the other.
    expect(p4en).toContain("PROTECTED — never change");
    for (const protectedClass of [
      "numbers",
      "calories",
      "links",
      "exercise instructions",
    ] as const) {
      expect(p4en).toContain(protectedClass);
    }
    // The layer covers the same classes in Arabic (its own wording).
    expect(layer).toContain("الأرقام كلها محتوى محمي");
    expect(layer).toContain("الروابط كما هي");
  });

  it("both surfaces agree the editing rules are GUIDANCE, never a rejection gate", () => {
    expect(EDITORIAL_POINT_EDITING.en).toContain("NOT a rejection gate");
    expect(EDITORIAL_POINT_EDITING.ar).toContain("ليست بوابة رفض");
    expect(layer).toContain("ليست بوابة نشر");
  });
});

describe("the layer stays out of every prompt-building surface", () => {
  const promptSurfaces = [
    "src/lib/blog-editorial-law.ts",
    "src/lib/blog-p4-review-contract.ts",
    "src/lib/blog-pipeline.ts",
    "src/lib/recipes-pipeline.ts",
    "src/lib/ai-meal-planner.ts",
    "src/lib/ai-workout-planner.ts",
    "src/lib/ai-job-processors.ts",
  ] as const;

  it("no prompt/engine surface references the layer file (agents-only law)", () => {
    for (const surface of promptSurfaces) {
      const src = readFileSync(path.join(repoRoot, surface), "utf-8");
      expect(src, `${surface} must not reference the layer`).not.toContain(
        "ALKEMOS-CONTENT-LAW",
      );
    }
  });

  it("no skill text is embedded in the P4 block (the D-2 law holds)", () => {
    // The block quotes rules, never the skill files themselves.
    for (const lang of ["en", "ar"] as const) {
      expect(EDITORIAL_POINT_EDITING[lang]).not.toContain("skills/");
      expect(EDITORIAL_POINT_EDITING[lang]).not.toContain("SKILL.md");
    }
  });
});
