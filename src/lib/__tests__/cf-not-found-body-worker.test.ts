import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import worker, {
  PASS_HEADER,
  MARKER_HEADER,
  isArabicPath,
  isShellNotFound,
  buildRewritten404,
  renderNotFoundPage,
} from "../../../deploy/cloudflare/not-found-body.worker.js";

/**
 * EDGE 404 BODY WORKER (SEO/GEO closure P0-2 — on-demand 404 bodies): the
 * Cloudflare Worker `deploy/cloudflare/not-found-body.worker.js` rewrites
 * ONLY the Next.js runtime-error shell (`<html id="__next_error__">`, status
 * 404 + text/html) into the site's complete bilingual 404 page. This suite
 * pins the safety laws the closure depends on:
 *   • status is never changed (404 in → 404 out; nothing else becomes 404);
 *   • no soft-404 (a 200 is never rewritten, a missing path is never 200);
 *   • no loop (pass-through marker; zone-route fetch goes to origin);
 *   • body-describing origin headers never ride on a re-emitted body;
 *   • Arabic and English paths each get their language's page;
 *   • the static families' full 404 pages and RSC navigations are untouched;
 *   • the deploy script routes exactly the measured on-demand families, every
 *     route fail-open (Free-plan daily limit → bypass, never an error page).
 */

const SHELL =
  '<!DOCTYPE html><html id="__next_error__"><head><meta charSet="utf-8"/><meta name="robots" content="noindex"/><title>404 — Page Not Found | Alkemos</title></head><body><script>self.__next_f.push([1,"..."])</script></body></html>';

function originResponse(status: number, body: string, headers: Record<string, string> = {}) {
  return new Response(body, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=300, must-revalidate",
      ...headers,
    },
  });
}

function request(path: string, init: RequestInit = {}) {
  return new Request(`https://alkemos.com${path}`, init);
}

const fetchMock = vi.fn();

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe("EDGE 404 BODY WORKER · pass-through laws (nothing but the shell is touched)", () => {
  it("A 200 page is returned untouched — the same Response object, never rewritten (no soft-404, no body read)", async () => {
    const origin = originResponse(200, "<html><body><h1>Real article</h1></body></html>");
    fetchMock.mockResolvedValue(origin);
    vi.stubGlobal("fetch", fetchMock);
    const res = await worker.fetch(request("/blog/real-post"), {}, {});
    expect(res).toBe(origin);
    expect(res.status).toBe(200);
    expect(res.headers.has(MARKER_HEADER)).toBe(false);
  });

  it("A redirect (301) is returned untouched", async () => {
    const origin = new Response(null, { status: 301, headers: { location: "/blog/" } });
    fetchMock.mockResolvedValue(origin);
    vi.stubGlobal("fetch", fetchMock);
    const res = await worker.fetch(request("/blog/old"), {}, {});
    expect(res).toBe(origin);
  });

  it("A non-HTML 404 (JSON) passes through untouched — the body is never read", async () => {
    const origin = new Response('{"error":"not found"}', {
      status: 404,
      headers: { "content-type": "application/json" },
    });
    fetchMock.mockResolvedValue(origin);
    vi.stubGlobal("fetch", fetchMock);
    const res = await worker.fetch(request("/blog/nope.json"), {}, {});
    expect(res).toBe(origin);
  });

  it("A static family's FULL 404 page (has <h1>, no shell marker) is returned verbatim — no marker, body byte-identical", async () => {
    const fullPage =
      '<!DOCTYPE html><html lang="en"><head><meta name="robots" content="noindex"/></head><body><h1>Page not found — الصفحة غير موجودة</h1></body></html>';
    const origin = originResponse(404, fullPage, { "content-length": "999", "content-encoding": "br" });
    fetchMock.mockResolvedValue(origin);
    vi.stubGlobal("fetch", fetchMock);
    const res = await worker.fetch(request("/exercises/zz"), {}, {});
    expect(res.status).toBe(404);
    expect(await res.text()).toBe(fullPage);
    expect(res.headers.has(MARKER_HEADER)).toBe(false);
    // Re-emitted decoded text must not claim the origin's encoded length.
    expect(res.headers.has("content-length")).toBe(false);
    expect(res.headers.has("content-encoding")).toBe(false);
  });

  it("NON-GET/HEAD methods (POST) never enter the logic", async () => {
    const origin = new Response("ok", { status: 405 });
    fetchMock.mockResolvedValue(origin);
    vi.stubGlobal("fetch", fetchMock);
    const res = await worker.fetch(request("/blog/x", { method: "POST", body: "a" }), {}, {});
    expect(res).toBe(origin);
  });

  it("RSC client navigations (rsc: 1) pass through untouched — the in-app not-found boundary keeps its stream", async () => {
    const origin = originResponse(404, SHELL);
    fetchMock.mockResolvedValue(origin);
    vi.stubGlobal("fetch", fetchMock);
    const res = await worker.fetch(request("/blog/nope", { headers: { rsc: "1" } }), {}, {});
    expect(res).toBe(origin);
    expect(res.headers.has(MARKER_HEADER)).toBe(false);
  });
});

