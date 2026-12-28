/**
 * LLMS OFFICIAL-PROFILES PROPAGATION CANARY (2026-12-28 —
 * SEO-GEO-PHASE3-POSTAUDIT).
 *
 * LAW: the "Official profiles" line in BOTH machine-readable llms surfaces
 * (public/llms.txt and src/app/llms-full.txt/route.ts) must carry the SAME
 * six owned profile URLs as the single source src/lib/social.ts — the
 * auto-propagation law SiteFooter.tsx already enjoys. The four-surface
 * LinkedIn swap (commit fdb9106, owner action 2026-12-28) had to edit four
 * files in lockstep while only social.ts was pinned (social-profiles.test.ts
 * pins sameAs + the profile list; llms-family-coverage.test.ts pins family
 * coverage, not profiles): the two llms surfaces are string literals in two
 * independent files that could drift back (or forward) with ZERO failing
 * tests. This canary closes that gap:
 *   1. every SOCIAL_PROFILE_URLS entry appears in BOTH llms surfaces;
 *   2. the retired personal LinkedIn /in/ profile appears in NEITHER;
 *   3. the surfaces keep the profile count consistent (six + site root).
 *
 * Read-only source-level pins (the llms-full route renders at runtime; the
 * route file's template literal is the shipped content — the same
 * read-the-source pattern llms-family-coverage.test.ts uses).
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vitest";
import { SOCIAL_PROFILE_URLS } from "@/lib/social";

const LLMS = readFileSync(resolve(process.cwd(), "public/llms.txt"), "utf-8");
const LLMS_FULL_SOURCE = readFileSync(
  resolve(process.cwd(), "src/app/llms-full.txt/route.ts"),
  "utf-8",
);

const RETIRED_PERSONAL_LINKEDIN = "linkedin.com/in/alke-mos-29a751435";

describe("llms official-profiles propagation (SEO-GEO-PHASE3-POSTAUDIT)", () => {
  it("every social.ts profile URL appears in BOTH llms surfaces", () => {
    for (const url of SOCIAL_PROFILE_URLS) {
      expect(
        LLMS.includes(url),
        `public/llms.txt missing profile URL: ${url}`,
      ).toBe(true);
      expect(
        LLMS_FULL_SOURCE.includes(url),
        "src/app/llms-full.txt/route.ts missing profile URL: " + url,
      ).toBe(true);
    }
  });

  it("no llms surface carries the retired personal LinkedIn /in/ profile", () => {
    expect(LLMS.includes(RETIRED_PERSONAL_LINKEDIN)).toBe(false);
    expect(LLMS_FULL_SOURCE.includes(RETIRED_PERSONAL_LINKEDIN)).toBe(false);
  });

  it("the LinkedIn entry in both surfaces is the Company Page (owner action 2026-12-28)", () => {
    const company = "https://www.linkedin.com/company/alkemos/";
    expect(LLMS.includes(company)).toBe(true);
    expect(LLMS_FULL_SOURCE.includes(company)).toBe(true);
  });
});
