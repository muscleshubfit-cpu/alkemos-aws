-- 0151 — UNIFIED-IMAGE-ASSET-SYSTEM (2026-12-26, Africa/Cairo)
--
-- The global image-usage ledger. WHY: every dedup mechanism before this
-- table saw only a SLIDING window (last 30 published featured images +
-- last 10 posts' body images — getRecentImageUrls in blog-images.ts), so
-- any stock photo used more than ~30 articles ago re-entered the pool
-- freely. Measured live 2026-12-26: 165 published articles share 128
-- unique cover photos — 25 true cross-article duplicate groups (worst:
-- one photo on 5 unrelated articles; a "training shoes + mat" photo on
-- 4 supplement articles). Root causes fixed by this registry:
--   1. Sliding-window memory → the registry is GLOBAL and permanent.
--   2. Concurrent-sourcing race (two queued rows source images in the
--      same hour; neither is published yet, so neither excludes the
--      other) → P3 registers every pick at images_done time, BEFORE
--      publish, so the second row sees the first row's picks.
--   3. No provenance/traceability → one row per canonical stock asset
--      (normalized URL + source + photo id + dHash + alt + credit +
--      dims) with usage_count/last_used_at/family gives the
--      original→derivative lineage the owner asked for.
--
-- POSTURE (same as 0080/0081/0085 platform-observation tables): RLS
-- enabled with ZERO client policies — the sole writer/reader is the
-- service-role path (P3 image sourcing, R4 recipe image stage, the
-- unified-image remediation channel). No client ever needs to read the
-- image ledger; no client may ever write it.
--
-- idempotent by construction (IF NOT EXISTS everywhere).

BEGIN;

CREATE TABLE IF NOT EXISTS public.image_asset_registry (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- canonical comparison key: scheme+host+path (query string stripped)
  -- — the same law as normalizeImageUrlForCompare in image-safety.ts.
  normalized_url text NOT NULL,
  -- pexels | unsplash | pixabay | self | other (display/trace only)
  source_host text NOT NULL DEFAULT 'other',
  -- the stock photo id where the URL carries one (pexels-photo-<id>) —
  -- THE traceability key for original → derivative lineage.
  photo_id text,
  -- 64-bit dHash (64 chars of 0/1) as computed by blog-image-discovery;
  -- NULL when hashing failed (honest absence — never fabricated).
  dhash text,
  alt text,
  credit text,
  width integer,
  height integer,
  -- content family of the CURRENT usage (blog | recipe | exercise |
  -- food | other) — one row per canonical asset; usage_count counts
  -- every registration across families.
  family text NOT NULL DEFAULT 'blog',
  usage_count integer NOT NULL DEFAULT 0 CHECK (usage_count >= 0),
  last_used_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT image_asset_registry_url_key UNIQUE (normalized_url),
  CONSTRAINT image_asset_registry_family_check
    CHECK (family IN ('blog', 'recipe', 'exercise', 'food', 'other'))
);

CREATE INDEX IF NOT EXISTS image_asset_registry_family_last_used_idx
  ON public.image_asset_registry (family, last_used_at DESC);

CREATE INDEX IF NOT EXISTS image_asset_registry_dhash_idx
  ON public.image_asset_registry (dhash)
  WHERE dhash IS NOT NULL;

ALTER TABLE public.image_asset_registry ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.image_asset_registry IS
  'UNIFIED-IMAGE-ASSET-SYSTEM 0151: global stock-image usage ledger — canonical asset identity (normalized_url + photo_id + dHash) with usage_count/last_used_at per family; the GLOBAL dedup memory behind unified-image-system.ts. Service-role only (RLS on, zero client policies).';

-- The atomic registration RPC (SECURITY DEFINER, service-role posture —
-- zero client policies above means clients can never call it anyway):
-- first use INSERTS the asset, every later use atomically bumps
-- usage_count + last_used_at + the family of the CURRENT usage. The
-- alt/credit/dims always refresh to the latest sighting (the registry
-- holds the asset's CURRENT identity, not its first).
CREATE OR REPLACE FUNCTION public.register_image_usage(
  p_normalized_url text,
  p_alt text DEFAULT NULL,
  p_credit text DEFAULT NULL,
  p_source_host text DEFAULT 'other',
  p_photo_id text DEFAULT NULL,
  p_dhash text DEFAULT NULL,
  p_width integer DEFAULT NULL,
  p_height integer DEFAULT NULL,
  p_family text DEFAULT 'blog'
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.image_asset_registry AS iar (
    normalized_url, source_host, photo_id, dhash, alt, credit,
    width, height, family, usage_count, last_used_at, created_at
  ) VALUES (
    p_normalized_url,
    COALESCE(NULLIF(p_source_host, ''), 'other'),
    p_photo_id, p_dhash, p_alt, p_credit,
    p_width, p_height,
    COALESCE(NULLIF(p_family, ''), 'blog'),
    1, now(), now()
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
        source_host = EXCLUDED.source_host;
  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.register_image_usage(text, text, text, text, text, text, integer, integer, text) TO service_role;

COMMIT;
