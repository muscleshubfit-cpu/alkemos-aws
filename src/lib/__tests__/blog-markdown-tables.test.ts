/**
 * renderMarkdown TABLE regression battery (MARKDOWN-TABLE-RENDERER-REPAIR
 * 2026-12-25, owner order «إصلاح عيب عارض جداول Markdown العام»).
 *
 * The defect (measured live in docs/PUBLISHED-ARTICLES-QUALITY-REPAIR-
 * 2026-12-25.md §5 — every table-bearing article on the site): the legacy
 * renderer dropped the separator row but left its empty line between the
 * header <tr> and the data <tr>s → the wrapper split each table into a
 * header-only <table> + a data-only <table>, and the paragraph step then
 * wrapped the table lines inside <p> — invalid HTML the browser tore
 * apart on recovery. These tests pin the FIXED laws: one atomic <table>
 * per markdown table, thead/<th> + per-column alignment from the
 * separator's colons, direction-aware classes for the AR mirror, no
 * <p>-nesting for ANY renderer block (tables, <pre>, list closers), and
 * the P0-2 separator law — plus the promise that table processing never
 * disturbs the other supported markdown shapes.
 */
import { describe, expect, it } from "vitest";
import { renderMarkdown } from "../blog";

describe("renderMarkdown tables — one atomic block (root-fix regression)", () => {
 it("a header + separator + data rows render as ONE table with thead and tbody", () => {
  const md = [
   "| الوجبة | السعرات | البروتين |",
   "| --- | --- | --- |",
   "| الفطور | 522 | 35 |",
   "| الغداء | 690 | 45 |",
  ].join("\n");
  const html = renderMarkdown(md);
  expect((html.match(/<table/g) || []).length).toBe(1);
  expect((html.match(/<thead/g) || []).length).toBe(1);
  expect((html.match(/<tbody/g) || []).length).toBe(1);
  expect((html.match(/<tr>/g) || []).length).toBe(3); // header + 2 data rows
  expect((html.match(/<th /g) || []).length).toBe(3);
  expect((html.match(/<td /g) || []).length).toBe(6);
 });

 it("NO table fragment is ever wrapped inside <p> (the root defect)", () => {
  const md = [
   "Intro paragraph.",
   "",
   "| A | B |",
   "| --- | --- |",
   "| 1 | 2 |",
   "| 3 | 4 |",
   "",
   "Closing paragraph.",
  ].join("\n");
  const html = renderMarkdown(md);
  expect(html).not.toMatch(/<p[^>]*><table/);
  expect(html).not.toMatch(/<\/table><\/p>/);
  expect(html).not.toMatch(/<p[^>]*>\s*<\/tbody>/);
  // the header must live INSIDE the same table element as the data rows
  expect(html).toMatch(/<thead><tr>[\s\S]*<\/tbody><\/table>/);
 });

 it("multi-column multi-row tables keep every cell in order", () => {
  const md = [
   "| Exercise | Sets | Reps | Load | Rest |",
   "| --- | --- | --- | --- | --- |",
   "| Squat | 4 | 8 | 100 kg | 120 s |",
   "| Bench | 3 | 10 | 60 kg | 90 s |",
   "| Row | 3 | 12 | 50 kg | 60 s |",
  ].join("\n");
  const html = renderMarkdown(md);
  const tds = html.match(/<td[^>]*>([^<]*)<\/td>/g) || [];
  expect(tds).toHaveLength(15); // 5 columns × 3 data rows
  expect(html).toContain(">Squat<");
  expect(html).toContain(">120 s<");
  expect(html.indexOf(">Squat<")).toBeLessThan(html.indexOf(">Bench<"));
  expect(html.indexOf(">Bench<")).toBeLessThan(html.indexOf(">Row<"));
 });

 it("two tables separated by a blank line render as two independent tables", () => {
  const md = [
   "| أ | ب |",
   "| --- | --- |",
   "| 1 | 2 |",
   "",
   "| ج | د |",
   "| --- | --- |",
   "| 3 | 4 |",
  ].join("\n");
  const html = renderMarkdown(md);
  expect((html.match(/<table/g) || []).length).toBe(2);
  expect((html.match(/<thead/g) || []).length).toBe(2);
  expect(html).toContain(">أ<");
  expect(html).toContain(">ج<");
 });
});

