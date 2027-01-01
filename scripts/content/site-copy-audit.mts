#!/usr/bin/env node
/**
 * scripts/content/site-copy-audit.mts
 *
 * SITE-PAGES-REWRITING-PLAN (owner order 2027-01-01 — «مراجعة وتحسين وإعادة
 * كتابة المحتوى التحريري لجميع صفحات موقع Alkemos»). The READ-ONLY measurement
 * instrument of the skills-usage protocol (`.agents/README.md`) applied to UI
 * copy that lives INSIDE TypeScript/TSX source (views, pages, components, content
 * modules, the i18n dictionaries) — the existing `scripts/blog-runner/style-audit.mts`
 * reads markdown/text files only, so site-page copy had no instrument.
 *
 * WHAT IT IS
 *   * Offline + read-only: file input only — no network, no DB, no env, zero tokens.
 *     It never writes anything; it prints measurements (JSON on stdout, a human
 *     summary on stderr). It is a TEST/REVIEW harness — never a publish gate.
 *   * Deterministic: the TypeScript compiler API extracts every user-facing
 *     string (literals, template heads, JSX text); the LENSES below are the
 *     closed pattern lists of the four installed skills (copywriting
 *     `ai-tells.md` · copy-editing AI-Tell Check · humanizer §A–§E ·
 *     humanizer-ar-msa Categories 1–5) plus the platform's own MSA scanners
 *     (`src/lib/blog-msa.ts` — dialect markers + Latin contamination).
 *   * ADVISORY by law (AGENTS §8 CONTENT-STYLE DETECTOR LAYER): a lens hit is a
 *     review prompt, never a verdict — the editor decides with the live skill.
 *
 * MODES
 *   extract  --files <paths…> [--out <dir>]   dump the copy strings per file
 *                                             (JSON) + a flat text dump per
 *                                             language (for style-audit compare)
 *   scan     --files <paths…> [--lens <name>] per-string lens findings
 *   compare  --before <dir> --after <dir>     content-constant guards over two
 *                                             extractions of the same tree
 *
 * THE COMPARE GUARDS (any violation ⇒ non-zero exit)
 *   number-multiset   every numeric token in every file's copy (prices, quotas,
 *                     limits, percentages, dates) must be identical
 *   path-multiset     every URL/path-like string must be identical
 *   string-count      no copy string added or removed (point edits edit in place)
 *   jsx-tag-multiset  every <Tag>/</Tag> opening/closing count identical
 *   i18n-key-multiset every t("…")/key string literal identical
 *   changed           the informational list of edited strings (before → after)
 *
 * Usage (bun):
 *   bun scripts/content/site-copy-audit.mts scan --files src/lib/i18n.tsx
 *   bun scripts/content/site-copy-audit.mts extract --files <paths…> --out /tmp/x
 *   bun scripts/content/site-copy-audit.mts compare --before /tmp/before --after /tmp/after
 */

import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join, resolve, relative } from "node:path";
import ts from "typescript";
import {
  scanArabicDialect,
  scanLatinContamination,
} from "../../src/lib/blog-msa";
import {
  scanOperationalFamilies,
  type ContentLanguage,
} from "../../src/lib/content-style-scanners";
import {
  numberMultiset,
  multiset,
  multisetsEqual,
} from "../../src/lib/style-audit-guards";

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
function hasFlag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}
function flagFiles(): string[] {
  const i = process.argv.indexOf("--files");
  if (i < 0) return [];
  const out: string[] = [];
  for (let j = i + 1; j < process.argv.length; j++) {
    const a = process.argv[j];
    if (a.startsWith("--")) break;
    out.push(a);
  }
  return out;
}

const mode = process.argv[2];
const isTsx = (p: string) => /\.tsx$/.test(p);

// ---------------------------------------------------------------------------
// Extraction
// ---------------------------------------------------------------------------

