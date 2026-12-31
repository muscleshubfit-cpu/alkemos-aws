/**
 * alkemos-not-found-body — Cloudflare Worker (edge) for alkemos.com
 *
 * WHY (SEO/GEO closure P0-2 · on-demand 404 bodies — docs/archive/
 * SEO-GEO-FINAL-CLOSURE-2026-12-28.md §9-ج/§10-د): Next 16.3.8 answers a
 * runtime notFound() on an ISR/on-demand route family (/blog/*, /recipes/*,
 * /foods/*, /foods/catalog/*, /coaches/*, /affiliate-store/* + the /ar twins)
 * with HTTP 404 but an EMPTY RSC shell as the body
 * (`<html id="__next_error__"><head/><body/>` + the RSC stream): the
 * human-readable 404 only appears after client hydration, so a crawler that
 * does not run JavaScript sees no body at all. The fix the platform offers
 * is a rewrite at the edge (the protected src/middleware.ts surface is the
 * in-origin alternative — AGENTS.md §7).
 *
 * WHAT THIS WORKER DOES — and nothing else:
 *   1. Forwards the request to the origin untouched (Cloudflare's edge cache
 *      sits between the Worker and the origin, so a cached shell never costs
 *      an origin request).
 *   2. If — and only if — the origin answers 404 + text/html whose body
 *      carries the `__next_error__` shell signature, it replaces the body
 *      with the site's complete, self-contained, bilingual 404 page (the
 *      same text and links as the static-route 404 page), preserving the
 *      404 status and adding the noindex signals.
 *   3. Everything else — 200s, redirects, the static families' full 404
 *      pages, RSC/JSON responses, non-GET/HEAD methods — passes through
 *      byte-for-byte.
 *
 * SAFETY LAWS (pinned by src/lib/__tests__/cf-not-found-body-worker.test.ts):
 *   • The status is NEVER changed: a rewritten response is 404 in, 404 out;
 *     nothing that was not a 404 is ever turned into one.
 *   • No loop: a zone-route Worker's fetch(request) resolves to the origin,
 *     and a request already carrying the pass-through marker header is
 *     forwarded untouched (defense in depth).
 *   • Body-specific origin headers (content-length, content-encoding, etag,
 *     link preload hints) are dropped from the rewritten response; every
 *     other header (cache-control included) is preserved.
 *   • The Worker never emits a 200 for a missing path (soft-404 is the
 *     regression the closure explicitly rejects) and never invents content.
 *   • Zone routes carry request_limit_fail_open=true: if the Workers Free
 *     daily request limit is ever exceeded, Cloudflare bypasses the Worker
 *     and requests reach the origin exactly as before this change
 *     (the pre-change shell 404 — never an error page).
 *
 * Deploy / verify / rollback: scripts/cf/deploy-not-found-body-worker.sh
 * (records: docs/TECH_REFERENCE.md §5.5 · SECURITY.md §10).
 */

/** The Next.js runtime-error shell marker (app-render.js getErrorRSCPayload). */
const SHELL_SIGNATURE = '__next_error__';

/** Marker header: a request that already passed through this Worker is
 *  forwarded untouched — the structural no-loop guarantee. */
export const PASS_HEADER = "x-alkemos-nf-pass";

/** Response marker for live verification (curl -I on a missing on-demand path). */
export const MARKER_HEADER = "x-alkemos-404";

const ARABIC_HOME_LABEL = "الصفحة الرئيسية";
const ENGLISH_HOME_LABEL = "Alkemos Home";

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Is this path served in Arabic? (/ar and anything under /ar/ — the site's
 * one locale prefix; D-03 i18n is deferred, so the prefix is the law.)
 */
export function isArabicPath(pathname) {
  return pathname === "/ar" || pathname.startsWith("/ar/");
}

/**
 * The complete 404 page — byte-faithful to the static-route 404 page the
 * site already serves for unmatched/static families (same text, same two
 * links, same inline styles), language-aware in order and direction.
 * Static HTML: zero scripts, zero external assets → paints before any
 * JavaScript, for every client.
 */
