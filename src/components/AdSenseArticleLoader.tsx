/**
 * AdSense article-template loader — SEO_GEO_AUDIT_2026-12 §P0-3 (owner
 * order 2026-12-28 — the AdSense settlement).
 *
 * The adsbygoogle.js loader used to ship on EVERY public page via the
 * (en)/(ar) group shells (~211KB uncompressed measured live — roughly a
 * third of the page's JavaScript) while the only legitimate ad surface
 * is the blog article. It now renders ONLY from the blog article
 * template (this component — both language mirrors), which by
 * construction also excludes every commercial landing / checkout /
 * membership surface from ads (audit P0-3 recommendation 3).
 *
 * Laws preserved verbatim from the old root-shell block:
 *   - PHASE 136: the tag is SERVER-RENDERED in the initial HTML (the
 *     AdSense site review keeps pattern-matching the code — never make
 *     this client-only).
 *   - PHASE 180 (CWV): the fetch itself is DEFERRED to first user
 *     interaction or browser idle (2.5s cap) via data-src + the tiny
 *     activator below — no third-party JS competes with the LCP window.
 *   - Phase 139 route-scoping (ads-routes.ts) still governs the SLOT
 *     component; AdSenseAd additionally refuses to render any unit
 *     without a real slot ID (the empty data-ad-slot="" units are gone).
 *
 * Auto Ads (if enabled in the AdSense panel) works on article pages
 * through this loader; manual units appear only if the owner passes
 * real slot IDs to AdSenseAd.
 */

const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "";

export default function AdSenseArticleLoader() {
  if (!ADSENSE_CLIENT) return null;
  return (
    <>
      <script
        async
        data-src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
        crossOrigin="anonymous"
        id="adsense-loader"
      />
      <script
        id="adsense-activator"
        dangerouslySetInnerHTML={{
          __html: `(function(){
  var el = document.getElementById('adsense-loader');
  if (!el) return;
  var done = false;
  function activate(){
    if (done) return; done = true;
    var s = el.getAttribute('data-src');
    if (s) { el.setAttribute('src', s); el.removeAttribute('data-src'); }
  }
  ['pointerdown','keydown','touchstart','wheel','scroll'].forEach(function(ev){
    window.addEventListener(ev, activate, {once:true, passive:true});
  });
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(activate, {timeout: 2500});
  } else {
    setTimeout(activate, 2500);
  }
  setTimeout(activate, 6000);
})();`,
        }}
      />
    </>
  );
}
