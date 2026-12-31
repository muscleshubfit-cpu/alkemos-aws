import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * GEO-90 HORIZON CRONS (plan §8.5 — SEO/GEO closure 4, 2026-12-31): the three
 * dated targets (2027-01-28 ≥1/36 · 2027-02-28 ≥2/36 · 2027-03-28 ≥4/36) are
 * measured ON their day. Before this pin only the day-1 monthly pulse existed
 * (`0 7 1 * *` / `30 7 1 * *`), so the reading nearest each horizon fell 3–4
 * days AFTER it (02-01 · 03-01 · 04-01) — the plan's table promised a
 * measurement that no schedule produced. Both probes (L7 mention · L8
 * retrieval presence) now carry a dated cron per horizon, in Cairo time.
 */

const cronsOf = (file: string): string[] =>
  readFileSync(resolve(process.cwd(), file), "utf8")
    .split("\n")
    .filter((l) => l.includes("cron:"))
    .map((l) => /cron:\s*"([^"]+)"/.exec(l)?.[1] ?? "");

/** `m h D M *` → the Cairo wall clock on that date (the policy timezone). */
function cairoWallClock(cron: string, year: number): string {
  const [m, h, d, mon] = cron.split(" ").map(Number);
  const utc = new Date(Date.UTC(year, mon - 1, d, h, m));
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", hour12: false });
  return fmt.format(utc);
}

describe("GEO-90 HORIZON CRONS — every dated target has a measurement on its own day", () => {
  it("L7 (geo-answer-visibility.yml): the monthly pulse + one cron per horizon", () => {
    const crons = cronsOf(".github/workflows/geo-answer-visibility.yml");
    expect(crons).toContain("0 7 1 * *");
    expect(crons).toEqual(expect.arrayContaining(["0 7 28 1 *", "0 7 28 2 *", "0 7 28 3 *"]));
  });

  it("L8 (geo-retrieval-presence.yml): the monthly pulse + one cron per horizon", () => {
    const crons = cronsOf(".github/workflows/geo-retrieval-presence.yml");
    expect(crons).toContain("30 7 1 * *");
    expect(crons).toEqual(expect.arrayContaining(["30 7 28 1 *", "30 7 28 2 *", "30 7 28 3 *"]));
  });

  it("the horizon fires land on 09:00 / 09:30 Cairo (winter UTC+2 — Egypt's DST starts the last Friday of April, after 28 March)", () => {
    for (const [cron, wall] of [
      ["0 7 28 1 *", "09:00"],
      ["0 7 28 2 *", "09:00"],
      ["0 7 28 3 *", "09:00"],
      ["30 7 28 1 *", "09:30"],
      ["30 7 28 2 *", "09:30"],
      ["30 7 28 3 *", "09:30"],
    ] as const) {
      expect(cairoWallClock(cron, 2027), cron).toBe(wall);
    }
  });

  it("the horizons are exactly the plan's dates (+30 · +60 · +90 from the 2026-12-28 baseline)", () => {
    const plan = readFileSync(resolve(process.cwd(), "docs/SEO-GEO-MASTER-PLAN.md"), "utf8");
    for (const d of ["2027-01-28", "2027-02-28", "2027-03-28"]) expect(plan).toContain(d);
  });

  it("both horizon probes stay read-only (contents: read) and never auto-commit — a future reading is never written as a result", () => {
    for (const f of [".github/workflows/geo-answer-visibility.yml", ".github/workflows/geo-retrieval-presence.yml"]) {
      const yml = readFileSync(resolve(process.cwd(), f), "utf8");
      expect(yml, f).toContain("contents: read");
      expect(yml, f).not.toMatch(/git commit/);
      expect(yml, f).not.toMatch(/git push/);
    }
  });
});
