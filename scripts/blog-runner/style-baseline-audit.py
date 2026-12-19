#!/usr/bin/env python3
"""
scripts/blog-runner/style-baseline-audit.py

CONTENT-QUALITY-SKILLS P1 — BASELINE MEASUREMENT (owner order 2026-12-20).

WHAT THIS IS
  A read-only, deterministic, zero-token measurement instrument for the
  STYLE layer of published Alkemos content (blog articles + recipes, AR/EN).
  It exists to answer one question before any generation change is proposed:
  what does the current corpus actually look like on the automated-writing
  patterns the installed writing/editing skills describe?

WHAT IT IS NOT
  * No AI call of any kind (no provider, no model, no token, no key).
  * No database access and no write verb: content is read from the public
    pages over plain HTTP GET (sitemap -> page -> JSON-LD / <article> HTML).
  * No production integration: nothing in src/ imports or executes this file.
    It is a developer instrument under scripts/, like editorial-db-audit.mts.
  * No gate, no threshold promotion, no repair: it measures and reports.

SAMPLING (deterministic and reproducible)
  Articles: sitemap-blog.xml, ordered by <lastmod> descending, one URL every
  floor(n/10) positions per language -> 10 AR + 10 EN, spread over the whole
  publication timeline instead of clustering on the newest posts.
  Recipes: sitemap-recipes.xml, same even-spacing rule -> 10 AR + 10 EN.

CORRECTIONS
  P1-R1 (owner review note 1, 2026-12-20, plus two defects the round's
  re-verification proved): the original P1 run had three instrument defects.
  (1) SAMPLE ORDER -- cmd_fetch passed the sitemap DOCUMENT order straight
  into even_sample() with no lastmod sort, so the plan §13.1 claim ("lastmod
  descending, then every floor(n/10) positions") did not match the code.
  Fixed: explicit stable sort by <lastmod> descending per language before
  even_sample(). Articles AR/EN re-sampled and re-measured; the recipes
  sample was already in descending document order and stayed identical.
  (2) ARABIC SUBSTRING MATCHES -- plain-string lexicon entries (transitions,
  hedges, canned openers/closers) matched without word boundaries, so 'لذا'
  counted inside 'الذاكرة/الذاتي/الذائبة/اللذان/بالذات' (every one of the
  original 7 «لذا» flagged cases was such a substring). Fixed: bounded()
  wraps each plain entry with \\b..\\b; the dramatic-fragment regex got the
  same guard. EN families were already \\b-anchored.
  (3) FAQ LEAK -- style counters, sentence metrics and cross-repetition ran
  over body+FAQ although §13.1 promises FAQ is measured separately. Fixed:
  they now run on body_text (body only, headings excluded); the "words"
  row stays body+FAQ as documented in §13.2; bold spans are counted in the
  body region only (raw whole-article count kept as bold_spans_raw).
  (4) EN DATE-LINE LEAK -- the pages render "Published <Month> <D>, <Year> •
  Last reviewed/Updated ..." but the exclusion prefix was "Published on",
  which never matched, so the date line leaked into all 10 EN bodies and its
  8-grams appeared as cross-article "repetition". Fixed: prefix "Published ".

  P1-R1 continuation (owner review notes 2-6, same correction round):
  (5) UNIFIED SENTENCE RULE -- AR split on [.؟!…] with a 35-word long
  threshold, EN on [.!?] with 28 words, so the plan carried three mutually
  inconsistent long-sentence claims (§13.2 "30": 7.5/10.4 · §13.3 35/28:
  5.4/16.0 · §13.9.3 35/28: 5.0/17.6). Fixed: ONE rule for both languages --
  SENT_SPLIT ends a sentence at [. ! ؟ ? …] + whitespace or a newline,
  SENT_LONG_WORDS = 30, SENT_MIN_WORDS = 3 (word = the same AR_WORD/EN_WORD
  token the whole instrument counts). Both samples were re-measured from the
  saved raw HTML with zero new requests; the historical tables are annotated,
  the corrected numbers live in plan §13.10.
  (6) STOPWORD HYGIENE -- the AR stop list carried a corrupted token
  "يتم应当" (a stray paste glued Chinese glyphs onto "يتم"), so "يتم" was
  never actually filtered from content words. Fixed: clean "يتم". Measured
  impact on every reported number: zero ("يتم/تم" appears once in the whole
  sample corpus, in a FAQ answer that content_words never sees).
  Cairo-time note (owner review note 5): the P1 run and this correction
  round both EXECUTED on 2026-12-19 evening Africa/Cairo (commit 42092b2
  stamp 2026-12-19T19:29:34Z = 21:29:34+02:00). Docs written with
  2026-12-20 came from the session device clock (UTC+8) and are corrected
  per docs/CAIRO-TIME-LAW-2026-12-07.md; task-ID strings are identifiers
  and are left unchanged (they are referenced by commit messages).

TOOL CONTRACT (owner review note 3 -- made explicit)
  This instrument READS the live production pages of alkemos.com over
  plain HTTP GET (2 sitemaps + the sampled article/recipe pages -- the only
  production surface it ever touches, read-only) and SAVES its results to a
  LOCAL analysis directory given by --out (manifest + raw HTML + baseline).
  It never writes ANYTHING anywhere else: no database access, no Supabase,
  no site write, no admin API, no deploy trigger, nothing in src/ imports
  or executes it. It is a developer measurement instrument under
  scripts/blog-runner/ -- measurement only, never a gate.

REQUEST BUDGET (AGENTS §10 audit-request budget law)
  2 sitemaps + 20 article pages + 20 recipe pages = 42 GET requests,
  1 request/second, zero cache-busting parameters, zero writes.

USAGE
  python3 scripts/blog-runner/style-baseline-audit.py --fetch --out <dir>
  python3 scripts/blog-runner/style-baseline-audit.py --analyze --out <dir>

PATTERN PROVENANCE
  Every pattern family below is the DETECTION half of a pattern documented in
  the installed MIT skills (no text copied, no rule invented):
    .agents/skills/humanizer-ar-msa/SKILL.md  (patterns 1,2,3,4,5,6,7,15,16)
    .agents/skills/humanizer/SKILL.md          (patterns 1,2,3,4,5,7,8,9,12,19,22)
  The counters are deliberately narrower than the skills' prose: a regex can
  only see a surface form, never judge whether the phrase carries meaning.
  That gap is exactly what the false-positive review in the P1 report measures.
"""