describe("renderMarkdown tables — column alignment from the separator row", () => {
 it("`:---` / `:---:` / `---:` map to direction-aware classes on th AND td", () => {
  const md = [
   "| Start | Center | End | Plain |",
   "| :--- | :---: | ---: | --- |",
   "| a | b | c | d |",
  ].join("\n");
  const html = renderMarkdown(md);
  expect(html).toContain('<th class="p-2 border border-border text-start">Start</th>');
  expect(html).toContain('<th class="p-2 border border-border text-center">Center</th>');
  expect(html).toContain('<th class="p-2 border border-border text-end">End</th>');
  expect(html).toContain('<th class="p-2 border border-border">Plain</th>');
  expect(html).toContain('<td class="p-2 border border-border text-start">a</td>');
  expect(html).toContain('<td class="p-2 border border-border text-center">b</td>');
  expect(html).toContain('<td class="p-2 border border-border text-end">c</td>');
  expect(html).toContain('<td class="p-2 border border-border">d</td>');
 });

 it("alignment classes are logical (text-start/text-end) so the AR mirror mirrors correctly", () => {
  const md = [
   "| التمرين | السعرات |",
   "| :--- | ---: |",
   "| squat | 150 |",
  ].join("\n");
  const html = renderMarkdown(md);
  expect(html).toContain("text-start");
  expect(html).toContain("text-end");
  expect(html).not.toContain("text-left");
  expect(html).not.toContain("text-right");
 });
});

describe("renderMarkdown tables — cells with supported markdown formatting", () => {
 it("bold, italic, links, inline code and images all convert INSIDE cells", () => {
  const md = [
   "| الاسم | التفاصيل |",
   "| --- | --- |",
   "| **غامق** | *مائل* |",
   "| [رابط](/tools/calorie-calculator) | `كود` |",
   "| ![صورة](https://example.com/i.png) | نص |",
  ].join("\n");
  const html = renderMarkdown(md);
  expect(html).toMatch(/<td[^>]*><strong>غامق<\/strong><\/td>/);
  expect(html).toMatch(/<td[^>]*><em>مائل<\/em><\/td>/);
  expect(html).toMatch(
   /<td[^>]*><a href="\/tools\/calorie-calculator"[^>]*>رابط<\/a><\/td>/,
  );
  expect(html).toMatch(/<td[^>]*><code[^>]*>كود<\/code><\/td>/);
  expect(html).toMatch(/<td[^>]*><img [^>]*src="https:\/\/example\.com\/i\.png"[^>]*><\/td>/);
  // and the table itself stays atomic
  expect((html.match(/<table/g) || []).length).toBe(1);
 });

 it("escaped raw HTML inside a cell stays escaped (XSS guard holds in tables)", () => {
  const md = [
   "| الحقل | القيمة |",
   "| --- | --- |",
   "| x | <script>alert(1)</script> |",
  ].join("\n");
  const html = renderMarkdown(md);
  expect(html).not.toMatch(/<script/);
  expect(html).toContain("&lt;script&gt;");
 });

 it("an unsafe link scheme inside a cell is stripped to plain text", () => {
  const md = "| [اضغط هنا](javascript:alert(1)) | b |\n| --- | --- |\n| 1 | 2 |";
  const html = renderMarkdown(md);
  expect(html).not.toContain("javascript:");
  expect(html).not.toContain("<a ");
  expect(html).toContain("اضغط");
 });

 it("an empty middle cell is kept (column structure preserved, not shifted)", () => {
  const md = "| أ | ب | ج |\n| --- | --- | --- |\n| 1 | | 3 |";
  const html = renderMarkdown(md);
  const cells = html.match(/<td[^>]*>.*?<\/td>/g) || [];
  expect(cells).toHaveLength(3);
  expect(cells[1]).toMatch(/<td[^>]*><\/td>/);
 });
});

