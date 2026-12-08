import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { FOODS_COUNT } from "@/lib/foods-shared";
import { TOOLS_COUNT } from "@/lib/tools-shared";

/**
 * REPO-METADATA-COUNTS (LOGIN-FLOW-REPAIR / metadata unification round
 * 2026-12-09 — owner order «وحّد عرض الأرقام… وابحث عن أي بيانات وصفية
 * تحتوي على معلومات قديمة»). The FOODS-COUNT-CONSISTENCY ban (LAW 2)
 * sweeps src/app · src/components · src/lib · public — the two ROOT
 * metadata files sat OUTSIDE those roots and drifted: public/
 * manifest.json (the SERP/PWA-visible description) still claimed
 * «6 free tools», and the root metadata.json still claimed «8,830
 * foods, 6 free tools» — the retired pre-deletion total plus the
 * retired tools count.
 *
 * This canary pins BOTH root files to the code's single sources
 * (FOODS_COUNT · TOOLS_COUNT) so the drift class cannot return:
 *   - the foods count rendered = FOODS_COUNT (8,162)
 *   - the tools count rendered = TOOLS_COUNT (8)
 *   - the retired literals (8,830/8830 · «6 free tools») never come back.
 */
describe("repo-metadata-counts — root metadata files carry the code's real numbers", () => {
  const manifest = readFileSync("public/manifest.json", "utf8");
  const rootMeta = readFileSync("metadata.json", "utf8");
  const foods = FOODS_COUNT.toLocaleString("en-US"); // "8,162"

  it("public/manifest.json — the PWA/SERP description derives from FOODS_COUNT and TOOLS_COUNT", () => {
    expect(manifest).toContain(`${foods}+ foods`);
    expect(manifest).toContain(`${TOOLS_COUNT} free tools`);
  });

  it("metadata.json — the root project description derives from the same single sources", () => {
    expect(rootMeta).toContain(`${foods} foods`);
    expect(rootMeta).toContain(`${TOOLS_COUNT} free tools`);
  });

  it("the retired literals never return to either file (the drift this round closed)", () => {
    for (const text of [manifest, rootMeta]) {
      expect(text).not.toMatch(/8[,.]830|8830/); // pre-deletion food total
      expect(text).not.toContain("6 free tools"); // retired tools count
    }
  });

  it("TOOLS_COUNT sanity — the hub array really is the advertised 8 (guard the pin itself)", () => {
    // 4 calculators + water tracker + meal planner + 2 AI planners.
    expect(TOOLS_COUNT).toBe(8);
  });
});