describe("EDGE 404 BODY WORKER · no-loop law", () => {
  it("A request already carrying the pass-through marker is forwarded untouched (never rewritten twice)", async () => {
    const origin = originResponse(404, SHELL);
    fetchMock.mockResolvedValue(origin);
    vi.stubGlobal("fetch", fetchMock);
    const res = await worker.fetch(request("/blog/nope", { headers: { [PASS_HEADER]: "1" } }), {}, {});
    expect(res).toBe(origin);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("The origin fetch is made exactly once per request (no retry storm)", async () => {
    fetchMock.mockResolvedValue(originResponse(404, SHELL));
    vi.stubGlobal("fetch", fetchMock);
    await worker.fetch(request("/recipes/nope"), {}, {});
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("EDGE 404 BODY WORKER · the rewrite (status preserved, complete bilingual body)", () => {
  it("ENGLISH path: shell 404 → complete 404 page, status 404, <h1>, noindex, marker, no shell left", async () => {
    fetchMock.mockResolvedValue(
      originResponse(404, SHELL, {
        "content-length": "28138",
        "content-encoding": "br",
        etag: '"abc"',
        link: '</_next/static/chunks/x.js>; rel=preload; as=script',
        "cf-cache-status": "HIT",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const res = await worker.fetch(request("/foods/zz-not-a-food"), {}, {});
    expect(res.status).toBe(404);
    const html = await res.text();
    expect(html).not.toContain("__next_error__");
    expect(html).toContain("<h1");
    expect(html).toContain("Page not found — الصفحة غير موجودة");
    expect(html).toContain("The page you requested does not exist. — الصفحة التي طلبتها غير موجودة.");
    expect(html).toContain('<html lang="en">');
    expect(html).not.toContain('dir="rtl"');
    expect(html).toContain('<meta name="robots" content="noindex"/>');
    expect(html).toContain('<title>404 — Page Not Found | Alkemos</title>');
    // The site's two home links, English leading.
    expect(html).toContain('<a href="/"');
    expect(html).toContain(">Alkemos Home</a>");
    expect(html).toContain('<a href="/ar"');
    expect(html).toContain(">الصفحة الرئيسية</a>");
    // Static page law: zero scripts, zero external assets.
    expect(html).not.toContain("<script");
    // Header hygiene.
    expect(res.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
    expect(res.headers.get(MARKER_HEADER)).toBe("worker");
    expect(res.headers.has("content-length")).toBe(false);
    expect(res.headers.has("content-encoding")).toBe(false);
    expect(res.headers.has("etag")).toBe(false);
    expect(res.headers.has("link")).toBe(false);
    // Everything else about the origin's answer is preserved.
    expect(res.headers.get("cache-control")).toBe("public, max-age=300, must-revalidate");
    expect(res.headers.get("cf-cache-status")).toBe("HIT");
  });

  it("ARABIC path: lang=ar dir=rtl, Arabic leads, primary link /ar, secondary /", async () => {
    fetchMock.mockResolvedValue(originResponse(404, SHELL));
    vi.stubGlobal("fetch", fetchMock);
    const res = await worker.fetch(request("/ar/recipes/zz-not-a-recipe"), {}, {});
    expect(res.status).toBe(404);
    const html = await res.text();
    expect(html).toContain('<html lang="ar" dir="rtl">');
    expect(html).toContain("الصفحة غير موجودة — Page not found");
    expect(html).toContain('<title>404 — الصفحة غير موجودة | Alkemos</title>');
    const primary = html.indexOf('<a href="/ar"');
    const secondary = html.indexOf('<a href="/"');
    expect(primary).toBeGreaterThan(-1);
    expect(secondary).toBeGreaterThan(primary);
    expect(html).toContain(">الصفحة الرئيسية</a>");
    expect(html).toContain(">Alkemos Home</a>");
    expect(html).not.toContain("__next_error__");
  });

  it("HEAD: a 404 with the rewrite headers and an empty body", async () => {
    fetchMock.mockResolvedValue(originResponse(404, SHELL));
    vi.stubGlobal("fetch", fetchMock);
    const res = await worker.fetch(request("/blog/zz", { method: "HEAD" }), {}, {});
    expect(res.status).toBe(404);
    expect(await res.text()).toBe("");
    expect(res.headers.get(MARKER_HEADER)).toBe("worker");
    expect(res.headers.get("x-robots-tag")).toBe("noindex");
  });

  it("Origin unreachable → honest 502, never a fabricated 404 or 200", async () => {
    fetchMock.mockRejectedValue(new Error("ECONNRESET"));
    vi.stubGlobal("fetch", fetchMock);
    const res = await worker.fetch(request("/blog/zz"), {}, {});
    expect(res.status).toBe(502);
    expect(res.headers.has(MARKER_HEADER)).toBe(false);
  });
});

describe("EDGE 404 BODY WORKER · pure helpers", () => {
  it("isShellNotFound: 404 + text/html + marker only", () => {
    expect(isShellNotFound(originResponse(404, SHELL), SHELL)).toBe(true);
    expect(isShellNotFound(originResponse(200, SHELL), SHELL)).toBe(false);
    expect(isShellNotFound(originResponse(500, SHELL), SHELL)).toBe(false);
    expect(isShellNotFound(originResponse(404, "<html><body><h1>full</h1></body></html>"), "<html><body><h1>full</h1></body></html>")).toBe(false);
    const json = new Response("{}", { status: 404, headers: { "content-type": "application/json" } });
    expect(isShellNotFound(json, SHELL)).toBe(false);
  });

  it("isArabicPath: /ar and /ar/* only (never /archive or /foods/arabic)", () => {
    expect(isArabicPath("/ar")).toBe(true);
    expect(isArabicPath("/ar/foods/x")).toBe(true);
    expect(isArabicPath("/archive/x")).toBe(false);
    expect(isArabicPath("/foods/arabic-date")).toBe(false);
  });

  it("buildRewritten404 always answers 404 — a 200 origin can never be turned into a 404 page via this path", () => {
    const out = buildRewritten404(originResponse(404, SHELL), "/blog/x", false);
    expect(out.status).toBe(404);
  });

  it("renderNotFoundPage escapes the path-independent literals and never echoes the request path (no reflected content)", () => {
    const html = renderNotFoundPage('/blog/"><script>alert(1)</script>');
    expect(html).not.toContain("<script>alert");
    expect(html).not.toContain("alert(1)");
  });
});

describe("EDGE 404 BODY WORKER · deploy surface (scripts/cf/deploy-not-found-body-worker.sh)", () => {
  it("the operator script is git-TRACKED — the repo's /scripts/* blanket-ignore trap (a file present on disk but absent from the commit) is caught locally, not in CI", () => {
    const rel = "scripts/cf/deploy-not-found-body-worker.sh";
    expect(() => execFileSync("git", ["ls-files", "--error-unmatch", rel], { stdio: "pipe" })).not.toThrow();
    expect(readFileSync(resolve(process.cwd(), ".gitignore"), "utf8")).toContain("!/scripts/cf/");
  });

  const script = readFileSync(
    resolve(__dirname, "../../../scripts/cf/deploy-not-found-body-worker.sh"),
    "utf8",
  );

  it("routes EXACTLY the measured on-demand families (EN + AR) and nothing else", () => {
    const expected = [
      "alkemos.com/blog/*",
      "alkemos.com/recipes/*",
      "alkemos.com/foods/*",
      "alkemos.com/coaches/*",
      "alkemos.com/affiliate-store/*",
      "alkemos.com/ar/blog/*",
      "alkemos.com/ar/recipes/*",
      "alkemos.com/ar/foods/*",
      "alkemos.com/ar/coaches/*",
    ];
    for (const pattern of expected) expect(script).toContain(`"${pattern}"`);
    // Never the whole zone (quota + blast radius): no bare catch-all route.
    expect(script).not.toContain('"alkemos.com/*"');
  });

  it("every route is FAIL-OPEN (Workers Free daily limit → bypass to origin, never error 1027)", () => {
    expect(script).toContain("request_limit_fail_open:true");
  });

  it("workers.dev is explicitly disabled (no second origin / duplicate-content surface)", () => {
    expect(script).toContain("/subdomain");
    expect(script).toContain('{"enabled":false}');
  });

  it("rollback is a first-class command and deletes routes before the script", () => {
    expect(script).toContain("rollback)");
    expect(script).toContain("/workers/routes/");
    expect(script).toContain("DELETE");
  });

  it("the script never carries a literal token — the credential comes from env only", () => {
    expect(script).not.toMatch(/cfut_[A-Za-z0-9]{8}/);
    expect(script).not.toMatch(/cfk_[A-Za-z0-9]{8}/);
    expect(script).toContain("CLOUDFLARE_WORKERS_TOKEN");
  });
});
