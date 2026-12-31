import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { normalizeCategory } from "@/lib/blog-server";
import { countWords, splitFaqSection, filterFaqsByRelevance, clampMetaTitle, clampMetaDescription, type OutlinePlan } from "@/lib/blog-pipeline";
// ART-4: the shared prose word counter (markdown symbols stripped, FAQ split out).
import { countProseWords } from "@/lib/blog-word-count";
// ART-7: deterministic internal-link verification (slug exists + language rule).
import { verifyInternalLinks } from "@/lib/blog-link-verify";
import { scanLatinContamination, scanArabicDialect, needsMsaRepair } from "@/lib/blog-msa";
import { runP5QualityGates, completeTitlePrefixAnchors, maxShingleContainment, SHINGLE_CONTAINMENT_CEILING, findAuthorityLinks } from "@/lib/blog-quality-gates";
import { verifyBodyLinks } from "@/lib/blog-link-verify";
import { EDITORIAL_FAQ_COUNT_RANGE, EDITORIAL_AUTHORITY_DOMAINS, EDITORIAL_SEED_AUTHORITY_LINKS } from "@/lib/blog-editorial-law";
import { getRecentPostsByLanguage } from "@/lib/blog-topics";
import { embedBodyImages } from "@/lib/blog-images";
import { insertToolLinks } from "@/lib/blog-tool-links";
import { slugifyAscii } from "@/lib/slug";
import {
  getQueueIdParam,
  fetchQueueItem,
  validateQueueStatus,
  requireRowLang,
  updateQueueItem,
  markQueueItemFailed,
  findRecentPairRows,
  countAutomatedPublishedToday,
  lastAutomatedPublishedCreatedAt,
  blogCadenceVerdict,
  BLOG_CADENCE_DAYS_PER_LANG,
  bundleMarksCoachRequest,
  stampQueueRowRepairDirective,
  type QueueItem,
} from "@/lib/blog-queue";
import { verifyCronAuth } from "@/lib/cron-auth";
import { cronBlogQueueQuerySchema } from "@/lib/validation/schemas";
import { mapP5FailureToRerunTarget } from "@/lib/blog-repair-target";
import { localizedCoverAlt } from "@/lib/blog-cover-alt-ai";
// CONTENT-QUALITY-PIPELINE-REDESIGN (owner order 2026-12-25): the S2
// science review + the S4 post-edit gates + the pair-parity helper —
// the P5 defense-in-depth re-run (see the battery extension below).
import { runScienceReview } from "@/lib/blog-science-review";
// CONTENT-QUALITY-REPAIR-FIRST (owner order 2026-12-25): the S1
// deterministic construction audit joins the P5 defense-in-depth
// re-checks — the article's OWN promise (title/headings/focus) is
// re-verified against the FINAL body; a persistent construction gap
// rides the battery's p4-review rerunTarget (the bounded section-rebuild
// directive), never a silent publish.
import { runConstructionAudit } from "@/lib/blog-construction-audit";
import {
  runPostEditGates,
  stripFaqSectionBody,
  compareLanguageParity,
} from "@/lib/blog-post-edit-gates";

export const maxDuration = 60;

/** AUDIT_REPORT §9-0.3 (2026-09-29) — the REAL length floor at the publish
 * layer. The P2 ask is 1500–2500 words (mandatory), yet NOTHING enforced
 * any floor at publish (audit F3/C1: the only code floor was P2's 400-word
 * parse-validity net; measured median 1,202 words, only 15% in range, six
 * sub-800-word articles shipped). The audit's Phase-0 floor was 1300 —
 * below the 1500 ask (models get slack) but far above the measured median.
 * Owner order 2026-10-02 (Phase 323): floor LOWERED 1300 → 1000 to match
 * the lowered execution floor (BLOG_EXECUTION_WORD_FLOOR); still above
 * the old 400-word net, so a deficient draft can never reach production. */
const P5_WORD_FLOOR = 1000;

/**
 * PIPELINE V3 · PHASE 5 — Publish & Update (ONE language).
 * Pure Node.js / Supabase — NO AI models here (owner spec).
 * Inserts the blog_posts row for the row's OWN language, marks the
 * queue row published. The app's dynamic sitemap.ts picks up new posts
 * automatically on next request.
 *
 * PHASE 157 — BILINGUAL HANDSHAKE: when the queue row carries a pair_id,
 * the later-published twin fills its OWN linked_post_id AND the earlier
 * twin's (bidirectional) — hreflang (blog-sitemap) + LanguageToggle light
 * up automatically per pair. Best-effort in EVERY direction: any failure
 * logs and moves on, the publish itself NEVER fails because of pairing.
 * Unpaired (legacy/degraded) rows keep the exact pre-157 behavior.
 *
 * PHASE 171 (blog-audit proposal ج — 2026-09-10): ONE-AUTOMATIC-ARTICLE/
 * DAY/LANGUAGE LAW now enforced HERE, at the publish layer. Live race
 * evidence: EN published two posts on 09-05 (23:07 + 23:33) — the 23:00
 * backstop dispatched a top-up while GitHub's delayed scheduled run was
 * still on its way; both runs published. The dispatch layer got grace +
 * post-counting (dispatch-pipelines route), and THIS guard is the last
 * line of defense: an AUTOMATIC row (bundle WITHOUT coachRequested) may
 * not publish when another automated row of the same language, created
 * the same UTC day, already published. Coach-requested rows (Phase 162
 * owner override) are exempt — the owner asked for that article.
 *
 * GET /api/cron/blog/p5-publish?queueId=<uuid>
 */
// ONE-SLUG-LAW (2026-08-28j): the local slugify() copy was DELETED —
// slug logic lives only in src/lib/slug.ts (slugifyAscii = exact port).

async function uniqueSlug(base: string, language: "en" | "ar"): Promise<string> {
  if (!supabaseAdmin) return base;
  let slug = base || `post-${Date.now()}`;
  const effectiveBase = base || slug;
  let attempt = 0;
  while (attempt < 5) {
    const { data } = await supabaseAdmin
      .from("blog_posts")
      .select("id")
      .eq("slug", slug)
      .eq("language", language)
      .maybeSingle();
    if (!data) return slug;
    attempt += 1;
    slug = `${effectiveBase}-${Math.random().toString(36).slice(2, 6)}`;
  }
  return `${effectiveBase}-${Date.now()}`;
}