export function renderNotFoundPage(pathname) {
  const isAr = isArabicPath(pathname);
  const htmlLang = isAr ? "ar" : "en";
  const dir = isAr ? ' dir="rtl"' : "";
  const title = isAr ? "404 — الصفحة غير موجودة | Alkemos" : "404 — Page Not Found | Alkemos";
  // Same two links as the static page; the page's own language leads.
  const primaryHref = isAr ? "/ar" : "/";
  const primaryLabel = isAr ? ARABIC_HOME_LABEL : ENGLISH_HOME_LABEL;
  const secondaryHref = isAr ? "/" : "/ar";
  const secondaryLabel = isAr ? ENGLISH_HOME_LABEL : ARABIC_HOME_LABEL;
  const heading = isAr
    ? "الصفحة غير موجودة — Page not found"
    : "Page not found — الصفحة غير موجودة";
  const lead = isAr
    ? "الصفحة التي طلبتها غير موجودة. — The page you requested does not exist."
    : "The page you requested does not exist. — الصفحة التي طلبتها غير موجودة.";
  return `<!DOCTYPE html><html lang="${htmlLang}"${dir}><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><meta name="robots" content="noindex"/><title>${escapeHtml(title)}</title></head><body style="font-family:system-ui, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;margin:0;padding:24px;background-color:#fafafa;color:#1c1917"><p style="font-size:64px;font-weight:700;margin:0 0 8px">404</p><h1 style="font-size:22px;margin:0 0 8px">${escapeHtml(heading)}</h1><p style="font-size:14px;color:#78716c;margin:0 0 24px">${escapeHtml(lead)}</p><p style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center"><a href="${primaryHref}" style="display:inline-block;padding:10px 20px;border-radius:8px;background-color:#1c1917;color:#fff;text-decoration:none;font-size:14px">${escapeHtml(primaryLabel)}</a><a href="${secondaryHref}" style="display:inline-block;padding:10px 20px;border-radius:8px;border:1px solid #d6d3d1;color:#1c1917;text-decoration:none;font-size:14px">${escapeHtml(secondaryLabel)}</a></p></body></html>`;
}

/** Headers that describe the ORIGIN's (encoded) body — once the body has
 *  been read as text, they no longer describe what we send back. */
const BODY_SPECIFIC_HEADERS = ["content-length", "content-encoding", "etag", "link"];

/** The origin's headers minus the body-describing ones (shared by every
 *  path that re-emits a body this Worker has read). */
function sanitizedHeaders(origin) {
  const headers = new Headers(origin.headers);
  for (const name of BODY_SPECIFIC_HEADERS) headers.delete(name);
  return headers;
}

/**
 * Build the rewritten 404 from the origin's response. Exported for tests.
 * @param {Response} origin The origin's shell 404.
 * @param {string} pathname
 * @param {boolean} head
 */
export function buildRewritten404(origin, pathname, head) {
  const headers = sanitizedHeaders(origin);
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("x-robots-tag", "noindex");
  headers.set(MARKER_HEADER, "worker");
  return new Response(head ? null : renderNotFoundPage(pathname), {
    status: 404,
    statusText: origin.statusText || "Not Found",
    headers,
  });
}

/** Does this origin response carry the empty-shell signature we rewrite? */
export function isShellNotFound(origin, body) {
  if (origin.status !== 404) return false;
  const contentType = (origin.headers.get("content-type") || "").toLowerCase();
  if (!contentType.includes("text/html")) return false;
  return typeof body === "string" && body.includes(SHELL_SIGNATURE);
}

const worker = {
  /**
   * @param {Request} request
   * @param {unknown} _env
   * @param {unknown} _ctx
   * @returns {Promise<Response>}
   */
  async fetch(request, _env, _ctx) {
    // Non-navigations (POST/PUT/… on these families) never enter the logic.
    if (request.method !== "GET" && request.method !== "HEAD") return fetch(request);

    const url = new URL(request.url);

    // Next client-side navigations ask for the RSC stream (rsc: 1); the
    // in-app not-found boundary renders from it on the client — leave it
    // exactly as the origin produced it.
    if (request.headers.get("rsc") === "1") return fetch(request);

    // Loop guard: anything already marked is passed through untouched.
    if (request.headers.get(PASS_HEADER)) return fetch(request);

    let origin;
    try {
      origin = await fetch(request);
    } catch {
      // The origin did not answer — report it honestly; never fabricate a
      // 404 or a 200 for a path we could not check.
      return new Response("Origin unreachable", {
        status: 502,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    // Fast path: anything that is not a 404 goes back untouched.
    if (origin.status !== 404) return origin;

    const contentType = (origin.headers.get("content-type") || "").toLowerCase();
    if (!contentType.includes("text/html")) return origin;

    // Read the (small) shell body to test the signature.
    const body = await origin.text();
    if (!isShellNotFound(origin, body)) {
      // A full 404 page (static families) — the origin's body verbatim,
      // with the body-describing headers re-derived from the decoded text.
      return new Response(body, {
        status: origin.status,
        statusText: origin.statusText,
        headers: sanitizedHeaders(origin),
      });
    }

    return buildRewritten404(origin, url.pathname, request.method === "HEAD");
  },
};

export default worker;
