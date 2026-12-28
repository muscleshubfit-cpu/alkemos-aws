#!/usr/bin/env node
/**
 * Blog queue weekly ROI reading — SITE-REVIEW M2-5 (owner order 2026-12-18
 * «نفّذ البند التالي غير المنفّذ» from
 * docs/archive/SITE-REVIEW-IMPLEMENTATION-PLAN-2026-12-15.md).
 *
 * WHY: the plan's M2-5 row — «قياس العائد بعد الإصلاحات: قراءة
 * /api/ai/queue-health أسبوعيًا (المقيس بعد M1-1 يصبح موثوقًا) مع الالتزام
 * بقانون الوتيرة الأسبوعية (4 مقالات)». Success criterion (the plan's own
 * words): «خلال 4 أسابيع: ≥80% نجاح نشر للصفوف الجديدة (عكس الـ20%
 * المقيس) والتزام 4 مقالات/أسبوع فعلًا». The measured baseline (review
 * E-02, re-measured live at the first reading 2026-12-18): the last 40
 * rows before the fixes wall = 32 failed / 8 published = 20% publish
 * success. The three dominant E-02 classes were fixed by M2-2 (FAQ
 * rewrite-on-topic generation law), M2-3 (EDITORIAL_WORD_TARGET 1200+),
 * M2-4 (+ its review: deterministic editorial proof) — ALL published and
 * verified live on production 2026-12-18. This script is the weekly
 * measuring instrument that turns those pending 14-day criteria into
 * auditable readings.
 *
 * SAFETY LAWS (the db-blog-state-inspect.mjs / gsc-ar-weekly-report.py
 * channel shape):
 *   - READ-ONLY by construction: plain PostgREST GETs, ZERO write verbs
 *     (no PATCH/POST/DELETE/RPC anywhere). The service-role key is read
 *     from env, used in headers, NEVER printed.
 *   - Node 22, ZERO dependencies (fetch built-in) — zero installs
 *     (discipline A-12, the gemini/gsc weekly-report precedent).
 *   - Honest red: exits 1 when the secrets are missing or a read fails;
 *     writes NO partial report on failure.
 *   - Verdict honesty (§12.2): the M2-5 criterion is PENDING until its
 *     4-week window closes — this script NEVER renders PASS early, it
 *     never claims an unmeasured result (a zero-row window is reported
 *     as zero, not as success), and at window close a PASS additionally
 *     requires ≥1 complete week judged inside the window (zero judged
 *     weeks ⇒ no cadence proof ⇒ FAIL, never PASS).
 *
 * Reading semantics (the pinned laws — exported for the canary):
 *   FIXES_WALL_ISO    = 2026-12-18T00:00:00Z. The M2-2/3/4 fixes all went
 *     live on production 2026-12-18 (each push's build-info verified in its
 *     own session), and the last pre-fix row is 2026-12-17T23:47:10Z — so
 *     the wall cleanly separates the pre-fix population from every row the
 *     fixed code can create (the first post-fix slot is EN Fri 22:00 UTC).
 *   CRITERION_WINDOW_WEEKS = 4 → the window runs 2026-12-18 → 2027-01-15.
 *   TARGET_SUCCESS_PCT = 80 (≥80%, versus the measured 20% baseline).
 *   BIWEEKLY CADENCE (owner order 2026-12-29): the retired weekly
 *     targets (4 articles/week = 2/lang/week, WEEKLY CADENCE 2026-11-13)
 *     no longer govern — the cadence is now the per-language TRACKER
 *     (one article per language per 14 CAIRO days, measured from the
 *     latest published row's created_at — the same anchor the p0/p5
 *     publish guards read). The weekly-judgment laws (complete-week
 *     2+2, zero-publication materialization, slot-cycle timing) were
 *     retired WITH that cadence — git history preserves the era and
 *     its four review-gap canaries verbatim.
 *   EVERY complete ISO week inside the window APPEARS in the evaluation,
 *     even with ZERO published articles — the week is materialized from its
 *     Monday (once it has begun) with 0 EN + 0 AR and judged FAILED. Weeks
 *     were previously created from published rows ONLY, so a whole
 *     publication-less week could VANISH from the evaluation while other
 *     weeks met the law and the criterion rendered a wrong PASS at close
 *     (SITE-REVIEW-M2-5-REVIEW2 gap 3: a week that published nothing is a
 *     failed week, never an absent week — لا يختفي أسبوع من التقييم).
 *   A week is JUDGED only at/after its FOUR publication slots have all
 *     completed by reading time (M2-5-REVIEW3 2026-12-18 — the leftover
 *     note on the 42e0efb1 independent review): the week's last fire is
 *     EN Friday 22:00 UTC and a slot's article is expected ≤90 min after
 *     its hour (the SCHEDULE HEALTH / Phase-171 grace), so the week's slot
 *     cycle closes Friday 23:30 UTC. A MANUAL mid-week workflow_dispatch
 *     therefore REPORTS the running week (counts as read, in-progress
 *     context) but NEVER grades it — an incomplete reading must never
 *     render an early failure verdict for a week whose Thursday/Friday
 *     slots have not fired yet. The scheduled Saturday 07:10 UTC reading
 *     sits past the cycle close by design, so it still grades (closes) the
 *     week — the weekly closure semantics are untouched.
 *   Failure categories classify the failed rows' error_message — the
 *     exact live taxonomy measured 2026-12-18 (see classifyFailureCategory).
 *
 * Usage (GitHub Actions blog-queue-weekly-roi.yml — Saturdays 07:10 UTC +
 *   dispatch; locally with the session-held read-only credentials):
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
 *     node scripts/blog-queue-weekly-roi.mjs
 * Updates docs/ai/blog-queue-weekly-roi.md — newest reading on top,
 * 8-section retention (older readings live in git history).
 *
 * This script NEVER commits by itself — the workflow step commits with the
 * owner identity (GIT-IDENTITY law: muscleshubfit@gmail.com; the push is a
 * docs-only change that skips the deploy pipeline via paths-ignore).
 */