describe("renderMarkdown tables — separator law (CONTENT-AUDIT P0-2 preserved)", () => {
 it("separator rows never render as data, whatever their alignment shape", () => {
  const md = [
   "| الوجبة | السعرات |",
   "| --- | :---: |",
   "| الفطور | 522 |",
  ].join("\n");
  const html = renderMarkdown(md);
  expect(html).not.toContain(">---<");
  expect(html).not.toContain(">:---");
  expect(html).not.toContain(":---:<");
  expect(html).toContain(">الفطور<");
  expect(html).toContain(">522<");
 });

 it("a data row that legitimately contains dashes is NOT dropped", () => {
  const md = "| التمرين | المجموعات |\n| --- | --- |\n| 5×5 | 3 - 5 |";
  const html = renderMarkdown(md);
  expect(html).toContain("5×5");
  expect(html).toContain("3 - 5");
 });

 it("a table WITHOUT a separator renders every row as data (no thead invented)", () => {
  const md = "| 1 | 2 |\n| 3 | 4 |";
  const html = renderMarkdown(md);
  expect(html).not.toContain("<thead");
  expect(html).not.toContain("<th ");
  expect((html.match(/<tbody>/g) || []).length).toBe(1);
  expect((html.match(/<td /g) || []).length).toBe(4);
 });
});

describe("renderMarkdown tables — mixed documents (other elements unharmed)", () => {
 const mixedAr = [
  "## القسم الأول",
  "",
  "فقرة عربية مع **غامق** و*مائل* و[رابط داخلي](/ar/tools/calorie-calculator).",
  "",
  "- عنصر أول",
  "- عنصر ثانٍ",
  "",
  "1. خطوة أولى",
  "2. خطوة ثانية",
  "",
  "> اقتباس مهم",
  "",
  "```js",
  "const x = 1;",
  "```",
  "",
  "![صورة](https://example.com/photo.jpg)",
  "",
  "| العمود أ | العمود ب |",
  "| --- | ---: |",
  "| **قيمة** | 240 |",
  "| [رابط](/ar/exercises) | 310 |",
  "",
  "فقرة ختامية.",
 ].join("\n");

 it("every non-table element still renders exactly once, with the table present", () => {
  const html = renderMarkdown(mixedAr);
  // heading
  expect(html).toMatch(/<h2 id="[^"]*"[^>]*>القسم الأول<\/h2>/);
  // paragraph with inline marks
  expect(html).toMatch(
   /<p class="my-3 leading-relaxed">فقرة عربية مع <strong>غامق<\/strong> و<em>مائل<\/em> و<a href="\/ar\/tools\/calorie-calculator"/,
  );
  // unordered list items (legacy shape: bare li lines)
  expect((html.match(/<li class="ms-6 list-disc">/g) || []).length).toBe(2);
  // ordered list
  expect((html.match(/<ol class="space-y-1 my-4">/g) || []).length).toBe(1);
  expect((html.match(/<li class="ms-6 list-decimal">/g) || []).length).toBe(2);
  // blockquote
  expect(html).toContain("<blockquote");
  expect(html).toContain(">اقتباس مهم<");
  // code block
  expect(html).toContain("<pre");
  expect(html).toContain("const x = 1;");
  // image
  expect(html).toMatch(/<img [^>]*src="https:\/\/example\.com\/photo\.jpg"/);
  // the table — atomic
  expect((html.match(/<table/g) || []).length).toBe(1);
  expect(html).toContain("<thead>");
  expect(html).toContain('<td class="p-2 border border-border text-end">240</td>');
  // closing paragraph
  expect(html).toMatch(/<p class="my-3 leading-relaxed">فقرة ختامية\.<\/p>/);
 });

 it("the same mixed document through the EN mirror renders identically structured", () => {
  const mixedEn = mixedAr
   .replace("## القسم الأول", "## Section One")
   .replace("فقرة عربية مع **غامق** و*مائل* و[رابط داخلي](/ar/tools/calorie-calculator).", "Plain paragraph with **bold** and *italic* and [a link](/tools/calorie-calculator).")
   .replace(/- عنصر أول/, "- first item")
   .replace(/- عنصر ثانٍ/, "- second item")
   .replace(/1\. خطوة أولى/, "1. step one")
   .replace(/2\. خطوة ثانية/, "2. step two")
   .replace(/> اقتباس مهم/, "> a quote")
   .replace("![صورة](https://example.com/photo.jpg)", "![photo](https://example.com/photo.jpg)")
   .replace(/\| العمود أ \| العمود ب \|/, "| Col A | Col B |")
   .replace(/\| \*\*قيمة\*\* \| 240 \|/, "| **value** | 240 |")
   .replace(/\| \[رابط\]\(\/ar\/exercises\) \| 310 \|/, "| [link](/exercises) | 310 |")
   .replace("فقرة ختامية.", "Closing line.");
  const html = renderMarkdown(mixedEn);
  expect((html.match(/<table/g) || []).length).toBe(1);
  expect(html).toContain(">Col A<");
  expect(html).toContain(">Col B<");
  expect(html).toContain('<td class="p-2 border border-border text-end">240</td>');
  expect((html.match(/<li class="ms-6 list-disc">/g) || []).length).toBe(2);
  expect(html).toMatch(/<h2 id="section-one"[^>]*>Section One<\/h2>/);
 });

 it("text directly above and below a table keeps its own <p> wrapper", () => {
  const md = "سطر قبل الجدول\n| أ | ب |\n| --- | --- |\n| 1 | 2 |\nسطر بعد الجدول";
  const html = renderMarkdown(md);
  expect(html).toMatch(/<p class="my-3 leading-relaxed">سطر قبل الجدول<\/p>/);
  expect(html).toMatch(/<p class="my-3 leading-relaxed">سطر بعد الجدول<\/p>/);
  expect((html.match(/<table/g) || []).length).toBe(1);
 });
});

