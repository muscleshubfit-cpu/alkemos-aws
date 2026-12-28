import { describe, expect, it } from "vitest";
import { existsSync, statSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { AHMED_ZAKE, getPersonSchema, resolveAuthor } from "../authors";

/**
 * Owner follow-up item 3 (2026-09-28) — «صورة المؤسس في المقالات».
 * UPDATED by SEO_GEO_AUDIT-2026-12 + owner order 2026-12-28 (the editorial
 * identity change): the unified article byline identity is the INSTITUTIONAL
 * Alkemos Team (registry avatar = the site logo); the founder's real photo
 * stays on HIS profile. Guarded contracts:
 *
 *   1. The founder registry avatarUrl IS his real photo — the dedicated
 *      square 400×400 face crop of the site's studio portrait
 *      /images/coach-portrait.jpg (the Facebook page picture was checked
 *      first per the owner's instruction and rejected: branded collage
 *      unreadable at avatar sizes + expiring signed CDN URLs).
 *   2. The founder avatar asset exists on disk, is non-trivial, and is a
 *      square 400×400 JPEG (matches the og:image 400×400 declaration on
 *      the author profile pages — no aspect mismatch).
 *   3. The article byline component (shared EN+AR) renders the registry
 *      avatar through next/image AND keeps the letter-circle fallback for
 *      any future author without an avatar.
 *   4. Every historical DB author value resolves to a profile that CARRIES
 *      an avatar: the founder's explicit values → his photo; every other
 *      value (Alkemos/MuscleHub/null/unknown) → the TEAM profile whose
 *      avatar is the site logo — no article byline can fall through to
 *      the letter.
 *   5. Person JSON-LD image = the same founder avatarUrl (schema ↔ UI
 *      consistency on the founder profile); the team's Organization node
 *      carries the logo image.
 */

const PUBLIC_DIR = resolve(__dirname, "../../../public");
const ARTICLE_PAGE = resolve(
  __dirname,
  "../../components/blog/BlogArticlePage.tsx",
);
const AVATAR_ASSET = "images/authors/coach-avatar.jpg";
const AVATAR_URL = `https://alkemos.com${"/"}images/authors/coach-avatar.jpg`;

/** Minimal JPEG dimension reader (handles baseline + progressive SOFn). */
function jpegSize(buf: Buffer): { width: number; height: number } | null {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = buf[i + 1];
    // SOF0–SOF15 except DHT (C4), JPG (C8), DAC (CC) carry the frame
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    const len = buf.readUInt16BE(i + 2);
    if (len <= 0) return null;
    i += 2 + len;
  }
  return null;
}

describe("Owner follow-up item 3 — founder photo on every author card", () => {
  it("registry avatarUrl is the dedicated square founder avatar", () => {
    expect(AHMED_ZAKE.avatarUrl).toBe(AVATAR_URL);
    // the raw fallback (vertical portrait as avatar) must not return
    expect(AHMED_ZAKE.avatarUrl).not.toContain("coach-portrait");
  });

  it("avatar asset exists on disk, is non-trivial, and is a square 400×400 JPEG", () => {
    const p = resolve(PUBLIC_DIR, AVATAR_ASSET);
    expect(existsSync(p), `missing asset: ${AVATAR_ASSET}`).toBe(true);
    const size = statSync(p).size;
    expect(size).toBeGreaterThan(10_000); // real photo, not a stub
    expect(size).toBeLessThan(200_000); // avatar-sized, not a hero photo
    const dims = jpegSize(readFileSync(p));
    expect(dims, "parseable JPEG frame").not.toBeNull();
    expect(dims!.width).toBe(400);
    expect(dims!.height).toBe(400);
  });

  it("article byline renders the registry avatar with the letter-circle fallback intact", () => {
    const src = readFileSync(ARTICLE_PAGE, "utf8");
    // the avatar branch — the SAME resolver the Article schema uses
    expect(src).toContain("const bylineAuthor = resolveAuthor(post.author)");
    expect(src).toContain("bylineAvatarUrl");
    expect(src).toContain('sizes="40px"');
    // the byline name/link come from the resolved profile (institutional
    // team by default — owner order 2026-12-28)
    expect(src).toContain("bylineName");
    expect(src).toContain("/ar/authors/${bylineAuthor.slug}");
    // the graceful letter fallback branch survives for avatar-less authors
    expect(src).toContain("bylineName.charAt(0)");
  });

  it("every historical DB author value resolves to a profile that carries an avatar (team logo for stamps, founder photo for the explicit slug)", () => {
    // the founder's explicit SLUG is the ONLY founder-attribution marker
    // (genuinely founder-written content) — real photo
    expect(resolveAuthor("ahmed-zake").avatarUrl).toBe(AVATAR_URL);
    // every stamped value — INCLUDING the prose 'Ahmed Zake' (the
    // pipeline's 2026-09-08→12-28 auto-stamp on all 165 published rows,
    // the exact auto-attribution class the owner order retired) —
    // resolves to the institutional team profile
    for (const teamValue of [
      "Alkemos Team",
      "Alkemos",
      "alkemos",
      "MuscleHub",
      "MuscleHubEG",
      "Ahmed Zake",
      "alkemos-team",
      null,
      undefined,
      "Some Future Coach",
    ]) {
      const profile = resolveAuthor(teamValue as string | null | undefined);
      expect(profile.slug).toBe("alkemos-team");
      expect(
        profile.avatarUrl,
        `byline must have an avatar for author value: ${String(teamValue)}`,
      ).toBe("https://alkemos.com/logo.png");
    }
    // the team avatar asset exists on disk (a real file, not a wish)
    expect(existsSync(resolve(PUBLIC_DIR, "logo.png"))).toBe(true);
  });

  it("Person JSON-LD image = the byline avatar (schema ↔ UI consistency)", () => {
    const person = getPersonSchema(AHMED_ZAKE) as Record<string, unknown>;
    expect(person.image).toBe(AVATAR_URL);
  });
});
