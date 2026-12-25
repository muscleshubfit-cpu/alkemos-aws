import { NextRequest, NextResponse } from "next/server";
import {
  reviewAndEnhance,
  ensureFaqSection,
  countWords,
  repairArabicLatinContamination,
  repairArabicDialectContamination,
  type OutlinePlan,
  type ReviewReport,
} from "@/lib/blog-pipeline";
import { scanLatinContamination, scanArabicDialect } from "@/lib/blog-msa";
import { UnfixableDefectError } from "@/lib/quality-repair/repair-ledger";
import { verifyCronAuth } from "@/lib/cron-auth";
import { cronBlogQueueQuerySchema } from "@/lib/validation/schemas";
import type { LanguageResearch } from "@/lib/blog-research";
import { getRecentPostsByLanguage } from "@/lib/blog-topics";
// CONTENT-QUALITY-PIPELINE-REDESIGN (owner order 2026-12-25): the S2
// deterministic science review (arithmetic / units / citations /
// sections — zero tokens, zero network) and the S4 post-edit gates
// (draft-vs-final information preservation, over-abbreviation,
// repetition) — stages 2 and 4 of the four-stage pipeline.
// CONTENT-QUALITY-REPAIR-FIRST (owner order 2026-12-25): S1 gains its
// DETERMINISTIC construction audit (topic-conditional — findings ride
// this same P4 prompt as a BOUNDED section-rebuild authorization, the
// targeted repair instead of full-article regeneration); S2's
// directive is classified (proven defects vs source gaps); S4's
// rejection now RETAINS the best polished attempt in the queue
// bundle (nothing thrown away — repair-first, never reject-and-drop).
import { runScienceReview, buildScienceRepairDirective } from "@/lib/blog-science-review";
import { runPostEditGates, pickBestPolishAttempt, type PolishAttemptRecord } from "@/lib/blog-post-edit-gates";
import { runConstructionAudit, buildConstructionRepairDirective } from "@/lib/blog-construction-audit";
// POST-DEPLOYMENT-CONTENT-QUALITY-VALIDATION (owner order 2026-12-25):
// the directed-notes channel's bounded composition — byte-identical
// when the S1+S2 directives fit the 1500-char sanitize cap; honest
// per-channel bounding (laws intact, complete findings only, omission
// markers) when they don't. The silent mid-word slice that dropped the
// never-invent law exactly on the shallow-no-citation drafts is gone.
import { composeDeterministicNotes } from "@/lib/blog-p4-review-contract";
import {
  getQueueIdParam,
  fetchQueueItem,
  requireRowLang,
  updateQueueItem,
  markQueueItemFailed,
  stampQueueRowRepairDirective,
  type QueueItem,
} from "@/lib/blog-queue";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const maxDuration = 300;

/**
 * PIPELINE V3 · PHASE 4 — Quality review & enhancement (ONE language):
 * proofread/flow/dedup, keyword coverage check, conservative fact-guard
 * (never invents citations), 2-4 internal links from real posts in THIS
 * language, ≤2 authoritative external links, closing Call-to-Action.
 * Deterministic FAQ-append safety net guarantees length & P0 answers.
 * Bundle stays FLAT: { research0, outline, content, images, review }.
 *
 * GET /api/cron/blog/p4-review?queueId=<uuid>
 *
 * B1 REPAIR DIRECTIVE (Execution-Path Audit §8.2 B1 — owner order
 * 2026-10-01): `&repairDiagnostics=<text>` is set ONLY by run-step.mts
 * when run-step.sh's R1 repair loop re-runs p4-review after a P5 gate
 * failure — the value is the P5 violation text itself, passed through
 * reviewAndEnhance into the prompt as a one-shot REPAIR note (not a
 * permanent editorial law — absent on every normal run, the prompt is
 * the plain review prompt plus the length contract). URL param only:
 * scheduled/dispatched workflows never carry it, so automatic behavior
 * is unchanged.
 */