import { readFileSync, writeFileSync } from "node:fs";
import { realpathSync } from "node:fs";

// ── THE PINNED LAWS (single source — the canary pins these verbatim) ──
export const FIXES_WALL_ISO = "2026-12-18T00:00:00Z";
export const CRITERION_WINDOW_WEEKS = 4;
export const TARGET_SUCCESS_PCT = 80;
export const BASELINE_WINDOW_ROWS = 40; // the review's own window shape
export const RETENTION_SECTIONS = 8;
export const REPORT_PATH = "docs/ai/blog-queue-weekly-roi.md";
export const MARKER_START = "<!-- AUTO-WEEKLY-START -->";
export const MARKER_END = "<!-- AUTO-WEEKLY-END -->";

// ── BIWEEKLY CADENCE (owner order 2026-12-29 «مقال عربي واحد كل 14 يومًا
//    ومقال إنجليزي واحد كل 14 يومًا بفاصل 12 ساعة»): the OLD weekly
//    cadence targets (4 articles/week = 2/lang/week, pinned since
//    2026-11-13) are SUPERSEDED — the M2-5 criterion at window close
//    (2027-01-15) now judges the SUCCESS RATE alone (≥80%), and the
//    cadence judgment became the per-language BIWEEKLY TRACKER below
//    (the same Cairo-day anchor law the publish layer enforces:
//    src/lib/blog-queue.ts BLOG_CADENCE_DAYS_PER_LANG / cairoDaysBetween
//    — mirrored here in plain JS, the script is .mjs and imports no TS). ──
/** The owner order instant that made the biweekly cadence the law. */
export const BIWEEKLY_POLICY_WALL_ISO = "2026-12-29T00:00:00Z";
/** One automated article per language per 14 CAIRO days (the policy). */
export const BLOG_CADENCE_DAYS = 14;
/** A language is OVERDUE when its last automated publish is older than
 *  the cadence + this grace (the heartbeat/backstop may legally land
 *  a day or two after the due day: the weekly Monday heartbeat + the
 *  daily 00:20 UTC backstop top-up). */
