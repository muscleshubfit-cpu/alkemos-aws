"use client";
import { SiteHeader } from "@/components/SiteHeader";
import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";

/**
 * Public Affiliate Program page.
 *
 * Renders fully in English when the active language is English, and fully
 * in Arabic when the active language is Arabic. The brand name "Alkemos"
 * is intentionally never translated.
 *
 * The page is fully public (no auth required). Two CTAs:
 *   - GET YOUR AFFILIATE LINK  → /auth?mode=signup (then /referral)
 *   - START SHARING             → /referral (if logged in) or /auth?mode=signup
 *
 * Honesty guardrails:
 *   - No guaranteed income claims.
 *   - No fake testimonials.
 *   - No implied automatic renewals (says "when real recurring
 *     payments exist" for renewals).
 */

import { useI18n } from "@/lib/i18n";
import { useNav } from "@/hooks/use-nav";
import { useAuth } from "@/hooks/use-auth";
import { EgpPriceText } from "@/components/egp/EgpTwin";
import { LanguageToggle } from "@/components/LanguageToggle";
import {
  AFFILIATE_PROGRAM_FACTS,
  buildAffiliateUrl,
  buildPromoCopy,
  PROMO_TEMPLATES,
} from "@/lib/affiliate-content";
// ORGANIC-GROWTH-P0-E (2026-11-19, roadmap 10 field 4): the FAQ moved to
// the single source src/lib/affiliate-faq.ts (the memberships-faq.ts /
// coaching-faq.ts precedent) so both language layouts emit the SAME Q&A
// as FAQPage JSON-LD in the server HTML. The five original texts moved
// VERBATIM (+ the commission-rate question the roadmap's four subjects
// require). The view renders from the same array — schema == visible.
import { AFFILIATE_FAQ } from "@/lib/affiliate-faq";
// ORGANIC-GROWTH-P1-G (2026-11-20, roadmap 10 §P1-G · plan 05-§6): the
// affiliate RECRUITMENT kit — the partner segments section (the coaches
// «two markets» story) + the ready outreach message templates — lives in
// its own single-source module (the affiliate-faq.ts precedent), rendered
// here for BOTH languages from the SAME arrays.
import {
  AFFILIATE_KIT,
  affiliateKitLinkHref,
  COACH_ACTIVATION_TWIN_AMOUNTS,
} from "@/lib/affiliate-kit";
import { COMMISSION_RATE } from "@/lib/affiliate-constants";
import { CopyButton } from "@/components/ui/copy-button";
import { AffiliateToolkit } from "@/components/views/AffiliateToolkit";
import { toast } from "sonner";
import { ArrowRight, Check, Gift, Link2, Share2, Users, Wallet } from "lucide-react";
import { useEffect, useState } from "react";

