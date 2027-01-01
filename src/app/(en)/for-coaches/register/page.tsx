"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

/**
 * COACH REGISTRATION FORM — the «تسجيل مباشر» endpoint of the
 * /for-coaches funnel (owner-approved instant registration).
 *
 * Flow: POST /api/coach/register (server creates the account with
 * role='coach', email confirmed) → auto sign-in with the password the
 * coach just chose → redirect to /coach. No email round trip.
 *
 * Honeypot field `website` (hidden from humans) — filled → API fakes
 * success without creating anything.
 */

const ERR_EN: Record<string, string> = {
  invalid_name: "Please enter your full name",
  invalid_email: "Please enter a valid email address",
  weak_password: "Password must be at least 8 characters",
  already_registered:
    "This email is already registered — log in instead or use another email",
  rate_limited: "Too many attempts — wait a few minutes and try again",
  signup_failed: "Something went wrong creating your account — try again",
};

export default function CoachRegisterPage() {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const router = useRouter();
  const { signIn } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/coach/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
          phone,
          website: "", // honeypot — humans leave it empty
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        message?: string;
      };

      if (!res.ok || !data.ok) {
        const code = data.error ?? "signup_failed";
        setError(isAr ? data.message || code : ERR_EN[code] || data.message || code);
        setLoading(false);
        return;
      }

      // Instant activation → sign in with the just-chosen password.
      const { error: signInErr } = await signIn(email, password);
      if (signInErr) {
        // Rare (server confirmed the account) — send him to login.
        setDone(true);
        setLoading(false);
        router.push("/auth");
        return;
      }
      setDone(true);
      setLoading(false);
      // Phase 51 (owner: «اى مدرب يسجل مفروض ينتقل لاعداد صفحتة العامة») —
      // onboarding lands on the public-page editor, not the clients list.
      router.push("/coach/landing");
    } catch {
      setError(
        isAr
          ? "حدثت مشكلة في الاتصال — تحقق من اتصالك بالإنترنت وحاول مرة أخرى"
          : "Connection problem — check your internet and try again",
      );
      setLoading(false);
    }
  };

  const inputCls =
    "mt-1.5 w-full rounded-2xl border border-[#d2d2d7] bg-white px-4 py-3 text-sm text-[#1d1d1f] outline-none transition-colors placeholder:text-[#a1a1a6] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20";

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f]">
      <SiteHeader variant="landing" />

      <main className="mx-auto max-w-md px-4 py-12 md:py-16">
        <div className="text-center">
          <span className="inline-block rounded-full bg-[#0071e3]/10 px-4 py-1.5 text-xs font-bold text-[#0071e3]">
            {isAr ? "تسجيل المدربين: تفعيل فوري" : "Coach registration: instant activation"}
          </span>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight md:text-3xl">
            {isAr ? "أنشئ حسابك كمدرب" : "Create your coach account"}
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-[#6e6e73]">
            {isAr
              ? "دقيقة واحدة وحسابك جاهز: أضف عملاءك، وحدّد أسعارك بنفسك، وتلقَّ مستحقاتك منهم مباشرة."
              : "One minute and you're in: add your clients, set your own prices, and get paid directly."}
          </p>
        </div>

        {/* THIN-PAGE ENRICHMENT (SEO/GEO Phase 3, owner order 2026-12-28 —
            audit P1-6: /for-coaches/register measured 317 words): the
            honest three-step onboarding strip + the free-tier facts a
            coach decides on — real information, not padding. */}
        <section className="mt-8 rounded-3xl bg-white p-6 ring-1 ring-[#e5e5ea]">
          <h2 className="text-sm font-bold text-[#1d1d1f]">
            {isAr ? "ماذا يحدث بعد التسجيل؟" : "What happens after you register?"}
          </h2>
          <ol className="mt-3 space-y-3 text-sm leading-relaxed text-[#6e6e73]">
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0071e3]/10 text-xs font-bold text-[#0071e3]">1</span>
              <span>
                {isAr
                  ? "ينشأ حسابك فورًا بلا انتظار بريد — وتنزل مباشرة على محرر صفحتك العامة: اسمك، تخصصك، وسيرتك أمام العملاء."
                  : "Your account is created instantly — no email round trip — and you land straight in your public-page editor: your name, specialty, and story in front of clients."}
              </span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0071e3]/10 text-xs font-bold text-[#0071e3]">2</span>
              <span>
                {isAr
                  ? "تدعو عملاءك بالبريد من لوحة المدرب — كل عميل يظهر لك وحده: خططه، تقدمه، وملاحظاته، بالعربية أو الإنجليزية كما يريده هو."
                  : "You invite your clients by email from the coach dashboard — each client shows to you alone: their plans, progress, and notes, in Arabic or English as they choose."}
              </span>
            </li>
            <li className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0071e3]/10 text-xs font-bold text-[#0071e3]">3</span>
              <span>
                {isAr
                  ? "تحصّل رسومك بنفسك: تعبّئ محفظتك مسبقًا ثم تفعّل اشتراك العميل وتحدد مدته — والمنصة تسجل تعبئة المحفظة وخصمها وتفعيل الاشتراك."
                  : "You collect your fees yourself: top up your wallet, then activate the client's subscription and set its length — the platform records the top-up, the debit and the activation."}
              </span>
            </li>
          </ol>
          <p className="mt-4 border-t border-[#e5e5ea] pt-3 text-xs leading-relaxed text-[#6e6e73]">
            {isAr
              ? "التسجيل مجاني ولا يلزمك بأي دفعة: تبقى مجانيًا حتى تفعّل أول اشتراك عميل. تفاصيل الرسوم والحدود في صفحة مميزات المدربين."
              : "Registration is free and commits you to nothing: you stay free until you activate a client's first subscription. Fees and limits live on the coach landing page."}
          </p>
        </section>

        {done ? (
          <div className="mt-8 rounded-3xl bg-white p-8 text-center ring-1 ring-[#e5e5ea]">
            <h2 className="text-lg font-bold">
              {isAr ? "تم إنشاء حسابك." : "Your account is ready."}
            </h2>
            <p className="mt-2 text-sm text-[#6e6e73]">
              {isAr
                ? "ننقلك الآن إلى لوحة المدرب..."
                : "Taking you to your coach dashboard..."}
            </p>
          </div>
        ) : (
          <form
            onSubmit={submit}
            className="mt-8 rounded-3xl bg-white p-7 ring-1 ring-[#e5e5ea] md:p-8"
          >
            <label className="block text-sm font-medium">
              {isAr ? "الاسم الكامل" : "Full name"}
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputCls}
                placeholder={isAr ? "مثال: أحمد محمد" : "e.g. Ahmed Mohamed"}
                autoComplete="name"
              />
            </label>

            <label className="mt-4 block text-sm font-medium">
              {isAr ? "البريد الإلكتروني" : "Email"}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputCls}
                placeholder="coach@example.com"
                autoComplete="email"
                dir="ltr"
              />
            </label>

            <label className="mt-4 block text-sm font-medium">
              {isAr ? "كلمة السر (8 حروف على الأقل)" : "Password (min 8 characters)"}
              <span className="relative mt-1.5 block">
                <input
                  type={showPass ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputCls}
                  autoComplete="new-password"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute inset-y-0 end-3 my-auto h-fit text-xs font-semibold text-[#0071e3]"
                >
                  {showPass ? (isAr ? "إخفاء" : "Hide") : isAr ? "إظهار" : "Show"}
                </button>
              </span>
            </label>

            <label className="mt-4 block text-sm font-medium">
              {isAr ? "رقم الهاتف (اختياري)" : "Phone (optional)"}
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={inputCls}
                placeholder="01xxxxxxxxx"
                autoComplete="tel"
                dir="ltr"
              />
            </label>

            {/* Honeypot — hidden from humans, catnip for bots */}
            <div className="absolute h-0 w-0 overflow-hidden opacity-0" aria-hidden="true">
              <label>
                Website
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  defaultValue=""
                />
              </label>
            </div>

            {error && (
              <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-6 w-full rounded-full bg-[#0071e3] py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#0071e3]/25 transition-all duration-300 hover:bg-[#0077ed] disabled:opacity-60"
            >
              {loading
                ? isAr
                  ? "جارٍ إنشاء الحساب..."
                  : "Creating your account..."
                : isAr
                  ? "سجّل الآن — مجانًا"
                  : "Register now — free"}
            </button>

            <p className="mt-4 text-center text-xs leading-relaxed text-[#6e6e73]">
              {isAr
                ? "بالتسجيل أنت موافق على "
                : "By registering you agree to the "}
              {/* Access-point fix (2026-09-14 audit): legal links are
                  locale-aware — AR visitors land on the AR mirrors. */}
              <Link href={isAr ? "/ar/terms" : "/terms"} className="text-[#0071e3] hover:underline">
                {isAr ? "شروط الاستخدام" : "Terms"}
              </Link>
              {isAr ? " و" : " and "}
              <Link href={isAr ? "/ar/privacy" : "/privacy"} className="text-[#0071e3] hover:underline">
                {isAr ? "سياسة الخصوصية" : "Privacy Policy"}
              </Link>
            </p>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-[#6e6e73]">
          {isAr ? "لديك حساب بالفعل؟ " : "Already have an account? "}
          <Link href="/auth" className="font-semibold text-[#0071e3] hover:underline">
            {isAr ? "سجّل دخول" : "Log in"}
          </Link>
        </p>
        <p className="mt-2 text-center text-sm text-[#6e6e73]">
          <Link href={isAr ? "/ar/for-coaches" : "/for-coaches"} className="text-[#0071e3] hover:underline">
            {isAr ? "ارجع إلى صفحة مميزات المدربين" : "Back to the coach landing page"}
          </Link>
        </p>
      </main>


      {/* Access-point fix (2026-09-14): shared marble footer — this
          public page now carries the same persistent link grid as the
          homepage (SiteFooter component). */}
      <SiteFooter />
    </div>
  );
}