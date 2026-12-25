/**
 * renderMarkdown LIST regression battery (SITE-WIDE-CONTENT-RENDERING-AUDIT
 * 2026-12-25, owner order — site-wide content rendering audit).
 *
 * The defects (measured live on production, 2026-12-25 26-article EN+AR
 * sample): (a) unordered list items emitted BARE <li> elements with no
 * <ul> wrapper — 201 instances of invalid HTML (the article prose layer's
 * [&_ul] styles were built for a wrapper that never existed); (b) indented
 * (nested) list markers never matched the column-0 regexes, so sub-lists
 * fell through to the paragraph step and the reader saw literal `- ` /
 * `1. ` text — the first such line even glued itself to the previous
 * `</ol>` as raw unwrapped text (ar-hiit-home-workout-guide +
 * ar-home-gym-beginners-under-500-dollars). These tests pin the FIXED
 * laws: every <li> lives inside a <ul>/<ol>, proper nesting (sub-list
 * inside the parent item's <li>), marker-type change at the same level
 * closes one list and opens a sibling, flat runs keep the exact legacy
 * shapes (ol byte-compat, pipe-text stays literal), and no <li> or list
 * closer is ever wrapped inside <p>.
 */
import { describe, expect, it } from "vitest";
import { renderMarkdown } from "../blog";

/** True when every <li> in html sits inside a <ul>/<ol> (no bare li). */
function allLiWrapped(html: string): boolean {
 // Repeatedly strip the INNERMOST list elements (nesting-aware) until
 // none remain; any surviving <li is a bare one.
 let s = html;
 let prev: string;
 do {
  prev = s;
  s = s.replace(/<(u|o)l[^>]*>(?:(?!<(?:u|o)l[ >])[^])*?<\/\1l>/g, "");
 } while (s !== prev);
 return !/<li[ >]/.test(s);
}

describe("renderMarkdown lists — every <li> lives inside a list (root-fix regression)", () => {
 it("a flat unordered run renders ONE <ul> wrapping every item (the 201-bare-li defect)", () => {
  const md = ["مقدمة عربية.", "- البند الأول", "- البند الثاني **بغامق**", "- البند الثالث"].join("\n");
  const html = renderMarkdown(md);
  expect((html.match(/<ul class="space-y-1 my-4">/g) || []).length).toBe(1);
  expect((html.match(/<li class="ms-6 list-disc">/g) || []).length).toBe(3);
  expect(allLiWrapped(html)).toBe(true);
 });

 it("a flat unordered run in EN mirrors the same law", () => {
  const html = renderMarkdown("Intro.\n- one\n- two with **bold**\n- three");
  expect((html.match(/<ul class="space-y-1 my-4">/g) || []).length).toBe(1);
  expect((html.match(/<li class="ms-6 list-disc">/g) || []).length).toBe(3);
  expect(allLiWrapped(html)).toBe(true);
  expect(html).toContain("<strong>bold</strong>");
 });

 it("a flat ordered run keeps the exact legacy <ol> shape (byte-compat)", () => {
  const html = renderMarkdown("الخطوات:\n1. الأولى\n2. الثانية");
  expect(html).toContain(
   '<ol class="space-y-1 my-4"><li class="ms-6 list-decimal">الأولى</li>\n<li class="ms-6 list-decimal">الثانية</li></ol>',
  );
  expect(allLiWrapped(html)).toBe(true);
 });

 it("a mixed document (EN) leaves zero bare <li> anywhere", () => {
  const md = [
   "## Section",
   "Prose line.",
   "- bullet one",
   "- bullet two",
   "",
   "1. step one",
   "2. step two",
   "",
   "| Tool | Use |",
   "| --- | --- |",
   "| BMI | calculator |",
  ].join("\n");
  const html = renderMarkdown(md);
  expect(allLiWrapped(html)).toBe(true);
  expect((html.match(/<ul /g) || []).length).toBe(1);
  expect((html.match(/<ol /g) || []).length).toBe(1);
  expect((html.match(/<table/g) || []).length).toBe(1);
 });
});