describe("renderMarkdown tables — the paragraph step never nests block html (root-cause family)", () => {
 it("a fenced code block is NOT wrapped inside <p> (stray empty <p> eliminated)", () => {
  const html = renderMarkdown("مقدمة.\n\n```\nconst x = 1;\n```\n\nخاتمة.");
  expect(html).not.toMatch(/<p[^>]*>\s*<pre/);
  expect(html).toMatch(/<pre class="bg-muted[^"]*"><code>/);
 });

 it("the ordered-list closer </ol> is NOT wrapped inside <p>", () => {
  const html = renderMarkdown("1. أولى\n2. ثانية");
  expect(html).toContain("<ol");
  expect(html).not.toMatch(/<p[^>]*>\s*<\/ol>/);
 });

 it("a standalone link line KEEPS its <p> wrapper (inline shapes unchanged)", () => {
  const html = renderMarkdown("انظر [الدليل الكامل](/ar/blog) الآن.");
  expect(html).toMatch(/<p class="my-3 leading-relaxed">انظر <a href="\/ar\/blog"/);
 });

 it("a standalone inline-code line KEEPS its <p> wrapper", () => {
  const html = renderMarkdown("`npm run dev`");
  expect(html).toMatch(/<p class="my-3 leading-relaxed"><code[^>]*>npm run dev<\/code><\/p>/);
 });
});

describe("renderMarkdown tables — non-table pipe text stays text (scope precision)", () => {
 it("prose containing pipes (no leading pipe) never becomes a table", () => {
  const html = renderMarkdown("معدل الضرب 60 | 70 | 80 يناسب المبتدئين.");
  expect(html).not.toContain("<table");
  expect(html).not.toContain("<tr>");
  expect(html).toContain("60 | 70 | 80");
 });

 it("a list item containing pipes stays a list item with literal pipes", () => {
  const html = renderMarkdown("- مجموعة | 10 تكرارات | دقيقتان");
  expect(html).not.toContain("<table");
  expect(html).not.toContain("<tr>");
  expect(html).toMatch(/<li class="ms-6 list-disc">مجموعة \| 10 تكرارات \| دقيقتان<\/li>/);
 });

 it("a single stray full-pipe line still renders as a one-row table (legacy compat)", () => {
  const html = renderMarkdown("| فقط | عمود |");
  expect((html.match(/<table/g) || []).length).toBe(1);
  expect((html.match(/<tbody>/g) || []).length).toBe(1);
  expect(html).toContain(">فقط<");
  expect(html).not.toContain("<thead");
 });
});
