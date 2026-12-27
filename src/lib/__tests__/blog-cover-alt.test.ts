/**
 * blog-cover-alt.test.ts — the COVER-ALT-INTEGRITY regression battery
 * (owner order 2026-12-27 «IMAGE-ALT-INTEGRITY + GOVERNANCE-GATES-CLOSURE»).
 *
 * Pins every WRITE path's shared law in ONE place (the single-source
 * module every image writer now imports):
 *
 *   A. SANITIZE — control chars/newlines collapse, the 300-char clamp.
 *   B. VALIDITY — the five selection screens are the acceptance law: a
 *      candidate alt that trips NSFW/immodesty/female-subject/faith/
 *      child-animal vocabulary is NEVER a valid cover alt (the previous
 *      writers dumped it raw).
 *   C. TRAVELS-WITH-IMAGE — the pick's own alt wins when valid; the
 *      previous image's description can never survive (the fallback is
 *      the caller's same-language text, never an inherited old alt).
 *   D. AR TRANSLATION (blog:cover-alt-ar) — a faithful MSA translation is
 *      accepted; Latin junk, dialect, markdown, a female-subject
 *      translation and provider outages all degrade to NULL (the caller
 *      falls back to the title — never an English alt on an Arabic row).
 *   E. LANGUAGE LAW — EN rows keep the stock alt; AR rows keep the
 *      TRANSLATION, or the Arabic title on failure — the measured
 *      20-row EN/mixed class is structurally impossible to recreate.
 *   F. PHASE-D GUARD — the altPatchDecision single source: image-hash
 *      mismatch skips (never a blind overwrite), alt-equality skips
 *      (idempotent re-runs are a clean no-op), everything else applies.
 *
 * The AI provider chain is mocked at the engine boundary
 * (callFreeAIFallbackChain — the latin-repair-r2 precedent); the five
 * screens + MSA scanners run REAL.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/ai-provider", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/ai-provider")>();
  return {
    ...orig,
    callFreeAIFallbackChain: vi.fn(),
  };
});

import { callFreeAIFallbackChain } from "@/lib/ai-provider";
import {
  altPatchDecision,
  coverAltUnsafe,
  isValidCoverAlt,
  resolveCoverAlt,
  sanitizeCoverAlt,
  COVER_ALT_MAX,
} from "@/lib/blog-cover-alt";
import {
  localizedCoverAlt,
  translateCoverAltToArabic,
} from "@/lib/blog-cover-alt-ai";

const chain = vi.mocked(callFreeAIFallbackChain);

const reply = (text: string) => ({
  text,
  model: "test-model",
  provider: "test",
  qualityTier: "strong" as const,
});

beforeEach(() => {
  chain.mockReset();
});

describe("A. sanitizeCoverAlt", () => {
  it("collapses newlines/control runs to single spaces and trims", () => {
    expect(sanitizeCoverAlt("  a\n\nb\r\tc  ")).toBe("a b c");
  });
  it("clamps at COVER_ALT_MAX (300)", () => {
    expect(sanitizeCoverAlt("x".repeat(400)).length).toBe(COVER_ALT_MAX);
  });
  it("empty/null/undefined → empty string", () => {
    expect(sanitizeCoverAlt(null)).toBe("");
    expect(sanitizeCoverAlt(undefined)).toBe("");
    expect(sanitizeCoverAlt("   ")).toBe("");
  });
});

describe("B. isValidCoverAlt — the five selection screens ARE the law", () => {
  it("accepts a plain descriptive alt", () => {
    expect(isValidCoverAlt("Focused adult male exercising with red dumbbells at home")).toBe(true);
  });
  it("rejects empty / whitespace-only", () => {
    expect(isValidCoverAlt("")).toBe(false);
    expect(isValidCoverAlt("    ")).toBe(false);
    expect(isValidCoverAlt(null)).toBe(false);
  });
  it("an oversized raw input is judged on its SANITIZED form (the clamp, not a rejection)", () => {
    // sanitizeCoverAlt clamps to COVER_ALT_MAX — the clamped value is what
    // a writer persists, so validity is judged post-clamp by design.
    expect(isValidCoverAlt("x".repeat(400))).toBe(true);
    expect(sanitizeCoverAlt("x".repeat(400)).length).toBe(COVER_ALT_MAX);
  });
  it("rejects NSFW vocabulary", () => {
    expect(coverAltUnsafe("nude man in gym")).toBe(true);
  });
  it("rejects immodest signals (the shirtless/flexing class)", () => {
    expect(coverAltUnsafe("shirtless bodybuilder flexing")).toBe(true);
  });
  it("rejects FEMALE SUBJECT wording — law 173 (Latin + Arabic)", () => {
    expect(coverAltUnsafe("a woman lifting dumbbells")).toBe(true);
    expect(coverAltUnsafe("امرأة ترفع الدمبل في الصالة")).toBe(true);
  });
  it("rejects faith imagery (the 603 screen)", () => {
    expect(coverAltUnsafe("cross on a hill at sunset")).toBe(true);
  });
  it("rejects child/animal subjects (the 603 screen)", () => {
    expect(coverAltUnsafe("children skiing on a snowy slope")).toBe(true);
  });
});

describe("C. resolveCoverAlt — the alt travels with the image, never inherits", () => {
  it("the pick's valid alt wins over the fallback text", () => {
    expect(resolveCoverAlt("A man doing lunges at home", "العنوان العربي")).toBe(
      "A man doing lunges at home",
    );
  });
  it("an EMPTY pick alt falls back to the caller's text — the old alt is not an input", () => {
    expect(resolveCoverAlt("", "العنوان العربي")).toBe("العنوان العربي");
    expect(resolveCoverAlt(null, "العنوان العربي")).toBe("العنوان العربي");
  });
  it("an UNSAFE pick alt falls back — never written under the new image", () => {
    expect(resolveCoverAlt("a woman training", "العنوان العربي")).toBe("العنوان العربي");
  });
});

describe("D. translateCoverAltToArabic (blog:cover-alt-ar)", () => {
  it("rides the chain with the registered tag and accepts a faithful MSA alt", async () => {
    chain.mockResolvedValueOnce(
      reply('{"alt": "رجل يتمرن بدمنل أحمر داخل منزله"}'),
    );
    const out = await translateCoverAltToArabic(
      "Focused adult male exercising with red dumbbells at home",
    );
    expect(out).toBe("رجل يتمرن بدمنل أحمر داخل منزله");
    expect(chain.mock.calls[0][1]?.tag).toBe("blog:cover-alt-ar");
  });
  it("rejects Latin contamination inside the value (zero-Latin law)", async () => {
    chain.mockResolvedValueOnce(reply('{"alt": "رجل يتمرن بدمنل dumbbell أحمر"}'));
    expect(await translateCoverAltToArabic("man with dumbbell")).toBeNull();
  });
  it("rejects dialect wording (MSA only)", async () => {
    chain.mockResolvedValueOnce(reply('{"alt": "رجل بيمرن عشان يكبر عضلاته"}'));
    expect(await translateCoverAltToArabic("man training to build muscle")).toBeNull();
  });
  it("rejects a female-subject translation — the screens run on the OUTPUT", async () => {
    chain.mockResolvedValueOnce(reply('{"alt": "امرأة ترفع الدمبل في الصالة"}'));
    expect(await translateCoverAltToArabic("woman lifting dumbbells")).toBeNull();
  });
  it("rejects markdown/URL junk", async () => {
    chain.mockResolvedValueOnce(reply('{"alt": "وصف [رابط](https://x.com)"}'));
    expect(await translateCoverAltToArabic("desc with link")).toBeNull();
  });
  it("a provider outage degrades to null (the honest degradation)", async () => {
    chain.mockRejectedValueOnce(new Error("all providers down"));
    expect(await translateCoverAltToArabic("man resting in gym")).toBeNull();
  });
  it("non-JSON junk degrades to null", async () => {
    chain.mockResolvedValueOnce(reply("الوصف مباشرة بلا كائن"));
    expect(await translateCoverAltToArabic("man resting in gym")).toBeNull();
  });
});

describe("E. localizedCoverAlt — the language law", () => {
  it("EN rows keep the screened stock alt", async () => {
    const out = await localizedCoverAlt({
      pickAlt: "A man doing push-ups at home",
      language: "en",
      fallbackText: "Push-up Guide",
    });
    expect(out).toBe("A man doing push-ups at home");
  });
  it("AR rows get the TRANSLATED alt (never the raw English one)", async () => {
    chain.mockResolvedValueOnce(reply('{"alt": "رجل يؤدي تمرين الضغط في منزله"}'));
    const out = await localizedCoverAlt({
      pickAlt: "A man doing push-ups at home",
      language: "ar",
      fallbackText: "دليل تمرين الضغط المنزلي",
    });
    expect(out).toBe("رجل يؤدي تمرين الضغط في منزله");
    expect(out).not.toMatch(/[A-Za-z]/);
  });
  it("AR translation failure falls back to the ARABIC title — never the English alt", async () => {
    chain.mockRejectedValueOnce(new Error("provider down"));
    const out = await localizedCoverAlt({
      pickAlt: "A man doing push-ups at home",
      language: "ar",
      fallbackText: "دليل تمرين الضغط المنزلي",
    });
    expect(out).toBe("دليل تمرين الضغط المنزلي");
  });
  it("an AR row with no pick alt falls back to the title", async () => {
    const out = await localizedCoverAlt({
      pickAlt: "",
      language: "ar",
      fallbackText: "دليل تمرين الضغط المنزلي",
    });
    expect(out).toBe("دليل تمرين الضغط المنزلي");
    expect(chain).not.toHaveBeenCalled();
  });
});

describe("F. altPatchDecision — the Phase-D guard single source", () => {
  const patchImageHash = "pexels-photo-123456";
  const patchAlt = "رجل يتمرن بدمنل داخل منزله";
  it("APPLIES when the live image still matches the audited hash", () => {
    expect(
      altPatchDecision({
        currentFeaturedImage: "https://images.pexels.com/photos/123456/pexels-photo-123456.jpeg",
        currentAlt: "old lying English alt",
        patchImageHash,
        patchAlt,
      }),
    ).toBe("apply");
  });
  it("SKIPS when the row moved to a different image (idempotency across re-repairs — never a blind overwrite)", () => {
    expect(
      altPatchDecision({
        currentFeaturedImage: "https://images.pexels.com/photos/999999/pexels-photo-999999.jpeg",
        currentAlt: "whatever",
        patchImageHash,
        patchAlt,
      }),
    ).toBe("skip-image-changed");
    expect(
      altPatchDecision({
        currentFeaturedImage: null,
        currentAlt: "whatever",
        patchImageHash,
        patchAlt,
      }),
    ).toBe("skip-image-changed");
  });
  it("SKIPS when the alt is already synced (re-runs are a clean no-op)", () => {
    expect(
      altPatchDecision({
        currentFeaturedImage: "https://images.pexels.com/photos/123456/pexels-photo-123456.jpeg",
        currentAlt: patchAlt,
        patchImageHash,
        patchAlt,
      }),
    ).toBe("skip-already-synced");
  });
});
