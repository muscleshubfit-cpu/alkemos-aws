/**
 * blog-cover-alt-ai.ts — the SERVER-ONLY twin of the COVER-ALT-INTEGRITY
 * law (owner order 2026-12-27 «IMAGE-ALT-INTEGRITY + GOVERNANCE-GATES-CLOSURE»).
 *
 * Contains the AI-calling half that the pure leaf (blog-cover-alt.ts)
 * must never import: a client-bundled import of THIS module statically
 * pulls ai-router → ai-provider-cooldown → node:fs into the browser
 * chunk graph and kills the Next build (the parse-json precedent,
 * SEO-COLLAPSE-AUDIT 2026-10-18 — the live /(app)/admin/blog/page class,
 * run 52136989665). Import ONLY from server routes, runner scripts
 * (.mts channels) and the AI pipelines.
 *
 *   • translateCoverAltToArabic — EN stock alt → faithful MSA Arabic via
 *     the `blog:cover-alt-ar` chain; STRICT acceptance (JSON · Arabic
 *     present · zero Latin · ≤ clamp · no dialect strong · all five
 *     screens), ANY failure → null (the honest degradation).
 *   • localizedCoverAlt — the language law: EN keeps the screened stock
 *     alt; AR keeps the TRANSLATION or falls back to the Arabic title —
 *     NEVER the raw English alt on an Arabic row.
 */
import { dispatchAI } from "@/lib/ai-router";
import { AR_MSA_EDITOR_LAW, scanArabicDialect } from "@/lib/blog-msa";
import {
  ARABIC_RE,
  LATIN_LETTER_RE,
  COVER_ALT_MAX,
  coverAltUnsafe,
  sanitizeCoverAlt,
} from "@/lib/blog-cover-alt";

interface CoverAltJson {
  alt?: unknown;
}

/**
 * EN alt → faithful MSA AR alt via the `blog:cover-alt-ar` chain.
 * STRICT acceptance (any failure → null, the honest degradation):
 * JSON with one "alt" string · Arabic present · ZERO Latin letters ·
 * ≤ COVER_ALT_MAX · no dialect strong markers · all five screens pass.
 * A stock alt describing a woman/child translates into one and is
 * REJECTED here — such an image needs replacement, never a new alt.
 */
export async function translateCoverAltToArabic(
  enAlt: string,
): Promise<string | null> {
  const source = sanitizeCoverAlt(enAlt);
  if (!source) return null;
  const prompt = `وصف إنجليزي لصورة غلاف مقال رياضي. مهمتك: ترجمته إلى وصف عربي يصلح نصًا بديلًا (alt) للصورة نفسها.

أعد كائن JSON فقط دون أي شرح أو نص خارجه، بهذا الشكل الحرفي:
{"alt": "<الوصف العربي>"}

قواعد صارمة:
1. الوصف عربي خالص — لا حرف لاتيني واحد (الأسماء اللاتينية تُعرَّب صوتيًا).
2. فصحى حديثة سهلة — ممنوع منعًا باتًا أي لهجة عامية.
3. جملة واحدة موجزة من 8 إلى 20 كلمة تصف ما يظهر فعلًا: الأشخاص والأدوات والمكان.
4. ترجمة أمينة للمعنى — لا تُضف تفسيرًا أو تقييمًا أو معلومة ليست في الوصف الأصلي، ولا تُغيّر جنس الأشخاص أو أعمارهم أو عددهم.
5. لا تُضف أي مفتاح آخر ولا شرحًا.

الوصف الإنجليزي:
${source}`;
  let text: string;
  try {
    const res = await dispatchAI("blog:cover-alt-ar", prompt, {
      systemPrompt: AR_MSA_EDITOR_LAW,
    });
    text = res.text;
  } catch {
    return null; // provider outage — the caller degrades honestly
  }
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  let parsed: CoverAltJson | null = null;
  try {
    parsed = JSON.parse(m[0]) as CoverAltJson;
  } catch {
    return null;
  }
  const val = typeof parsed?.alt === "string" ? parsed.alt : "";
  const s = sanitizeCoverAlt(val);
  if (!s || s.length > COVER_ALT_MAX) return null;
  if (!ARABIC_RE.test(s)) return null; // must be Arabic
  if (LATIN_LETTER_RE.test(s)) return null; // zero Latin (junk/markdown)
  if (/https?:|[\[\]`#]/.test(s)) return null; // no URLs / markdown
  if (scanArabicDialect(s).strong > 0) return null; // MSA only
  if (coverAltUnsafe(s)) return null; // the five screens — same as the pool
  return s;
}

/**
 * The full language-aware resolver (the one shared write-path law):
 *   EN → the pick's screened alt (title fallback);
 *   AR → the pick's alt TRANSLATED to MSA Arabic; on translation failure
 *        the TITLE (Arabic, honest) — NEVER the English alt.
 */
export async function localizedCoverAlt(args: {
  pickAlt: string | null | undefined;
  language: string;
  fallbackText: string;
}): Promise<string> {
  const { pickAlt, language, fallbackText } = args;
  const fallback = sanitizeCoverAlt(fallbackText);
  const pick = sanitizeCoverAlt(pickAlt);
  if (!pick) return fallback;
  if (coverAltUnsafe(pick)) return fallback; // unsafe pick alt → honest fallback
  if (language !== "ar") {
    return pick; // EN (and any non-AR): the stock alt IS the language
  }
  const translated = await translateCoverAltToArabic(pick);
  return translated ?? fallback;
}
