-- 0152 — TRUE-VISUAL-DIVERSITY-ENGINE (2026-12-27, Africa/Cairo)
--
-- The multi-signature upgrade of the image_asset_registry ledger
-- (0151). WHY: the 2026-12-27 live production audit measured the gap
-- the owner reported («نفس الأشخاص والموديلات والمشاهد والزوايا حتى
-- عندما تختلف الروابط»):
--   • 154/155 production images = Pexels (99.4% single-source);
--   • 14 visual families of lookalike covers across UNRELATED
--     articles (fork+measuring-tape ×4, letter-tile flat-lays ×5,
--     same-photographer same-session batches: photo ids 31144004/08/10,
--     5910759/73, 13013765/68);
--   • the dHash-only memory cannot see any of this — dHash catches the
--     SAME photo re-cropped, not the same person/scene/session from a
--     different angle.
--
-- THIS MIGRATION (additive, idempotent, zero data loss):
--   1. image_asset_registry grows the FULL multi-signature per asset:
--      ahash (64-bit average hash), phash (64-bit DCT perceptual hash
--      — robust to crop/angle), color_sig (64-bin RGB palette hex) and
--      creator (the photographer — the same-session/overuse quota key).
--   2. register_image_usage RPC accepts the new optional params and
--      upserts them with the same COALESCE-refresh law as 0151 (the
--      registry holds the asset's CURRENT identity — later sightings
--      fill gaps, never erase).
--
-- NO identity recognition: `creator` is the public stock-API
-- photographer credit only (Pexels/Unsplash/Pixabay metadata); no
-- facial/embedding processing ever runs (owner law).
--
-- POSTURE unchanged: RLS on, zero client policies, service-role only.

BEGIN;

-- One ADD COLUMN per statement (the migration_audit.py parser law —
-- a comma-list hides the later columns from the migrations↔types.ts
-- mirror audit; also cleaner idempotent SQL).
ALTER TABLE public.image_asset_registry
  ADD COLUMN IF NOT EXISTS ahash text;
ALTER TABLE public.image_asset_registry
  ADD COLUMN IF NOT EXISTS phash text;
ALTER TABLE public.image_asset_registry
  ADD COLUMN IF NOT EXISTS color_sig text;
ALTER TABLE public.image_asset_registry
  ADD COLUMN IF NOT EXISTS creator text;

CREATE INDEX IF NOT EXISTS image_asset_registry_creator_idx
  ON public.image_asset_registry (creator)
  WHERE creator IS NOT NULL;

COMMENT ON COLUMN public.image_asset_registry.phash IS
  'TRUE-VISUAL-DIVERSITY 0152: 64-bit DCT perceptual hash (blog-image-discovery visual signature) — same-scene/same-session detection across angles and crops; NULL when hashing failed (honest absence).';

COMMENT ON COLUMN public.image_asset_registry.creator IS
  'TRUE-VISUAL-DIVERSITY 0152: the stock photographer credit name (public stock-API metadata only — never identity recognition); the same-session/overuse quota key.';

-- Same atomic registration contract as 0151, now carrying the full
-- multi-signature. All new params are OPTIONAL and NULL-safe: existing
-- callers (P3 legacy fill, recipes, the remediation channel) keep
-- working unchanged — the COALESCE law fills the new columns whenever
-- a caller starts sending them.
CREATE OR REPLACE FUNCTION public.register_image_usage(
  p_normalized_url text,
  p_alt text DEFAULT NULL,
  p_credit text DEFAULT NULL,
  p_source_host text DEFAULT 'other',
  p_photo_id text DEFAULT NULL,
  p_dhash text DEFAULT NULL,
  p_width integer DEFAULT NULL,
  p_height integer DEFAULT NULL,
  p_family text DEFAULT 'blog',
  p_ahash text DEFAULT NULL,
  p_phash text DEFAULT NULL,
  p_color_sig text DEFAULT NULL,
  p_creator text DEFAULT NULL
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.image_asset_registry AS iar (
    normalized_url, source_host, photo_id, dhash, alt, credit,
    width, height, family, usage_count, last_used_at, created_at,
    ahash, phash, color_sig, creator
  ) VALUES (
    p_normalized_url,
    COALESCE(NULLIF(p_source_host, ''), 'other'),
    p_photo_id, p_dhash, p_alt, p_credit,
    p_width, p_height,
    COALESCE(NULLIF(p_family, ''), 'blog'),
    1, now(), now(),
    p_ahash, p_phash, p_color_sig,
    NULLIF(lower(NULLIF(p_creator, '')), '')
  )
  ON CONFLICT (normalized_url) DO UPDATE
    SET usage_count = iar.usage_count + 1,
        last_used_at = now(),
        family = EXCLUDED.family,
        alt = COALESCE(EXCLUDED.alt, iar.alt),
        credit = COALESCE(EXCLUDED.credit, iar.credit),
        dhash = COALESCE(EXCLUDED.dhash, iar.dhash),
        width = COALESCE(EXCLUDED.width, iar.width),
        height = COALESCE(EXCLUDED.height, iar.height),
        photo_id = COALESCE(EXCLUDED.photo_id, iar.photo_id),
        source_host = EXCLUDED.source_host,
        ahash = COALESCE(EXCLUDED.ahash, iar.ahash),
        phash = COALESCE(EXCLUDED.phash, iar.phash),
        color_sig = COALESCE(EXCLUDED.color_sig, iar.color_sig),
        creator = COALESCE(EXCLUDED.creator, iar.creator);
  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.register_image_usage(text, text, text, text, text, text, integer, integer, text, text, text, text, text) TO service_role;

COMMIT;