describe("renderMarkdown lists — nested sub-lists render as lists, never raw markers", () => {
 it("bullets nested under an ordered parent (the hiit live shape) nest inside the parent <li>", () => {
  const md = [
   "مقدمة.",
   "1. **اضرب في معامل النشاط**.",
   "2. **حدد الهدف**:",
   "   - لحرق الدهون: اطرح 300 سعرة.",
   "   - لبناء العضلات: أضف 200 سعرة.",
   "3. **وزع الماكروز**.",
   "خاتمة.",
  ].join("\n");
  const html = renderMarkdown(md);
  // the sub-list is INSIDE the second <li> of the <ol>
  expect(html).toContain(
   '<li class="ms-6 list-decimal"><strong>حدد الهدف</strong>:<ul class="space-y-1 my-4"><li class="ms-6 list-disc">لحرق الدهون: اطرح 300 سعرة.</li>',
  );
  expect(html).toContain("<li class=\"ms-6 list-disc\">لبناء العضلات: أضف 200 سعرة.</li></ul></li>");
  // no literal marker text leaked to the reader, no glued raw text after </ol>
  expect(html).not.toMatch(/- \S/);
  expect(html).not.toMatch(/<\/ol>\s*-/);
  expect(allLiWrapped(html)).toBe(true);
 });

 it("ordered items nested under a bullet parent (the home-gym live shape) nest inside the parent <li>", () => {
  const md = [
   "**الأسبوع 1**",
   "- الإحماء: 5 دقائق.",
   "- الدائرة (3 جولات):",
   "  1. قرفصاء بالدمبلز.",
   "  2. ضغط صدر بالدمبلز.",
   "- تبريد.",
  ].join("\n");
  const html = renderMarkdown(md);
  expect(html).toContain(
   '<li class="ms-6 list-disc">الدائرة (3 جولات):<ol class="space-y-1 my-4"><li class="ms-6 list-decimal">قرفصاء بالدمبلز.</li>',
  );
  expect(html).not.toMatch(/\n?\s*1\. قرفصاء/); // no literal numbered text
  expect(allLiWrapped(html)).toBe(true);
 });

 it("an EN nested run mirrors the AR law (direction-independent structure)", () => {
  const html = renderMarkdown("Top:\n- level one\n  - level two\n- back");
  expect(html).toContain('<li class="ms-6 list-disc">level one<ul class="space-y-1 my-4">');
  expect(allLiWrapped(html)).toBe(true);
 });

 it("three levels nest correctly", () => {
  const html = renderMarkdown("- a\n  - b\n    - c\n- d");
  expect((html.match(/<ul /g) || []).length).toBe(3);
  expect(html).toContain('<li class="ms-6 list-disc">c</li>');
  expect(html).toContain('<li class="ms-6 list-disc">d</li>');
  expect(allLiWrapped(html)).toBe(true);
 });

 it("a 1-space indent stays a sibling (not a new level)", () => {
  const html = renderMarkdown("- a\n - b");
  expect((html.match(/<ul /g) || []).length).toBe(1);
  expect((html.match(/<li class="ms-6 list-disc">/g) || []).length).toBe(2);
 });

 it("a marker-type change at the same level closes the list and opens a sibling one", () => {
  const html = renderMarkdown("1. first\n- bullet one\n- bullet two");
  expect((html.match(/<ol /g) || []).length).toBe(1);
  expect((html.match(/<ul /g) || []).length).toBe(1);
  expect(html.indexOf("<ol")).toBeLessThan(html.indexOf("<ul"));
  expect(allLiWrapped(html)).toBe(true);
 });
});

describe("renderMarkdown lists — legacy compatibility laws stay intact", () => {
 it("a blank line between items still splits the list (legacy run semantics)", () => {
  const html = renderMarkdown("1. one\n\n2. two");
  expect((html.match(/<ol /g) || []).length).toBe(2);
 });

 it("a list item containing pipes stays a literal-text item (P0-2 scope precision)", () => {
  const html = renderMarkdown("- مجموعة | 10 تكرارات | دقيقتان");
  expect(html).not.toContain("<table");
  expect(html).toMatch(/<li class="ms-6 list-disc">مجموعة \| 10 تكرارات \| دقيقتان<\/li>/);
 });

 it("no list line or closer is ever wrapped inside <p>", () => {
  const html = renderMarkdown("مقدمة.\n- بند\n- بند آخر");
  expect(html).not.toMatch(/<p[^>]*>\s*<(u|o)l/);
  expect(html).not.toMatch(/<p[^>]*>\s*<li/);
  expect(html).not.toMatch(/<\/(u|o)l>[^<]*<\/p>/);
 });

 it("content and order are preserved exactly (EN + AR)", () => {
  const extract = (html: string) =>
   html
    .replace(/<li[^>]*>/g, "\u0000")
    .replace(/<[^>]+>/g, "")
    .split("\u0000")
    .map((s) => s.trim())
    .filter(Boolean);
  expect(extract(renderMarkdown("- الأول\n  - المتداخل\n- الثاني"))).toEqual(["الأول", "المتداخل", "الثاني"]);
  expect(extract(renderMarkdown("- first\n  - nested\n- second"))).toEqual(["first", "nested", "second"]);
 });

 it("a list directly followed by a table keeps both blocks atomic", () => {
  const html = renderMarkdown("- بند\n| أ | ب |\n| --- | --- |\n| 1 | 2 |");
  expect((html.match(/<ul /g) || []).length).toBe(1);
  expect((html.match(/<table/g) || []).length).toBe(1);
  expect((html.match(/<thead/g) || []).length).toBe(1);
  expect(allLiWrapped(html)).toBe(true);
 });
});