export function AffiliateProgramView() {
  const { lang } = useI18n();
  const { navigate } = useNav();
  const { profile } = useAuth();
  const isAr = lang === "ar";
  const dir = isAr ? "rtl" : "ltr";
  const c = getCopy(isAr);
  // P1-G: the recruitment kit copy (segments + outreach) — single source.
  const kit = AFFILIATE_KIT[isAr ? "ar" : "en"];

  // Load the user's referral code if they're logged in, so we can show
  // share buttons with their personal affiliate URL.
  const [referralCode, setReferralCode] = useState<string>("");

  useEffect(() => {
    if (!profile?.id) return;
    let cancelled = false;
    (async () => {
      try {
        // PHASE 224 (narrow 182): the referral module statically chains to
        // the Supabase layer — imported HERE, at this logged-in-only call
        // site, so /affiliate (+ /ar/affiliate) ships zero Supabase JS for
        // anonymous visitors. COMMISSION_RATE above now comes from the
        // dependency-free affiliate-constants module (its true source).
        const { getOrCreateReferralCode } = await import("@/lib/referral");
        const code = await getOrCreateReferralCode(profile.id, profile.full_name);
        if (!cancelled) setReferralCode(code);
      } catch {
        // Silent fail — share section will show the CTA fallback.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [profile?.id, profile?.full_name]);

  const affiliateUrl = referralCode ? buildAffiliateUrl(referralCode) : "";

  // Share handlers — use the same templates as the dashboard toolkit
  // (single source of truth via affiliate-content.ts).
  const shareWhatsApp = () => {
    if (!affiliateUrl) return;
    const text = buildPromoCopy(PROMO_TEMPLATES[1], affiliateUrl, isAr);
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };
  const shareFacebook = () => {
    if (!affiliateUrl) return;
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(affiliateUrl)}`, "_blank");
  };
  const shareX = () => {
    if (!affiliateUrl) return;
    const text = buildPromoCopy(PROMO_TEMPLATES[2], affiliateUrl, isAr);
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, "_blank");
  };

  // Primary CTA: "GET YOUR AFFILIATE LINK"
  // - Logged-in user with referral code → copy their personal link to clipboard
  // - Logged-in user without referral code (edge case) → go to /referral dashboard
  // - Logged-out visitor → go to /auth?mode=signup
  const primaryCta = async () => {
    if (profile && affiliateUrl) {
      // Copy the personal affiliate link to clipboard
      try {
        await navigator.clipboard.writeText(affiliateUrl);
        toast.success(isAr ? "تم نسخ رابطك 🎉" : "Your link is copied 🎉");
      } catch {
        // Fallback: navigate to dashboard where they can copy manually
        navigate("referral");
      }
    } else if (profile) {
      navigate("referral");
    } else {
      navigate("auth", { mode: "signup" });
    }
  };

  // CTA-CRAWLABILITY (2026-11-19): secondaryCta() was retired — its two
  // navigate() targets (referral / auth?mode=signup) now live as the
  // state-dependent href of the hero's real <Link> above. Behavior is
  // byte-faithful (same routes, same soft navigation via next/link).

  return (
    <div
      dir={dir}
      className="flex min-h-screen flex-col overflow-x-hidden bg-[var(--bg)] text-[var(--text)]"
    >
      <SiteHeader variant="landing" />

      <main className="flex-1">
        {/* ─── HERO ─── */}
        <section className="relative overflow-hidden border-b border-[var(--edge)]">
          {/* Subtle gradient background */}
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10"
            style={{
              background:
                "radial-gradient(120% 80% at 50% 0%, rgba(11,11,13,0.05) 0%, rgba(11,11,13,0) 60%), radial-gradient(80% 60% at 100% 100%, rgba(11,11,13,0.03) 0%, rgba(11,11,13,0) 60%)",
            }}
          />

          <div className="mx-auto w-full max-w-5xl px-4 py-16 text-center sm:px-6 md:py-24 lg:py-28">
            <span className="seal-chip">
              <Gift className="h-3.5 w-3.5" aria-hidden="true" />
              {isAr ? "برنامج الأفلييت (الشركاء)" : "Affiliate Program"}
            </span>

            <h1 className="mt-6 text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl md:text-5xl lg:text-6xl">
              {c.hero.headline}
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-sm font-normal leading-relaxed text-[var(--muted-foreground)] sm:text-base md:text-lg">
              {c.hero.supporting}
            </p>

            <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              {/* ORGANIC-GROWTH-P0-E (2026-11-19, roadmap 10 field 4:
                  «تحويل أزرار القسمين الأول والأخير إلى روابط»): the hero
                  PRIMARY CTA is now a real crawlable <Link> — the exact
                  CTA-CRAWLABILITY secondary pattern, extended to the
                  mixed button. href carries the exact state-dependent
                  destination primaryCta() navigated to (member dashboard
                  when logged in, /auth?mode=signup for the guest SSR
                  default — the crawler-facing href). The clipboard
                  behavior for a member holding a code is preserved
                  byte-faithfully: onClick intercepts ONLY that case
                  (preventDefault + the same copy-and-toast); every other
                  state falls through to the Link's own soft navigation,
                  identical to the retired navigate() calls. */}
              <Link
                href={profile ? "/referral" : "/auth?mode=signup"}
                onClick={(e) => {
                  if (profile && affiliateUrl) {
                    e.preventDefault();
                    void primaryCta();
                  }
                }}
                className="btn-chrome inline-flex min-h-[52px] w-full items-center justify-center gap-2 px-8 text-base font-semibold sm:w-auto"
              >
                {c.hero.ctaPrimary}
                <ArrowRight className={`h-5 w-5 ${isAr ? "rotate-180" : ""}`} aria-hidden="true" />
              </Link>
              {/* CTA-CRAWLABILITY (2026-11-19): the hero secondary CTA is
                  pure navigation (dashboard for members / signup for guests)
                  → a real <Link> with the exact state-dependent href the
                  navigate() call produced; SSR renders the guest default
                  (/auth?mode=signup) — the crawler-facing href. */}
              <Link
                href={profile ? "/referral" : "/auth?mode=signup"}
                className="btn-outline inline-flex min-h-[52px] w-full items-center justify-center gap-2 px-8 text-base font-semibold sm:w-auto"
              >
                {c.hero.ctaSecondary}
              </Link>
            </div>

            {/* Hero stat strip */}
            <div className="mt-16 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {c.heroStats.map((s, i) => (
                <div
                  key={i}
                  className="marble-card p-5 text-center"
                >
                  <p className="text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
                    {s.value}
                  </p>
                  <p className="mt-1 text-xs font-medium text-[var(--muted-foreground)]">
                    {s.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── WHY BECOME AN AFFILIATE ─── */}
        <section className="border-b border-[var(--edge)] bg-[var(--tint)]">
          <div className="mx-auto w-full max-w-5xl px-4 py-20 sm:px-6 md:py-28">
            <div className="text-center">
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">
                {c.why.title}
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-base font-normal text-[var(--muted-foreground)] sm:text-lg">
                {c.why.subtitle}
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2">
              {c.why.cards.map((card, i) => {
                const Icon = [Link2, Share2, Users, Wallet][i] || Link2;
                return (
                  <div
                    key={i}
                    className="marble-card p-8"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--edge)] bg-[var(--tint)]">
                      <Icon className="h-6 w-6 text-[var(--muted-2)]" aria-hidden="true" />
                    </div>
                    <h3 className="mt-6 text-xl font-semibold tracking-tight">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm font-normal leading-relaxed text-[var(--muted-foreground)]">
                      {card.body}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* No claims section */}
            <div className="marble-card mt-12 p-8 text-center md:p-12">
              <p className="text-lg font-medium tracking-tight md:text-xl">
                {c.why.pitch}
              </p>
              <p className="mt-4 text-sm font-normal text-[var(--muted-foreground)]">
                {c.why.disclosure}
              </p>
            </div>
          </div>
        </section>

        {/* ─── WHO IT'S FOR ─── */}
        <section className="border-b border-[var(--edge)]">
          <div className="mx-auto w-full max-w-5xl px-4 py-20 sm:px-6 md:py-28">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">
              {c.who.title}
            </h2>
            <div className="mt-8 flex flex-wrap gap-3">
              {c.who.audiences.map((aud, i) => (
                <span
                  key={i}
                  className="seal-chip inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium"
                >
                  <Check className="h-4 w-4 text-[var(--muted-2)]" aria-hidden="true" />
                  {aud}
                </span>
              ))}
            </div>
            <p className="mt-8 max-w-2xl text-sm font-normal text-[var(--muted-foreground)]">
              {c.who.note}
            </p>
          </div>
        </section>

        {/* ─── PARTNER SEGMENTS (P1-G — قسم الشرائح) ─── */}
        {/* ORGANIC-GROWTH-P1-G (2026-11-20, roadmap 10 §P1-G · plan 05-§6):
            the segment-recruitment layer the plan documents as missing —
            the four highest-value partner segments, each with its honest
            why-it-fits story. The coaches card carries the «سوقان/two
            markets» story (05-§5: B2C eligible subscriptions + B2B
            referred-coach client activations, both at 20%), and the
            section implements the 07-§2 matrix row «صفحة الأفلييت —
            الأقسام → /memberships + /coaching + /for-coaches» as ONE
            contextual crawlable link per card (locale-aware hrefs from
            the kit module — SEO-GEO-4). The activation fees inside the
            coaches pitch gain their EGP twins (they are PRICES the
            coach pays — the EGP-DISPLAY law); the commission figures
            stay pure USD (earnings, the page's standing law). */}
        <section className="border-b border-[var(--edge)] bg-[var(--tint)]">
          <div className="mx-auto w-full max-w-5xl px-4 py-20 sm:px-6 md:py-28">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">
              {kit.segmentsTitle}
            </h2>
            <p className="mt-4 max-w-2xl text-base font-normal text-[var(--muted-foreground)] sm:text-lg">
              {kit.segmentsSubtitle}
            </p>

            <div className="mt-12 grid gap-6 md:grid-cols-2">
              {kit.segments.map((seg) => (
                <article key={seg.id} className="marble-card flex flex-col p-8">
                  <h3 className="text-xl font-semibold tracking-tight">
                    {seg.title}
                  </h3>
                  <p className="mt-3 text-sm font-normal leading-relaxed text-[var(--muted-foreground)]">
                    {seg.id === "coaches" ? (
                      // EGP twins on the activation-fee figures only
                      // (COACH_ACTIVATION_TWIN_AMOUNTS — derived from
                      // coach-limits.ts, never hand-typed here).
                      <EgpPriceText
                        text={seg.pitch}
                        isAr={isAr}
                        onlyAmounts={[...COACH_ACTIVATION_TWIN_AMOUNTS]}
                      />
                    ) : (
                      seg.pitch
                    )}
                  </p>
                  <p className="mt-4 text-sm font-medium leading-relaxed text-[var(--text)]">
                    {seg.share}
                  </p>
                  {seg.link && (
                    <div className="mt-6 pt-2">
                      <Link
                        href={affiliateKitLinkHref(seg.link.kind, isAr)}
                        className="inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4 hover:text-[var(--text)]"
                      >
                        {seg.link.label}
                        <ArrowRight
                          className={`h-4 w-4 ${isAr ? "rotate-180" : ""}`}
                          aria-hidden="true"
                        />
                      </Link>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ─── COMMISSION SECTION ─── */}
        <section className="border-b border-[var(--edge)] bg-[var(--tint)]">
          <div className="mx-auto w-full max-w-5xl px-4 py-20 sm:px-6 md:py-28">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">
              {c.commission.title}
            </h2>
            <p className="mt-4 max-w-2xl text-base font-normal text-[var(--muted-foreground)] sm:text-lg">
              {c.commission.subtitle}
            </p>

            <div className="mt-12 grid gap-6 md:grid-cols-2">
              {/* Subscriptions card */}
              <div className="marble-card p-8 md:p-10">
                <span className="seal-chip inline-flex items-center gap-2 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
                  {c.commission.subs.badge}
                </span>
                <h3 className="mt-6 text-2xl font-semibold tracking-tight">
                  {c.commission.subs.title}
                </h3>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-[var(--text)]">
                  {(COMMISSION_RATE * 100).toFixed(0)}%
                  <span className="ms-2 text-sm font-normal text-[var(--muted-foreground)]">
                    {c.commission.subs.rateSuffix}
                  </span>
                </p>

                {/* Phase 75 (owner): concrete commission examples */}
                <p className="mt-6 text-sm font-medium text-[var(--text)]">
                  {c.commission.subs.examplesTitle}
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {c.commission.subs.examples.map((ex, i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-[var(--edge)] bg-[var(--tint)] p-4 text-center"
                    >
                      <p className="text-xs font-medium text-[var(--text)]">
                        {ex.label}
                      </p>
                      <p className="mt-0.5 text-[11px] font-normal text-[var(--muted-foreground)]">
                        {/* EGP-DISPLAY (owner order 2026-11-13): the PLAN
                            price line gains its daily EGP twin
                            (product-mapped to the local_prices rows); the
                            commission figure below stays USD — it is an
                            earning, not a price. */}
                        <EgpPriceText text={ex.price} isAr={isAr} />
                      </p>
                      <p className="chrome-text mt-1 text-xl font-semibold tracking-tight">
                        {ex.earn}
                      </p>
                      <p className="mt-0.5 text-[11px] font-normal text-[var(--muted-foreground)]">
                        {isAr ? "عمولتك" : "your commission"}
                      </p>
                    </div>
                  ))}
                </div>

                <p className="mt-6 text-sm font-normal leading-relaxed text-[var(--muted-foreground)]">
                  {c.commission.subs.body}
                </p>
                <p className="mt-4 rounded-2xl border border-[var(--edge)] bg-[var(--tint)] p-4 text-xs font-normal leading-relaxed text-[var(--muted-foreground)]">
                  {c.commission.subs.renewalNote}
                </p>
              </div>

              {/* Products & services card */}
              <div className="marble-card p-8 md:p-10">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#34c759]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#1d8a3d]">
                  {c.commission.prods.badge}
                </span>
                <h3 className="mt-6 text-2xl font-semibold tracking-tight">
                  {c.commission.prods.title}
                </h3>
                <p className="mt-3 text-3xl font-semibold tracking-tight text-[var(--text)]">
                  {AFFILIATE_PROGRAM_FACTS.cookieDurationDays}
                  <span className="ms-2 text-sm font-normal text-[var(--muted-foreground)]">
                    {c.commission.prods.cookieSuffix}
                  </span>
                </p>
                <p className="mt-6 text-sm font-normal leading-relaxed text-[var(--muted-foreground)]">
                  {c.commission.prods.body}
                </p>
                <p className="mt-4 rounded-2xl border border-[var(--edge)] bg-[var(--tint)] p-4 text-xs font-normal leading-relaxed text-[var(--muted-foreground)]">
                  {c.commission.prods.futureNote}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ─── HOW IT WORKS ─── */}
        <section className="border-b border-[var(--edge)]">
          <div className="mx-auto w-full max-w-5xl px-4 py-20 sm:px-6 md:py-28">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">
              {c.how.title}
            </h2>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {c.how.steps.map((step, i) => (
                <div
                  key={i}
                  className="marble-card relative p-8"
                >
                  <span className="chrome-text text-5xl font-semibold tracking-tight">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-6 text-lg font-semibold tracking-tight">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm font-normal leading-relaxed text-[var(--muted-foreground)]">
                    {/* EGP-DISPLAY (2026-11-13): inside the how-it-works
                        prose, ONLY the plan price figures (14.99 / 29.99 /
                        39.99) gain twins — the commission figures (3.00 /
                        6.00 / 8.00) and the $10 payout threshold are
                        earnings/threshold amounts, not prices, and stay
                        pure USD. */}
                    {/(\$[\d,]|[\d,]\$)/.test(step.body) ? (
                      <EgpPriceText
                        text={step.body}
                        isAr={isAr}
                        onlyAmounts={[14.99, 29.99, 39.99]}
                      />
                    ) : (
                      step.body
                    )}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── YOUR PROMO TOOLKIT (authenticated) / CTA (guests) ─── */}
        {/* Phase 75 (owner): the promo toolkit moved from the /referral
            earnings dashboard to the public program page — marketing tools
            belong on the marketing page. Authenticated affiliates get their
            real toolkit; guests get a sign-up CTA. */}
        <section className="border-b border-[var(--edge)] bg-[var(--tint)]">
          <div className="mx-auto w-full max-w-5xl px-4 py-20 sm:px-6 md:py-28">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">
              {isAr ? "أدواتك الترويجية" : "YOUR PROMO TOOLKIT"}
            </h2>
            <p className="mt-4 max-w-2xl text-base font-normal text-[var(--muted-foreground)] sm:text-lg">
              {isAr
                ? "قوالب جاهزة للنشر وبانرات للموقع مع كود HTML يمكنك نسخه، وكلها تحمل رابط الأفلييت الشخصي الخاص بك."
                : "Ready-to-publish templates and website banners with HTML embed codes ready to copy. Every one carries your personal affiliate link."}
            </p>
            {profile ? (
              <div className="mt-10">
                <AffiliateToolkit />
              </div>
            ) : (
              <div className="marble-card mt-10 p-10 text-center">
                <p className="text-lg font-semibold tracking-tight">
                  {isAr
                    ? "سجّل حسابك لتفتح أدواتك الترويجية"
                    : "Create an account to access your promo toolkit"}
                </p>
                <p className="mx-auto mt-2 max-w-md text-sm font-normal text-[var(--muted-foreground)]">
                  {isAr
                    ? "القوالب والبانرات والرابط الشخصي كلها جاهزة لك خلال دقائق من التسجيل."
                    : "Templates, banners and your personal link are all ready minutes after you sign up."}
                </p>
                <Link
                  href="/auth?mode=signup"
                  className="btn-chrome mt-6 inline-flex items-center gap-2 px-8 py-3 text-sm font-medium"
                >
                  {isAr ? "ابدأ الآن مجانًا" : "START NOW FOR FREE"}
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* ─── RECRUITMENT KIT — outreach message templates (P1-G) ─── */}
        {/* ORGANIC-GROWTH-P1-G (2026-11-20, roadmap 10 §P1-G · plan
            05-§6): «قوالب رسائل تواصل (PR خفيف بلا وعود أرقام غير قابلة
            للتحقق)» — the ready outreach messages for recruiting coaches
            and content creators, PUBLISHED on the page (acceptance:
            «كيت منشور بالصفحة»). They serve both senders: the team
            (paste the site link) and a partner inviting a fellow coach
            (paste the personal link — the referred coach's client
            activations earn the inviter 20%, attribution is permanent).
            The bodies are verbatim-copyable artifacts: sender
            placeholders + the honest published numbers only, with the
            disclosure line INSIDE each template (not an add-on). The
            GA4 event follows the standing affiliate copy family
            (affiliate_template_copied / affiliate_banner_html_copied). */}
        <section className="border-b border-[var(--edge)]">
          <div className="mx-auto w-full max-w-5xl px-4 py-20 sm:px-6 md:py-28">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">
              {kit.kitTitle}
            </h2>
            <p className="mt-4 max-w-3xl text-base font-normal text-[var(--muted-foreground)] sm:text-lg">
              {kit.kitSubtitle}
            </p>

            <div className="mt-10 grid gap-6 lg:grid-cols-2">
              {kit.outreach.map((tpl) => (
                <article
                  key={tpl.id}
                  className={`marble-card flex flex-col p-6 md:p-8 ${
                    tpl.id === "email" ? "lg:col-span-2" : ""
                  }`}
                >
                  <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h3 className="text-lg font-semibold tracking-tight">
                      {tpl.title}
                    </h3>
                    <p className="text-xs font-normal text-[var(--muted-foreground)]">
                      {tpl.platform}
                    </p>
                  </header>

                  {/* The copyable message body — wraps long lines (no
                      horizontal scroll), keyboard-accessible, dir-aware
                      so the Arabic templates read RTL naturally. */}
                  <pre
                    dir={dir}
                    tabIndex={0}
                    aria-label={kit.bodyAriaLabel}
                    className="mt-4 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-[var(--edge)] bg-[var(--tint)] p-4 text-sm font-normal leading-relaxed text-[var(--text)]"
                  >
                    {tpl.body}
                  </pre>

                  <footer className="mt-4 flex items-center justify-end">
                    <CopyButton
                      value={tpl.body}
                      label={kit.copyLabel}
                      successLabel={kit.copiedLabel}
                      errorLabel={kit.copyErrorLabel}
                      variant="secondary"
                      analyticsEvent="affiliate_outreach_copied"
                      analyticsPayload={{
                        channel: tpl.id,
                        lang: isAr ? "ar" : "en",
                      }}
                      ariaLabel={`${kit.copyLabel}: ${tpl.title}`}
                    />
                  </footer>
                </article>
              ))}
            </div>

            {/* The honesty reminder — the roadmap's «نصوص قانونية بلا
                وعود» field, visible right under the templates. */}
            <p className="mt-8 rounded-2xl border border-[var(--edge)] bg-[var(--tint)] p-4 text-xs font-normal leading-relaxed text-[var(--muted-foreground)]">
              {kit.kitNote}
            </p>
          </div>
        </section>

        {/* ─── WHAT YOU GET ─── */}
        <section className="border-b border-[var(--edge)] bg-[var(--tint)]">
          <div className="mx-auto w-full max-w-5xl px-4 py-20 sm:px-6 md:py-28">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">
              {c.perks.title}
            </h2>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {c.perks.items.map((p, i) => (
                <div
                  key={i}
                  className="marble-card flex items-start gap-3 p-5"
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--text)]">
                    <Check className="h-3.5 w-3.5 text-[var(--bg)]" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-medium leading-snug text-[var(--text)]">
                    {p}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── SHARE SECTION (authenticated users only) ─── */}
        {profile && affiliateUrl && (
          <section className="border-t border-[var(--edge)] bg-black text-white">
            <div className="mx-auto w-full max-w-3xl px-4 py-16 text-center text-white sm:px-6 md:py-20">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl md:text-4xl">
                {isAr ? "شارك رابطك الآن" : "Share Your Link Now"}
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm font-normal text-white/70 sm:text-base">
                {isAr
                  ? "انسخ رابطك أو شاركه مباشرة على منصاتك المفضلة."
                  : "Copy your link or share it directly to your favourite platforms."}
              </p>

              {/* Link display + Copy */}
              <div className="mx-auto mt-8 flex max-w-xl flex-col gap-3 sm:flex-row">
                <input
                  value={affiliateUrl}
                  readOnly
                  dir="ltr"
                  aria-label={isAr ? "رابط الأفلييت" : "Affiliate link"}
                  className="min-w-0 flex-1 rounded-full border border-white/20 bg-white/10 px-5 py-3 font-mono text-sm text-white outline-none"
                />
                <CopyButton
                  value={affiliateUrl}
                  label={isAr ? "نسخ الرابط" : "Copy Link"}
                  successLabel={isAr ? "تم النسخ ✓" : "Copied ✓"}
                  errorLabel={isAr ? "تعذر النسخ" : "Unable to copy"}
                  variant="primary"
                  analyticsEvent="affiliate_link_copied"
                  analyticsPayload={{ source: "affiliate_page_share_section" }}
                  ariaLabel={isAr ? "نسخ رابط الأفلييت" : "Copy affiliate link"}
                  className="shrink-0"
                />
              </div>

              {/* Share buttons */}
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  onClick={shareWhatsApp}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
                >
                  WhatsApp
                </button>
                <button
                  onClick={shareFacebook}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#1877F2] px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
                >
                  Facebook
                </button>
                <button
                  onClick={shareX}
                  className="btn-chrome inline-flex min-h-[44px] items-center gap-2 px-5 py-2.5 text-sm font-medium"
                >
                  X (Twitter)
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ─── FAQ (SEO-GROWTH-P2 — visible plain text, AEO) ─── */}
        <section className="border-b border-[var(--edge)]">
          <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 md:py-24">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {c.faq.title}
            </h2>
            {/* memberships-faq precedent: every answer fully visible —
                no accordion state, nothing hidden from readers or
                answer engines. */}
            <div className="mt-8 space-y-5">
              {c.faq.items.map((f, i) => (
                <div key={i}>
                  <h3 className="text-sm font-semibold leading-snug text-[var(--text)]">
                    {f.q}
                  </h3>
                  <p className="mt-1.5 text-sm font-normal leading-relaxed text-[var(--muted-foreground)]">
                    {f.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── FINAL CTA ─── */}
        <section>
          <div className="mx-auto w-full max-w-5xl px-4 py-20 text-center sm:px-6 md:py-32">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">
              {c.finalCta.title}
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base font-normal text-[var(--muted-foreground)] sm:text-lg">
              {c.finalCta.body}
            </p>
            <div className="mt-10">
              {/* ORGANIC-GROWTH-P0-E (2026-11-19, roadmap 10 field 4:
                  «تحويل أزرار القسمين الأول والأخير إلى روابط»): the FINAL
                  CTA is the same conversion as the hero primary above —
                  crawlable <Link> with the same state-dependent href and
                  the same clipboard interception (same primaryCta()). */}
              <Link
                href={profile ? "/referral" : "/auth?mode=signup"}
                onClick={(e) => {
                  if (profile && affiliateUrl) {
                    e.preventDefault();
                    void primaryCta();
                  }
                }}
                className="btn-chrome inline-flex min-h-[52px] w-full items-center justify-center gap-2 px-8 text-base font-semibold sm:w-auto"
              >
                {c.hero.ctaPrimary}
                <ArrowRight className={`h-5 w-5 ${isAr ? "rotate-180" : ""}`} aria-hidden="true" />
              </Link>
            </div>

            <p className="mt-10 text-xs font-normal text-[var(--muted-foreground)]">
              {c.finalCta.disclosure}
            </p>
          </div>
        </section>
      </main>

      {/* ─── Footer ─── */}
      {/* Access-point fix (2026-09-14): slim copyright line replaced by the
          SHARED marble footer — this public page now carries the same
          persistent link grid as the homepage (SiteFooter component). */}
      <SiteFooter />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Localised copy
// ─────────────────────────────────────────────────────────────────────────

type Copy = {
  hero: {
    headline: string;
    supporting: string;
    ctaPrimary: string;
    ctaSecondary: string;
  };
  heroStats: { value: string; label: string }[];
  why: {
    title: string;
    subtitle: string;
    cards: { title: string; body: string }[];
    pitch: string;
    disclosure: string;
  };
  who: { title: string; audiences: string[]; note: string };
  commission: {
    title: string;
    subtitle: string;
    subs: {
      badge: string;
      title: string;
      rateSuffix: string;
      body: string;
      renewalNote: string;
      /** Owner: concrete commission examples on real Alkemos plans (Premium/Pro/Coaching) */
      examplesTitle: string;
      examples: { label: string; price: string; earn: string }[];
    };
    prods: {
      badge: string;
      title: string;
      cookieSuffix: string;
      body: string;
      futureNote: string;
    };
  };
  how: { title: string; steps: { title: string; body: string }[] };
  perks: { title: string; items: string[] };
  // SEO-GROWTH-P2 (2026-11-05, owner order «الأسئلة الشائعة ذات الصلة +
  // الإفصاح الواضح»): every other key conversion surface (tools,
  // memberships, coaching, programs) ships visible FAQs — the affiliate
  // program page was the one without. Plain visible text (AEO); the
  // numbers all come from AFFILIATE_PROGRAM_FACTS / the engine's
  // documented 7-day refund hold — no new claims.
  faq: { title: string; items: { q: string; a: string }[] };
  finalCta: { title: string; body: string; disclosure: string };
};

function getCopy(isAr: boolean): Copy {
  if (isAr) {
    // §12.50-أ-8 (Phase 193): the AR copy of this public marketing surface
    // was rewritten in full Egyptian dialect — now Pan-Arab MSA per the
    // marketing-surface law (Phase 178), guarded by marketing-msa-surface.
    return {
      hero: {
        headline: "حوّل تأثيرك إلى دخل.",
        supporting:
          "شارك Alkemos مع الأشخاص الذين يثقون بتوصياتك، وساعدهم على التدرّب بذكاء وأكلٍ أفضل وتقدّم حقيقي، واكسب عمولة على كل عملية شراء مؤهلة تتم عبر رابط الأفلييت الخاص بك.",
        ctaPrimary: "احصل على رابط الأفلييت الخاص بك",
        ctaSecondary: "ابدأ المشاركة",
      },
      heroStats: [
        { value: "20%", label: "عمولة على الاشتراكات المؤهلة" },
        { value: "30 يومًا", label: "آلية تتبع للمنتجات لمرة واحدة" },
        { value: "$10", label: "الحد الأدنى للصرف" },
        { value: "آنيّ", label: "تتبع الأرباح بشفافية" },
      ],
      why: {
        title: "لماذا تصبح مسوّقًا بالعمولة لـ Alkemos؟",
        subtitle:
          "ركّز على ما تجيده فقط: التوصية بمنصة تثق بها. ونتولّى الباقي.",
        cards: [
          {
            title: "لا بناءً للمنتج",
            body: "نحن بنينا المنصة وكل تحديثاتها. لا يتوجب عليك أي عمل تطويري.",
          },
          {
            title: "لا مخزونًا",
            body: "كل المنتجات رقمية، فلا تتعامل مع شحن أو تخزين أو مرتجعات مادية.",
          },
          {
            title: "لا معالجةً للمدفوعات",
            body: "يتولّى الموقع كل المدفوعات والاشتراكات. مهمتك أن تشارك الرابط فقط.",
          },
          {
            title: "لا دعمًا للعملاء",
            body: "فريق Alkemos هو من يجيب عن كل أسئلة العملاء وطلباتهم.",
          },
        ],
        pitch:
          "أنت تشارك Alkemos، و Alkemos يتولّى تجربة المنتج والعميل. وأنت تربح العمولات المؤهلة.",
        disclosure:
          "لا وعود بأرقام دخل محددة. الأرباح تعتمد على حجم جمهورك وجودته ونوع التحويلات.",
      },
      who: {
        title: "لمن يناسب هذا البرنامج؟",
        audiences: [
          "مدربو اللياقة",
          "المدربون الشخصيون",
          "أخصائيو التغذية",
          "صنّاع المحتوى الرياضي",
          "المدوّنون",
          "أصحاب المواقع",
          "المجتمعات الرياضية",
          "صنّاع محتوى التواصل الاجتماعي",
          "عشاق اللياقة ذوو جمهور نشط",
        ],
        note:
          "نشجّع التوصية لجمهور حقيقي مهتم باللياقة والتغذية. وأي ممارسات سبام أو إرسال جماعي غير مرغوب فيه يعرّض الحساب للإيقاف.",
      },
      commission: {
        title: "العمولات",
        subtitle:
          "نظام واضح وموثوق، يدعم اشتراكات اليوم ومستعد لأي منتجات وخدمات مدفوعة مستقبلية.",
        subs: {
          badge: "اشتراكات",
          title: "عمولة على الاشتراكات",
          rateSuffix: "من عمليات شراء الاشتراك المؤهلة",
          body:
            "تكسب 20% من قيمة أي اشتراك مؤهل يُسجَّل عبر رابطك ويجري تأكيد دفعه، وتُسجَّل العمولة لحظة تأكيد الدفع لا قبل ذلك.",
          renewalNote:
            "حاليًا تُحتسب العمولة مرة واحدة لكل اشتراك مؤهل، عند تأكيد الدفع. وإذا أُدخلت التجديدات المتكررة مستقبلًا، فالإحالات المؤهلة محفوظة أصلًا على الخادم، ويمكن أن تُحتسب عمولات التجديدات المؤهلة تلقائيًا. التجديدات التلقائية غير متوفرة اليوم.",
          examplesTitle: "أمثلة حقيقية على عمولتك:",
          examples: [
            { label: "عضوية بريميوم", price: "14.99$ شهريًا", earn: "$3.00" },
            { label: "عضوية برو", price: "29.99$ شهريًا", earn: "$6.00" },
            { label: "اشتراك التدريب الأونلاين", price: "39.99$ شهريًا", earn: "$8.00" },
          ],
        },
        prods: {
          badge: "منتجات وخدمات",
          title: "منتجات وخدمات لمرة واحدة",
          cookieSuffix: "آلية تتبع للكوكيز",
          body:
            "أي منتج أو خدمة مدفوعة مؤهلة مستقبلًا يمكن أن تنضم إلى برنامج الأفلييت (الشركاء)، وتعتمد عمليات الشراء لمرة واحدة على آلية تتبع الكوكيز القائمة حاليًا ومدتها 30 يومًا.",
          futureNote:
            "نرحّب بإضافة أي منتجات مؤهلة مستقبلًا. لا توجد قاعدة دائمة بأن منتجات اليوم هي حدود البرنامج.",
        },
      },
      how: {
        title: "كيف يعمل البرنامج؟",
        steps: [
          {
            title: "احصل على رابطك",
            body: "أنشئ حسابك في Alkemos وستجد رابط الأفلييت الشخصي جاهزًا في لوحتك. انسخه أو حمّل رمز QR.",
          },
          {
            title: "شارك رابطك",
            body:
              "انشره على وسائل التواصل الاجتماعي، أو في محتواك، أو داخل المجموعات، أو في الرسائل، أو على موقعك، حسب ما يناسبك.",
          },
          {
            title: "يفتح الزائر رابطك",
            body:
              "يُتتبَّع كل زائر يفتح رابطك تلقائيًا لمدة 30 يومًا؛ فإذا غادر الموقع وعاد لاحقًا بقي محسوبًا لك.",
          },
          {
            title: "يسجّل الزائر حسابًا",
            body:
              "عندما يسجّل الزائر حسابًا دون أي دفع، يُربط حسابه بإحالتك، والربط دائم (آخر رابط يتبعه قبل التسجيل هو الذي يُحتسب).",
          },
          {
            title: "يدفع الزائر اشتراكًا مؤهلًا",
            body:
              "عندما يشترك في أي اشتراك مؤهل ويجري تأكيد الدفع، تُسجَّل العمولة في تلك اللحظة لا قبلها.",
          },
          {
            title: "تكسب 20% من كل عملية مؤهلة",
            body:
              "تكسب 3.00$ من عضوية بريميوم (14.99$)، و6.00$ من عضوية برو (29.99$)، و8.00$ من اشتراك التدريب الأونلاين (39.99$). وتظهر كل عمولة في لوحة أرباحك لحظة بلحظة.",
          },
          {
            title: "اطلب صرف أرباحك",
            body:
              "بمجرد أن يصل رصيدك إلى 10$، اطلب الصرف من لوحتك (محفظة كاش، أو خصم اشتراك، أو تحويل بنكي)، ويراجع المشرف الطلب ويصرفه.",
          },
        ],
      },
      perks: {
        title: "ماذا ستحصل عليه",
        items: [
          "رابط أفلييت شخصي للتتبع",
          "لوحة أرباح شفافة وآنية",
          "محتوى ترويجي جاهز للنشر",
          "بانرات للموقع مع كود HTML جاهز للنسخ",
          "تتبع دقيق لكل عملية شراء مؤهلة",
          "آلية عكس العمولة عند الاسترجاع",
          "دعم فني للأسئلة التقنية",
          "وصول لحظي للأداء والتقدم",
        ],
      },
      // SEO-GROWTH-P2 (2026-11-05, owner order «الأسئلة الشائعة ذات الصلة +
      // الإفصاح الواضح»): every other key conversion surface (tools,
      // memberships, coaching, programs) ships visible FAQs — the affiliate
      // program page was the one without. Plain visible text (AEO); the
      // numbers all come from AFFILIATE_PROGRAM_FACTS / the engine's
      // documented 7-day refund hold — no new claims.
      // ORGANIC-GROWTH-P0-E (2026-11-19): the items moved VERBATIM to
      // src/lib/affiliate-faq.ts (+ the commission-rate question) — this
      // copy block now renders from the single source both language
      // layouts also emit as FAQPage JSON-LD.
      faq: { title: "الأسئلة الشائعة عن البرنامج", items: AFFILIATE_FAQ.ar },
      finalCta: {
        title: "جاهز للبدء؟",
        body:
          "أنشئ حسابك في Alkemos، وتوجّه إلى قسم الأفلييت في لوحتك، وابدأ المشاركة خلال دقائق.",
        disclosure:
          "تخضع المشاركة في برنامج الأفلييت (الشركاء) لشروط الاستخدام، ونحتفظ بحق إيقاف أي حساب يخالف سياسات السبام أو الإساءة.",
      },
    };
  }

  return {
    hero: {
      headline: "Turn your influence into income.",
      supporting:
        "Share Alkemos with people who trust your recommendations. Help them train smarter, eat better and make real progress, and earn a commission on every eligible purchase made through your affiliate link.",
      ctaPrimary: "Get your affiliate link",
      ctaSecondary: "Start sharing",
    },
    heroStats: [
      { value: "20%", label: "Commission on eligible subscriptions" },
      { value: "30 days", label: "Attribution for eligible one-time products" },
      { value: "$10", label: "Minimum payout" },
      { value: "Real-time", label: "Transparent earnings dashboard" },
    ],
    why: {
      title: "Why become an Alkemos affiliate?",
      subtitle:
        "You focus on what you do best: recommending a platform you trust. We handle the rest.",
      cards: [
        {
          title: "No product to build",
          body: "We've built the platform and every update. Nothing to develop on your end.",
        },
        {
          title: "No inventory",
          body: "Everything is digital, so you never ship, store or handle a physical return.",
        },
        {
          title: "No payment processing",
          body: "The site handles all payments and subscriptions. You only share the link.",
        },
        {
          title: "No customer support",
          body: "The Alkemos team handles every customer question and request.",
        },
      ],
      pitch:
        "You share Alkemos. Alkemos handles the product and customer experience. You earn eligible commissions.",
      disclosure:
        "No guaranteed income. Earnings depend on the size and quality of your audience and the conversions you drive.",
    },
    who: {
      title: "Who is this for?",
      audiences: [
        "Fitness coaches",
        "Personal trainers",
        "Nutrition professionals",
        "Fitness content creators",
        "Bloggers",
        "Website owners",
        "Fitness communities",
        "Social media creators",
        "Fitness enthusiasts with engaged audiences",
      ],
      note:
        "We encourage recommending to a genuine audience interested in fitness and nutrition. Any spam practice or unsolicited mass-messaging puts the account at risk of suspension.",
    },
    commission: {
      title: "Commissions",
      subtitle:
        "A clear, reliable system that supports today's subscriptions and is ready for any future paid products and services.",
      subs: {
        badge: "Subscriptions",
        title: "Subscription Commission",
        rateSuffix: "on eligible subscription purchases",
        body:
          "You earn 20% of any eligible subscription registered through your link and verified. The commission is recorded the moment payment is confirmed, not before.",
        renewalNote:
          // CONTENT-AUDIT 5.2 (2026-09-28, audit §5.2): the old sentence
          // ("When real recurring subscription renewals exist…") read as
          // near-unintelligible legalese and implied a renewal system that
          // does not exist. Plain-English rewrite: what happens today, and
          // what would happen IF renewals ever ship.
          "Today every eligible subscription pays its commission once, when payment is confirmed. If recurring renewals are ever introduced, eligible referrals are already tracked server-side, so renewals could earn additional commissions automatically. Automatic renewals do not exist today.",
        examplesTitle: "What your commission looks like:",
        examples: [
          { label: "Premium membership", price: "$14.99/mo", earn: "$3.00" },
          { label: "Pro membership", price: "$29.99/mo", earn: "$6.00" },
          { label: "Coaching", price: "$39.99/mo", earn: "$8.00" },
        ],
      },
      prods: {
        badge: "Products & services",
        title: "One-time Products & Services",
        cookieSuffix: "cookie attribution",
        body:
          "Any future eligible paid product or service can participate in the Affiliate Program. One-time purchases use the existing 30-day cookie attribution system.",
        futureNote:
          "We may extend to any eligible future products. Today's products are not the permanent scope of the program.",
      },
    },
    how: {
      title: "How it works",
      steps: [
        {
          title: "Get your link",
          body:
            "Sign up on Alkemos and your personal Affiliate link is ready in your dashboard. Copy it or download its QR code.",
        },
        {
          title: "Share your link",
          body:
            "Post it on social media, inside your content, in communities, messages, or on your website, whatever suits you.",
        },
        {
          title: "A visitor opens your link",
          body:
            "Anyone opening your link is tracked automatically for 30 days; even if they leave and come back later, the credit stays yours.",
        },
        {
          title: "The visitor signs up",
          body:
            "When they create a free account, their signup is recorded under your referral, and that link is permanent (the last link they followed before signing up is the one that counts).",
        },
        {
          title: "The visitor pays an eligible subscription",
          body:
            "When they subscribe to an eligible plan and payment is verified, the commission is recorded at that exact moment, not before.",
        },
        {
          title: "You earn 20% on every eligible payment",
          body:
            "That's $3.00 from a $14.99 Premium membership, $6.00 from a $29.99 Pro membership, and $8.00 from a $39.99 Coaching subscription. Every commission appears in your dashboard in real time.",
        },
        {
          title: "Request your payout",
          body:
            "Once your balance reaches $10, request a payout from your dashboard (cash wallet, subscription discount, or bank transfer), and the admin reviews and pays it.",
        },
      ],
    },
    perks: {
      title: "WHAT YOU GET",
      items: [
        "Personal Affiliate tracking link",
        "Transparent, real-time earnings dashboard",
        "Ready-to-publish promotional content",
        "Website banners with copy-ready HTML embed code",
        "Accurate tracking for every eligible purchase",
        "Commission reversal on refunds",
        "Technical support for any questions",
        "Instant access to your performance and progress",
      ],
    },
    faq: { title: "Affiliate Program FAQ", items: AFFILIATE_FAQ.en },
    finalCta: {
      title: "Ready to start?",
      body:
        "Sign up for an Alkemos account, visit the Affiliate section in your dashboard, and start sharing in minutes.",
      disclosure:
        "Participation in the Affiliate Program is subject to our Terms of Use. We reserve the right to suspend any account that violates our spam or abuse policies.",
    },
  };
}

// Re-export so the import in AffiliateToolkit can use the same source.
export { buildAffiliateUrl };