async function titleAlreadyExists(title: string, language: "en" | "ar"): Promise<boolean> {
  if (!supabaseAdmin) return false;
  const normalized = title.trim().toLowerCase();
  if (!normalized) return false;
  const { data } = await supabaseAdmin
    .from("blog_posts")
    .select("id")
    .eq("language", language)
    .ilike("title", normalized)
    .limit(1);
  return Array.isArray(data) && data.length > 0;
}

export async function GET(request: NextRequest) {
  // M6 (audit 2026-09-07): constant-time CRON_SECRET check.
  if (!verifyCronAuth(request))
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!isSupabaseAdminConfigured || !supabaseAdmin)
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

  let publishedPostId: string | null = null;
  let qi: QueueItem | null = null;

  // BLOG-RECOVERY 2026-10-16 (RC3) — repair-directive CONTEXT holder.
  // The pre-recovery B1 diagnostics carried ONLY the gate-violation
  // sentence; the P4 re-run then reproduced the same violations because
  // it had no way to know (a) WHICH citation URLs link-verify had just
  // confirmed dead (it re-added the same famous-but-404 pages: run
  // 36949956731 removed who.int/sodium + acsm/fluid-replacement, the
  // repair re-added them, P5 removed them again — 2 wasted cycles) or
  // (b) WHICH FAQ questions the deterministic relevance filter dropped
  // (6/7 dropped, then 2/2 — the count fell 7→1→0 across the repair
  // cycles instead of recovering). The catch block appends both lists
  // to repairDiagnostics so the ONE-SHOT directive names the actual
  // CAUSES. Pure additive context — no gate, threshold, or error
  // message changes (the `error` field and mapP5FailureToRerunTarget
  // anchors stay byte-identical).
  const repairCtx: { deadUrls: string[]; droppedFaqs: string[]; relevanceHint: string } = {
    deadUrls: [],
    droppedFaqs: [],
    relevanceHint: "",
  };

  try {
    const { data, error: fetchErr } = await fetchQueueItem(queueId);
    if (fetchErr) throw new Error(fetchErr);
    if (!data)
      return NextResponse.json({ ok: false, queueId, skipped: true, reason: "queue_item_not_found" }, { status: 404 });
    qi = data;

    const lang = requireRowLang(qi);

    const statusErr = validateQueueStatus(qi, "reviewed");
    if (statusErr) {
      if (qi.status === "published")
        return NextResponse.json({ ok: true, step: "p5", queueId: qi.id, lang, idempotent: true });
      if (qi.status !== "failed" && !qi.status.startsWith("failed:")) {
        return NextResponse.json(
          { ok: false, queueId: qi.id, skipped: true, reason: "wrong_status", actual_status: qi.status },
          { status: 409 },
        );
      }
      console.warn(`[blog/p5-publish] Re-processing previously failed item ${qi.id}`);
    }

    // FLAT artifacts (V3).
    const bundle = JSON.parse(qi.article_bundle || "{}");
    const outline = bundle.outline as OutlinePlan | undefined;
    const review = bundle.review as { markdown?: string } | undefined;
    const images = (bundle.images ?? []) as { url: string; alt: string; credit: string }[];
    if (!outline?.title || !review?.markdown) {
      throw new Error("p5: missing reviewed artifacts — rerun p4-review");
    }

    // ART-4 (audit AI-GENERATION-PIPELINES 2026-11-15, P1 bucket 5): the
    // length gate now measures PROSE — (a) the FAQ section is SPLIT OUT
    // first (it renders as the separate FAQ cards, and its 150-300 words
    // used to count towards the 1000-word floor), and (b) markdown
    // scaffolding symbols (##, bullets, link targets) are stripped by the
    // shared countProseWords before counting. The split is hoisted above
    // the gate so both consumers share ONE result. The floor VALUE and
    // the fail-honest mechanism are unchanged.
    const { body: earlyFaqStrippedMd, faqs: earlyFaqs } = splitFaqSection(lang, review.markdown);
    const draftWords = countProseWords(earlyFaqStrippedMd);
    if (draftWords < P5_WORD_FLOOR) {
      throw new Error(
        `p5: article too short (${draftWords} prose words, FAQ excluded, < ${P5_WORD_FLOOR}-word floor) — rerun p2-content`,
      );
    }

    // ART-3 (audit P1): the meta-description P5 fallback — a legacy/edge
    // outline whose clamped description is empty or <80 chars used to
    // publish a SERP-empty snippet (P1 now fails fast for NEW outlines;
    // this belt covers rows already in the queue + model drops). The
    // fallback is DETERMINISTIC: the H2-less first paragraph of the body,
    // clamped by the same word-boundary law.
    let publishableMetaDescription = clampMetaDescription(outline.metaDescription, lang);
    if (publishableMetaDescription.trim().length < 80) {
      const firstPara = earlyFaqStrippedMd
        .split(/\n\s*\n/)
        .map((para) => para.replace(/^#{1,6}\s+/gm, "").trim())
        .find((para) => para.length > 60) ?? "";
      if (firstPara) {
        publishableMetaDescription = clampMetaDescription(
          `${outline.title}${lang === "ar" ? " — " : ": "}${firstPara}`,
          lang,
        );
        console.log(
          `[blog/p5-publish] ART-3 meta-description fallback applied (${publishableMetaDescription.length} chars)`,
        );
      }
    }

    // PHASE 171 (proposal ج) — DAILY QUOTA GUARD (publish-layer law):
    // automated rows refuse to publish a SECOND article of the same CAIRO
    // day (BIWEEKLY CADENCE 2026-12-28: «جميع المواعيد بتوقيت
    // Africa/Cairo»; was the UTC day before) for their language.
    // Attribution = queue-row CREATION day (the run's day), so a
    // late-night top-up publishing just after midnight does not eat the
    // next day's slot. Coach rows are exempt. DB unavailable → FAIL
    // CLOSED (owner order 2026-12-31 «فشل قراءة قاعدة البيانات يجب أن
    // يمنع الإنشاء والنشر»): an unreadable counter is 503
    // `daily_quota_unverified`, the row is left untouched and the
    // runner's ×3 retry re-asks — never a publish past an unchecked guard.
    if (!bundleMarksCoachRequest(qi.article_bundle)) {
      const publishedAutomated = await countAutomatedPublishedToday(lang);
      if (publishedAutomated === null) {
        console.warn(`[blog/p5-publish] daily-quota counter unreadable for ${lang} — FAIL-CLOSED, ${qi.id} not published`);
        return NextResponse.json(
          { ok: false, step: "p5", queueId: qi.id, lang, error: "daily_quota_unverified" },
          { status: 503 },
        );
      }
      if (publishedAutomated >= 1) {
        console.warn(
          `[blog/p5-publish] daily quota already met for ${lang} (${publishedAutomated} automated row(s) created today published) — skipping ${qi.id}`,
        );
        return quotaSkip(qi.id, lang, publishedAutomated);
      }
      // BIWEEKLY CADENCE (owner order 2026-12-28 «مقال عربي واحد كل 14
      // يومًا ومقال إنجليزي واحد كل 14 يومًا بفاصل 12 ساعة»): automated
      // rows also refuse to publish when the language's latest automated
      // published row was created fewer than 14 CAIRO days ago — the hard
      // cap that holds against retries, manual workflow re-runs AND
      // backstop dispatches alike (a healthy cycle never reaches this
      // guard; it only bites off-cadence paths — accumulated queue rows,
      // repair loops and stray dispatches). Attribution = queue-row
      // CREATION day (mirroring the daily guard's law), measured in Cairo
      // calendar days («جميع المواعيد بتوقيت Africa/Cairo»). Coach rows
      // are exempt (Phase 162). DB unavailable → FAIL CLOSED (owner
      // order 2026-12-31, the recipes §10-ح law applied to articles): an
      // unreadable anchor is `unverified` → 503 `cadence_unverified`,
      // the row untouched (NOT skipped_cadence_quota — that is the
      // honest verdict for a READABLE anchor inside the window), the
      // runner retries; nothing is published past an unchecked guard.
      const cadence = blogCadenceVerdict(await lastAutomatedPublishedCreatedAt(lang), new Date());
      if (cadence.verdict === "unverified") {
        console.warn(`[blog/p5-publish] cadence anchor unreadable for ${lang} — FAIL-CLOSED, ${qi.id} not published`);
        return NextResponse.json(
          { ok: false, step: "p5", queueId: qi.id, lang, error: "cadence_unverified", cadenceDays: BLOG_CADENCE_DAYS_PER_LANG },
          { status: 503 },
        );
      }
      if (cadence.verdict === "not_due") {
        console.warn(
          `[blog/p5-publish] biweekly cadence not due for ${lang} (${cadence.daysSince} Cairo days since the last automated publish, need ${BLOG_CADENCE_DAYS_PER_LANG}) — skipping ${qi.id}`,
        );
        return quotaSkipCadence(qi.id, lang, cadence.daysSince);
      }
    }

    // ART-6 (audit AI-GENERATION-PIPELINES 2026-11-15, P1 bucket 5): the
    // CAS CLAIM — the daily/weekly quota guards below were read-then-
    // publish with no compare-and-swap, so a manual dispatch racing the
    // GHA-serialized run could double-publish. The row is now atomically
    // claimed (status → "publishing", conditional on the EXACT status this
    // request validated): a retry/dispatch that loses the claim gets an
    // honest 409. The claim also narrows the cross-row quota race to the
    // claim→insert gap (the guards re-run BELOW the claim — the counts
    // see every row already flipped to published by a sibling run). The
    // final flip below is CAS'd on "publishing" the same way.
    {
      const { data: claimed, error: claimErr } = await supabaseAdmin
        .from("blog_generation_queue")
        .update({ status: "publishing" })
        .eq("id", qi.id)
        .eq("status", qi.status)
        .select("id")
        .maybeSingle();
      if (claimErr || !claimed) {
        return NextResponse.json(
          { ok: false, queueId: qi.id, skipped: true, reason: "publish_claim_lost", actual_status: qi.status },
          { status: 409 },
        );
      }
    }

    const safeCategory = normalizeCategory(qi.category);
    const now = new Date().toISOString();

    const title = outline.title || qi.topic;

    if (await titleAlreadyExists(title, lang))
      return dupSkip(qi.id, title, lang);

    const slug = await uniqueSlug(
      slugifyAscii(outline.slugBase || qi.focus_keyword),
      lang,
    );
    const featured = images[0]?.url ?? null;
    // COVER-ALT-INTEGRITY (owner order 2026-12-27): the alt TRAVELS WITH
    // THE IMAGE — P3 sourced images[0].alt through the same safety
    // screens the channel uses, and publishing it was always the intent;
    // the previous `cover_alt: title` dumped the article title instead
    // (the standing title-dump generator Phase D had to patch by hand).
    // EN rows publish the screened stock alt; AR rows publish its faithful
    // MSA translation via blog:cover-alt-ar (title fallback — honest
    // same-language degradation, never an English alt on an Arabic row).
    const coverAlt = await localizedCoverAlt({
      pickAlt: images[0]?.alt,
      language: lang,
      fallbackText: title,
    });

    // AUTOMATIC FREE-TOOL INTERNAL LINKING (owner SEO directive,
    // 2026-09-01): deterministic pass — wraps natural mentions (calories,
    // macros, meal plans, water, body fat, BMI…) with links to the
    // matching FREE TOOL on the site. Language-aware (EN/AR triggers),
    // idempotent, max 3 links/article, never inside existing markdown
    // links. Runs AFTER the P4 review (so the review model cannot strip
    // these links) and BEFORE image embedding.
    //
    // PHASE 172 (owner order — FAQ filler fix): the article-specific FAQ
    // section written in the reviewed markdown is LIFTED into
    // blog_posts.faq_json (the visual FAQ cards) and REMOVED from the
    // body — pre-172 the page rendered the FAQ TWICE (body + cards) and
    // the cards carried the niche-generic P0 FAQs instead of the
    // article's own questions. The lift happens BEFORE the tool-link
    // pass (FAQ card answers render as plain text — no markdown links
    // should be planted in them). Degradation: no recognizable FAQ
    // section → legacy behavior (faq_json from research0, body intact).
    //
    // PHASE 176 (owner report «التعديلات الجديدة اختفت مرة أخرى» — live
    // evidence: the 09-11 protein-timing article lifted creatine +
    // intermittent-fasting + metabolism questions into a protein-TIMING
    // article's FAQ cards): the lifted questions AND the research0
    // fallback now pass the DETERMINISTIC relevance filter
    // (filterFaqsByRelevance — ≥2 shared meaningful words with the
    // article's title+focus; P4's model-ignored instruction was not
    // enough). Relevant-but-fewer beats padded-but-off-topic; zero
    // relevant → no FAQ cards at all (the Phase-172 no-forced-filler
    // law). AR answers that still carry bare Latin tokens are dropped
    // the same way (belt-and-braces for the P4 repair gate).
    // ART-4: the split already ran above the length gate — reuse it.
    const faqStrippedMd = earlyFaqStrippedMd;
    const parsedFaqs = earlyFaqs;
    const relevanceHint = `${outline.title} ${qi.focus_keyword ?? ""}`;
    const relevantFaqs = filterFaqsByRelevance(parsedFaqs, relevanceHint);
    const faqRelevanceDropped = parsedFaqs.length - relevantFaqs.length;
    // RC3: capture the dropped questions + the hint for the repair directive.
    repairCtx.droppedFaqs = parsedFaqs
      .filter((f) => !relevantFaqs.includes(f))
      .map((f) => f.question);
    repairCtx.relevanceHint = relevanceHint;
    if (faqRelevanceDropped > 0) {
      console.log(
        `[blog/p5-publish] FAQ relevance filter: ${faqRelevanceDropped} off-topic question(s) dropped (of ${parsedFaqs.length} lifted)`,
      );
    }
    let finalFaqs = relevantFaqs;
    if (lang === "ar" && finalFaqs.length > 0) {
      const beforeDrop = finalFaqs.length;
      finalFaqs = finalFaqs.filter(
        (f) =>
          scanLatinContamination(f.question).count === 0 &&
          scanLatinContamination(f.answer).count === 0,
      );
      if (finalFaqs.length < beforeDrop) {
        console.log(
          `[blog/p5-publish] FAQ latin gate: ${beforeDrop - finalFaqs.length} contaminated answer(s) dropped`,
        );
      }
    }
    const toolLinkPass = insertToolLinks(faqStrippedMd, lang);

    // AUDIT_REPORT §9-المرحلة 2, item 2 (2026-09-29) — the CITATION
    // LINK VERIFICATION GATE («بوابة تحقق من الروابط (HEAD request)»).
    // The honest-citation policy (option أ) now lets the writing phases
    // cite evidence as links to the whitelisted authority domains —
    // better for GEO than the old blanket ban. Free-chain models DO
    // hallucinate URLs, so every EXTERNAL link in the final body is
    // HEAD-verified here: CONFIRMED-dead links (404/410) are removed to
    // their anchor text BEFORE the battery, so the G4 authority floor
    // measures the VERIFIED state (dead-citation-removed + no authority
    // link left → honest battery failure → backstop regenerates).
    // Fail-OPEN by design (403/405/429/timeout/DNS = kept): an authority
    // that refuses HEAD must never cost a good citation, and the whole
    // pass is bounded (≤12 URLs · ≤30s). Runs on the GHA runner
    // (network available; the Vercel-cron backstop only DISPATCHES the
    // workflow, it never runs P5 itself).
    const linkVerify = await verifyBodyLinks(toolLinkPass.md);
    // RC3: capture the confirmed-dead URLs for the repair directive.
    repairCtx.deadUrls = linkVerify.dead;
    if (linkVerify.dead.length > 0) {
      console.warn(
        `[blog/p5-publish] link-verify: ${linkVerify.dead.length} confirmed-dead citation link(s) REMOVED (anchor kept): ${linkVerify.dead.slice(0, 5).join(", ")}`,
      );
    }
    if (linkVerify.unverified.length > 0) {
      console.log(
        `[blog/p5-publish] link-verify: ${linkVerify.unverified.length} link(s) inconclusive (kept — 403/405/429/timeout): ${linkVerify.unverified.slice(0, 5).join(", ")}`,
      );
    }
    // ART-7 (audit P1): INTERNAL links were never verified — a hallucinated
    // /blog/slug or a wrong-language /ar/blog/ prefix sailed into
    // production (the internal variant of the «85 dead links» class).
    // Deterministic check against the PUBLISHED slugs of the correct
    // language: a dead or wrong-prefix internal link is unwrapped to its
    // anchor text exactly like a dead citation. Fail-soft: a DB hiccup
    // skips the pass (never fails the publish on an infra miss).
    const verifiedExternalMd = linkVerify.md;
    const internalVerify = await verifyInternalLinks(verifiedExternalMd, lang, {
      // ART-7: the published-slug loader — one cached query per language.
      loadSlugs: async (slugLang) => {
        const db = supabaseAdmin!;
        const { data } = await db
          .from("blog_posts")
          .select("slug")
          .eq("is_published", true)
          .eq("language", slugLang)
          .limit(2000);
        return new Set((data ?? []).map((r) => String((r as { slug?: unknown }).slug ?? "")));
      },
    });
    if (internalVerify.removed.length > 0) {
      console.warn(
        `[blog/p5-publish] internal-link verify: ${internalVerify.removed.length} dead/wrong-language link(s) unwrapped: ${internalVerify.removed.slice(0, 5).join(", ")}`,
      );
    }
    const verifiedMd = internalVerify.md;
    // AUDIT_REPORT §9-1.4: the FAQ ceiling applies to the degraded
    // research0 path too (its pool holds up to 10 — the lifted path is
    // already capped at 7 by splitFaqSection).
    // ART-14 (audit AI-GENERATION-PIPELINES 2026-11-15, P1 bucket 5): the
    // research0 FALLBACK list now passes the SAME AR contamination scan
    // the lifted list passes — it used to bypass the filter entirely, so
    // a degraded path shipped Latin-contaminated FAQ cards the lifted
    // path would never allow.
    const fallbackFaqs = filterFaqsByRelevance(bundle.research0?.faqs ?? [], relevanceHint).slice(
      0,
      EDITORIAL_FAQ_COUNT_RANGE.max,
    );
    const finalFaqJson =
      finalFaqs.length > 0
        ? finalFaqs
        : lang === "ar"
          ? fallbackFaqs.filter(
              (f) =>
                scanLatinContamination(f.question).count === 0 &&
                scanLatinContamination(f.answer).count === 0,
            )
          : fallbackFaqs;

    // AUDIT_REPORT §9-المرحلة 1, item 4 (2026-09-29) — the EXPANDED
    // deterministic quality battery (G2-G6; G1 length ran above).
    // Same mechanism as the Latin gate and the Phase-0 length floor:
    // any violation fails the row HONESTLY with a diagnostic naming the
    // gate, and the 00:20 UTC dispatch backstop (M2-1 2026-12-17) tops the day's slot up
    // with a fresh run (audit: «أي فشل → إعادة توليد… markFailed +
    // backstop»). The whole blog is YMYL health content, so the
    // authority-link floor applies to every article (audit F6: 62/97
    // shipped with zero external links). legalTitles = published post
    // titles of THIS language (the P4 anchor law allows an exact title
    // as anchor text); the scan is one light card query and degrades to
    // an empty whitelist on any DB hiccup (gate still runs — a real
    // title-anchor is then judged by the grammar rules alone, which
    // 2-5-word grammatical titles pass anyway).
    let legalTitles: string[] = [];
    let recentPosts: Array<{ title: string; slug: string }> = [];
    try {
      recentPosts = await getRecentPostsByLanguage(lang, 100);
      legalTitles = recentPosts.map((p) => p.title);
    } catch {
      /* best-effort whitelist — battery runs regardless */
    }
    // BLOG-DIVERSITY-ENGINE batch finding (2026-11-13, run 43438011549):
    // DETERMINISTIC title-prefix anchor completion (FAQ-filter precedent
    // — P5 edits only what is provably intended). The review model
    // repeatedly plants the LINKED POST'S TITLE HEAD as the anchor
    // («best protein timing after a workout» → post «Best Protein
    // Timing After a Workout: …»); the head is not the exact legal
    // title, so G5 rejects it and weak models re-plant a different
    // near-miss head every repair cycle (3 cycles measured live).
    // Completing the prefix to the exact title is URL-safe (link
    // verification above already ran; only anchor text changes) and
    // lands the anchor on the always-legal form.
    let gateMd = verifiedMd;
    if (recentPosts.length > 0) {
      const anchored = completeTitlePrefixAnchors(verifiedMd, recentPosts);
      if (anchored.completed.length > 0) {
        console.log(
          `[blog/p5-publish] anchor completion: ${anchored.completed.length} title-prefix anchor(s) completed to the exact post title: ${anchored.completed
            .slice(0, 5)
            .map((c) => `«${c.from}» → «${c.to}»`)
            .join(" · ")}`,
        );
        gateMd = anchored.bodyMd;
      }
    }
    const gateViolations = runP5QualityGates({
      lang,
      bodyMd: gateMd,
      faqCount: finalFaqJson.length,
      legalTitles,
      // ART-15: the outline's own headings — the body must still cover
      // every section the outline promised (P4 may polish, not drop).
      outlineHeadings: Array.isArray(outline.sections) ? outline.sections : [],
    });
    // ── CONTENT-QUALITY-PIPELINE-REDESIGN (owner order 2026-12-25):
    // the P5 defense-in-depth re-run of S2 (deterministic science
    // review on the FINAL body — arithmetic, units, citation format)
    // and S4 (draft-vs-final information preservation). Both already
    // ran at P4 (inside /api/cron/blog/p4-review); the body changed
    // between the two points (FAQ lift, tool links, anchor completion,
    // link-verify — link-verify may legitimately REMOVE a dead
    // citation, and this re-check then directs P4 to replace it with a
    // live seed — the loop converges on the same gates that would
    // otherwise fail it). Violations ride the SAME battery throw below
    // (mapP5FailureToRerunTarget's "quality-gate battery failed" →
    // p4-review), so no new failure surface exists.
    const draftMd: string | undefined =
      (bundle.content as { markdown?: string } | undefined)?.markdown;
    if (typeof draftMd === "string" && draftMd.trim().length > 0) {
      // S2 re-check on the final body (arithmetic / units / citations).
      const scienceFinal = runScienceReview({
        lang,
        draftMd: gateMd,
        outlineHeadings: Array.isArray(outline.sections) ? outline.sections : [],
      });
      for (const v of scienceFinal.violations) {
        gateViolations.push(`science review failed on final: ${v}`);
      }
      // S4 re-check: draft vs final (information preservation).
      const postEdit = runPostEditGates({
        lang,
        draftMd,
        finalMd: gateMd,
        outlineHeadings: Array.isArray(outline.sections) ? outline.sections : [],
      });
      for (const v of postEdit.violations) {
        gateViolations.push(`post-edit battery failed on final: ${v}`);
      }
      // ── CONTENT-QUALITY-REPAIR-FIRST: the S1 construction audit on
      // the FINAL (topic-conditional — the same audit p4-review ran
      // on the draft, now verifying the rebuild actually happened: a
      // calculation-promising article whose final still carries no
      // calculation is the 2026-12-24 published failure class, and it
      // does NOT pass here no matter how green the earlier stages
      // were — «لا تعتبر نجاح المراحل السابقة دليلًا كافيًا»). Rides
      // the same battery throw → p4-review with the gaps as the
      // repair directive (the existing B1 chain — no new failure
      // surface).
      const constructionFinal = runConstructionAudit({
        lang,
        title: outline.title,
        draftMd: gateMd,
        headings: Array.isArray(outline.sections) ? outline.sections : [],
        focusKeyword: qi.focus_keyword,
      });
      for (const v of constructionFinal.violations) {
        gateViolations.push(`construction audit failed on final: ${v}`);
      }
      if (constructionFinal.advisories.length > 0) {
        console.log(`[blog/p5-publish] S1 advisory: ${constructionFinal.advisories.join(" | ")}`);
      }
    }
    // ── AR/EN pair parity (CONTENT-QUALITY-PIPELINE-REDESIGN):
    // measured at publish — advisory metrics + a NARROW blocking set
    // (a 0-vs-≥3 citation asymmetry or a <40% prose asymmetry between
    // the pair's finals). Fail-open: async twins mean the first side
    // of a pair publishes before its twin's final exists — the
    // measurement runs whenever the twin row carries a review.
    try {
      if (qi.pair_id) {
        const myId = qi.id; // narrowed snapshot (mutable let loses narrowing in callbacks)
        const pairRows = await findRecentPairRows(qi.pair_id);
        const twin = pairRows.find((r) => r.id !== myId && r.language !== lang);
        const twinReviewMd = (() => {
          if (!twin?.article_bundle) return null;
          try {
            const tb = JSON.parse(twin.article_bundle) as {
              review?: { markdown?: string };
            };
            return tb.review?.markdown ?? null;
          } catch {
            return null;
          }
        })();
        if (twinReviewMd) {
          const twinBody = stripFaqSectionBody(twinReviewMd);
          const parity = compareLanguageParity(
            {
              authorityCitations: findAuthorityLinks(gateMd).length,
              h2: (gateMd.match(/^##[ \t]+\S/gm) || []).length,
              proseWords: countProseWords(gateMd),
            },
            {
              authorityCitations: findAuthorityLinks(twinBody).length,
              h2: (twinBody.match(/^##[ \t]+\S/gm) || []).length,
              proseWords: countProseWords(twinBody),
            },
          );
          if (parity.advisory) console.log(`[blog/p5-publish] ${parity.advisory}`);
          for (const v of parity.violations) {
            gateViolations.push(`AR/EN parity gate: ${v}`);
          }
        }
      }
    } catch (e) {
      console.warn(
        `[blog/p5-publish] parity measurement skipped (best-effort): ${e instanceof Error ? e.message : e}`,
      );
    }
    // ART-11 (audit P1): the review's own keywordCoverage verdict was
    // DECORATIVE — a review that graded its article's coverage «poor»
    // still published. The verdict now rides the battery as a directed
    // p4-review violation (the review model already knows the keyword —
    // the repair directive asks it to weave the missing coverage in).
    const reviewCoverage = (bundle.review as { report?: { keywordCoverage?: unknown } } | undefined)?.report?.keywordCoverage;
    if (reviewCoverage === "poor") {
      gateViolations.push("review graded keyword coverage as poor (the article under-covers its focus keyword)");
    }
    if (gateViolations.length > 0) {
      throw new Error(
        `p5: quality-gate battery failed — ${gateViolations.join(" | ")} — rerun p4-review`,
      );
    }

    // ART-15 (audit P1): the 5-gram prose-similarity check — the new
    // body's shingle containment against each of the last 8 published
    // bodies of this language. Above the ceiling the repair is
    // REGENERATION (p2-content), so it throws its own named error instead
    // of riding the p4-review battery. Fail-soft: a DB hiccup skips the
    // check (never fails the publish on an infra miss).
    try {
      const { data: recentBodies } = await supabaseAdmin
        .from("blog_posts")
        .select("content")
        .eq("is_published", true)
        .eq("language", lang)
        .order("created_at", { ascending: false })
        .limit(8);
      const publishedBodies = (recentBodies ?? [])
        .map((r) => String((r as { content?: unknown }).content ?? ""))
        .filter((c) => c.length > 0);
      const shingle = maxShingleContainment(gateMd, publishedBodies);
      if (shingle && shingle.ratio > SHINGLE_CONTAINMENT_CEILING) {
        throw new Error(
          `p5: body 5-gram overlap ${(shingle.ratio * 100).toFixed(0)}% with published article #${shingle.againstIndex + 1} (> ${(SHINGLE_CONTAINMENT_CEILING * 100).toFixed(0)}% ceiling) — rerun p2-content`,
        );
      }
    } catch (e) {
      // The shingle violation itself must PROPAGATE (rethrow); only the
      // DB-fetch hiccup degrades open.
      if (e instanceof Error && e.message.includes("5-gram overlap")) throw e;
      console.warn("[blog/p5-publish] ART-15 shingle check degraded open:", e instanceof Error ? e.message : e);
    }

    // ART-17 (audit P1): the <3-images NOTICE — the P3 completion loop now
    // draws from FALLBACK_QUERIES directly (see p3-images), so a healthy
    // run lands 3+; fewer than 3 means the stock sources themselves ran
    // dry. Logged loudly for the queue-health digest (never a publish
    // blocker: the article body renders fine with 1-2 images, and a hard
    // gate here would burn the whole P0→P4 chain over an image miss).
    if (images.length < 3) {
      console.warn(
        `[blog/p5-publish] ART-17 notice: only ${images.length} image(s) sourced for ${slug} (stock sources ran dry) — body embeds degrade gracefully`,
      );
    }

    // PHASE 176 — final deterministic Latin gate (publish-layer law,
    // mirror of the 171 daily-quota guard): an AR article whose BODY
    // still carries bare Latin tokens after the P4 repair did not pass
    // fails HONESTLY here — the row is marked failed with the token
    // list and the 00:20 dispatch backstop (M2-1) tops the day's slot up. EN
    // articles skip (Latin is their prose).
    if (lang === "ar") {
      const bodyLatin = scanLatinContamination(gateMd);
      if (bodyLatin.count > 0) {
        throw new Error(
          `p5: latin contamination in final body (${bodyLatin.count} tokens: ${bodyLatin.tokens.slice(0, 10).join(", ")}) — rerun p4-review`,
        );
      }
      // AI-QUALITY-REPAIR-LOOP (owner order 2026-11-16) — the final
      // DIALECT gate (publish-layer law): the published-corpus MSA law
      // (needsMsaRepair — any STRONG marker OR ≥5 weak) is now enforced
      // at publish for AR bodies, mirroring the Phase-176 Latin gate.
      // WHY IT WAS MISSING: dialect detection lived ONLY inside the P4
      // latin-repair validator, so an AR body with dialect markers but
      // ZERO Latin tokens sailed through P4/P5 and could publish with
      // strong colloquial prose. The P4 dialect repair pass now fixes
      // the markers upstream (dictionary + AI tokens); this gate is the
      // deterministic backstop — a NEW gate, zero loosening anywhere.
      const bodyDialect = scanArabicDialect(gateMd);
      if (needsMsaRepair(gateMd)) {
        const hits = [...bodyDialect.strongHits, ...bodyDialect.weakHits]
          .map(([m, c]) => `${m}×${c}`)
          .slice(0, 8)
          .join(", ");
        throw new Error(
          `p5: dialect contamination in final body (strong=${bodyDialect.strong}, weak=${bodyDialect.weak}: ${hits}) — rerun p4-review`,
        );
      }
    }

    const row = {
      language: lang,
      title,
      slug,
      // PHASE 178: excerpt + meta_description ride the same clamped value
      // (the P1 parser already clamps; this is the idempotent safety for
      // outlines serialized into older queue rows) — no more mid-word cuts.
      excerpt: publishableMetaDescription,
      // BODY IMAGE EMBEDDING LAW: images[0] = featured/og cover; images[1..N]
      // are inserted into the article markdown at section boundaries (was:
      // dropped entirely → every post was a wall of text).
      content: embedBodyImages(gateMd, images),
      // Phase SEO-GEO-6.3 (§12.19 P0-3): word-boundary clamp replaces the
      // old `.slice(0, 60)` mid-word hard cut (23/31 EN titles were landing
      // in the SERP truncated mid-word; AR budget is wider at 70).
      meta_title: clampMetaTitle(outline.title, lang),
      meta_description: publishableMetaDescription,
      focus_keyword: qi.focus_keyword,
      keywords: outline.lsiKeywords,
      category: safeCategory,
      tags: outline.lsiKeywords.slice(0, 5),
      featured_image: featured,
      cover_alt: coverAlt,
      reading_time: Math.max(1, Math.ceil(countWords(review.markdown) / 200)),
      // Phase SEO-GEO-4.1 (2026-09-08): author is the human founder Ahmed
      // Zake, not the brand "Alkemos". The byline UI + Article schema's
      // `author` Person both display this value — using a real human name
      // is the strongest E-E-A-T signal per Google's QRG. resolveAuthor()
      // in authors.ts still normalizes legacy "Alkemos"/"MuscleHub" values
      // to Ahmed Zake for backward compatibility, but new posts ship with
      // the canonical name from the start.
      author: "Ahmed Zake",
      is_published: true,
      published_at: now,
      // AUDIT_REPORT §9-المرحلة 2, item 1 (0097 — 2026-09-29): every
      // pipeline article publishes in the HONEST pending-review state —
      // the byline reads «AI-generated · medical review pending» and the
      // Article schema omits reviewedBy/lastReviewed until the owner
      // actually reviews it (POST /api/admin/blog/review or the editor's
      // own publish). last_reviewed_at stays null — NEVER automatic.
      review_status: "pending",
      last_reviewed_at: null,
      // PHASE 172: article-specific FAQs lifted from the reviewed markdown
      // (see the splitFaqSection block above); research0 fallback only in
      // the degraded no-FAQ-section path.
      faq_json: finalFaqJson,
    };

    const { data: post, error: insertErr } = await supabaseAdmin
      .from("blog_posts")
      .insert(row)
      .select()
      .single();
    if (insertErr) throw new Error(`Post insert (${lang}): ${insertErr.message}`);
    publishedPostId = post?.id || null;

    // ART-6: the final flip is CAS'd on "publishing" — only the claim
    // holder can complete the publish (a stale retry that re-read the row
    // as "reviewed" can never overwrite a completed publish). The flip
    // rides updateQueueItem's expectStatus CAS so the queue module stays
    // the single write surface.
    const flipErr = await updateQueueItem(
      qi.id,
      {
        status: "published",
        ...(lang === "en"
          ? { en_post_id: publishedPostId ?? undefined }
          : { ar_post_id: publishedPostId ?? undefined }),
      },
      { expectStatus: "publishing" },
    );
    if (flipErr) throw new Error(flipErr);

    // PHASE 157 — BILINGUAL HANDSHAKE (best-effort, never fails the
    // publish): find the twin queue row by pair_id; if the twin already
    // published, fill linked_post_id in BOTH directions.
    let handshake: "bidirectional" | "first-of-pair" | "skipped" = "skipped";
    if (qi.pair_id) {
      try {
        const rowId = qi.id; // narrowed snapshot (mutable let loses narrowing in callbacks)
        const pairRows = await findRecentPairRows(qi.pair_id);
        const twin = pairRows.find((r) => r.id !== rowId && r.language !== lang);
        const twinPostId = twin
          ? (lang === "en" ? twin.ar_post_id : twin.en_post_id)
          : null;
        if (twinPostId && publishedPostId) {
          // I published second: point me → twin AND twin → me.
          const mineErr = await supabaseAdmin
            .from("blog_posts")
            .update({ linked_post_id: twinPostId })
            .eq("id", publishedPostId)
            .then(({ error }) => error?.message ?? null);
          const twinErr = await supabaseAdmin
            .from("blog_posts")
            .update({ linked_post_id: publishedPostId })
            .eq("id", twinPostId)
            .then(({ error }) => error?.message ?? null);
          if (mineErr || twinErr) {
            console.warn(
              `[blog/p5-publish] handshake partial (mine=${mineErr ?? "ok"}, twin=${twinErr ?? "ok"})`,
            );
            handshake = mineErr && twinErr ? "skipped" : "bidirectional";
          } else {
            handshake = "bidirectional";
            console.log(`[blog/p5-publish] pair linked ${qi.pair_id}: ${publishedPostId} ↔ ${twinPostId}`);
          }
        } else {
          // I published first — the twin's P5 fills both directions later.
          handshake = "first-of-pair";
        }
      } catch (e) {
        console.warn(
          `[blog/p5-publish] handshake degraded: ${e instanceof Error ? e.message : e}`,
        );
      }
    }

    return NextResponse.json({
      ok: true,
      step: "p5",
      queueId: qi.id,
      lang,
      postId: publishedPostId,
      sitemap: "auto (dynamic sitemap.ts)",
      title: row.title,
      slug,
      toolLinksInserted: toolLinkPass.inserted.length,
      linkVerify: {
        checked: linkVerify.checked.length,
        deadRemoved: linkVerify.dead.length,
        unverifiedKept: linkVerify.unverified.length,
      },
      reviewStatus: "pending",
      faqLifted: finalFaqs.length,
      ...(faqRelevanceDropped > 0 ? { faqRelevanceDropped } : {}),
      handshake,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[blog/p5-publish] Error:", msg);
    if (queueId) {
      const partial = publishedPostId
        ? `partial_publish: ${String(qi?.language ?? "?").toUpperCase()} post ${publishedPostId} inserted but post-update failed. `
        : "";
      await markQueueItemFailed(queueId, `p5: ${partial}${msg || "Unknown"}`);
    }
    // R1 REPAIR CONTRACT (Execution-Path Audit §8.2 A1, 2026-09-29):
    // the deterministic gates above fail on an IMMUTABLE bundle — a
    // blind ×3 retry re-runs the same checks on the same bytes and
    // fails identically (live evidence: three byte-identical P5
    // failures in run 36507693416). The 500 body now carries a
    // machine-readable rerunTarget naming the step that can actually
    // repair THIS row; run-step.mts translates it to exit code 3 and
    // run-step.sh executes the repair in-run on the same queue row
    // (≤2 cycles) before this markFailed becomes final. No gate or
    // threshold changed — only WHO recovers the row and WHEN. Null
    // (infra / unknown) keeps the exact legacy body.
    const rerunTarget = mapP5FailureToRerunTarget(msg);
    // B1 REPAIR DIAGNOSTICS (Execution-Path Audit §8.2 B1 — owner order
    // 2026-10-01): when the repair contract points at p4-review, the 500
    // body ALSO carries the gate violations themselves (the message minus
    // the "p5: " prefix and the "— rerun p4-review" tail) as
    // `repairDiagnostics`. run-step.mts re-emits them as a base64 stdout
    // line, run-step.sh threads them to the p4-review re-run, and the P4
    // route injects them into the review prompt as a ONE-SHOT repair
    // directive — so the model learns WHICH gates rejected the previous
    // review instead of re-reading the identical prompt and reproducing
    // the identical violations (live evidence: runs 78/81/82 — "FAQ count
    // 3" + the same Arabic anchors failed three byte-identical retries).
    // Pure message passthrough: the `error` field above stays verbatim;
    // p2-content targets carry no diagnostics (a word-floor failure needs
    // regeneration, not directed repair — B1 is scoped to p4-review).
    const repairDiagnostics =
      rerunTarget === "p4-review" ? buildRepairDiagnostics(msg, repairCtx) : undefined;
    // R5 REPAIR OBSERVABILITY (Execution-Path Audit §10 Phase R5,
    // 2026-09-30): stamp the directive into the row's bundle so the
    // repair path is MEASURABLE — the marker survives the repair chain
    // (P2-force and P4 spread the bundle) and a row that publishes
    // afterwards carries the proof for the queue-health counter
    // («repair-first vs regenerate»). Best-effort by the same law as
    // markQueueItemFailed above: a stamping hiccup must never mask the
    // honest failure. Pure observability — no gate or budget change.
    if (rerunTarget) {
      await stampQueueRowRepairDirective(queueId, rerunTarget, qi?.article_bundle ?? undefined);
    }
    return NextResponse.json(
      rerunTarget
        ? {
            error: msg || "Failed",
            rerunTarget,
            ...(repairDiagnostics ? { repairDiagnostics } : {}),
          }
        : { error: msg || "Failed" },
      { status: 500 },
    );
  }
}

async function dupSkip(queueId: string, title: string, lang: "en" | "ar") {
  const err = await updateQueueItem(queueId, {
    status: "skipped_duplicate",
    error_message: `p5: duplicate-${lang}-title "${title}"`,
  });
  if (err) console.error(`[blog/p5-publish] Failed to mark skipped_duplicate: ${err}`);
  return NextResponse.json({ ok: true, step: "p5", queueId, lang, skipped: true, reason: `duplicate-${lang}-title`, title });
}

/** BLOG-RECOVERY 2026-10-16 (RC3) — B1 diagnostics + actionable context.
 * Base = the pure violation text exactly as before (the p5: prefix and
 * the "— rerun p4-review" tail stripped; absent context keeps the
 * byte-identical legacy string so the B1 canaries stay green). When the
 * run actually removed dead citation URLs or dropped off-topic FAQ
 * questions, those CAUSES are appended so the P4 repair model can fix
 * them at the root instead of reproducing the identical violations
 * (live evidence: run 36949956731 — 2 repair cycles, FAQ count 7→1→0,
 * the same dead who.int/acsm links re-added and re-removed). Compact by
 * design (≤3 URLs · ≤3 questions · total sliced to the 1500-char B1
 * sanitize cap, core violations first). */
function buildRepairDiagnostics(
  msg: string,
  ctx: { deadUrls: string[]; droppedFaqs: string[]; relevanceHint: string },
): string | undefined {
  const base = msg
    .replace(/^p5:\s*/, "")
    .replace(/\s*—\s*rerun p4-review\s*$/, "")
    .trim();
  if (!base) return undefined;
  const extras: string[] = [];
  // BLOG-RECOVERY-3 round-2 (2026-10-21, live run 39628616769): a repair
  // re-review that regenerates the body WITHOUT any external authority
  // link kept failing G4 again and again (measured: two consecutive
  // cycles rebuilt the article with zero authority links) — the repair
  // directive must carry the exact requirement: keep/restore at least
  // one link to a whitelisted authority domain.
  if (/no external authority link/i.test(base)) {
    extras.push(
      `AUTHORITY LINK REQUIRED: the previous body carried ZERO links to a whitelisted authority domain. Add ONE link to a REAL page — prefer one of these VERIFIED links (they exist; cite the one most relevant to the sentence you attach it to): ${EDITORIAL_SEED_AUTHORITY_LINKS.join(" ; ")} — otherwise use a page on: ${EDITORIAL_AUTHORITY_DOMAINS.slice(0, 6).join(" / ")}. NEVER invent a URL path you are not certain exists. The YMYL E-E-A-T floor is a hard publish gate.`,
    );
  }
  if (ctx.deadUrls.length > 0) {
    extras.push(
      `DEAD CITATION URLS REMOVED at publish verification (confirmed 404/410 — do NOT re-add these exact URLs; cite DIFFERENT authority pages you are certain exist): ${ctx.deadUrls.slice(0, 3).join(" ; ")}`,
    );
  }
  if (ctx.droppedFaqs.length > 0) {
    const hint = ctx.relevanceHint.trim().slice(0, 120);
    extras.push(
      `OFF-TOPIC FAQ QUESTIONS DROPPED by the deterministic relevance filter (a kept FAQ must share at least 2 meaningful words with the article title/focus keyword${hint ? ` "${hint}"` : ""}; rewrite these questions genuinely on-topic for THIS article, or replace them): ${ctx.droppedFaqs.slice(0, 3).map((q) => `"${q}"`).join(" ; ")}`,
    );
  }
  const extra = extras.join(" — ");
  return extra ? `${base} — ${extra}`.slice(0, 1_500) : base;
}

/** PHASE 171 (proposal ج): automated row refused — the day's automated
 *  article already published (one-article/day law, Phase 119). */
async function quotaSkip(queueId: string, lang: "en" | "ar", alreadyPublished: number) {
  const err = await updateQueueItem(queueId, {
    status: "skipped_daily_quota",
    error_message: `p5: daily-quota-${lang} — ${alreadyPublished} automated article(s) created this Cairo day already published (Phase 119 law, enforced 171; Cairo-day window since 2026-12-28)`,
  });
  if (err) console.error(`[blog/p5-publish] Failed to mark skipped_daily_quota: ${err}`);
  return NextResponse.json({
    ok: true,
    step: "p5",
    queueId,
    lang,
    skipped: true,
    reason: "daily-quota-met",
    alreadyPublished,
  });
}

/** BIWEEKLY CADENCE (owner order 2026-12-28): automated row refused —
 *  the language's 14-Cairo-day cadence window has not elapsed. Same
 *  honest-skip shape as the daily guard (Phase 171): the row is marked
 *  skipped so the queue stays inspectable; a coach-triggered run (exempt
 *  by law) or the next week's slots are the legitimate ways forward. */
async function quotaSkipCadence(
  queueId: string,
  lang: "en" | "ar",
  daysSinceLastPublish: number,
) {
  const err = await updateQueueItem(queueId, {
    status: "skipped_cadence_quota",
    error_message: `p5: cadence-quota-${lang} — only ${daysSinceLastPublish} Cairo day(s) since the last automated publish (BIWEEKLY CADENCE law 2026-12-28: one article per language per ${BLOG_CADENCE_DAYS_PER_LANG} Cairo days)`,
  });
  if (err) console.error(`[blog/p5-publish] Failed to mark skipped_cadence_quota: ${err}`);
  return NextResponse.json({
    ok: true,
    step: "p5",
    queueId,
    lang,
    skipped: true,
    reason: "cadence-not-due",
    daysSinceLastPublish,
  });
}