export interface CopyString {
  line: number;
  kind: "literal" | "template" | "jsx";
  lang: "ar" | "en" | "mixed";
  text: string;
}
export interface FileCopy {
  file: string;
  strings: CopyString[];
  /** raw-source guards, captured AT EXTRACTION TIME so a before/after compare
   *  checks the two snapshots — not the current working file against itself
   *  (the 2027-01-01 fix: the compare mode used to re-read the live file for
   *  both sides, so these two guards could never fire). Optional for
   *  extractions made before the fix; compare reports those as unverified. */
  tags?: Record<string, number>;
  i18nKeys?: Record<string, number>;
}

const tagRe = /(<\/?)([A-Za-z][A-Za-z0-9.]*)/g;
const i18nRe = /\bt\(\s*["'`]([^"'`]+)["'`]\s*\)/g;
function rawSourceGuards(src: string) {
  return {
    tags: multiset((src.match(tagRe) ?? []).map((t) => t.replace(/\s+/g, ""))),
    i18nKeys: multiset((src.match(i18nRe) ?? []).map((k) => k.replace(/\s+/g, ""))),
  };
}

const AR_RE = /[\u0621-\u0652]/;
const AR_WORD_RE = /[\u0621-\u0652]+/g;
const EN_WORD_RE = /[A-Za-z][A-Za-z'’-]*/g;

/** JSX attributes whose value is never reader-facing prose. */
const NON_COPY_ATTRS = new Set([
  "className", "id", "key", "href", "src", "type", "name", "value", "role",
  "htmlFor", "target", "rel", "method", "action", "autoComplete", "inputMode",
  "pattern", "min", "max", "step", "width", "height", "viewBox", "fill",
  "stroke", "d", "lang", "dir", "variant", "size", "color", "as", "status",
  "kind", "mode", "position", "align", "loading", "decoding", "fetchPriority",
  "data-testid", "data-test-id", "cy", "testid", "slot", "form", "list",
  "accept", "capture", "multiple", "scope", "colSpan", "rowSpan", "crossOrigin",
  "referrerPolicy", "integrity", "httpEquiv", "charSet", "media", "property",
  "itemProp", "itemScope", "itemType", "suppressHydrationWarning", "unoptimized",
  "priority", "quality", "sizes", "srcSet", "placeholderData", "initialValue",
  "defaultValue", "tabIndex", "accessKey", "draggable", "contentEditable",
  "enctype", "noValidate", "export", "to", "replace", "scroll", "prefetch",
  "strokeWidth", "strokeLinecap", "strokeLinejoin", "x", "y", "x1", "x2",
  "y1", "y2", "cx", "cy", "r", "rx", "points", "opacity", "transform",
  "xmlns", "disabled", "checked", "selected", "readOnly", "required",
  "maxLength", "minLength", "rows", "cols", "wrap", "cellPadding",
  "cellSpacing", "frameBorder", "allowFullScreen", "allow", "sandbox",
  "referrerPolicy", "nonce", "axis", "orientation", "data-state",
]);

function attributeOf(node: ts.Node): string | undefined {
  let n: ts.Node | undefined = node.parent;
  while (n) {
    if (ts.isJsxAttribute(n)) return n.name.getText();
    if (ts.isPropertyAssignment(n) || ts.isJsxElement(n) || ts.isJsxSelfClosingElement(n)) {
      // climb one level past the initializer
      n = n.parent;
      continue;
    }
    if (ts.isCallExpression(n) || ts.isArrowFunction(n) || ts.isSourceFile(n)) return undefined;
    n = n.parent;
  }
  return undefined;
}

function isKeyPosition(node: ts.Node): boolean {
  const p = node.parent;
  if (!p) return false;
  if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p)) return true;
  if (ts.isPropertyAssignment(p) && p.name === node) return true;
  if (ts.isJsxAttribute(p)) return true;
  if (ts.isLiteralTypeNode(p)) {
    // `{ kind: "ar" }` type literals — skip unless the parent property name is
    // a copy-ish key
    const gp = p.parent;
    const gpp = gp?.parent;
    if (gpp && ts.isPropertyAssignment(gpp) && gpp.initializer === gp) return true;
    return false;
  }
  return false;
}

const KEY_LIKE_RE = /^[a-z][a-zA-Z0-9]*(?:[._-][a-zA-Z0-9_-]+)+$/;
const PATH_LIKE_RE = /^(?:https?:\/\/|\/|#|mailto:|tel:)[^\s]*$/;
const HEX_RE = /^#[0-9a-fA-F]{3,8}$/;
const ENV_RE = /^[A-Z][A-Z0-9_]{2,}$/;
const CLASS_RE = /(?:^|\s)(?:flex|grid|px-|py-|mt-|mb-|text-|bg-|w-|h-|rounded|border|gap-|items-|justify-|font-|space-|hidden|sm:|md:|lg:|xl:|rtl:|hover:|dark:)/;

export function langOf(text: string): "ar" | "en" | "mixed" | null {
  const ar = (text.match(AR_WORD_RE) || []).length;
  const en = (text.match(EN_WORD_RE) || []).filter((w) => w.length >= 2).length;
  if (ar >= 2 && en >= 2) return "mixed";
  if (ar >= 2) return "ar";
  if (en >= 3) return "en";
  return null;
}

export function isCopyCandidate(text: string, attr: string | undefined): boolean {
  const t = text.trim();
  if (t.length < 10) return false;
  if (!/\s/.test(t)) return false;
  if (attr && NON_COPY_ATTRS.has(attr)) return false;
  if (KEY_LIKE_RE.test(t) || PATH_LIKE_RE.test(t) || HEX_RE.test(t) || ENV_RE.test(t)) return false;
  if (CLASS_RE.test(t) && !/[.!?؟]$/.test(t)) return false;
  if (/^\/\^.*\[\u0621-\u0652]/.test(t)) return false; // regex source
  // code-ish token runs (no natural-language vowels at all) are not copy
  if (/^[\w\s-]+$/.test(t) && (t.match(/[aeiouyAEIOUY]/g) ?? []).length < 2 && !AR_RE.test(t)) return false;
  return langOf(t) !== null;
}

function templateText(node: ts.TemplateExpression): string {
  let out = node.head.text;
  for (const span of node.templateSpans) {
    out += "{…}" + span.literal.text;
  }
  return out;
}

export function extractCopy(filePath: string): FileCopy {
  const abs = resolve(filePath);
  const source = readFileSync(abs, "utf8");
  const sf = ts.createSourceFile(abs, source, ts.ScriptTarget.Latest, true, isTsx(abs) ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out: CopyString[] = [];
  const line = (n: ts.Node) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const visit = (node: ts.Node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      if (!isKeyPosition(node)) {
        const text = node.text;
        const attr = attributeOf(node);
        if (isCopyCandidate(text, attr)) {
          out.push({ line: line(node), kind: "literal", lang: langOf(text)!, text });
        }
      }
    } else if (ts.isTemplateExpression(node)) {
      const text = templateText(node);
      const attr = attributeOf(node);
      if (isCopyCandidate(text, attr)) {
        out.push({ line: line(node), kind: "template", lang: langOf(text)!, text });
      }
    } else if (ts.isJsxText(node)) {
      const text = node.text.replace(/\s+/g, " ").trim();
      if (isCopyCandidate(text, undefined)) {
        out.push({ line: line(node), kind: "jsx", lang: langOf(text)!, text });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return { file: filePath, strings: out, ...rawSourceGuards(sf.text) };
}

// ---------------------------------------------------------------------------
// Lenses (advisory) — closed lists from the four skills + platform scanners
// ---------------------------------------------------------------------------

export interface Lens {
  id: string;
  lang: "ar" | "en";
  re: RegExp;
  /** max string length for lenses that only apply to short copy */
  maxLen?: number;
  /** strings matching this are never flagged by the lens (noise filter) */
  skipRe?: RegExp;
}

const EN_LENSES: Lens[] = [
  { id: "contrast-reveal", lang: "en", re: /\b(?:it'?s|this is|that'?s|they'?re) not (?:just |simply |merely |only )?[^.;]{1,50}[,;]?\s*(?:it'?s|it is|they'?re|but|rather)\b/i },
  { id: "contrast-reveal", lang: "en", re: /\bnot (?:just|only|simply|merely)\b/i },
  { id: "contrast-reveal", lang: "en", re: /\bnot because\b/i },
  { id: "contrast-reveal", lang: "en", re: /\bless \w+,? more \w+/i },
  { id: "negation-list", lang: "en", re: /\b(?:no|without|zero) [^,.;]{1,30},? (?:and |or )?(?:no|without|zero) [^,.;]{1,30}(?:,? (?:and |or )?(?:no|without|zero) )?/i },
  { id: "self-answered-question", lang: "en", re: /\b(?:the result|the catch|the best part|why (?:it|this) matters|the takeaway|the bottom line|so what does this mean)\s*\?/i },
  { id: "colon-reveal", lang: "en", re: /\b(?:the best part|the secret|one word|here'?s the (?:thing|secret|truth|difference))\s*:/i },
  { id: "stock-opener", lang: "en", re: /\bin today'?s (?:fast-paced|busy|digital|modern|world)/i },
  { id: "stock-opener", lang: "en", re: /\bwhether you(?:'?re| are|’re)\b/i },
  { id: "stock-opener", lang: "en", re: /\bwhen it comes to\b/i },
  { id: "stock-opener", lang: "en", re: /\b(?:imagine (?:never|a world|being|waking)|say goodbye to|say hello to)\b/i },
  { id: "stock-opener", lang: "en", re: /\bhere'?s (?:the thing|what you need to know|why this matters|the truth)\b/i },
  { id: "stock-opener", lang: "en", re: /\blet'?s dive in\b|\blet'?s break (?:it|this) down\b/i },
  { id: "marketing-phrase", lang: "en", re: /\b(?:unlock(?:s|ed|ing)?|unleash(?:es|ed|ing)?) the (?:power|potential|secret|full potential)\b/i },
  { id: "marketing-phrase", lang: "en", re: /\b(?:reimagined|redefined|game[- ]changer|this changes everything)\b/i },
  { id: "marketing-phrase", lang: "en", re: /\btake \w+ to the next level\b|\btransform the way you\b|\byou deserve\b|\bthe future of \w+ is here\b/i },
  { id: "marketing-phrase", lang: "en", re: /\b(?:everything you need to|all-in-one|join (?:thousands|\d[\d,]* happy)|effortless(?:ly)?|in just (?:a few|one) clicks)\b/i },
  { id: "recap-closer", lang: "en", re: /\b(?:ultimately|at the end of the day|in conclusion|that'?s the (?:real |whole )?(?:win|point|thing))\b/i },
  { id: "cap-vocabulary", lang: "en", re: /\b(?:seamless(?:ly)?|robust|streamlin\w*|empower\w*|elevat\w*|unlock\w*|harness\w*|cutting-edge|innovative|revolutionary|transformative|holistic|comprehensive|pivotal|crucial|vital|powerful|next-level|world-class|best-in-class|journey|delve|leverage|utili[sz]e|supercharge\w*|turbocharge\w*|state-of-the-art|game-changing|effortless)\b/i },
  { id: "empty-intensifier", lang: "en", re: /\b(?:truly|genuinely|incredibly|deeply|fundamentally|significantly|literally|quietly)\b/i },
  { id: "em-dash-short-copy", lang: "en", re: /(?:—|–)/, maxLen: 70, skipRe: /\d|\{…\}/ },
  { id: "hype-punctuation", lang: "en", re: /!{2,}|\?!|\?{2,}/ },
  { id: "exclamation", lang: "en", re: /!/ },
  { id: "trailing-pile-on", lang: "en", re: /, (?:ensuring|guaranteeing|giving you|so you (?:never|always)|keeping you|letting you|making (?:it|sure)|no \w+ required|without (?:any|the) \w+)\b/i },
  { id: "abstract-subject", lang: "en", re: /\b(?:the platform|our solution|our platform|this feature) (?:empowers|enables|allows) (?:you|users|teams) to\b/i },
  { id: "dodging-is", lang: "en", re: /\b(?:serves as|stands as|acts as) (?:a |an |the )?\b(?=[^.;]*(?:hub|center|gateway|testament|one-stop))/i },
];

const AR_LENSES: Lens[] = [
  { id: "stock-opener", lang: "ar", re: /(?:في الآونة الأخيرة|في العصر الحالي|في عصرنا (?:هذا|الحالي)|في العالم اليوم|يشهد العالم حاليًا|في ظل التطورات المتسارعة|في خضم التحولات|في زمن تتسارع)/ },
  { id: "hedging-phrase", lang: "ar", re: /(?:من المهم الإشارة إلى|يجب الإشارة إلى|من الضروري أن نذكر|تجدر الإشارة|لا بد من التنويه|من المهم أن نذكر|من الجدير بالذكر|لا يخفى على أحد|mما لا شك فيه)/ },
  { id: "formulaic-conclusion", lang: "ar", re: /(?:في الخلاصة|باختصار،|وختامًا|وختاما|وبهذا نكون|في نهاية المطاف|وخلاصة القول)/ },
  { id: "transition-overuse", lang: "ar", re: /(?:وبالتالي|وبالإضافة إلى ذلك|علاوة على ذلك|في هذا الإطار|ومن ثم)/ },
  { id: "contrast-reveal", lang: "ar", re: /(?:ليس|ليست|ليسوا) [^.;،]{1,40} (?:بل|بل هي|بل هو)\b/ },
  { id: "contrast-reveal", lang: "ar", re: /ليس فقط/ },
  { id: "syntactic-template", lang: "ar", re: /(?:يُعدّ?|يُعتبر|من الواضح أن|لا شك أن|تُشير الدراسات إلى أن)/ },
  { id: "dramatic-fragment", lang: "ar", re: /(?:الحقيقة|الخلاصة|النتيجة|السؤال الحقيقي|المفارقة)\s*[؟?]/ },
  { id: "passive-تم-يتم", lang: "ar", re: /(?:^|\s)(?:تم|يتم|تتم|يتمّ|تمّ)\s+[\u0621-\u0652]/ },
  { id: "over-formal", lang: "ar", re: /(?:يتجلى ذلك|وعليه يمكن القول|تجدر الإشارة إلى أن|ومما سبق يتبين)/ },
  { id: "nominal-layer", lang: "ar", re: /(?:القيام ب|القيام بـ|العمل على|القيام)/ },
  { id: "em-dash-short-copy", lang: "ar", re: /(?:—|–)/, maxLen: 70, skipRe: /\d|\{…\}/ },
  { id: "hype-punctuation", lang: "ar", re: /!{2,}|\?!|\?{2,}/ },
  { id: "exclamation", lang: "ar", re: /!/ },
];

export interface Finding {
  lens: string;
  match: string;
}

export function lensFindings(text: string, lang: "ar" | "en" | "mixed"): Finding[] {
  const out: Finding[] = [];
  const run = (lenses: Lens[], l: "ar" | "en") => {
    for (const lens of lenses) {
      if (lens.maxLen !== undefined && text.length > lens.maxLen) continue;
      if (lens.skipRe?.test(text)) continue;
      lens.re.lastIndex = 0;
      const m = lens.re.exec(text);
      if (m) out.push({ lens: lens.id, match: m[0] });
    }
  };
  if (lang === "ar" || lang === "mixed") run(AR_LENSES, "ar");
  if (lang === "en" || lang === "mixed") run(EN_LENSES, "en");
  if (lang === "ar" || lang === "mixed") {
    const op = scanOperationalFamilies(text, "ar" as ContentLanguage);
    for (const f of op) out.push({ lens: `operational:${f.family}`, match: f.match });
    const dialect = scanArabicDialect(text);
    for (const [m, c] of dialect.strongHits) out.push({ lens: "dialect-strong", match: `${m}×${c}` });
    for (const [m, c] of dialect.weakHits) out.push({ lens: "dialect-weak", match: `${m}×${c}` });
    const latin = scanLatinContamination(text);
    if (latin.count > 0) out.push({ lens: "latin-in-ar", match: latin.tokens.join(",") });
  } else {
    const op = scanOperationalFamilies(text, "en" as ContentLanguage);
    for (const f of op) out.push({ lens: `operational:${f.family}`, match: f.match });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Modes
// ---------------------------------------------------------------------------

function expand(paths: string[]): string[] {
  const out: string[] = [];
  for (const p of paths) {
    const st = statSync(p);
    if (st.isDirectory()) {
      for (const e of readdirSync(p)) out.push(...expand([join(p, e)]));
    } else if (/\.(ts|tsx|mts)$/.test(p) && !/\.test\./.test(p) && !/__tests__/.test(p)) {
      out.push(p);
    }
  }
  return out.sort();
}

function dumpDir(dir: string) {
  mkdirSync(dir, { recursive: true });
}

function flatDump(fc: FileCopy): { ar: string; en: string } {
  const ar = fc.strings.filter((s) => s.lang !== "en").map((s) => s.text).join("\n");
  const en = fc.strings.filter((s) => s.lang !== "ar").map((s) => s.text).join("\n");
  return { ar, en };
}

function main() {
  if (mode === "extract") {
    const out = arg("out");
    if (!out) throw new Error("extract needs --out <dir>");
    dumpDir(out);
    const files = expand(flagFiles());
    const index: Record<string, { ar: number; en: number; mixed: number }> = {};
    for (const f of files) {
      const fc = extractCopy(f);
      const safe = f.replace(/[\\/]/g, "__");
      writeFileSync(join(out, `${safe}.json`), JSON.stringify(fc, null, 1));
      const flat = flatDump(fc);
      writeFileSync(join(out, `${safe}.ar.txt`), flat.ar + "\n");
      writeFileSync(join(out, `${safe}.en.txt`), flat.en + "\n");
      index[f] = {
        ar: fc.strings.filter((s) => s.lang === "ar").length,
        en: fc.strings.filter((s) => s.lang === "en").length,
        mixed: fc.strings.filter((s) => s.lang === "mixed").length,
      };
    }
    writeFileSync(join(out, "_index.json"), JSON.stringify(index, null, 1));
    const tot = Object.values(index).reduce((a, b) => ({ ar: a.ar + b.ar, en: a.en + b.en, mixed: a.mixed + b.mixed }), { ar: 0, en: 0, mixed: 0 });
    console.error(`[extract] ${files.length} files → ${out} · ar=${tot.ar} en=${tot.en} mixed=${tot.mixed}`);
    return;
  }

  if (mode === "scan") {
    const only = arg("lens");
    const files = expand(flagFiles());
    const report: Array<{
      file: string;
      strings: number;
      findings: number;
      lenses: Record<string, number>;
      items: Array<{ line: number; lang: string; lens: string; match: string; text: string }>;
    }> = [];
    for (const f of files) {
      const fc = extractCopy(f);
      const items: typeof report[number]["items"] = [];
      const lenses: Record<string, number> = {};
      for (const s of fc.strings) {
        for (const fd of lensFindings(s.text, s.lang)) {
          if (only && fd.lens !== only) continue;
          lenses[fd.lens] = (lenses[fd.lens] ?? 0) + 1;
          items.push({ line: s.line, lang: s.lang, lens: fd.lens, match: fd.match, text: s.text });
        }
      }
      report.push({ file: f, strings: fc.strings.length, findings: items.length, lenses, items });
    }
    const totals: Record<string, number> = {};
    for (const r of report) for (const [k, v] of Object.entries(r.lenses)) totals[k] = (totals[k] ?? 0) + v;
    const human = hasFlag("human");
    if (human) {
      for (const r of report) {
        if (!r.items.length) continue;
        console.log(`\n## ${r.file} — ${r.strings} strings · ${r.findings} findings`);
        for (const it of r.items) {
          console.log(`  L${it.line} [${it.lang}] ${it.lens} (${it.match.slice(0, 40)}) :: ${it.text.slice(0, 220)}`);
        }
      }
      console.log(`\n## TOTALS ${JSON.stringify(totals)}`);
    } else {
      console.log(JSON.stringify({ files: report.length, totals, report }, null, 1));
    }
    return;
  }

  if (mode === "compare") {
    const before = arg("before");
    const after = arg("after");
    if (!before || !after) throw new Error("compare needs --before <dir> --after <dir>");
    const idxA = JSON.parse(readFileSync(join(before, "_index.json"), "utf8")) as Record<string, unknown>;
    const idxB = JSON.parse(readFileSync(join(after, "_index.json"), "utf8")) as Record<string, unknown>;
    const files = new Set([...Object.keys(idxA), ...Object.keys(idxB)]);
    type Violation = { guard: string; file: string; detail: string };
    const violations: Violation[] = [];
    const changed: Array<{ file: string; line: number; before: string; after: string }> = [];
    const skipped: string[] = [];
    /** files whose before/after extraction predates the raw-source guards */
    const unverified: string[] = [];
    const numRe = /\d+(?:[.,]\d+)*/g;
    const pathRe = /^(?:https?:\/\/|\/|#|mailto:|tel:)[^\s]*$/;
    let compared = 0;
    for (const f of [...files].sort()) {
      if (!(f in idxA) || !(f in idxB)) {
        // bucket use: an extraction that covers a subset of the tree is legal —
        // a file present on one side only is reported, never a violation.
        skipped.push(f);
        continue;
      }
      const A = JSON.parse(readFileSync(join(before, `${f.replace(/[\\/]/g, "__")}.json`), "utf8")) as FileCopy;
      const B = JSON.parse(readFileSync(join(after, `${f.replace(/[\\/]/g, "__")}.json`), "utf8")) as FileCopy;
      compared++;
      if (A.strings.length !== B.strings.length) {
        violations.push({ guard: "string-count", file: f, detail: `${A.strings.length} → ${B.strings.length}` });
      }
      const nums = (fc: FileCopy) => multiset(fc.strings.flatMap((s) => s.text.match(numRe) ?? []));
      if (!multisetsEqual(nums(A), nums(B))) {
        violations.push({ guard: "number-multiset", file: f, detail: JSON.stringify({ before: nums(A), after: nums(B) }) });
      }
      const paths = (fc: FileCopy) => multiset(fc.strings.map((s) => s.text).filter((t) => pathRe.test(t)));
      if (!multisetsEqual(paths(A), paths(B))) {
        violations.push({ guard: "path-multiset", file: f, detail: "path-like strings differ" });
      }
      // raw-source guards: JSX tags + i18n keys (source text identical apart from copy) —
      // compared between the TWO EXTRACTIONS (each captured at its own extraction time).
      if (!A.tags || !B.tags || !A.i18nKeys || !B.i18nKeys) {
        unverified.push(f);
      } else {
        if (!multisetsEqual(A.tags, B.tags)) {
          violations.push({ guard: "jsx-tag-multiset", file: f, detail: "JSX tag counts differ" });
        }
        if (!multisetsEqual(A.i18nKeys, B.i18nKeys)) {
          violations.push({ guard: "i18n-key-multiset", file: f, detail: "t(\"…\") keys differ" });
        }
      }
      const n = Math.min(A.strings.length, B.strings.length);
      for (let i = 0; i < n; i++) {
        if (A.strings[i].text !== B.strings[i].text) {
          changed.push({ file: f, line: B.strings[i].line, before: A.strings[i].text, after: B.strings[i].text });
        }
      }
    }
    const result = { compared, skipped: skipped.length, rawSourceUnverified: unverified.length, violations, changed };
    console.log(JSON.stringify(result, null, 1));
    console.error(`[compare] files=${compared} changed=${changed.length} violations=${violations.length}`);
    if (unverified.length) {
      console.error(`  UNVERIFIED raw-source guards (legacy extraction without tags/i18nKeys): ${unverified.length} file(s) — re-extract both sides to verify`);
    }
    if (violations.length) {
      for (const v of violations) console.error(`  VIOLATION ${v.guard} ${v.file}: ${v.detail.slice(0, 160)}`);
      process.exit(1);
    }
    return;
  }

  throw new Error("mode must be extract | scan | compare");
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.path ?? "");
if (isMain) {
  try {
    main();
  } catch (e) {
    console.error(String(e));
    process.exit(2);
  }
}