export const CADENCE_OVERDUE_GRACE_DAYS = 2;
/** Cairo calendar-day arithmetic (UTC+2 winter / UTC+3 summer, DST via
 *  Intl) — the policy timezone law «جميع المواعيد بتوقيت Africa/Cairo».
 *  Mirrors src/lib/blog-queue.ts cairoDayNumber (pure; no imports — the
 *  script is .mjs). */
export function cairoDayNumber(dateLike) {
  const d = dateLike instanceof Date ? dateLike : new Date(dateLike);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
  const [y, m, day] = parts.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, day) / 86400000);
}
/** Whole Cairo days between two instants (positive when later is on a
 *  later Cairo day). */
export function cairoDaysBetween(earlier, later) {
  return cairoDayNumber(later) - cairoDayNumber(earlier);
}

const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;

// ── Failure taxonomy (the exact live error_message shapes measured
//    read-only 2026-12-18; digits and provider names vary) ──
const CATEGORY_RULES = [
  ["faq-count", /FAQ count \d+ outside the \d+-\d+ range/i],
  ["p5-too-short", /article too short \(\d+ prose words, FAQ excluded/i],
  ["p2-empty-short", /empty\/too-short article from /i],
  ["review-json", /invalid review JSON from /i],
  ["review-too-short", /review output too short from /i],
  ["authority-link", /no external authority link/i],
  ["outline-headings", /outline section heading/i],
  ["anchors", /ungrammatical keyword-list anchor/i],
  ["duplicate-title", /duplicates a recent published article/i],
  ["latin-repair", /latin-repair failed validation/i],
  ["provider-chain", /All AI providers failed/i],
];

/** Classify one failed row's error_message — FIRST matching rule wins;
 * anything else is "other" (never silently dropped). */
export function classifyFailureCategory(errorMessage) {
  const msg = String(errorMessage || "");
  for (const [name, re] of CATEGORY_RULES) {
    if (re.test(msg)) return name;
  }
  return "other";
}

/** The three M2 sub-criterion classes (their 14-day windows also open at
 * the wall): M2-2 = FAQ count · M2-3 = both short classes · M2-4 = review
 * JSON. Mapping is fixed law, pinned by the canary. */
export const M2_CLASS_TO_CATEGORIES = {
  "M2-2 (FAQ count)": ["faq-count"],
  "M2-3 (too short)": ["p5-too-short", "p2-empty-short"],
  "M2-4 (review JSON)": ["review-json"],
};

/** ISO week key "2026-W51" — the Thursday algorithm (a week belongs to
 * the ISO year of its Thursday; the canary calendar-verifies the 53-week
 * 2026 boundary: 2026-12-28 → 2026-W53, 2027-01-04 → 2027-W01). */
export function isoWeekKey(isoString) {
  const d = new Date(isoString);
  const utc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc - yearStart) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

/** ISO week Monday 00:00Z for a week key — used to decide whether a week
 * falls ENTIRELY inside the criterion window (complete = judged). */
export function isoWeekMondayMs(weekKey) {
  const m = /^(\d{4})-W(\d{2})$/.exec(String(weekKey));
  if (!m) return null;
  const year = Number(m[1]);
  const week = Number(m[2]);
  // Jan 4 is always in W01 (ISO 8601) — walk from its Monday.
  const jan4 = Date.UTC(year, 0, 4);
  const jan4Day = new Date(jan4).getUTCDay() || 7;
  const week1Monday = jan4 - (jan4Day - 1) * 86400000;
  return week1Monday + (week - 1) * 7 * 86400000;
}

function pct(part, whole) {
  if (!whole) return null;
  return Math.round((part / whole) * 100);
}

/**
 * Compute the full weekly reading from queue rows — PURE (no IO, no env).
 *
 * @param {{rows: Array<{created_at: string, status: string, language: string|null, error_message: string|null}>,
 *          baselineRows: Array<{status: string}>,
 *          aiJobs: Array<{status: string}>,
 *          nowIso: string}} input
 *   rows — queue rows fetched from the union lower bound
 *   (min(FIXES_WALL, now-14d)) upward: pre-fix rows may appear for context
 *   and are excluded from the post-fix population by the wall itself.
 */
export function computeReading({ rows, baselineRows, aiJobs, nowIso }) {
  const nowMs = Date.parse(nowIso);
  const wallMs = Date.parse(FIXES_WALL_ISO);
  const windowEndMs = wallMs + CRITERION_WINDOW_WEEKS * MS_PER_WEEK;
  const weeksElapsed = Math.max(0, Math.min(CRITERION_WINDOW_WEEKS, Math.floor((nowMs - wallMs) / MS_PER_WEEK)));

  // ── Baseline: the LAST 40 rows created BEFORE the wall (the frozen
  //    review population — re-measured every week from the same shape).
  const baselineFailed = baselineRows.filter((r) => String(r.status || "").startsWith("failed")).length;
  const baselinePublished = baselineRows.filter((r) => r.status === "published").length;
  const baseline = {
    rows: baselineRows.length,
    failed: baselineFailed,
    published: baselinePublished,
    successPct: pct(baselinePublished, baselinePublished + baselineFailed),
  };

  // ── The post-fix criterion population (created_at ≥ the wall). ──
  const postFixRows = rows.filter((r) => Date.parse(r.created_at) >= wallMs);
  const published = postFixRows.filter((r) => r.status === "published");
  const failed = postFixRows.filter((r) => String(r.status || "").startsWith("failed"));
  const skipped = postFixRows.filter((r) => String(r.status || "").startsWith("skipped_"));
  const other = postFixRows.filter(
    (r) => r.status !== "published" && !String(r.status || "").startsWith("failed") && !String(r.status || "").startsWith("skipped_"),
  );
  const terminal = published.length + failed.length;

  // ── Failure-category census over the post-fix failed rows. ──
  const categories = {};
  for (const r of failed) {
    const c = classifyFailureCategory(r.error_message);
    categories[c] = (categories[c] || 0) + 1;
  }
  const m2Classes = {};
  for (const [label, cats] of Object.entries(M2_CLASS_TO_CATEGORIES)) {
    m2Classes[label] = cats.reduce((a, c) => a + (categories[c] || 0), 0);
  }

  // ── BIWEEKLY CADENCE TRACKER (owner order 2026-12-29): the per-language
  //    Cairo-day distance from the latest published row — the same
  //    anchor law the publish layer enforces (p0/p5 guards read
  //    lastAutomatedPublishedCreatedAt; this reading reports the health
  //    of that cadence). Coach-marked rows are EXCLUDED from the anchor
  //    (the guard exempts them; the tracker must measure the same thing).
  //    A language is DUE at ≥14 Cairo days (eligible for its next
  //    article) and OVERDUE past cadence+grace (the heartbeat/backstop
  //    may legally land a day or two after the due day). ──
  const langAnchor = { en: null, ar: null };
  for (const r of rows) {
    if (r.status !== "published") continue;
    const lang = r.language === "en" ? "en" : "ar";
    const createdMs = Date.parse(r.created_at);
    if (Number.isNaN(createdMs)) continue;
    if (langAnchor[lang] === null || createdMs > langAnchor[lang]) {
      langAnchor[lang] = createdMs;
    }
  }
  const cadenceTracker = {};
  for (const lang of ["en", "ar"]) {
    const anchorMs = langAnchor[lang];
    const days =
      anchorMs === null
        ? null
        : cairoDaysBetween(new Date(anchorMs), new Date(nowMs));
    cadenceTracker[lang] = {
      lastPublishedAt: anchorMs === null ? null : new Date(anchorMs).toISOString(),
      daysSinceLastPublish: days,
      due: days === null ? true : days >= BLOG_CADENCE_DAYS,
      overdue: days !== null && days > BLOG_CADENCE_DAYS + CADENCE_OVERDUE_GRACE_DAYS,
    };
  }
  const cadenceMet =
    cadenceTracker.en.overdue !== true && cadenceTracker.ar.overdue !== true;
  const cadenceVerdict = cadenceMet
    ? "ON-TRACK"
    : `OVERDUE(${["en", "ar"].filter((l) => cadenceTracker[l].overdue).join("+")})`;

  // ── Weekly publication table — CONTEXT ONLY now (the per-ISO-week
  //    counts per language, over the weeks present in the fetched
  //    window; pre-policy weeks included as history). The 2+2/week MET
  //    judgment retired WITH the weekly cadence it pinned (owner order
  //    2026-12-29; the gaps 1–4 regression canaries retired with it —
  //    git history preserves the whole era). ──
  const cadenceMap = new Map(); // weekKey → {en, ar}
  for (const r of rows) {
    if (r.status !== "published") continue;
    const wk = isoWeekKey(r.created_at);
    const slot = cadenceMap.get(wk) || { en: 0, ar: 0 };
    const lang = r.language === "en" ? "en" : "ar";
    slot[lang] += 1;
    cadenceMap.set(wk, slot);
  }
  const cadence = [...cadenceMap.entries()]
    .map(([week, slot]) => ({
      week,
      ...slot,
      total: slot.en + slot.ar,
      // Context rows are never judged under the biweekly policy.
      judged: false,
      met: null,
    }))
    .sort((a, b) => (a.week < b.week ? -1 : 1));

  // ── Criterion verdict — NEVER claimed early (§12.2): the verdict is
  //    PENDING until the window closes, even at 100% success. At close,
  //    PASS requires the SUCCESS RATE alone (≥80%): the old 4/week
  //    cadence clause was SUPERSEDED by the owner's biweekly policy
  //    (2026-12-29) mid-window — the cadence health is reported by the
  //    tracker above instead of gating this verdict. ──
  const successPct = pct(published.length, terminal);
  const windowClosed = nowMs >= windowEndMs;
  let verdict = "PENDING";
  if (windowClosed) {
    verdict = successPct !== null && successPct >= TARGET_SUCCESS_PCT ? "PASS" : "FAIL";
  }

  // ── ai_jobs census (the queue-health panel's own probe shape). ──
  const aiJobsCounts = {};
  for (const r of aiJobs || []) {
    const st = String(r.status || "");
    aiJobsCounts[st] = (aiJobsCounts[st] || 0) + 1;
  }

  return {
    nowIso,
    wallMs,
    windowEndMs,
    weeksElapsed,
    baseline,
    postFix: {
      rows: postFixRows.length,
      published: published.length,
      failed: failed.length,
      skipped: skipped.length,
      other: other.length,
      terminal,
      successPct,
    },
    categories,
    m2Classes,
    cadence,
    cadenceTracker,
    cadenceVerdict,
    verdict,
    aiJobsCounts,
  };
}

const AR = {
  faqCount: "عدد FAQ خارج 4–7",
  p5TooShort: "مقال قصير (نثر المتن)",
  p2EmptyShort: "مسودة فارغة/قصيرة (P2)",
  reviewJson: "JSON مراجعة غير صالح",
  reviewTooShort: "مخرج مراجعة قصير",
  authorityLink: "صفر رابط مصدر",
  outlineHeadings: "عناوين مخطط مفقودة",
  anchors: "مراسٍ غير قواعدية",
  duplicateTitle: "عنوان مكرر",
  latinRepair: "إصلاح لاتيني فاشل",
  providerChain: "كل المزودين فشلوا",
  other: "أخرى",
};
const AR_CATEGORY = {
  "faq-count": AR.faqCount,
  "p5-too-short": AR.p5TooShort,
  "p2-empty-short": AR.p2EmptyShort,
  "review-json": AR.reviewJson,
  "review-too-short": AR.reviewTooShort,
  "authority-link": AR.authorityLink,
  "outline-headings": AR.outlineHeadings,
  anchors: AR.anchors,
  "duplicate-title": AR.duplicateTitle,
  "latin-repair": AR.latinRepair,
  "provider-chain": AR.providerChain,
  other: AR.other,
};

/** Render ONE reading section (Arabic — the repo's documentation
 * language). PURE. */
export function renderReadingSection(r) {
  const p = r.postFix;
  const lines = [];
  const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
  lines.push(`### القراءة — ${r.nowIso} (الأسبوع ${r.weeksElapsed}/${CRITERION_WINDOW_WEEKS})`);
  lines.push("");
  lines.push(
    `**نافذة المعيار:** ${iso(r.wallMs)} → ${iso(r.windowEndMs)} (${CRITERION_WINDOW_WEEKS} أسابيع) — الحكم: **${r.verdict}** (لا يُدّعى اجتياز قبل انقضاء النافذة — قانون الصدق §12.2)`,
  );
  lines.push("");
  lines.push(
    `**إيقاع النشر (قانون 2026-12-29):** مقال عربي واحد كل ${BLOG_CADENCE_DAYS} يومًا قاهريًا + مقال إنجليزي واحد كل ${BLOG_CADENCE_DAYS} يومًا بفاصل 12 ساعة — الحالة: **${r.cadenceVerdict}**`,
  );
  lines.push("");
  lines.push(`| اللغة | آخر نشر آلي | أيام قاهرة منذ النشر | مستحقة (≥${BLOG_CADENCE_DAYS}) | متأخرة (> ${BLOG_CADENCE_DAYS + CADENCE_OVERDUE_GRACE_DAYS}) |`);
  lines.push(`|---|---|---|---|---|`);
  for (const lang of ["ar", "en"]) {
    const t = r.cadenceTracker[lang];
    lines.push(
      `| ${lang === "ar" ? "العربية" : "الإنجليزية"} | ${t.lastPublishedAt === null ? "—" : t.lastPublishedAt.slice(0, 10)} | ${t.daysSinceLastPublish === null ? "—" : t.daysSinceLastPublish} | ${t.due ? "نعم" : "لا"} | ${t.overdue ? "نعم" : "لا"} |`,
    );
  }
  lines.push("");
  lines.push(`**خط الأساس (آخر ${BASELINE_WINDOW_ROWS} صفًا قبل الجدار):** ${r.baseline.failed} فاشلًا / ${r.baseline.published} منشورة = **${r.baseline.successPct === null ? "—" : r.baseline.successPct}%** — المجموعة المجمدة المقيسة بالمراجعة E-02، تُعاد قراءتها من نفس الشكل كل أسبوع.`);
  lines.push("");
  lines.push(`| مجتمع الصفوف الجديدة (≥ الجدار ${iso(r.wallMs)}) | العدد |`);
  lines.push(`|---|---|`);
  lines.push(`| صفوف جديدة | ${p.rows} |`);
  lines.push(`| منشورة | ${p.published} |`);
  lines.push(`| فاشلة | ${p.failed} |`);
  lines.push(`| تخطيات حصة (skipped_*) | ${p.skipped} |`);
  lines.push(`| حالات أخرى | ${p.other} |`);
  lines.push(`| نهائية (منشورة+فاشلة) | ${p.terminal} |`);
  lines.push(`| **عائد النشر بعد الإصلاحات** | **${p.successPct === null ? "— (لا صفوف نهائية بعد)" : p.successPct + "%"}** (الهدف ≥${TARGET_SUCCESS_PCT}%) |`);
  lines.push("");
  const catEntries = Object.entries(r.categories).sort((a, b) => b[1] - a[1]);
  if (catEntries.length === 0) {
    lines.push(`**أصناف الفشل (الصفوف الفاشلة الجديدة):** لا صفوف فاشلة جديدة بعد الجدار.`);
  } else {
    lines.push(`**أصناف الفشل (الصفوف الفاشلة الجديدة):** ${catEntries.map(([c, n]) => `${AR_CATEGORY[c] || c} ×${n}`).join(" · ")}`);
  }
  lines.push("");
  lines.push(
    `**أصناف M2 الفرعية المعالجة (نوافذ 14 يومًا من ${iso(r.wallMs)} → 2027-01-01):** ${Object.entries(r.m2Classes)
      .map(([label, n]) => `${label}: ${n} فشل`)
      .join(" · ")} — صفر <10% من الفشل الكلي هو معيار كل نافذة (تُقاس عند انقضائها).`,
  );
  lines.push("");
  if (r.cadence.length === 0) {
    lines.push(`**الوتيرة الأسبوعية:** لا صفوف منشورة داخل نطاق الجلب.`);
  } else {
    lines.push(`**المنشورات أسبوعيًا (سياق تاريخي فقط — لا حكم أسبوعيًا بعد قانون 2026-12-29):**`);
    lines.push("");
    lines.push(`| أسبوع ISO | EN | AR | إجمالي |`);
    lines.push(`|---|---|---|---|`);
    for (const w of r.cadence) {
      lines.push(`| ${w.week} | ${w.en} | ${w.ar} | ${w.total} |`);
    }
    lines.push("");
    lines.push(`حكم الإيقاع: **${r.cadenceVerdict}** — المتتبع أعلاه (متتبع الإيقاع نصف الشهري بقانون 2026-12-29)؛ جدول الأسابيع أدناه سياق تاريخي فقط (عدد المنشورات أسبوعيًا)، وشرط الوفاء الأسبوعي 2+2 تقاعد مع قانون الوتيرة الأسبوعية 2026-11-13.`);
  }
  lines.push("");
  lines.push(
    `**ai_jobs (مرآة العدادات في لوحة queue-health):** ${Object.entries(r.aiJobsCounts).map(([s, n]) => `${s} ${n}`).join(" · ") || "لا صفوف"}`,
  );
  lines.push("");
  lines.push(`---`);
  lines.push("");
  return lines.join("\n");
}

/** Build the FULL report file: provenance header + marker-wrapped newest-
 * first sections, retention-capped. PURE (the canary pins retention). */
export function buildReportFile({ headerMarkdown, sections }) {
  const kept = sections.slice(0, RETENTION_SECTIONS);
  // SITE-REVIEW-M2-5-REPORT-MARKER-2026-12-19 (the 765f49d review note):
  // the END marker is emitted on its OWN line — the body's trailing-newline
  // state is normalized first (a fresh renderReadingSection ends "---\n",
  // while a section re-parsed by insertReadingIntoReport ends "---" because
  // the re-parse strips the inner trailing newlines), so a repeated update
  // can never glue MARKER_END onto the "---" rule.
  const body = kept.join("\n").replace(/\n+$/, "");
  return `${headerMarkdown}\n${MARKER_START}\n${body}\n${MARKER_END}\n`;
}

/** Insert this week's reading into an existing report file body (keeping
 * the retention cap); returns the new full file content. PURE. */
export function insertReadingIntoReport({ existingFileContent, headerMarkdown, section }) {
  let existingSections = "";
  const startIdx = existingFileContent.indexOf(MARKER_START);
  if (startIdx !== -1) {
    const endIdx = existingFileContent.indexOf(MARKER_END);
    const inner = existingFileContent.slice(startIdx + MARKER_START.length, endIdx === -1 ? undefined : endIdx);
    existingSections = inner.replace(/^\n+/, "").replace(/\n+$/, "");
  }
  const prior = existingSections ? existingSections.split(/\n(?=### القراءة —)/).filter((s) => s.trim()) : [];
  const all = [section, ...prior];
  return buildReportFile({ headerMarkdown, sections: all });
}

const REPORT_HEADER = `# قراءة عائد طابور المدونة الأسبوعية — SITE-REVIEW M2-5

> **المنشأ:** أمر المالك 2026-12-18 «نفّذ البند التالي غير المنفّذ» — بند M2-5 من خطة \`docs/archive/SITE-REVIEW-IMPLEMENTATION-PLAN-2026-12-15.md\`: «قياس العائد بعد الإصلاحات: قراءة \`/api/ai/queue-health\` أسبوعيًا».
> **القناة:** سير عمل \`blog-queue-weekly-roi.yml\` (كل سبت 07:10 UTC بعد فتحة EN الجمعة 22:00Z وقبل AR الاثنين 05:00Z + \`workflow_dispatch\`) يشغّل \`scripts/blog-queue-weekly-roi.mjs\` — قراءة-فقط عبر PostgREST من \`blog_generation_queue\` و\`ai_jobs\` (نفس قناة \`db-blog-state-inspect\` ونفس بيانات لوحة \`/api/ai/queue-health\` — صفر أفعال كتابة).
> **المعيار الأسمى (M2-5 بعد أمر المالك 2026-12-29):** ≥${TARGET_SUCCESS_PCT}% نجاح نشر للصفوف الجديدة (عكس الـ20% المقيس) — عبر ${CRITERION_WINDOW_WEEKS} أسابيع من 2026-12-18 → 2027-01-15. بند الوتيرة الأسبوعية (4 مقالات/أسبوع = 2+2) **تقاعد بأمر المالك** (سياسة النشر الجديدة: مقال واحد لكل لغة كل ${BLOG_CADENCE_DAYS} يومًا قاهريًا) وصحته الآن يقيسها متتبع الإيقاع أعلاه (ON-TRACK/OVERDUE لكل لغة) بمعزل عن حكم النجاح. **الحكم معلق PENDING حتى انقضاء النافذة (قانون الصدق §12.2) ولا يُدّعى اجتياز قبل انقضائها.**
> **جدار الإصلاحات:** ${FIXES_WALL_ISO} — إصلاحات M2-2/M2-3/M2-4 (+مراجعتها) نُشرت كلها على الإنتاج 2026-12-18 وآخر صف قبلها 2026-12-17T23:47:10Z، وأول فتحة بعدها EN الجمعة 22:00Z.
> **خط الأساس المرجعي:** آخر 40 صفًا قبل الجدار = 32 فاشلًا / 8 منشورة = 20% (مراجعة E-02، أعيد قياسها حيًّا بالقراءة الأولى 2026-12-18) — يُعاد احتسابه من نفس التجمع المجمد كل أسبوع.
> **الاحتفاظ:** أحدث قراءة أولًا، 8 أقراء (القراءات الأقدم بتاريخ git).
`;

// ── IO main — entry-guarded so the canary imports the pure law WITHOUT
//    triggering the network/write path (vitest sets its own argv[1]). ──
async function main() {
  const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!SUPABASE_URL || !SERVICE_KEY) {
    console.error(
      "[blog-queue-weekly-roi] missing env: NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY — the weekly reading was NOT pulled (honest red)",
    );
    process.exit(1);
  }
  async function rest(path) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      signal: AbortSignal.timeout(20_000),
    });
    const text = await res.text();
    if (!res.ok) {
      throw new Error(`PostgREST ${res.status} on ${path.slice(0, 60)}…: ${text.slice(0, 200)}`);
    }
    return JSON.parse(text);
  }

  const nowIso = new Date().toISOString();
  const nowMs = Date.parse(nowIso);
  const wallMs = Date.parse(FIXES_WALL_ISO);
  // Union lower bound: cover ≥ the wall (criterion population) AND ≥ the
  // last 14 days (cadence context) — the EARLIER of the two.
  const fetchFromMs = Math.min(wallMs, nowMs - 14 * 24 * 60 * 60 * 1000);
  const fetchFromIso = new Date(fetchFromMs).toISOString();

  const SELECT_COLS = "created_at,status,language,error_message";
  const [windowRows, baselineRows, aiJobs] = await Promise.all([
    rest(
      `blog_generation_queue?select=${SELECT_COLS}&created_at=gte.${fetchFromIso}&order=created_at.asc&limit=1000`,
    ),
    rest(
      `blog_generation_queue?select=${SELECT_COLS}&created_at=lt.${FIXES_WALL_ISO}&order=created_at.desc&limit=${BASELINE_WINDOW_ROWS}`,
    ),
    rest("ai_jobs?select=status&order=created_at.desc&limit=500"),
  ]);

  const reading = computeReading({ rows: windowRows, baselineRows, aiJobs, nowIso });
  const section = renderReadingSection(reading);

  let fileContent;
  try {
    fileContent = readFileSync(REPORT_PATH, "utf8");
  } catch {
    fileContent = "";
  }
  const updated = insertReadingIntoReport({
    existingFileContent: fileContent,
    headerMarkdown: REPORT_HEADER,
    section,
  });
  writeFileSync(REPORT_PATH, updated);

  // The reading itself is the run's evidence — print it for the job log.
  console.log(section);
  console.log(`[blog-queue-weekly-roi] reading archived at ${REPORT_PATH} (${reading.verdict}, week ${reading.weeksElapsed}/${CRITERION_WINDOW_WEEKS})`);
}

const isEntry = (() => {
  try {
    return import.meta.url === new URL(`file://${realpathSync(process.argv[1])}`).href;
  } catch {
    return false;
  }
})();
if (isEntry) {
  await main();
}
