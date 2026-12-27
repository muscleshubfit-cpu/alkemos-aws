/**
 * blog-admin-cover-alt-guards.test.ts — the COVER-ALT-INTEGRITY admin
 * write-path guards (owner order 2026-12-27 «IMAGE-ALT-INTEGRITY +
 * GOVERNANCE-GATES-CLOSURE»).
 *
 * The admin lib is the manual surface: adminUpdatePost accepted ARBITRARY
 * partial updates — a featured_image change without its alt silently kept
 * the OLD photo's description under the new image (and adminCreatePost
 * could land an image with an empty alt). These pins hold BOTH guards:
 *
 *   1. UPDATE — image CHANGED + no valid cover_alt in the same payload
 *      → REJECTED before any DB write.
 *   2. UPDATE — image changed WITH its own valid alt → the write
 *      proceeds (never a false positive blocking honest editor saves).
 *   3. UPDATE — image UNCHANGED (re-saves of other fields, auto-save
 *      title/content drafts) → free (no rejection).
 *   4. UPDATE — image REMOVED (empty URL) → free (no alt needed).
 *   5. CREATE — an image without a valid alt → REJECTED; with it → free.
 *
 * The Supabase clients are mocked at their module boundary (the
 * blog-weekly-quota route-test precedent) with a settable CURRENT row —
 * the guard's old-image comparison runs against it; the guard logic
 * itself is the REAL blog-admin + blog-cover-alt code.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";

/** The current-row shape the guard's comparison read returns. */
let currentRowData: { featured_image: string | null } | null = null;

vi.mock("@/lib/supabase/admin", () => {
  const ok = (data: unknown) => ({ data, error: null });
  const builder = () => ({
    select: () => builder(),
    update: () => builder(),
    insert: () => builder(),
    eq: () => builder(),
    in: () => builder(),
    maybeSingle: async () => ok(currentRowData),
    single: async () => ok({ id: "p1", slug: "s" }),
  });
  return {
    isSupabaseAdminConfigured: true,
    supabaseAdmin: { from: vi.fn(() => builder()) },
  };
});

vi.mock("@/lib/supabase/client", () => ({
  supabase: { from: vi.fn(() => ({
    select: () => ({
      eq: () => ({ maybeSingle: async () => ({ data: currentRowData, error: null }) }),
    }),
    update: () => ({ eq: () => ({ select: () => ({ single: async () => ({ data: null, error: null }) }) }) }),
    insert: () => ({ select: () => ({ single: async () => ({ data: { id: "p9", slug: "slug-x" }, error: null }) }) }),
  })) },
}));

import { adminCreatePost, adminUpdatePost } from "@/lib/blog-admin";

const CURRENT_IMAGE = "https://images.pexels.com/photos/111111/pexels-photo-111111.jpeg";
const NEW_IMAGE = "https://images.pexels.com/photos/222222/pexels-photo-222222.jpeg";
const NEW_ALT = "A man training with dumbbells in a bright living room";

beforeEach(() => {
  vi.clearAllMocks();
  currentRowData = { featured_image: CURRENT_IMAGE };
});

describe("adminUpdatePost — the image-change alt guard", () => {
  it("REJECTS an image change whose payload carries no valid cover_alt (the old alt may not survive)", async () => {
    await expect(
      adminUpdatePost("p1", { featured_image: NEW_IMAGE, title: "عنوان" }),
    ).rejects.toThrow(/تغيير صورة الغلاف/);
  });

  it("proceeds when the SAME image is re-saved with other fields (auto-save path — never blocked)", async () => {
    await expect(
      adminUpdatePost("p1", { featured_image: CURRENT_IMAGE, title: "عنوان" }),
    ).resolves.toBeDefined();
  });

  it("proceeds when the image is REMOVED (empty URL needs no alt)", async () => {
    await expect(
      adminUpdatePost("p1", { featured_image: "", title: "عنوان" }),
    ).resolves.toBeDefined();
  });

  it("proceeds when the image change CARRIES its own valid alt", async () => {
    await expect(
      adminUpdatePost("p1", {
        featured_image: NEW_IMAGE,
        cover_alt: NEW_ALT,
        title: "عنوان",
      }),
    ).resolves.toBeDefined();
  });

  it("still rejects when the CURRENT row is unreachable (null read ⇒ treated as a change, fail-closed)", async () => {
    currentRowData = null;
    await expect(
      adminUpdatePost("p1", { featured_image: NEW_IMAGE, title: "عنوان" }),
    ).rejects.toThrow(/تغيير صورة الغلاف/);
  });
});

describe("adminCreatePost — the image-without-alt guard", () => {
  it("REJECTS a new post with an image but no valid alt", async () => {
    await expect(
      adminCreatePost({
        language: "ar",
        title: "عنوان",
        slug: "slug-x",
        featured_image: NEW_IMAGE,
        cover_alt: "",
      }),
    ).rejects.toThrow(/لا يمكن حفظ مقال/);
  });

  it("REJECTS a new post whose alt is screen-unsafe (the five-selection-screens law)", async () => {
    await expect(
      adminCreatePost({
        language: "ar",
        title: "عنوان",
        slug: "slug-x",
        featured_image: NEW_IMAGE,
        cover_alt: "امرأة تتمرن في الصالة",
      }),
    ).rejects.toThrow(/لا يمكن حفظ مقال/);
  });

  it("proceeds when the image ships WITH its valid alt", async () => {
    await expect(
      adminCreatePost({
        language: "ar",
        title: "عنوان",
        slug: "slug-x",
        featured_image: NEW_IMAGE,
        cover_alt: NEW_ALT,
      }),
    ).resolves.toBeDefined();
  });
});