type LangReview = {
  markdown: string;
  report: ReviewReport;
  internalLinks: { slug: string; anchorText: string }[];
  externalLinks: { url: string; anchorText: string }[];
  source: string;
};

export async function GET(request: NextRequest) {
  // M6 (audit 2026-09-07): constant-time CRON_SECRET check.
  if (!verifyCronAuth(request))
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!isSupabaseAdminConfigured)
    return NextResponse.json({ error: "Supabase admin not configured." }, { status: 500 });

  // Wave 3 zod gate — the queueId envelope (auth-first preserved: the
  // CRON_SECRET 401 above stays the real boundary). Missing/empty
  // re-derives the legacy «Missing queueId query parameter» 400
  // verbatim; oversized garbage 400s BEFORE the doomed DB roundtrip.
  const parsedQueueQuery = cronBlogQueueQuerySchema.safeParse({
    queueId: new URL(request.url).searchParams.get("queueId"),
  });
  if (!parsedQueueQuery.success) {
    const rawQueueId = getQueueIdParam(request);
    if (!rawQueueId)
      return NextResponse.json({ error: "Missing queueId query parameter" }, { status: 400 });
    return NextResponse.json(
      { error: parsedQueueQuery.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  const queueId = getQueueIdParam(request);
  if (!queueId)
    return NextResponse.json({ error: "Missing queueId query parameter" }, { status: 400 });

  // B1: the repair directive from the loop (absent on normal runs —
  // sanitizeRepairDirective inside reviewAndEnhance re-caps it).
  const repairDiagnostics =
    new URL(request.url).searchParams.get("repairDiagnostics")?.trim() || undefined;

  let qi: QueueItem | null = null;

  try {
    const { data, error: fetchErr } = await fetchQueueItem(queueId);
    if (fetchErr) throw new Error(fetchErr);
    if (!data)
      return NextResponse.json({ ok: false, queueId, skipped: true, reason: "queue_item_not_found" }, { status: 404 });
    qi = data;

    const lang = requireRowLang(qi);

    if (!["images_done", "reviewed"].includes(qi.status) && qi.status !== "failed") {
      if (qi.status === "published")
        return NextResponse.json({ ok: true, step: "p4", queueId: qi.id, lang, idempotent: true });
      return NextResponse.json(
        { ok: false, queueId: qi.id, skipped: true, reason: "wrong_status", actual_status: qi.status },
        { status: 409 },
      );
    }

    const bundle = qi.article_bundle ? JSON.parse(qi.article_bundle) : {};

    // BLOG-RECOVERY-3 (2026-10-21): artifact-preserving resume — a failed
    // row that already carries a review keeps it UNLESS the caller asked
    // for a repair regeneration (?repairDiagnostics=… rides the B1
    // contract — exactly the P5 repair loop that must re-run P4).
    if (qi.status === "failed" && bundle.review && !repairDiagnostics) {
      console.warn(`[blog/p4-review] RESUME: failed row ${qi.id} carries a completed review — skipping (the failure was at P5; pass ?repairDiagnostics to force a re-review)`);
      return NextResponse.json({ ok: true, step: "p4", queueId: qi.id, lang, resumed: true });
    }

    const outline: OutlinePlan | undefined = bundle.outline;
    const research: LanguageResearch | undefined = bundle.research0;
    const draft: string | undefined = bundle.content?.markdown;
    if (!outline || !research || !draft) {
      throw new Error(`p4 ${lang}: missing outline/research/draft artifacts`);
    }

    // ── S2 · DETERMINISTIC SCIENCE REVIEW ─────────────────────────
    // CONTENT-QUALITY-PIPELINE-REDESIGN (owner order 2026-12-25): the
    // draft is verified BEFORE the polish call — arithmetic
    // consistency (macro sums, explicit sums, g/kg×weight, percent of
    // base, deficit→rate), unit sanity, citation format and outline
    // coverage, all deterministic and free (zero tokens). The
    // findings ride INTO the polish prompt as an auto repair
    // directive (the B1 law's shape): the review model is told to FIX
    // the flagged arithmetic at its cause, not to delete the worked
    // example it lives in (the POLISH-ONLY contract). S2 therefore
    // never blocks the model call itself — its violations are either
    // fixed by P4 (re-measured by S4 below) or, if they persist, S4 +
    // the P5 battery reject the article honestly. That is the task's
    // stage law: a major error means the article does not move on
    // until it is fixed.
    const science = runScienceReview({
      lang,
      draftMd: draft,
      outlineHeadings: Array.isArray(outline.sections) ? outline.sections : [],
    });
    // CONTENT-QUALITY-REPAIR-FIRST (owner order 2026-12-25): the S1
    // DETERMINISTIC CONSTRUCTION AUDIT — the verification half of S1.
    // Topic-conditional (nothing is demanded that the article's own
    // title/headings/focus does not promise — the order's explicit
    // «لا تفرض جدولًا أو حسابًا على كل موضوع» law). A gap is a
    // SECTION REBUILD directive riding this same P4 call (zero extra
    // model calls — the S2 pattern): the review is authorized to ADD
    // exactly the named missing element and nothing else, so the
    // repair is targeted (never a full P2 regeneration for a missing
    // section, the order's cost law) and the draft is never dropped.
    const construction = runConstructionAudit({
      lang,
      title: outline.title,
      draftMd: draft,
      headings: Array.isArray(outline.sections) ? outline.sections : [],
      focusKeyword: qi.focus_keyword,
    });
    // De-dup law (REPAIR-FIRST): when this call is a repair retry whose
    // P5 B1 note already carries the construction gaps ("construction
    // audit failed on final: …"), the draft-level rebuild order is
    // redundant — the B1 note keeps its slot inside the sanitize cap.
    const b1AlreadyCarriesGaps = (repairDiagnostics ?? "").includes("construction gap");
    const constructionFull =
      construction.violations.length > 0 && !b1AlreadyCarriesGaps
        ? buildConstructionRepairDirective(construction)
        : "";
    if (construction.violations.length > 0) {
      console.warn(
        `[blog/p4-review] S1 construction audit: ${construction.violations.length} gap(s) on the draft — section-rebuild directive engaged`,
      );
    }
    for (const a of construction.advisories) {
      console.log(`[blog/p4-review] S1 advisory: ${a}`);
    }
    // CONTENT-QUALITY-REPAIR-FIRST: the S1/S2 deterministic findings ride
    // their OWN channel (deterministicNotes) — the B1 repairDiagnostics
    // stay EXACTLY the P5 note (the original B1 contract, byte-for-byte:
    // a normal run's findings never wear the "previous version was
    // REJECTED" retry preface, which would be false for a first-pass
    // draft). Both channels are sanitized and capped upstream by the
    // same law.
    const scienceFull = buildScienceRepairDirective(science);
    const deterministicNotes =
      composeDeterministicNotes([
        {
          full: scienceFull,
          bounded: (budget) => buildScienceRepairDirective(science, budget),
        },
        {
          full: constructionFull,
          bounded: (budget) =>
            construction.violations.length > 0 && !b1AlreadyCarriesGaps
              ? buildConstructionRepairDirective(construction, budget)
              : "",
        },
      ]) || undefined;

    // Internal-link candidates come from THIS language's own archive so
    // an EN article never links to an Arabic slug and vice versa.
    const recent = await getRecentPostsByLanguage(lang, 20);
    const candidates = recent
      .filter((p) => p.slug)
      .map((p) => ({ slug: p.slug, title: p.title }));

    // M2-4-REVIEW (the M2-4 technical-review feedback): the row's focus
    // keyword rides the call so the raw-markdown wrap's editorial proof
    // builds the FAQ relevance hint EXACTLY like p5-publish does
    // (`${outline.title} ${qi.focus_keyword}`) — the wrap proves the same
    // surface the publish gate measures.
    const r = await reviewAndEnhance(
      lang,
      draft,
      outline,
      candidates,
      // B1 channel: exactly the P5 repair note (absent on normal runs).
      repairDiagnostics?.trim() || undefined,
      qi.focus_keyword,
      // REPAIR-FIRST channel: the S1/S2 deterministic findings.
      deterministicNotes,
    );

    // Deterministic safety net: article-specific FAQ section guaranteed.
    // PHASE 172 (owner order — FAQ filler fix): relevance-filtered against
    // the article's title/focus (≤6, zero-relevant → no FAQ at all) — the
    // pre-172 net appended ALL niche-generic P0 FAQs (up to 10) to any
    // article that lacked a model-written FAQ section.
    const withFaq = ensureFaqSection(lang, r.markdown, research, outline.title);

    // PHASE 176 — Arabic Latin-contamination repair (the 09-11 incident:
    // "يُ marketed" / "لا توجد evidences" shipped inside AR prose because
    // weak chain models ignore prompt laws). Deterministic DETECTION → one
    // targeted AI repair → deterministic RE-VALIDATION (links/headings/
    // images/length preserved + zero dialect + zero Latin). A failing
    // repair THROWS → markQueueItemFailed → the runner's ×3 retry re-runs
    // P4 on a fresh model draw. EN articles skip (Latin is their prose).
    //
    // AI-QUALITY-REPAIR-LOOP (owner order 2026-11-16): the DIALECT pass
    // now runs FIRST — the live failure class (run التشغيلة العربية المجدولة (16 نوفمبر 2026) + 8 of
    // the last 13 AR runs before 2026-11-16) died because «حاجة»×1 was
    // detected, no repairer existed for Arabic dialect words, and the
    // validator demanded an improvement nothing could produce. The
    // dialect pass (dictionary + context-aware AI tokens + the shared
    // repair loop) fixes the markers BEFORE the Latin pass runs, so
    // validateMsaConversion's weak-improvement clause judges an output
    // that genuinely improved. NO gate changed — a repairer was added.
    let finalMd = withFaq.md;
    let latinRepairNote: string | null = null;
    let dialectRepairNote: string | null = null;
    if (lang === "ar") {
      const dialect = scanArabicDialect(finalMd);
      if (dialect.strong > 0 || dialect.weak > 0) {
        console.log(
          `[blog/p4-review] dialect markers detected (strong=${dialect.strong}, weak=${dialect.weak}) — dialect repair pass engaged`,
        );
        const repaired = await repairArabicDialectContamination(finalMd);
        finalMd = repaired.out;
        dialectRepairNote = `dialect-repair: ${repaired.ledgerSummary}`;
      }
      const latin = scanLatinContamination(finalMd);
      if (latin.count > 0) {
        console.log(
          `[blog/p4-review] latin contamination detected (${latin.count} tokens) — repair pass engaged`,
        );
        finalMd = await repairArabicLatinContamination(finalMd, latin.tokens);
        latinRepairNote = `latin-repair: ${latin.count} bare Latin token(s) arabized deterministically-gated`;
      }
    }

    const review: LangReview = {
      markdown: finalMd,
      report: {
        ...r.report,
        changesSummary: [
          ...r.report.changesSummary,
          ...(withFaq.appended
            ? [`appended ${withFaq.appendedCount} topic-relevant FAQ item(s) from P0 answers`]
            : []),
          ...(dialectRepairNote ? [dialectRepairNote] : []),
          ...(latinRepairNote ? [latinRepairNote] : []),
        ],
      },
      internalLinks: r.internalLinks,
      externalLinks: r.externalLinks,
      source: r.source,
    };

    // ── S4 · DETERMINISTIC POST-EDIT GATES ───────────────────────
    // CONTENT-QUALITY-PIPELINE-REDESIGN (owner order 2026-12-25): the
    // polished output is measured against the P2 draft — information
    // preservation (distinct numbers, authority citations, H2
    // structure, outline coverage), over-abbreviation (≥85% net body
    // prose), number-density collapse and in-article repetition. A
    // violation REJECTS this polished version: the error below rides
    // the closed-set rerunTarget contract so run-step.sh's repair
    // chain re-runs P4 with the measured violations as the directive
    // (the REPAIR LOOP LAW's exact pattern — a deterministic gate
    // failure is a repair directive, never a terminal event). The
    // S2 arithmetic findings are re-measured on the FINAL by the P5
    // battery (defense in depth).
    const postEdit = runPostEditGates({
      lang,
      draftMd: draft,
      finalMd: review.markdown,
      outlineHeadings: Array.isArray(outline.sections) ? outline.sections : [],
    });
    if (postEdit.violations.length > 0) {
      // CONTENT-QUALITY-REPAIR-FIRST (owner order 2026-12-25): the
      // polished version is NEVER thrown away. The attempt (markdown +
      // violations + metrics) is persisted into the queue bundle
      // BEFORE the rejection throw so that (a) every repair cycle
      // retains the best-so-far work product, (b) if the repair budget
      // exhausts, the best attempt + its measured issue list survive
      // as the row's record for human review instead of a bare
      // failure — «إذا تعذر الإصلاح بعد المحاولات المحددة، احتفظ
      // بالعمل المنجز، وسجل المشكلة والجزء المتأثر». Best-effort:
      // a DB hiccup here never masks the gate rejection below.
      try {
        const attempts: PolishAttemptRecord[] = Array.isArray(bundle.polishAttempts)
          ? (bundle.polishAttempts as PolishAttemptRecord[])
          : [];
        attempts.push({
          at: new Date().toISOString(),
          markdown: review.markdown,
          violations: postEdit.violations,
          metrics: postEdit.metrics,
        });
        // Cap the retained history at 3 attempts (the repair budget's
        // ceiling) — the oldest drop off, the best is re-picked fresh.
        const kept = attempts.slice(-3);
        const best = pickBestPolishAttempt(kept);
        await updateQueueItem(qi.id, {
          // status unchanged (still images_done/failed at this point) —
          // only the bundle carries the retained attempt.
          status: qi.status,
          article_bundle: JSON.stringify({
            ...bundle,
            polishAttempts: kept,
            bestPolish: best,
          }),
        });
        console.warn(
          `[blog/p4-review] S4 rejection: polish attempt retained in the bundle (${kept.length} kept; best has ${best?.violations.length ?? 0} violation(s)) — repair directive rides the closed-set contract`,
        );
      } catch (persistErr) {
        console.warn(
          "[blog/p4-review] polishAttempt retention degraded (best-effort):",
          persistErr instanceof Error ? persistErr.message : persistErr,
        );
      }
      // Named-error class the catch block recognizes (never a plain
      // throwaway message — the violations ride the directive verbatim).
      throw new PostEditGateError(postEdit.violations);
    }

    const updateErr = await updateQueueItem(qi.id, {
      status: "reviewed",
      // CONTENT-QUALITY-REPAIR-FIRST: a clean pass supersedes the
      // retained failed attempts — the review object itself is the
      // record; stale polishAttempts/bestPolish never ride onward.
      article_bundle: JSON.stringify({
        ...bundle,
        review,
        polishAttempts: undefined,
        bestPolish: undefined,
      }),
    });
    if (updateErr) throw new Error(updateErr);

    return NextResponse.json({
      ok: true,
      step: "p4",
      queueId: qi.id,
      lang,
      words: countWords(review.markdown),
      coverage: review.report.keywordCoverage,
      source: review.source,
      ...(science.violations.length > 0 ? { scienceReviewFindings: science.violations.length } : {}),
      ...(repairDiagnostics ? { repairDirected: true } : {}),
      ...(dialectRepairNote ? { dialectRepair: dialectRepairNote } : {}),
      ...(latinRepairNote ? { latinRepair: latinRepairNote } : {}),
    });
  } catch (e) {
    const err = e instanceof Error ? e : new Error(String(e));
    const msg = err.message || "Unknown";
    console.error("[blog/p4-review] Error:", msg);
    if (queueId) await markQueueItemFailed(queueId, `p4: ${msg}`);
    // AI-QUALITY-REPAIR-LOOP (owner order 2026-11-16): a DETERMINISTIC
    // quality-gate failure at P4 (the dialect/Latin repair validators —
    // the exact class that killed run التشغيلة العربية المجدولة (16 نوفمبر 2026)) is a REPAIR
    // DIRECTIVE, not a transient error: the blind ×3 runner retry
    // re-reads the IDENTICAL prompt on the IDENTICAL draft and
    // reproduces the identical defect. The 500 body now carries the
    // SAME machine-readable contract P5 emits (blog-repair-target's
    // closed set — p4-review is already a member) plus the gate
    // violations as repairDiagnostics, so run-step.sh's repair chain
    // re-runs P4 with a ONE-SHOT directed repair directive (the B1
    // law, now self-referential for P4's own gate failures). The
    // UnfixableDefectError ledger rides the diagnostics so the
    // directed re-review knows every strategy already tried and why
    // each failed. Parse/length failures stay the plain ×3 fresh-draw
    // class (no content exists to direct a repair at). No gate or
    // threshold changed — only WHO recovers the row and WHEN.
    const rerunTarget =
      /^(dialect|latin)-repair failed|quality-repair unfixable|^post-edit gates:/i.test(msg)
        ? "p4-review"
        : null;
    const repairDiag =
      rerunTarget === "p4-review"
        ? buildP4RepairDiagnostics(msg, err instanceof UnfixableDefectError ? err.ledger : null)
        : undefined;
    if (rerunTarget && queueId) {
      await stampQueueRowRepairDirective(queueId, rerunTarget);
    }
    return NextResponse.json(
      rerunTarget
        ? {
            error: msg,
            rerunTarget,
            ...(repairDiag ? { repairDiagnostics: repairDiag } : {}),
          }
        : { error: msg },
      { status: 500 },
    );
  }
}

/**
 * CONTENT-QUALITY-PIPELINE-REDESIGN (owner order 2026-12-25): the S4
 * post-edit gate's rejection error — message shape
 * «post-edit gates: <violations joined>» so the catch block's
 * rerunTarget regex recognizes the class and the violations ride the
 * repair directive verbatim (run-step.sh re-runs P4 directed at the
 * measured information loss).
 */
class PostEditGateError extends Error {
  constructor(violations: string[]) {
    super(`post-edit gates: ${violations.join(" | ")}`);
    this.name = "PostEditGateError";
  }
}

/**
 * B1 twin for P4's own gate failures (the P5 buildRepairDiagnostics
 * law, scoped to what P4 knows): the violation text (minus the p4:
 * prefix) plus — when the shared repair loop exhausted its strategies —
 * the honest ledger summary (defects that remained, every strategy
 * tried, why each failed). Capped by the same sanitize law the P4
 * prompt applies to incoming directives (1,500 chars, control chars
 * stripped upstream by sanitizeRepairDirective).
 */
function buildP4RepairDiagnostics(msg: string, ledger: { unfixableReason?: string } | null): string {
  const base = msg.replace(/^p4:\s*/, "").trim();
  const ledgerLine = ledger?.unfixableReason ? ` ${ledger.unfixableReason}` : "";
  return `${base}${ledgerLine}`.replace(/\s+/g, " ").slice(0, 1500);
}
