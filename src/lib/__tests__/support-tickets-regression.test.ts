import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * SUPPORT-TICKETS-UI-REPAIR (2026-12-24, owner task «نفّذ مهمة إصلاح أعطال
 * واجهة تذاكر الدعم، مع إجراء مراجعة شاملة للموقع») — the regression
 * canary for the three defect classes the task proved, in the repo's
 * established source-pin convention (grep-pinned source lines, same as
 * notif-plan-fixes-pins / modal-a11y):
 *
 *  A. RELOAD-WHILE-TYPING — polling / auth-event reloads collapsed the
 *     whole surface (top-level `if (loading)`), unmounting the open
 *     thread and destroying the typed reply. Pins: first-load-only
 *     collapse gates in all four ticket surfaces, the STABLE
 *     `profile.id` effect key in the member view, the poll-safe
 *     active-sync in the coach inbox, the in-flight poll pause, and the
 *     referential-stability gate in onAuthChange (the shared root).
 *  B. ENTER-TO-SEND — the reply inputs fired `send()` on Enter. The
 *     owner requirement: sending is EXCLUSIVELY the visible «إرسال»
 *     button. Pins: no Enter handler may return in either reply input.
 *  C. SILENT SEND FAILURES / LAYOUT OVERFLOW — `send()` had no catch
 *     (optimistic bubble lied, draft lost); dialogs were not bounded by
 *     the viewport (mobile keyboard overlap); message bodies did not
 *     wrap (long URLs pushed bubbles past the frame). Pins: rollback +
 *     draft-restore + toasts, the dvh-bounded shared DialogContent, and
 *     `whitespace-pre-wrap break-words` bubbles.
 */

const src = (rel: string) =>
  readFileSync(join(process.cwd(), "src", rel), "utf8");

const member = () => src("components/views/SupportView.tsx");
const coach = () => src("components/views/CoachSupportView.tsx");
const admin = () => src("components/views/AdminCoachSupportView.tsx");
const help = () => src("components/views/CoachHelpView.tsx");