from __future__ import annotations

import argparse
import html
import json
import os
import random
import re
import statistics
import sys
import time
import urllib.request
from collections import Counter, defaultdict

SITE = "https://alkemos.com"
UA = "AlkemosContentQualityBaseline/1.0 (read-only measurement; +repo scripts/blog-runner/style-baseline-audit.py)"

# --------------------------------------------------------------------------
# Fetch helpers
# --------------------------------------------------------------------------


def http_get(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    with urllib.request.urlopen(req, timeout=45) as r:
        return r.read().decode("utf-8", "replace")


def parse_sitemap(xml: str) -> list[dict]:
    out = []
    for block in re.findall(r"<url>(.*?)</url>", xml, flags=re.S):
        loc = re.search(r"<loc>(.*?)</loc>", block, flags=re.S)
        lm = re.search(r"<lastmod>(.*?)</lastmod>", block, flags=re.S)
        if not loc:
            continue
        url = html.unescape(loc.group(1).strip())
        lang = "ar" if "/ar/" in url else "en"
        out.append(
            {
                "url": url,
                "lang": lang,
                "lastmod": (lm.group(1).strip() if lm else ""),
                "slug": url.rstrip("/").split("/")[-1],
            }
        )
    return out


def even_sample(items: list[dict], n: int) -> list[dict]:
    """Deterministic spread over an ALREADY-ORDERED list (newest-first), one
    every len/n positions. Callers must sort by <lastmod> descending first
    (see CORRECTIONS: P1-R1 -- the original P1 run omitted that sort)."""
    if len(items) <= n:
        return list(items)
    step = len(items) / n
    return [items[int(i * step)] for i in range(n)]


# --------------------------------------------------------------------------
# HTML -> text
# --------------------------------------------------------------------------

BLOCK_OPEN = re.compile(r"<(h[1-6])[^>]*>", re.I)
BLOCK_CLOSE = re.compile(r"</(h[1-6])>", re.I)
LIST_OPEN = re.compile(r"<li[^>]*>", re.I)
LIST_CLOSE = re.compile(r"</li>", re.I)
ANY_BLOCK = re.compile(r"<(p|div|br|tr|section|blockquote|ul|ol|table)[^>]*>", re.I)


def html_to_blocks(fragment: str) -> list[dict]:
    """Return ordered blocks: {kind: h|p|li|b, text} (b = contains bold)."""
    frag = re.sub(r"<script.*?</script>", " ", fragment, flags=re.S | re.I)
    frag = re.sub(r"<style.*?</style>", " ", frag, flags=re.S | re.I)
    frag = re.sub(r"<svg.*?</svg>", " ", frag, flags=re.S | re.I)
    frag = re.sub(r"<noscript.*?</noscript>", " ", frag, flags=re.S | re.I)
    frag = re.sub(r"<(strong|b)\b[^>]*>", " \x00B\x00 ", frag, flags=re.I)
    frag = BLOCK_OPEN.sub(lambda m: "\n\x00H\x00", frag)
    frag = BLOCK_CLOSE.sub("\n", frag)
    frag = LIST_OPEN.sub("\n\x00L\x00", frag)
    frag = LIST_CLOSE.sub("\n", frag)
    frag = ANY_BLOCK.sub("\n", frag)
    frag = re.sub(r"<[^>]+>", " ", frag)
    text = html.unescape(frag).replace("\u00a0", " ")
    blocks = []
    kind = "p"
    for raw in text.split("\n"):
        line = re.sub(r"[ \t]+", " ", raw).strip()
        kind = "p"
        if line.startswith("\x00H\x00"):
            kind = "h"
            line = line.replace("\x00H\x00", "").strip()
        elif line.startswith("\x00L\x00"):
            kind = "li"
            line = line.replace("\x00L\x00", "").strip()
        if not line:
            continue
        bold_count = line.count("\x00B\x00")
        has_bold = bold_count > 0
        line = line.replace("\x00B\x00", " ").strip()
        if has_bold and kind == "p":
            kind = "b"
        blocks.append({"kind": kind, "text": line, "bold": bold_count})
    return blocks


def jsonld_blocks(page: str) -> list[dict]:
    out = []
    for raw in re.findall(
        r'<script type="application/ld\+json">(.*?)</script>', page, flags=re.S
    ):
        try:
            out.append(json.loads(raw))
        except Exception:
            continue
    return out


# --------------------------------------------------------------------------
# Language primitives
# --------------------------------------------------------------------------

AR_WORD = re.compile(r"[\u0621-\u064A\u0660-\u0669]+")
EN_WORD = re.compile(r"[A-Za-z0-9][A-Za-z0-9'’\-]*")

# P1-R1 continuation (owner review notes 2-6): ONE unified sentence rule for
# BOTH languages. Previously AR split on [.؟!…] with a 35-word long-sentence
# threshold and EN on [.!?] with 28 words -- three mutually inconsistent
# claims across plan §13.2/§13.3/§13.9.3. The unified rule: a sentence ends
# at a sentence-final punctuation mark (. ! ؟ ? …) followed by whitespace, or
# at a newline; bullet/list markers are stripped from the start; fragments
# with < SENT_MIN_WORDS words are not counted as sentences; a sentence is
# "long" when it exceeds SENT_LONG_WORDS words (word = the same AR_WORD /
# EN_WORD token the rest of the instrument counts).
SENT_SPLIT = re.compile(r"(?<=[.!؟?…])\s+|\n+")
SENT_MIN_WORDS = 3
SENT_LONG_WORDS = 30

AR_STOP = set(
    """في من الى إلى على عن مع هذا هذه ذلك تلك هو هي هم هن أنّ أن الذي التي الذين اللاتي اللواتي
    كان كانت يكون تكون كانت لا لم لن ما هل بل لكن أو ثم أو كما بين ضمن خلال بعد قبل عند حتى إذا
    إذ كان قد ليس ليس هناك هنا حيثما ماذا كيف لماذا متى كم أشياء شيء بعض كل أي اى او ثم بل بله
    هو هي نحن أنا أنت أنتم أنتن كنت كانوا يكونوا ستكون سيكون تم يتم""".split()
)
EN_STOP = set(
    """the a an and or but if then than that this these those of to in on at for with from by as is are was
    were be been being it its they them their there here we you your he she his her i me my our us not no
    do does did can could would should may might will shall have has had must also just more most some any
    each other such only own same so too very s t don now into over under again further once""".split()
)


def words(text: str, lang: str) -> list[str]:
    rx = AR_WORD if lang == "ar" else EN_WORD
    return [w for w in rx.findall(text) if w]


def sentences(text: str, lang: str) -> list[str]:
    out = []
    for part in SENT_SPLIT.split(text):
        p = part.strip(" \t-—–•·")
        if len(words(p, lang)) >= SENT_MIN_WORDS:
            out.append(p)
    return out


def content_words(text: str, lang: str) -> list[str]:
    stop = AR_STOP if lang == "ar" else EN_STOP
    return [w.lower() for w in words(text, lang) if w.lower() not in stop]


# --------------------------------------------------------------------------
# Pattern lexicons (surface forms only)
# --------------------------------------------------------------------------

AR_CANNED_OPEN = [
    "في الآونة الأخيرة",
    "في الآونة الاخيرة",
    "في العصر الحديث",
    "في عصرنا الحالي",
    "إن العالم اليوم",
    "ان العالم اليوم",
    "يشهد العالم حاليا",
    "يشهد العالم الآن",
    "في ظل التطورات",
    "في ظل التغيرات",
    "في خضم التحولات",
    "في عالم اليوم",
    "مع التطور المتسارع",
    "في الوقت الحالي",
]
AR_CANNED_CLOSE = [
    "في الخلاصة",
    "وباختصار",
    "باختصار،",
    "وختاما",
    "وختامًا",
    "بهذا نكون قد",
    "وفي الختام",
    "في نهاية المطاف",
    "مما سبق يتبين",
    "وخلاصة القول",
    "خلاصة القول",
    "وفي النهاية",
    "الخلاصة",
]
AR_HEDGE = [
    "من المهم الإشارة",
    "من المهم الإشارة إلى",
    "يجب الإشارة إلى",
    "من الضروري أن نذكر",
    "يُعتقد أن",
    "يعتقد أن",
    "قد يكون",
    "قد تكون",
    "ربما",
    "من المحتمل أن",
    "تجدر الإشارة",
    "لا بد من التنويه",
    "من المهم أن",
    "من المهم ملاحظة",
    "تجدر الملاحظة",
]
AR_TRANSITION = [
    "وبالتالي",
    "بالإضافة إلى ذلك",
    "بالإضافة إلى",
    "مع ذلك",
    "ومن ثم",
    "على الرغم من ذلك",
    "لذا",
    "وفي هذا الإطار",
    "علاوة على ذلك",
    "كما أن",
    "في هذا الصدد",
    "وبناءً على ذلك",
    "وبناء على ذلك",
]
AR_PASSIVE = [r"\bتم\b", r"\bيتم\b", r"\bتمت\b", r"\bتتم\b"]
AR_NOT_X_BUT_Y = [r"(?:ليس|لست|ليست|لا)\s[^.،]{0,45}?\sبل\s"]
AR_DRAMATIC = [r"(?:الحقيقة|السؤال الحقيقي|المفارقة|النتيجة|الخلاصة)\s*[؟?]"]
AR_CONCLUSION_HEADING = ["خاتمة", "الخاتمة", "الخلاصة", "خلاصة", "في الختام"]
AR_DOC_NARRATION = [r"في هذا (?:الدليل|المقال|الملف) (?:ستتعلم|سنتعلم|ستجد|سنجد)",
                    r"هذا (?:الدليل|المقال) (?:يغطي|يتناول|يشرح)"]

EN_NOT_X_BUT_Y = [
    r"\bnot just\b.{0,40}\bbut\b",
    r"\bnot only\b.{0,40}\bbut\b",
    r"\bnot merely\b.{0,40}\bbut\b",
    r"\bless\b.{0,25}\bmore\b",
    r"\brather than simply\b",
    r"\bit'?s not\b.{0,30}\bit'?s\b",
]
EN_CANNED_CLOSE = [
    r"\bthat'?s the real (win|deal|point)\b",
    r"\blet that sink in\b",
    r"\bthis matters because\b",
    r"\bin summary\b",
    r"\bto sum up\b",
    r"\bultimately\b",
    r"\boverall\b",
]
EN_SAYING = [
    r"\bat its core\b",
    r"\bwhat really matters\b",
    r"\bthe deeper issue\b",
    r"\bthe currency of\b",
    r"\bthe architecture of\b",
    r"\bin today'?s fast[- ]paced\b",
    r"\bin a world where\b",
]
EN_STAGED = [
    r"\bhere'?s what you need to know\b",
    r"\blet'?s dive in\b",
    r"\bhere'?s the thing\b",
    r"\bI'?m thrilled to announce\b",
    r"\bthe part worth sharing\b",
]
EN_ARGUE_NO_ONE = [
    r"\bI'?m not saying\b",
    r"\bdon'?t get me wrong\b",
    r"\bsome might say\b",
    r"\ba tempting approach would be\b",
]
EN_STACKED_QUAL = [
    r"\bcould potentially\b",
    r"\bmight arguably\b",
    r"\bmay possibly\b",
    r"\bpossibly could\b",
]
EN_AI_WORDS = [
    "additionally",
    "crucial",
    "delve",
    "enduring",
    "intricate",
    "landscape",
    "meaningful",
    "pivotal",
    "quietly",
    "robust",
    "showcase",
    "tapestry",
    "testament",
    "underscore",
    "underscores",
    "furthermore",
    "moreover",
    "ever-evolving",
    "game-changer",
    "revolutionary",
    "transforms the way",
    "in today's",
]
EN_CHAT_RESIDUE = [
    r"\bI hope this helps\b",
    r"\bgreat question\b",
    r"\bwant me to\b",
    r"\bas an AI\b",
    r"\bI cannot\b",
]
EN_PASSIVE = [r"\b(was|were|is|are|been|being)\s+(\w+ed|\w+en)\b"]
EN_NOT_X_BUT_Y_WIDE = [r"\bnot\s+(?:just\s+|only\s+|merely\s+|simply\s+)?(?:a\s+|an\s+|the\s+)?[\w'-]+\s*,?\s*but\b"]
EN_DOC_NARRATION = [r"\bin this (?:guide|article) (?:you|we)\b",
                    r"\bthis (?:guide|article) covers\b"]


def count_patterns(text: str, patterns: list[str], flags=0) -> list[str]:
    hits = []
    for p in patterns:
        for m in re.finditer(p, text, flags):
            hits.append(m.group(0))
    return hits


def pattern_context(text: str, patterns: list[str], width: int = 90) -> list[dict]:
    out = []
    for p in patterns:
        for m in re.finditer(p, text, flags=re.I):
            s = max(0, m.start() - width)
            e = min(len(text), m.end() + width)
            out.append({"pattern": p, "match": m.group(0), "ctx": text[s:e].strip()})
    return out


def bounded(lexicon: list[str]) -> list[str]:
    """P1-R1 fix: plain-string lexicon entries must match as WHOLE WORDS.
    Unbounded matching made the transition entry 'لذا' hit inside
    'الذاكرة' (memory), 'الذاتي' (self), 'الذائبة' (soluble), 'اللذان'
    (those who), 'بالذات' (especially) -- all proven in the original P1
    run -- inflating the Arabic transition counter and polluting the
    flagged-case list with matches that are not connectors at all."""
    return [r"\b" + re.escape(p) + r"\b" for p in lexicon]


# --------------------------------------------------------------------------
# Article extraction
# --------------------------------------------------------------------------

EXCLUDE_LINE_PREFIXES_AR = (
    "هذا الدليل متاح أيضًا",
    "هذا المقال متاح أيضًا",
    "شارك:",
    "هل جربت أدواتنا المجانية",
    "نُشر في",
    "Ahmed Zake",
)
EXCLUDE_LINE_PREFIXES_EN = (
    "This guide is also available",
    "This article is also available",
    "Share:",
    "Have you tried our free tools",
    # P1-R1 fix: the real pages render "Published November 2, 2026 • Last
    # reviewed/Updated ..." -- the old "Published on" prefix never matched,
    # so the date line leaked into all 10 EN bodies (and its 8-grams showed up
    # as cross-article "repetition"). Match the line as the page prints it.
    "Published ",
    "Ahmed Zake",
    "Last reviewed",
)


def extract_article(page: str, lang: str) -> dict:
    m = re.search(r"<article.*?</article>", page, flags=re.S | re.I)
    if not m:
        return {}
    blocks = html_to_blocks(m.group(0))
    prefixes = EXCLUDE_LINE_PREFIXES_AR if lang == "ar" else EXCLUDE_LINE_PREFIXES_EN
    kept = []
    meta_lines = 0
    for b in blocks:
        t = b["text"]
        if any(t.startswith(p) for p in prefixes):
            meta_lines += 1
            continue
        if "دقائق قراءة" in t or re.search(r"\bmin read\b", t):
            meta_lines += 1
            continue
        kept.append(b)
    # first heading block is the H1 title; keep it out of prose metrics
    title = next((b["text"] for b in kept if b["kind"] == "h"), "")
    prose_blocks = [b for b in kept if not (b["kind"] == "h" and b["text"] == title)]
    return {
        "title": title,
        "blocks": prose_blocks,
        "excluded_meta_lines": meta_lines,
        "raw_block_count": len(blocks),
        "bold_spans": len(re.findall(r"<strong\b|<b\b", m.group(0), flags=re.I)),
        "links": len(re.findall(r"<a\b", m.group(0), flags=re.I)),
    }


def article_metrics(doc: dict, lang: str) -> dict:
    blocks = doc["blocks"]
    faq_start = len(blocks)
    for idx, b in enumerate(blocks):
        if b["kind"] == "h" and FAQ_MARKERS[lang] in b["text"]:
            faq_start = idx
            break
    body_blocks = [b["text"] for b in blocks[:faq_start] if b["kind"] != "h"]
    faq_blocks = [b["text"] for b in blocks[faq_start:] if b["kind"] != "h"]
    prose = [b["text"] for b in blocks if b["kind"] != "h"]
    # P1-R1 fix: style counters, sentence/paragraph metrics, densities and
    # cross-repetition run on BODY ONLY (plan §13.1 promises FAQ is "measured
    # separately from the body"); the original P1 run joined ALL prose
    # (body + FAQ) for these, so FAQ sentences/dashes/patterns leaked into the
    # body style numbers. `body` below stays body+FAQ ONLY for the documented
    # "words = body + FAQ" row of the §13.2 table.
    body_text = "\n".join(body_blocks)
    bold_blocks = [b for b in blocks[:faq_start] if b["kind"] == "b"]
    body_bold_spans = sum(b.get("bold", 0) for b in blocks[:faq_start])
    headings = [b["text"] for b in blocks[:faq_start] if b["kind"] == "h" and b["text"] != doc["title"]]
    list_items = [b["text"] for b in blocks if b["kind"] == "li"]
    body = "\n".join(prose)
    words_all = words(body, lang)
    n = len(words_all)
    n_body = len(words(body_text, lang))
    sents = sentences(body_text, lang)
    sent_lens = [len(words(s, lang)) for s in sents]
    paras = [p for p in body_blocks if len(words(p, lang)) >= 8]
    para_lens = [len(words(p, lang)) for p in paras]

    cw = content_words(body_text, lang)
    freq = Counter(cw)
    top10_share = sum(c for _, c in freq.most_common(10)) / max(1, len(cw))

    # repeated 5-grams inside the document (self-repetition)
    toks = [w.lower() for w in words(body_text, lang)]
    grams = Counter(tuple(toks[i : i + 5]) for i in range(max(0, len(toks) - 4)))
    repeated_gram_share = sum(c for g, c in grams.items() if c > 1) / max(1, sum(grams.values()))

    # sentence openings
    opens = []
    for s in sents:
        ws = [w.lower() for w in words(s, lang)][:2]
        if ws:
            opens.append(" ".join(ws))
    open_counts = Counter(opens)
    top_open_share = open_counts.most_common(1)[0][1] / max(1, len(opens))

    per1k = lambda c: round(1000 * c / max(1, n_body), 2)

    m = {
        "lang": lang,
        "title": doc["title"],
        "body_words": len(words("\n".join(body_blocks), lang)),
        "em_dashes": body_text.count("—") + body_text.count("–"),
        "bold_spans": body_bold_spans,
        "bold_spans_raw": doc.get("bold_spans", 0),
        "links": doc.get("links", 0),
        "faq_words": len(words("\n".join(faq_blocks), lang)),
        "body_headings": len(headings),
        "words": n,
        "headings": len(headings),
        "h2_like_headings": sum(1 for h in headings if len(words(h, lang)) >= 2),
        "list_items": len(list_items),
        "paragraphs": len(paras),
        "sentences": len(sents),
        "avg_sentence_words": round(statistics.mean(sent_lens), 1) if sent_lens else 0,
        "stdev_sentence_words": round(statistics.pstdev(sent_lens), 1) if sent_lens else 0,
        "long_sentence_share": round(
            100 * sum(1 for x in sent_lens if x > SENT_LONG_WORDS) / max(1, len(sent_lens)), 1
        ),
        "avg_paragraph_words": round(statistics.mean(para_lens), 1) if para_lens else 0,
        "paragraph_cv": round(statistics.pstdev(para_lens) / statistics.mean(para_lens), 2)
        if para_lens and statistics.mean(para_lens)
        else 0,
        "top10_content_word_share": round(top10_share, 3),
        "repeated_5gram_share": round(repeated_gram_share, 3),
        "top_sentence_opening_share": round(top_open_share, 3),
        "distinct_sentence_openings": len(open_counts),
    }

    if lang == "ar":
        m.update(
            {
                "canned_open_per1k": per1k(len(count_patterns(body_text, bounded(AR_CANNED_OPEN)))),
                "canned_close_per1k": per1k(len(count_patterns(body_text, bounded(AR_CANNED_CLOSE)))),
                "hedge_per1k": per1k(len(count_patterns(body_text, bounded(AR_HEDGE)))),
                "transition_per1k": per1k(len(count_patterns(body_text, bounded(AR_TRANSITION)))),
                "passive_per1k": per1k(len(re.findall(r"\b(?:تم|يتم|تمت|تتم)\b", body_text))),
                "passive_tokens": len(re.findall(r"\b(?:تم|يتم|تمت|تتم)\b", body_text)),
                "not_x_but_y_per1k": per1k(len(count_patterns(body_text, AR_NOT_X_BUT_Y))),
                "dramatic_fragment_per1k": per1k(len(re.findall(r"\b(?:الحقيقة|السؤال الحقيقي|المفارقة|النتيجة|الخلاصة)\s*[؟?]", body_text))),
                "doc_narration_per1k": per1k(len(count_patterns(body_text, AR_DOC_NARRATION))),
                "conclusion_heading": sum(1 for h in headings if h.strip() in AR_CONCLUSION_HEADING),
                "em_dash_per1k": per1k(body_text.count("—") + body_text.count("–")),
                "bold_per1k": per1k(len(bold_blocks)),
                "bold_spans": body_bold_spans,
            }
        )
        m["flagged"] = pattern_context(body_text, bounded(AR_CANNED_OPEN)) + pattern_context(body_text, bounded(AR_CANNED_CLOSE))
        m["flagged"] += pattern_context(body_text, bounded(AR_HEDGE))
        m["flagged"] += pattern_context(body_text, bounded(AR_TRANSITION))
        m["flagged"] += pattern_context(body_text, AR_NOT_X_BUT_Y)
        m["flagged"] += pattern_context(body_text, [r"\b(?:الحقيقة|السؤال الحقيقي|المفارقة|النتيجة|الخلاصة)\s*[؟?]"])
        m["flagged"] += pattern_context(body_text, AR_DOC_NARRATION)
    else:
        m.update(
            {
                "not_x_but_y_per1k": per1k(len(count_patterns(body_text, EN_NOT_X_BUT_Y, re.I))),
                "canned_close_per1k": per1k(len(count_patterns(body_text, EN_CANNED_CLOSE, re.I))),
                "saying_per1k": per1k(len(count_patterns(body_text, EN_SAYING, re.I))),
                "staged_per1k": per1k(len(count_patterns(body_text, EN_STAGED, re.I))),
                "argue_no_one_per1k": per1k(len(count_patterns(body_text, EN_ARGUE_NO_ONE, re.I))),
                "stacked_qual_per1k": per1k(len(count_patterns(body_text, EN_STACKED_QUAL, re.I))),
                "ai_words_per1k": per1k(len(count_patterns(body_text, [r"\b" + re.escape(w) + r"\b" for w in EN_AI_WORDS], re.I))),
                "chat_residue_per1k": per1k(len(count_patterns(body_text, EN_CHAT_RESIDUE, re.I))),
                "passive_per1k": per1k(len(count_patterns(body_text, EN_PASSIVE, re.I))),
                "not_x_but_y_wide_per1k": per1k(len(count_patterns(body_text, EN_NOT_X_BUT_Y_WIDE, re.I))),
                "doc_narration_per1k": per1k(len(count_patterns(body_text, EN_DOC_NARRATION, re.I))),
                "em_dash_per1k": per1k(body_text.count("—") + body_text.count("–")),
                "em_dashes": body_text.count("—") + body_text.count("–"),
                "bold_per1k": per1k(len(bold_blocks)),
                "bold_spans": body_bold_spans,
                "links": doc.get("links", 0),
            }
        )
        m["flagged"] = pattern_context(body_text, EN_NOT_X_BUT_Y)
        m["flagged"] += pattern_context(body_text, EN_CANNED_CLOSE)
        m["flagged"] += pattern_context(body_text, EN_SAYING)
        m["flagged"] += pattern_context(body_text, EN_STAGED)
        m["flagged"] += pattern_context(body_text, EN_ARGUE_NO_ONE)
        m["flagged"] += pattern_context(body_text, EN_STACKED_QUAL)
        m["flagged"] += pattern_context(body_text, [r"\b" + re.escape(w) + r"\b" for w in EN_AI_WORDS])
        m["flagged"] += pattern_context(body_text, EN_CHAT_RESIDUE)
        m["flagged"] += pattern_context(body_text, EN_NOT_X_BUT_Y_WIDE)
        m["flagged"] += pattern_context(body_text, EN_DOC_NARRATION)
    # P1-R1: expose the body-only text for cross-article repetition + review.
    m["body_text"] = body_text
    return m


# --------------------------------------------------------------------------
# Recipe extraction (JSON-LD Recipe)
# --------------------------------------------------------------------------

FAQ_MARKERS = {"ar": "الأسئلة الشائعة", "en": "Frequently Asked Questions"}

AR_IMPERATIVE = [
    "أضف",
    "اضف",
    "سخّن",
    "سخن",
    "قلّب",
    "قلب",
    "اترك",
    "اتركي",
    "صب",
    "تبّل",
    "تبل",
    "وزّع",
    "وزع",
    "قدّم",
    "قدم",
    "اخلط",
    "امزج",
    "قطّع",
    "قطع",
    "ضع",
    "ضعي",
    "احضر",
    "حضّر",
    "حضر",
    "اطه",
    "اطبخ",
    "اسلق",
    "اسلق",
    "اشوح",
    "أضيفي",
    "اخلطي",
    "قلبي",
    "قطعي",
    "ضعي",
]
EN_IMPERATIVE = [
    "add",
    "heat",
    "stir",
    "leave",
    "pour",
    "season",
    "divide",
    "serve",
    "mix",
    "whisk",
    "chop",
    "slice",
    "place",
    "put",
    "bring",
    "simmer",
    "cook",
    "boil",
    "bake",
    "roast",
    "remove",
    "set",
    "combine",
    "toss",
    "sprinkle",
    "cover",
    "reduce",
    "transfer",
]


def recipe_metrics(recipe: dict, lang: str, slug: str) -> dict:
    ings = recipe.get("recipeIngredient", []) or []
    steps_raw = recipe.get("recipeInstructions", []) or []
    steps = []
    for s in steps_raw:
        if isinstance(s, dict):
            steps.append(str(s.get("text", "")))
        else:
            steps.append(str(s))
    step_words = [len(words(s, lang)) for s in steps]
    numbered_steps = sum(1 for s in steps if re.match(r"^\s*\d+[.)]\s", s))
    imp = AR_IMPERATIVE if lang == "ar" else EN_IMPERATIVE
    imp_tokens = tuple(i.lower() for i in imp)
    imperative_steps = 0
    for s in steps:
        first = re.sub(r"^\d+[.)]\s*", "", s.strip()).lower()
        if first.startswith(imp_tokens):
            imperative_steps += 1
    imp_share = round(100 * imperative_steps / max(1, len(steps)), 1)
    # ingredient -> step coverage (head noun must appear somewhere in the steps)
    step_text = " ".join(steps).lower()
    stop = AR_STOP if lang == "ar" else EN_STOP
    covered = 0
    for ing in ings:
        head = [w.lower() for w in words(ing.split(":")[0], lang) if w.lower() not in stop][:2]
        if not head:
            continue
        if all(h in step_text for h in head[:1]) or all(h in step_text for h in head):
            covered += 1
    nutrition = recipe.get("nutrition", {}) or {}
    times = {
        "prep": recipe.get("prepTime", ""),
        "cook": recipe.get("cookTime", ""),
        "total": recipe.get("totalTime", ""),
    }
    return {
        "slug": slug,
        "lang": lang,
        "name": recipe.get("name", ""),
        "ingredients": len(ings),
        "steps": len(steps),
        "avg_step_words": round(statistics.mean(step_words), 1) if step_words else 0,
        "max_step_words": max(step_words) if step_words else 0,
        "imperative_step_share": imp_share,
        "numbered_steps": numbered_steps,
        "ingredient_step_coverage": round(100 * covered / max(1, len(ings)), 1),
        "nutrition_fields": sum(1 for k in ("calories", "proteinContent", "carbohydrateContent", "fatContent") if nutrition.get(k)),
        "times": times,
        "steps_preview": steps[:2],
    }


# --------------------------------------------------------------------------
# Cross-article repetition
# --------------------------------------------------------------------------


def cross_article_repetition(docs: list[dict], lang: str) -> dict:
    """Share of each article's 8-grams that also occur in another article."""
    texts = [d["body"] for d in docs]
    ngrams = []
    for t in texts:
        toks = [w.lower() for w in words(t, lang)]
        ngrams.append(Counter(tuple(toks[i : i + 8]) for i in range(max(0, len(toks) - 7))))
    out = []
    for i, g in enumerate(ngrams):
        others = Counter()
        for j, og in enumerate(ngrams):
            if i != j:
                others.update(og.keys())
        shared = sum(c for gram, c in g.items() if others[gram] > 0)
        out.append(round(shared / max(1, sum(g.values())), 3))
    shared = Counter()
    for i, g in enumerate(ngrams):
        for gram in g:
            if any(gram in ngrams[j] for j in range(len(ngrams)) if j != i):
                shared[gram] += 1
    top_shared = [
        {"gram": " ".join(g), "articles": c}
        for g, c in shared.most_common(5)
    ]
    return {
        "per_article": out,
        "mean": round(statistics.mean(out), 3) if out else 0,
        "max": max(out) if out else 0,
        "top_shared_8grams": top_shared,
    }


# --------------------------------------------------------------------------
# Modes
# --------------------------------------------------------------------------


def cmd_fetch(outdir: str) -> None:
    os.makedirs(outdir, exist_ok=True)
    blog = parse_sitemap(http_get(f"{SITE}/sitemap-blog.xml"))
    rec = parse_sitemap(http_get(f"{SITE}/sitemap-recipes.xml"))
    sample = {"ar": [], "en": []}
    for lang in ("ar", "en"):
        rows = [r for r in blog if r["lang"] == lang]
        # P1-R1: the documented rule orders by <lastmod> DESCENDING before the
        # equal-spacing pick. The original P1 run skipped this sort (it fed the
        # sitemap document order straight into even_sample), so the sample
        # documented in plan §13.1 was not the sample the code produced.
        rows = sorted(rows, key=lambda r: r["lastmod"], reverse=True)
        sample[lang] = even_sample(rows, 10)
        time.sleep(1.1)
    rsample = {"ar": [], "en": []}
    for lang in ("ar", "en"):
        rows = [r for r in rec if r["lang"] == lang]
        # P1-R1: same explicit ordering as articles (see note above).
        rows = sorted(rows, key=lambda r: r["lastmod"], reverse=True)
        rsample[lang] = even_sample(rows, 10)
        time.sleep(1.1)
    manifest = {"articles": sample, "recipes": rsample, "fetched_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}
    with open(os.path.join(outdir, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    n = 0
    for lang in ("ar", "en"):
        for row in sample[lang]:
            html_page = http_get(row["url"])
            n += 1
            path = os.path.join(outdir, f"article-{lang}-{row['slug']}.html")
            with open(path, "w", encoding="utf-8") as f:
                f.write(html_page)
            time.sleep(1.1)
        for row in rsample[lang]:
            html_page = http_get(row["url"])
            n += 1
            path = os.path.join(outdir, f"recipe-{lang}-{row['slug']}.html")
            with open(path, "w", encoding="utf-8") as f:
                f.write(html_page)
            time.sleep(1.1)
    print(f"[fetch] {n} pages saved to {outdir} (sitemap sample: 20 articles + 20 recipes)")


def cmd_analyze(outdir: str) -> None:
    with open(os.path.join(outdir, "manifest.json"), encoding="utf-8") as f:
        manifest = json.load(f)
    result = {"generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "articles": [], "recipes": []}

    for lang in ("ar", "en"):
        docs = []
        for row in manifest["articles"][lang]:
            path = os.path.join(outdir, f"article-{lang}-{row['slug']}.html")
            with open(path, encoding="utf-8") as f:
                page = f.read()
            doc = extract_article(page, lang)
            doc["url"] = row["url"]
            doc["lastmod"] = row["lastmod"]
            m = article_metrics(doc, lang)
            m["url"] = row["url"]
            m["lastmod"] = row["lastmod"]
            # P1-R1: body = BODY ONLY (no FAQ, no headings) -- exactly what
            # the style counters measured; cross_article_repetition and the
            # manual flagged-case review must see that text, not body+FAQ.
            m["body"] = m.pop("body_text")
            doc["body"] = m["body"]
            m["first_prose"] = next((b["text"] for b in doc["blocks"] if b["kind"] != "h"), "")
            result["articles"].append(m)
            docs.append(doc)
        rep = cross_article_repetition(docs, lang)
        for m, r in zip([x for x in result["articles"] if x["lang"] == lang], rep["per_article"]):
            m["cross_article_8gram_share"] = r
        result.setdefault("repetition", {})[lang] = {
            "mean": rep["mean"],
            "max": rep["max"],
            "top_shared_8grams": rep["top_shared_8grams"],
        }

    for lang in ("ar", "en"):
        for row in manifest["recipes"][lang]:
            path = os.path.join(outdir, f"recipe-{lang}-{row['slug']}.html")
            with open(path, encoding="utf-8") as f:
                page = f.read()
            recipe = None
            for d in jsonld_blocks(page):
                if d.get("@type") == "Recipe":
                    recipe = d
                    break
            if not recipe:
                result["recipes"].append({"slug": row["slug"], "lang": lang, "error": "no Recipe JSON-LD"})
                continue
            m = recipe_metrics(recipe, lang, row["slug"])
            m["url"] = row["url"]
            result["recipes"].append(m)

    with open(os.path.join(outdir, "baseline.json"), "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=1)
    print(json.dumps(summary(result), ensure_ascii=False, indent=1))


def mean(xs: list[float]) -> float:
    xs = [x for x in xs if isinstance(x, (int, float))]
    return round(statistics.mean(xs), 2) if xs else 0


def summary(result: dict) -> dict:
    out = {"articles": {}, "recipes": {}}
    for lang in ("ar", "en"):
        rows = [a for a in result["articles"] if a["lang"] == lang]
        keys = [k for k in rows[0] if k.endswith("_per1k") or k.endswith("_heading") or k in ("words", "body_words", "faq_words", "body_headings", "headings", "list_items", "bold_spans", "links", "em_dashes", "avg_sentence_words", "long_sentence_share", "repeated_5gram_share", "cross_article_8gram_share", "top10_content_word_share", "top_sentence_opening_share", "paragraph_cv", "headings", "list_items")]
        out["articles"][lang] = {k: mean([r.get(k, 0) for r in rows]) for k in keys}
        out["articles"][lang]["n"] = len(rows)
        out["articles"][lang]["flagged_instances"] = sum(len(r.get("flagged", [])) for r in rows)
        out["articles"][lang]["flagged_articles"] = sum(1 for r in rows if r.get("flagged"))
        rrows = [r for r in result["recipes"] if r["lang"] == lang and "error" not in r]
        out["recipes"][lang] = {
            "n": len(rrows),
            "mean_ingredients": mean([r["ingredients"] for r in rrows]),
            "mean_steps": mean([r["steps"] for r in rrows]),
            "mean_step_words": mean([r["avg_step_words"] for r in rrows]),
            "mean_imperative_share": mean([r["imperative_step_share"] for r in rrows]),
            "mean_ingredient_coverage": mean([r["ingredient_step_coverage"] for r in rrows]),
            "nutrition_complete": sum(1 for r in rrows if r["nutrition_fields"] == 4),
        }
    out["repetition"] = result.get("repetition", {})
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--fetch", action="store_true")
    ap.add_argument("--analyze", action="store_true")
    ap.add_argument("--out", default="analysis/content-quality-p1")
    a = ap.parse_args()
    if a.fetch:
        cmd_fetch(a.out)
    if a.analyze:
        cmd_analyze(a.out)
    if not a.fetch and not a.analyze:
        ap.print_help()
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