describe("A. reload-while-typing — collapse gates (التحميل لا يطيح بالواجهة)", () => {
  it("member view keys its loader on the STABLE profile.id, never the profile object", () => {
    const s = member();
    expect(s).toContain("const profileId = profile?.id ?? null");
    expect(s).toContain("}, [profileId]);");
    expect(s).not.toContain("}, [profile]);");
  });

  it("member view renders the full loading screen ONLY before the first load", () => {
    const s = member();
    expect(s).toContain("const [bootstrapped, setBootstrapped] = useState(false)");
    expect(s).toContain("if (loading && !bootstrapped)");
    // code-level regression guard: the old unconditional top-level
    // collapse (`if (loading) return …` as CODE, not prose) must not return
    expect(s).not.toMatch(/^\s*if \(loading\) return/m);
  });

  it("coach inbox: poll cycles can no longer collapse the view (first-load gate)", () => {
    const s = coach();
    expect(s).toContain("const [bootstrapped, setBootstrapped] = useState(false)");
    expect(s).toContain("if (loading && !bootstrapped)");
    expect(s).not.toMatch(/^\s*if \(loading\)\s*$/m);
    expect(s).not.toMatch(/^\s*if \(loading\) return/m);
  });

  it("coach inbox: the open thread re-syncs to its fresh row WITHOUT remounting (draft survives polls)", () => {
    const s = coach();
    expect(s).toContain("const fresh = tickets.find((tk) => tk.id === active.id);");
    expect(s).toContain("if (fresh !== active) setActive(fresh);");
  });

  it("coach inbox: the 10s message poll pauses while a reply is in flight (optimistic bubble safe)", () => {
    const s = coach();
    expect(s).toContain("if (!sendingRef.current) void refreshMessages();");
    expect(s.match(/if \(!sendingRef\.current\) void refreshMessages\(\);/g)?.length).toBe(2);
  });

  it("admin coach-support: the 30s poll no longer flips the whole view to «جارٍ التحميل…»", () => {
    const s = admin();
    expect(s).toContain("const [bootstrapped, setBootstrapped] = useState(false)");
    expect(s).toContain("if (loading && !bootstrapped)");
    expect(s).not.toMatch(/^\s*if \(loading\) \{/m);
  });

  it("coach help: the threads poll refreshes silently after the first load", () => {
    const s = help();
    expect(s).toContain("const [bootstrapped, setBootstrapped] = useState(false)");
    expect(s).toContain("{loading && !bootstrapped ?");
  });

  it("SHARED ROOT — onAuthChange emits a reference-stable profile (no identity storms)", () => {
    const s = src("lib/data/auth.ts");
    expect(s).toContain("import { isSameProfile } from \"../profile-equal\";");
    // scope the emit-gate pins to the onAuthChange body itself
    const fn = s.slice(s.indexOf("export function onAuthChange"));
    expect(fn).toContain("if (isSameProfile(lastEmitted, p))");
    expect(fn).toContain("cb(lastEmitted);");
    expect(fn).not.toContain("cb(profile);");
    expect(fn).not.toContain("cb(null);");
  });
});

describe("B. Enter does NOT send — the visible button is the only submit path", () => {
  it("member reply input carries no Enter-to-send handler", () => {
    expect(member()).not.toContain('e.key === "Enter" && send()');
  });

  it("coach reply input carries no Enter-to-send handler", () => {
    expect(coach()).not.toContain('e.key === "Enter" && send()');
  });

  it("neither ticket surface wraps its reply field in a <form> (no native Enter submit → no reload)", () => {
    expect(member()).not.toContain("<form");
    expect(coach()).not.toContain("<form");
  });

  it("admin reply stays a textarea (Enter = newline, buttons send) — the compliant pattern", () => {
    const s = admin();
    expect(s).toContain("<textarea");
    expect(s).not.toContain('key === "Enter"');
  });
});

describe("C. honest sends + bounded layout (إرسال صادق وإطار لا يُتجاوز)", () => {
  it("member send: optimistic bubble + rollback + draft restore + toasts", () => {
    const s = member();
    expect(s).toContain("sendingRef.current = true;");
    expect(s).toContain('prev.filter((m) => m.id !== optimistic.id)');
    expect(s).toContain('setInput((cur) => (cur.trim() === "" ? text : cur));');
    expect(s).toContain('toast.success(t("support.sent"))');
    expect(s).toMatch(/catch \(e\) \{[\s\S]*toast\.error/);
  });

  it("coach send: same rollback + toast contract", () => {
    const s = coach();
    expect(s).toContain('prev.filter((m) => m.id !== optimistic.id)');
    expect(s).toContain('setInput((cur) => (cur.trim() === "" ? text : cur));');
    expect(s).toContain('toast.success(t("support.sent"))');
  });

  it("message bodies wrap on BOTH ticket surfaces (long tokens cannot overflow the frame)", () => {
    expect(member()).toContain("break-words whitespace-pre-wrap");
    expect(coach()).toContain("break-words whitespace-pre-wrap");
  });

  it("member thread dialog is dvh-bounded with an internal scroll region (mobile keyboard safe)", () => {
    const s = member();
    expect(s).toContain("max-h-[85dvh]");
    expect(s).toContain("min-h-36 flex-1 space-y-2 overflow-y-auto");
    expect(s).toContain("flex max-h-[85dvh] flex-col");
  });

  it("SHARED — every DialogContent is bounded by the dynamic viewport", () => {
    const s = src("components/ui/dialog.tsx");
    expect(s).toContain("max-h-[calc(100dvh-2rem)]");
    expect(s).toContain("overflow-y-auto");
  });

  it("both reply rows expose an accessible label + visible send button", () => {
    expect(member()).toContain('aria-label={t("support.reply")}');
    expect(member()).toContain('aria-label={t("support.send")}');
    expect(coach()).toContain('aria-label={t("support.reply")}');
  });
});

describe("i18n — the new keys exist in BOTH dictionaries", () => {
  const i18n = () => src("lib/i18n.tsx");

  it("EN: support.sending + support.sent", () => {
    const s = i18n();
    expect(s).toContain('"support.sending": "Sending…"');
    expect(s).toContain('"support.sent": "Reply sent"');
  });

  it("AR: support.sending + support.sent", () => {
    const s = i18n();
    expect(s).toContain('"support.sending": "جارٍ الإرسال…"');
    expect(s).toContain('"support.sent": "تم إرسال ردك"');
  });
});
