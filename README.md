# Alkemos — The Bilingual Smart Fitness & Nutrition Platform

> **Live:** [alkemos.com](https://alkemos.com)
> **Stack:** Next.js 16 · React 19 · TypeScript · Supabase · Tailwind CSS 4 · Vitest
> **AI:** OpenRouter · Groq · NVIDIA NIM · Google Gemini · Cloudflare Workers AI — one unified provider layer, plus Tavily & Exa grounded-search arms
> **Hosting:** AWS Lightsail origin (Caddy + PM2) behind Cloudflare
> **Quality:** every push is audited by automated CI gates — types, lint, tests, schema-drift, docs parity, anti-regression — and every green push is CLOSED by the `publish-verify-closure.yml` GOV-CLOSURE bot (gate acceptance is an explicit allowlist: success/skipped/neutral only — stale, unknown or missing verdicts fail loudly; worklog push-status + `STATE.md` verified-head sync, zero extra CI runs)
> **Status:** in production · current live status: [`STATE.md`](./STATE.md)

Alkemos is a bilingual (English + full Arabic RTL mirror) fitness and nutrition
platform that unifies training, nutrition, and AI planning in one product:
real content libraries, free planning tools, an AI coach (**EVO**), personal
coaching, and an automated bilingual blog — backed by membership tiers, an
affiliate program, a complete B2B coach system, and a full admin platform.

This repository holds the entire production platform: the site, the API, the
database migrations, the CI/CD pipeline, and the server configuration. The code
is **proprietary and confidential** (see [License](#-license)).

---

## 🧭 What Alkemos offers

### Content libraries & free tools — no account needed
- **Exercise library** — 868 exercises with start/end position images
  (self-hosted WebP), bilingual names / instructions / tips in Modern Standard
  Arabic + English, filterable by muscle group, equipment, and level
  (`src/lib/exercises.ts`); every card shows both language names (the
  UI language first, the other beneath, independent text directions)
- **Food database — THREE libraries on one page** (`/foods` + the `/ar`
  mirror, one shared `?q=` search box): the page's tab bar exposes each
  library on its own so a visitor always knows what exists and can reach
  it in one tap —
  1. the **curated library** (`src/lib/foods.ts`): hand-curated bilingual
     foods with per-100g macros; Arabic (MSA) + English names cover the
     curated core plus the arabization batches shipped so far (the long
     USDA-imported tail still carries English-only names and surfaces
     as-is on the Arabic pages until its batch is translated — governing
     plan:
     [`docs/archive/FOOD-DATA-ARABIZATION-PLAN-2026-09-19.md`](./docs/archive/FOOD-DATA-ARABIZATION-PLAN-2026-09-19.md)).
     Curated foods also carry an editorial enrichment layer (unique intro,
     usage context, FAQ per food, bilingual, server-rendered
     — `src/lib/foods-enrichment.ts`).
     Every food detail page (`/foods/[slug]` + the `/ar` mirror) also
     carries same-category **discovery links** (a deterministic
     slug-keyed rotation that spreads inbound links across the whole
     category instead of the first array rows — the P1-5 law of
     `SEO_GEO_AUDIT_2026-12`; sitemap policy is unchanged).
  2. the **Egyptian & Arabic foods** tab (`?tab=egypt`): the
     platform-authored CC0 pack (303 documented foods — dishes, pantry
     staples, sweets, beverages; the ledger:
     [`scripts/food-catalog/data/curated/EGYPT-ARAB-PACK.md`](./scripts/food-catalog/data/curated/EGYPT-ARAB-PACK.md))
     rendered as its OWN library — fixed to the pack's source, its own 12
     measured category filter, its own Arabic/English search, and a
     bilingual name on every row.
  3. the **open catalog** tab (`?tab=catalog`): openly-licensed records
     (USDA FoodData Central · Health Canada CNF · Open Food Facts ·
     curated packs) through `/api/catalog-foods`, browsable with
     source-group/tier/category filters; every record opens a public
     detail page (`/foods/catalog/[id]` + the `/ar` mirror — bilingual
     names, per-100g values incl. fiber, a per-gram nutrition calculator,
     the per-record source + accuracy-tier badges, and the authored
     recipe for the pack's composed dishes —
     `src/lib/catalog-food-detail.ts`).
- **List pagination is numbered, URL-addressable, and honest** (the
  2026-12-10 lists fix): every long list — the curated grid, the
  Egypt/Arab tab, the open-catalog tab, the exercise library, the
  recipes library — pages 20 items at a time through plain links
  (`ServerPagination`), and the catalog tabs' filters (source group /
  tier / category) live in the URL (`?csrc=&ctier=&ccat=&page=`) beside
  the shared `?q=`, so any page of any filtered list is a shareable,
  back-button-safe link. The catalog tabs fetch ONLY the current 20 rows
  (no infinite scroll, no unbounded DOM). Item cards show the UI
  language's name as the primary and the other language's name beneath
  it — each with its own `dir` so the two scripts never collide — and
  food cards surface the documented serving (e.g. `1 tbsp = 14g`) and
  per-100g macros without expanding anything.
- **Every food surface ADDS IN PLACE** (the 2026-12-11 unify law,
  FOODS-UNIFY-INPLACE-ADD): the two tool actions — «Log it in your
  diary» / «سجّله في يوميتك» and «Build a meal» / «ابنِ وجبة» — add
  the food WITHOUT NAVIGATING AWAY on EVERY food surface: the curated
  library's cards (the original tab, `src/components/foods/CuratedFoodsGrid.tsx`), the
  Egypt/Arab tab and the open-catalog tab's rows
  (`src/components/foods/CatalogExplorer.tsx`), the curated detail pages
  (`/foods/[slug]`) and the catalog detail pages
  (`/foods/catalog/[id]`) — all through ONE panel
  (`src/components/foods/InPlaceAddPanel.tsx`) fed by ONE mapping
  module per source (`src/lib/foods-add-shared.ts`): the diary write
  goes through the diary's own frozen-snapshot path
  (`addLog(buildLogInsert(...))`, dynamic-imported on press — source
  "library" for curated rows / "catalog" for catalog rows, 0135
  CHECK), the meal add appends to the planner's own localStorage
  draft. The member adds SEVERAL items in a row; after each add the
  panel's success state + the session basket bar
  (`src/components/foods/SessionBasketBar.tsx`) offer BOTH review destinations (the diary
  / the meal planner). Guests get the honest ask with the FULL deep
  link preserved through `/auth?next=` (`/diary?add=library:<slug>` or
  `?add=catalog:<id>`), so the selected food survives the login hop;
  meal building needs no account. RESOURCES-UNIFY-INPLACE-USE (2026-12-11)
  extends the SAME panel to every addable resource: **recipe cards and
  detail pages** carry the same two buttons (the recipe's own documented
  per-serving values converted per-100g by one factor —
  `src/lib/recipes-add-shared.ts`; the diary freezes source `recipe`,
  migration 0147; card presses lazy-fetch `/api/recipes/add-row`), the
  24 ready-made diet-plan leaf pages offer **Add this day to the meal
  planner** (whole-day merge, appended additively, values from the
  plan matrix verbatim), and recipe favorites gained their missing review
  surface (the profile's Saved Recipes section + the saved-state link).
  One session basket serves both libraries (diary / meal / workout
  chips). **TOOL-SERVING-TRUTH** (the
  2026-12-10 corrective review): the prefill is the row's DOCUMENTED
  serving only — its recorded serving weight, else its documented
  household serving (the card's `1 tbsp = 14g`); a row that documents
  NO serving is presented as per-100g and the member is ASKED for the
  quantity — never a fabricated 100g posing as a serving
  (`src/lib/nutrition-totals.ts` `documentedServingGrams` is the one
  shared law; a failed fetch shows an honest toast, never a silent
  nothing).
- **Arabic search works across all three libraries** (query-side only —
  zero data is invented or renamed): the shared normalizer
  (`normalizeFoodText` in `src/lib/foods-shared.ts`) strips diacritics,
  unifies hamza/ya/ta-marbuta shapes and the definite article on BOTH
  sides; the DB half (`src/lib/food-catalog-search.ts`) expands an
  Arabic query token into its orthographic variants (definite article ·
  ة↔ه · ى↔ي · hamza-alef shapes, under a bounded budget) and matches
  them against the catalog's `aliases` (where the packs land their
  Arabic names) — so «الكشري», «ملوخيه», «ارز», «اسكندراني» and «مربي»
  all find their rows. The honest scope is stated in the UI: the catalog
  is mostly Latin-named; Arabic-script search matches the documented
  Arabic names (the Egypt/Arab pack first).
- **Workout programs** — structured, ready-to-follow programs for home,
  home-equipment, and gym, from beginner to advanced
  (`src/lib/workout-programs.ts`); each program page's **Start this
  program** button seeds its whole weekly schedule (documented sets/reps
  frozen verbatim) into the Workout Planner's draft — in place, appended
  after anything already built
- **Workout Planner** (`/workout-planner` + the `/ar` mirror — the manual
  meal planner's training twin): build a workout day by day from the
  868-exercise library (in-page server-side search — the full array never
  ships to the browser), edit sets/reps inline, and save the plan to your
  account (tier-capped: the meal planner's own limits translated to days).
  The exercise library's cards and detail pages carry **Add to workout
  plan** buttons that open an inline panel — no navigation, consecutive
  adds, and after each add the success state + the session basket bar
  offer the review destination. Honest prescription law: the library
  documents no sets/reps, so the panel asks (empty fields, disabled
  button); programs carry their own documented prescriptions. Draft lives
  in `mhe:workout-planner-draft` (`src/lib/workout-inplace-add.ts`);
  saves land in the `workout_plans` table (migration 0146) through
  `POST /api/tools/save-workout-plan` and are reviewable in the profile's
  Saved Workout Plans section. The page also carries the §12.19 deep
  reference layer (bilingual, standalone per-tool, visible FAQs, no
  FAQPage schema — `src/lib/content/workout-planner.ts`) plus the tool
  schema layer (WebApplication + Offer($0) + BreadcrumbList + HowTo in
  both languages) — the seventh deep-content tool of the tools family.
  **Save caps are verified, never guessed
  (the 2026-12-11 corrective review):** if the saved-plan count query
  itself fails, the save is refused with 503 "Could not verify limit"
  instead of silently treating the unknown as zero — the same law on both
  planner twins (`save-workout-plan` + `save-meal-plan`), with staff
  unlimited untouched. The planner is reachable from the header's
  Training menu (desktop groups + mobile drawer, EN/AR), the tools hub's
  starting paths, OtherTools, sitemap-commercial, and direct crawlable
  CTAs on the `/exercises` and `/programs` hubs (llms-full.txt carries
  the pair)
- **Free tools** — calorie calculator, BMI, macros, body-fat %, water tracker,
  an interactive meal planner, and the workout planner, each with optional
  email delivery of results (`src/lib/tools-shared.ts` is the single source
  of the tools list). The calculators' result bridge carries the visitor's
  own number as data to the AI meal planner (`?calories=` prefills its
  form — no re-entry downstream).
  Every tool page ends with a "how to use your result" guide strip linking
  the published articles that interpret that tool's number, and each of
  those articles links back to its tool ("try the calculator") from the
  same pair source (`src/lib/tool-article-links.ts`)
- **AI planners** — the AI meal planner and AI workout planner pages are
  public, but AI plan GENERATION is a paid feature: it starts with the
  Premium tier and above (free members and guests get an honest 402 with the
  subscribe CTA — the manual planners and every calculator stay completely
  free). Successful generations draw from the caller's unified monthly
  generation quota and swaps from the unified monthly swap quota
  (`src/lib/memberships.ts` + the quota engine `src/lib/tier-limits.ts` —
  quotas, prices, and tier features live in those single sources, never
  hard-coded here)
- **Blog & comparison hub** — bilingual articles plus focused
  "Alkemos vs …" comparison pages (`/blog`, `/compare`)

### Alkemos Affiliate Store (Amazon Associates, English-only)
- **Curated fitness & nutrition gear** — an Amazon Associates (US) product
  store living at `/affiliate-store` (renamed from `/store` on
  2026-11-26 — the owner's unified `affiliate_store` programmatic name;
  legacy URLs 301 to the new ones): strength and home-gym equipment,
  kitchen and meal-prep tools, body-measurement devices, wearables,
  apparel, and hydration gear. Every product carries original Alkemos
  editorial content (never Amazon copy) and a single purchase unit built
  at render time from the ASIN + the environment's Associates tag —
  tagged links are never stored (`src/lib/affiliate-store-link.ts` is
  the one tag source).
- **English-only by law** — the store is entirely English; there is no
  Arabic mirror and no store link on any Arabic surface (the store's
  governing law: `docs/archive/ALKEMOS-STORE-AFFILIATE-READINESS-AUDIT-2026-11-26.md`,
  live docs under `docs/store/`).
- **Honest compliance, enforced by tests** — the Amazon Associates
  disclosure renders attached to every buy unit; prices, Amazon images,
  and Amazon ratings are absent until the Phase-4 Creators API; halal
  blocklist, claims discipline, image law (absolute ban on women in any
  store image), commission-rates-internal-only, and ASIN/link guards all
  run as publish gates + vitest canaries
  (`src/lib/affiliate-store-guards.ts`).
- **Owner-reviewed catalog (0097)** — products are born
  `review_status=pending`; the owner reviews and publishes from
  `/admin/affiliate-store` (review inbox, category/wave activation,
  StoreLinkVerify, live guard feedback in the editor). Clicks are
  measured with a non-redirecting `sendBeacon` endpoint (zero PII) + GA4
  events; the store ships its own EN-only sitemap family
  (`/sitemap-affiliate-store.xml`).
- **Live product preview in the editor (2026-11-26)** — the admin
  editor (`/admin/affiliate-store/new` and `/[id]`) carries a sticky
  preview panel that mirrors the PUBLIC surfaces (the rail card + the
  product page header: image-or-carved-icon, title, brand, summary,
  editorial score, featured badge, leaf category, the buy-unit state,
  and the honest no-price law) and re-renders on every keystroke;
  an "Open the public product page" button links the real
  `/affiliate-store/{leaf}/{slug}` URL (404 while pending — honest
  pre-publish mirror); `image_url` is validated as a DIRECT image link
  (page/document extensions BLOCK at the guard; an extension-less URL
  warns and the "Verify image" probe requires `content-type: image/*`)
  and every failed image load falls back in place to the category's
  carved icon (`AffiliateStoreProductImage` — no broken-image glyphs
  on any public surface).
- **Public store entrances (2026-11-26)** — the EN homepage carries a
  store discovery section (real category chips from the active tree +
  the featured published-products rail + one CTA to `/affiliate-store`;
  honest-empty until the owner publishes); the header shows a "Store"
  entry on desktop and an "Affiliate Store" item in the mobile drawer —
  both EN-only (`enOnly` flag: they drop out of Arabic menus, store law
  §0); EN content surfaces carry "Recommended gear" entrances wired
  from the `affiliate_store_product_links` bindings — a server rail on
  the equipment hubs and program pages, and a lazy client strip on the
  tool/planner pages (`/api/affiliate-store/suggest`, published-only,
  fail-soft). The Associates tag reaches production through
  `deploy-aws.yml`'s env-sync as a public literal (the
  `NEXT_PUBLIC_SITE_URL` precedent — it is not a secret; see
  `SECURITY.md` §2.1).
- **Public product feed (2026-12-02)** — `GET /affiliate-store/feed.json`
  is the machine-readable product feed (public, no auth, hourly ISR):
  `{ generated_at, count, products[] }` with exactly the ten fields
  per product (`id, title, brand, category, category_slug, summary,
  alkemos_score, url, image_url, published_at`), built from the SAME
  cached store snapshot every public store surface renders from
  (`src/lib/affiliate-store-feed.ts` — no parallel data source, canary-
  enforced). Stable row-UUID ids, internal Alkemos product-page urls,
  the stored Alkemos editorial score as `alkemos_score`, published-at
  descending (missing dates stay null, never fabricated), and
  `image_url` only ever carries alkemos.com-hosted images — anything
  else (today's Amazon-CDN shelf photos included) is the honest empty
  string, never a hotlink. No prices, no Amazon links, no tracking, no
  Amazon ratings anywhere in the feed. An RSS 2.0 mirror of the same
  document lives at `/affiliate-store/feed.xml` (the optional clause —
  one data source, zero duplication). Response headers:
  `Content-Type: application/json; charset=utf-8` +
  `Cache-Control: public, max-age=3600`.

### EVO — the AI coach
- Floating chat widget on every page + a dedicated `/evo` experience, with
  live SSE streaming answers
- 10 messages/day free (subscribers unlimited), memory of goals and
  preferences, and opt-in weekly follow-up emails
- A safety layer answers self-harm / eating-disorder signals with a static
  safe redirect — those never reach a model (`src/lib/evo-safety.ts`); plan
  and swap requests are quota-gated through an intent layer
  (`src/lib/evo-intent.ts`)
- Dispatch telemetry, a frequent-question cache, and a weekly automated AR/EN
  quality eval, surfaced read-only at `/admin/evo-analytics`

### Member food diary
- **Food diary** (`/diary`, signed-in members — the retention engine of
  the nutrition roadmap) — log meals across four periods (breakfast /
  lunch / dinner / snack) with day-by-day navigation and per-day calorie
  + macro totals. Every entry stores its own **frozen nutrition
  snapshot** (the per-100g values the member saw at logging time), so
  later edits to the food library or the open catalog never rewrite a
  logged day — history stays what the member actually ate. The add flow
  rides the unified food search (private library → open catalog → live
  products) and equally accepts a **raw hand-typed food** with no search
  at all; three quick actions: raw add, **copy a full day** onto the
  navigated date, and **frequent-food pins** (the member's own most
  logged foods as one-tap chips, computed from his history only).
  Fully bilingual AR/EN. Storage: `food_logs` (migration 0135) behind
  RLS — the member fully owns his rows (insert/select/update/delete),
  coaches get read-only access over their assigned clients through
  `is_coach_over`, anonymous visitors get nothing (revoked). Data
  layer `src/lib/data/food-logs.ts`; view
  `src/components/views/DiaryView.tsx`
- **Barcode scanning (Wave-3 item F2-ب)** — the diary's add dialog
  carries a scan button: point the camera at a packaged product's
  barcode (EAN-13/EAN-8/UPC-A/UPC-E) and the lookup rides a
  resolution ladder — the member's OWN saved completion of that
  barcode first, then the library-merge map (the merged library
  winner), then the open catalog's own barcode row, then live product
  data (with a hardened closed time window) — a product with
  incomplete data opens the **review-and-complete mini flow** (the
  member confirms the values; they save as his own custom food for
  that barcode, so his next scan resolves instantly). The camera is
  gated on a secure (HTTPS) context with a manual-entry fallback
  always available; codes are normalized UPC-A→EAN-13 on every side
  (one shared law) and server-side format-checked (8-14 digits).
  Custom foods live in `food_custom` (migration 0137 — member-owned
  RLS, no coach policy, anonymous revoked); logged diary rows carry
  the `custom` source. Scanner
  `src/components/foods/BarcodeScanner.tsx` (lazy-loaded); data layer
  `src/lib/data/food-custom.ts`
- **Meal-photo scanning (Wave-3 item F2-ج — paid memberships)** — the
  diary's add dialog carries a camera button: photograph a whole
  meal and the AI decomposes it into editable food components. The
  feature is **exclusive to paid memberships** (premium / pro /
  coaching — non-eligible members see an honest upgrade card linking
  the memberships page, never a hidden button), with an **independent
  daily quota** that renews every day and a platform-wide monthly
  operations cap that blocks even when individual slots remain (both
  enforced ATOMICALLY by the `enqueue_meal_scan` RPC — migration
  0138: an advisory lock serializes every enqueue, successful +
  in-flight scans both count, a failed scan releases its slot, and a
  double click returns the same job). Three anti-hallucination
  defenses ride the pipeline: strict bounded schema validation, then
  **grounding** (any component matching the curated library or an
  exact catalog row gets the VERIFIED per-100g values in place of the
  model's estimate), then a **human-in-the-loop review sheet** — the
  member edits grams, removes or swaps any component with a
  documented food, and nothing saves without the explicit confirm.
  The photo is compressed on the member's device, uploaded to a
  private transient bucket, and **deleted the moment processing
  completes** (never stored permanently — the privacy line in the
  sheet says exactly that). Analysis is asynchronous through the AI
  job queue (a finished-but-unsaved scan is recovered automatically
  on the next visit). The AI call rides a dedicated **vision chain**
  (free-tier vision models only — the transport was extended for
  images while every existing text path stays byte-identical). Core
  `src/lib/meal-scan.ts`; schemas
  `src/lib/ai/schemas-meal-scan.ts`; panel
  `src/components/diary/MealScanPanel.tsx`; ops kill switch
  `MEAL_SCAN_ENABLED=0` pauses the feature without a deploy
- **Nutrition-label scanning (Wave-4 item F2-د — paid memberships)** —
  the diary's search field carries a label button: photograph a
  packaged product's nutrition panel and the AI reads the PRINTED
  values — the product name (Arabic + English when the label carries
  both), brand, barcode digits, the serving line (size + g/ml unit)
  and the macro columns (per-100g, per-serving, or both). The extracted
  draft lands in a **human-in-the-loop review sheet** where every value
  is editable and honestly labeled («printed on the label» vs
  «derived from the per-serving values» when the label only prints
  per-serving) — the member reviews, edits and explicitly confirms,
  and the result becomes **his own custom food** (`food_custom` — the
  barcode completion law), with the diary's add dialog opening
  prefilled for an immediate log. Anti-hallucination defenses: strict
  bounded schema validation (the plan's literal ranges — calories
  ≤5,000/100g, macros ≤100g/100g, serving ≤5,000 g/ml) plus the
  post-derivation re-check (a per-serving lie that only appears after
  division is refused), plus the mandatory review — the label's
  printed panel is the declared truth, so no library grounding REPLACES
  it. The member-edited values are re-validated with the SAME bounds
  family after the edits and before the save (a typed 99,999 kcal is
  refused, named in both languages — belt-and-braces: the record
  builder throws above-bound and the DB CHECKs of migration 0140 guard
  every new write), and the member-reviewed **fiber is saved with the
  custom food and frozen into the diary's daily nutrition snapshot**
  (the compose form carries a fiber field, prefilled from the sheet). The photo rides the SAME private transient bucket as meal
  photos and is **deleted the moment processing completes**; analysis
  is asynchronous through the AI job queue with automatic recovery of
  a finished-but-unsaved read. Eligibility and quota: the feature is
  exclusive to paid memberships and draws from the **shared
  image-scan budget** (2/day + 900/month platform-wide, counting meal
  AND label scans together — enforced atomically by the
  `enqueue_image_scan` RPC, migration 0139). Core
  `src/lib/label-ocr.ts`; schemas
  `src/lib/ai/schemas-label-ocr.ts`; panel
  `src/components/diary/LabelOcrPanel.tsx`; ops kill switch
  `LABEL_SCAN_ENABLED=0` pauses the feature without a deploy
- **Meal ideas from remaining macros (Wave-4 item F2-هـ — paid
  memberships)** — the diary's quick-actions row carries an ideas
  button: the member picks the meal period, and the AI suggests
  1-3 meals sized to **what's left of today's calories and macros**
  (computed server-side from his own diary rows against his
  committed nutrition plan's targets — or his questionnaire's
  computed targets when no plan exists, honestly labeled in the
  sheet). Every suggested item is **grounded to a documented
  library/catalog row before it reaches the member** — the schema
  does not even accept model macros (the anchored row's per-100g is
  the only source of numbers; an unanchored item is dropped), and
  the platform's existing dietary-constraint gate
  (`plan-ai-validation` — halal, keto/low-carb/vegetarian/vegan
  token tables, keto carb ceiling on the anchored row's REAL carbs,
  allergies, clinically prohibited foods) checks every item AND
  every idea title/reason. The ideas land in the SAME
  human-in-the-loop review sheet (pick one idea, edit grams, remove
  or swap items with documented rows) — **nothing saves without the
  explicit confirm** (no direct save anywhere). Honest surfaces:
  no nutrition targets on file → the «generate a plan first»
  guidance; targets already met → the friendly depleted answer (no
  job, no quota, no AI call); remaining-budget law — each idea's
  computed calories fit `[50, min(2000, 1.25×remaining)]`. Quota:
  the feature is **paid-membership** and draws from the **unified
  monthly swap quota** (the meal family — one budget for meal swaps
  AND meal ideas, success-only: a failed request never burns a
  unit, and the depleted answer burns nothing; enforced by
  `checkSwapQuota` at enqueue and recorded by the runner into
  `plan_swaps` with migration 0110's UNIQUE `job_ref`). Analysis is
  asynchronous through the AI job queue (a finished-but-unsaved
  result is recovered automatically on the next visit) on the
  standard rotated TEXT ladder. Core `src/lib/meal-ideas.ts`;
  schemas `src/lib/ai/schemas-meal-ideas.ts`; panel
  `src/components/diary/MealIdeasPanel.tsx`; ops kill switch
  `MEAL_IDEAS_ENABLED=0` pauses the feature without a deploy
- **Serving options + micronutrients (Wave-2 item F1-ب)** — when a picked
  search row carries household servings (cup / spoon / piece / pack —
  the catalog's own `servingOptions`), the add dialog shows a serving
  selector that resolves the choice into grams and feeds the SAME
  per-100g scaling; the prefill law is TOOL-SERVING-TRUTH (2026-12-10
  corrective review): the row's documented serving only
  (`documentedServingGrams` — `defaultGrams`, else the first documented
  household option); a row documenting none leaves the amount to the
  member (never `?? 100`). Rows carrying micronutrients render a **neutral
  micros panel** (the 18 nutrients the open catalog carries — values as
  the row said them, units attached, source + accuracy tier documented,
  and zero judgmental warnings — adherence stays the member's own
  judgment); the panel scales live with the gram amount, the picked
  record freezes into the log's snapshot (jsonb, no schema change), and
  every logged row with frozen micros has an info peek. Components
  `src/components/foods/ServingOptionsPicker.tsx` +
  `src/components/foods/MicrosPanel.tsx`; engine `src/lib/nutrition-totals.ts`
  (`MICROS_18` / `scaleMicros` / `servingGramsFor`). The coach plan editor
  gets the same pair: serving chips under the amount cell (one tap writes
  the grams through the existing recalc path) and a per-item micros peek
  — display only, nothing persists into the plan item
- **The Egyptian/Arab curated food pack (Wave-4 item F3-ج — CC0)** — the
  platform's own authored pack of common Egyptian/Arab foods now lives
  inside the open catalog as tier-1 curated rows (`source=
  curated_egypt-arab-foods`, region EG), so the diary's unified search
  finds the iconic everyday dishes and staples the imported databases
  never covered — koshari, foul medames, taameya, hawawshi, the mahshi
  family, fatta, molokhia with chicken, macaroni bechamel, kofta/kebab,
  shawarma, Alexandrian liver, mombar, feteer meshaltet, sayadia, the
  sweets (basbousa, kunafa, umm ali, qatayef, kahk…) and the regional
  beverages (karkade, tamar hindi, sobia) — each row carrying its
  Arabic + English names, household serving portions, and (where the
  source had them) micronutrients. Every value is **documented-source**
  (never invented): verbatim rows from the platform's nutrient
  reference, USDA-published equivalents, and ingredient-level computed
  compositions for the dishes (the full per-row recipe ledger lives in
  `scripts/food-catalog/data/curated/EGYPT-ARAB-PACK.md`). The pack is
  **CC0 — authored with the platform's ownership** (zero rows copied
  from ODbL sources; Open Food Facts served only as an independent
  verification reference on a live sample), halal-screened with the
  store's own forbidden-words law, and ships as a data-only migration
  into `food_catalog` while also riding the catalog build line for
  every future rebuild. Authored core `src/lib/egypt-food-pack.ts`
  (the single source of truth — the pack JSON and the migration are
  projections of it, canary-pinned); generator
  `scripts/food-catalog/egypt-pack.ts`
- **Data credits page (`/data-credits` + `/ar/data-credits` — approved
  gate D-4, executed SITE-CONTENT-SYNC 2026-12-05)** — the public
  attribution page for the open-data layers behind unified food search:
  the ODbL-1.0 attribution statement (copyable), the per-source license
  table (USDA FoodData Central · Health Canada CNF · Open Food Facts ·
  curated regional packs), the CC0 Egyptian/Arab pack note, and what the
  two layers mean for the numbers members log. Content module
  `src/lib/data-credits-content.ts` — the public rendering face of
  [`LICENSES-DATA.md`](./LICENSES-DATA.md) (the internal ledger stays the
  authority; both change in the same frame). Pages:
  `src/app/(en)/data-credits/page.tsx` (EN canonical) +
  `src/app/(ar)/ar/data-credits/page.tsx` (AR mirror); discovery: footer
  link, cross-links from /foods/methodology, both llms guides, and the
  pages sitemap. No source-project tokens on any user-facing surface (the
  fifth constraint)
- **Adaptive TDEE engine (Wave-5 item F5-أ — the analytics wave opens)** —
  the pure math behind honest calorie adaptation: a time-adjusted
  **weight-trend EMA** over the member's own weigh-ins (a gap of days
  weighs MORE than a single day), and an **observed TDEE** computed from
  what he actually logged — average calories minus the trend's energy
  equivalent — over a trailing 21-day window, clamped to a safe band.
  The engine reports an honest **«calibrating»** state with its exact
  missing counters (logged food days / weigh-in days / span) until the
  documented readiness thresholds are all met — it never fabricates a
  TDEE below them. It also computes the weekly adjustment
  **recommendation** math: a proposed calorie target clamped to the
  current baseline ± a hard weekly cap, with the member's protein pinned,
  a fat floor, fiber per-thousand-kcal, and carbs absorbing the
  exact remainder — the announced calories always EQUAL the macros'
  own 4/4/9 sum, and when the pinned protein + fat floor cannot fit
  the level the engine either lifts it (flagged, never past the weekly
  cap) or refuses honestly with the blocking arithmetic — never a
  fudged value. Calendar-impossible dates (Feb 30, non-leap Feb 29)
  are refused outright, and the row feeds drop them instead of
  normalizing them into a different real day. A pure value; nothing
  anywhere auto-applies it (the member-facing card with the
  explicit-accept press + audit log is the next wave item F5-ب). The
  engine is a zero-dependency, side-effect-free
  module (`src/lib/nutrition/adaptive-tdee.ts`) fed by two pure row
  adapters over existing tables: weigh-ins from `progress_entries`
  (created_at → UTC calendar day — the repo's unified time law) and
  calorie days summed from `food_logs` (the frozen snapshots'
  denormalized calories); the general calculator
  `src/lib/fitness-math.ts` stays byte-untouched. Canary
  `src/lib/__tests__/adaptive-tdee-f5a.test.ts` pins every reference
  case: calibration states, the ready equation, both clamps, time-gap
  weighting, the partial-day bar, the same-day dedup law, the
  recommendation math (caps, pinning, floors, the exact 4/4/9 sum,
  the flagged lift, the honest refusals, determinism, purity), and
  the calendar law (leap years, impossible days)
- **The weekly goal-adjustment card (Wave-5 item F5-ب)** — the member's
  weekly check-in surface over the adaptive engine: a recommendation
  card on the diary that proposes adjusting his daily calorie/macro
  targets (±200 kcal) from what he ACTUALLY logged and weighed, and
  absorbs every side of the engine's outcome honestly — the valid
  proposal (protein pinned, the exact-sum macros), the flagged
  feasibility lift (explained, never past the weekly cap), the four
  refusal reasons with their blocking arithmetic, and the honest
  «قيد المعايرة» state with the exact missing counters. **Nothing is
  ever applied automatically**: acceptance takes TWO explicit presses
  (the button, then a confirm dialog restating the exact numbers), the
  POST body carries no numbers (everything is recomputed server-side
  at the moment of the press), and the accepted change lands in an
  append-only audit ledger (`nutrition_goal_adjustments`, migration
  0143) with its full provenance — baseline before, applied target
  after, the window's TDEE and trend, the readiness counters, and the
  whole outcome snapshot. Acceptance is gated to **once a week at
  most** (a rolling 7-day cooldown, enforced atomically by an
  advisory-locked RPC so parallel presses can never race through), and
  a **calorie-safety law** rides the whole path: a recommendation
  below 800 kcal/day is never presented as an ordinary adoptable
  recommendation — the card shows it read-only with the
  specialist-supervision guidance, and both the route and the atomic
  door refuse it structurally. An accepted adjustment becomes the
  member's effective target (the target ladder's new rung 0 — the
  diary, the meal-ideas budget and next week's proposal all rebase
  from it), and his coach sees the very same card, read-only, on the
  client page. Server core `src/lib/nutrition/weekly-card.ts` + the
  client-safe slice `weekly-card-shared.ts` (the single source for the
  7-day cooldown and the 800-kcal floor), routes
  `/api/my/weekly-adjustment` (GET card + POST accept) and
  `/api/coach/weekly-adjustment` (the coach's read-only copy). Canary
  `src/lib/__tests__/weekly-card-f5b.test.ts` pins all four
  acceptance criteria, the outcome absorption, the safety law, the
  ladder rung and the zero-auto-application proofs.
- **Coach client analytics (Wave-5 item F5-ج)** — the coach's client
  page (`/coach/[clientId]`, overview tab) gains a read-only analytics
  panel of four widgets, all computed from the client's OWN logged
  data: **logging adherence** (distinct logged days out of the
  trailing 7, with a 7-cell weekday strip — an unlogged day renders as
  an empty day, never a measured zero), the **weight EMA trend** (the
  adaptive engine's own series with a pure-SVG sparkline, latest scale
  and smoothed trend, and the weekly kg rate surfaced only once the
  engine's readiness thresholds are met), the **weekly calorie bank**
  (the trailing 7-day balance vs the target × 7, with per-day bars and
  the honest note that unlogged days count as zero consumption — read
  next to adherence), and a **micronutrient summary** (per logged day
  averages from each logged row's own frozen snapshot, scaled by the
  ×grams/100 law — a nutrient no logged row carries is absent from the
  display, values neutral with no verdicts). The panel writes nothing
  anywhere: the coach route `/api/coach/widgets` (GET only — no POST
  exists) verifies the coach-over relation server-side before the
  first read, the feeds are two parallel capped indexed queries (60-day
  window, row cap 5000), and the effective target rides the same
  ladder as the weekly card (an accepted adjustment overrides the
  plan/questionnaire rungs; no target → the honest guidance state, no
  window math). Fully bilingual AR/EN. Server core
  `src/lib/nutrition/coach-widgets.ts` + client-safe slice
  `src/lib/nutrition/coach-widgets-shared.ts` (the pure
  window/bank/micros math) + view
  `src/components/coach/CoachWidgets.tsx` — an addition-only mount on
  the coach client page (zero modification of any existing coach
  surface). Canary `src/lib/__tests__/coach-widgets-f5g.test.ts` pins
  all four acceptance criteria.
- **Data export + food-table import (Wave-5 item F5-د)** — the
  platform's data-ownership surfaces, all built on ONE export core
  (`src/lib/nutrition/data-export.ts` — the same builder for every
  caller, no separate math): the **member's own-data CSV export** (one
  button on the diary's quick actions — `/api/my/export` exports the
  session's OWN rows only: no client parameter exists on the path at
  all, rate-limited 10/hour) and the **coach's client report** (one
  button under the analytics widgets on the coach client page —
  `/api/coach/export` behind the same server-side coach-over gate as
  the F5-ب/F5-ج routes, rate-limited 30/hour). Both answer ONE
  RFC-4180 CSV (UTF-8 + BOM so Arabic opens correctly in Excel, CRLF,
  every field honestly escaped) covering the whole food diary + every
  progress measurement in a single file — a unified `record_type`
  column distinguishes the two record families, and the values are
  exported EXACTLY as stored (the row's own denormalized macros —
  never re-derived from any food table, so history stays what was
  eaten). No bulk/admin-wide export surface exists anywhere (one owner
  per file — the risk-R11 law). The export reads are PAGED through
  the server's response cap (`.range()` pages of 1000 with the uuid
  tie-breaker — a member with rows beyond Supabase's default max-rows
  loses ZERO records), a failed DB read answers an honest 502 JSON
  (never a header-only "success" file), and every TEXT cell carries
  the Excel formula-injection guard (a leading `= + - @` tab/CR gets
  the apostrophe prefix at CSV-render time ONLY — the stored data is
  never modified). The **staff food-table import** rides
  the same wave: `/api/coach/food-import` (POST, staff-gated:
  admin + coach — the plan's «للإدارة/المدرب», rate-limited 5/hour,
  500-row and 256KB caps — the size measured in UTF-8 BYTES before any
  parsing, with a pre-read Content-Length guard on guaranteed-overflow
  bodies) validates every CSV/JSON row against the
  catalog schema (the build pipeline's own csv-food-parser laws adapted
  into `src/lib/food-import-parser.ts`) and imports ATOMICALLY: any
  row error, id conflict or barcode conflict → the whole file is
  rejected with the full honest error list and ZERO rows inserted; the
  CSV scanner is STRICT RFC 4180 (an unclosed quote, a quote inside an
  unquoted field or stray content after a closing quote is a structural
  refusal with its line number — malformed files are rejected, never
  silently repaired into garbled rows), and the conflict checks are
  FAIL-CLOSED (a conflict query that itself ERRS answers 502
  `conflict_check_failed` with zero inserts — unverified conflict-freedom
  is never assumed). A fully-valid file lands as ONE batch into
  `food_catalog` tagged
  `source='staff_import'`, `accuracy_tier=1` (hand-curated), default
  region `EG` (per-row overridable). `perServing`-basis rows are
  honestly REJECTED (the runtime catalog reader treats every
  non-'serving' basis as per-100g — a per-serving row would display
  its per-serving macros as per-100g). Zero user-record import exists
  (the accepted schema is food columns only — decision 03 §1-14). The
  admin UI home is `/admin/food-import` (bilingual, with the file
  picker + the honest accept/reject outcome panel). Canaries
  `src/lib/__tests__/data-export-f5d.test.ts` (72) +
  `src/lib/__tests__/data-export-routes-f5d.test.ts` (28) pin all
  three acceptance criteria (owner-exclusivity + rate limits · zero
  user-record imports · the honest accept/reject) plus the five
  review-fix rounds (byte caps · read-error honesty · paged full
  export · the Excel injection guard · the UTC stamp law) and the
  review-continuation round (strict RFC-4180 quotes · fail-closed
  conflict reads).
- **Member nutrition profile + diary-pattern learning (Wave-5 item
  F5-هـ, with the F4-هـ feed)** — the member's own nutrition summary
  page `/nutrition-profile` (nav entry right after the food diary, in
  both languages): four sections, all computed from the member's OWN
  logged data — **the weight EMA trend** (the adaptive engine's own
  series with the same pure-SVG sparkline the coach panel renders),
  **logging adherence** (the same trailing-7-day window and weekday
  strip as the coach widgets — one adherence law across every
  Wave-5 surface), **the member's frequent foods** (grouped on each
  logged row's own frozen name over the 60-day feed window, ranked by
  the habit signal — distinct logged days — with the log count, the
  mean portion and the honest calorie share next to it), and
  **state notes** (where the daily target came from on the ladder, the
  engine's calibration counters, the last logged day). The page links
  the plan's two follow-ups: the **next plan** (a CTA into the plans
  surface) and the **coach chat** (the WhatsApp CTA renders only when
  the same server-gated `/api/my/coach-whatsapp` answers a number —
  active subscription + assigned coach + a saved number, zero
  duplicated gating). Read-only by design: the route
  `/api/my/nutrition-profile` (GET only) builds for the SESSION
  identity alone — no client parameter exists on the path at all, and
  no target → the honest guidance card (the target is the bar — the
  page shows the way to a target instead of partial numbers). Server
  core `src/lib/nutrition/member-profile.ts` + client-safe slice
  `src/lib/nutrition/member-profile-shared.ts` + view
  `src/components/views/NutritionProfileView.tsx`; canaries
  `src/lib/__tests__/member-profile-f5h.test.ts` and
  `src/lib/__tests__/member-profile-routes-f5h.test.ts`. The same
  frame closes the
  **F4-هـ feed**: the weekly evo-learning runner now also reads the
  food diaries (`food_logs`, newest-first capped read, grouped per
  member per day) and the pure `buildE1DraftsWithDiaries` merges plans
  + diaries into the E1 buckets of `evo_nutrition_patterns`
  (migration 0080 — zero new schema): `food_frequency` rows carry
  `logs` (distinct member-days — a food logged 5× in one day counts
  one day) alongside `plans`, `calories_by_goal` blends ONE sample per
  member (the mean of his ≥3 usable logged days, goal-keyed by the
  same fitness-survey map, unknown-goal members contribute foods only)
  under the same honesty floors, and the injector's wording follows
  the data honestly (rows carrying diary signal say the knowledge
  comes from plans AND real diaries; plan-only rows keep the original
  wording — never a claimed source). ZERO PII ever enters the
  patterns (only goal classes, normalized food names and numbers — the
  table's aggregate-only posture, canary-pinned). Canary
  `src/lib/__tests__/evo-diary-patterns-f5h.test.ts` pins the feed
  end-to-end (the runner reads food_logs and writes the merged E1
  drafts) plus the zero-PII law and the zero-regression equivalence
  (no diary rows → exactly the previous emission). The
  plan-quality sample measurement (F4-هـ criterion 3) is a committed
  dispatch-only harness — `scripts/nutrition/diary-knowledge-sample.mts`
  via `.github/workflows/diary-knowledge-sample.yml` (a fixed sample
  of contexts × draws per arm, through the REAL generation + audit
  path: mean calorie drift, critical findings, familiar-food share —
  the harness reports, it does not gate).

### Memberships
Four tiers — Free, Premium, Pro, Coaching — with TWO unified monthly AI
quotas, a subscriber feature (the 2026-11-14 orders): plan generations
(nutrition + workout from ONE quota; only successful generations count —
failed attempts and edits never burn quota) and swaps (meal + exercise
from ONE quota), fully independent of each other, renewed on each
subscription's own cycle (parallel-entitlement engine: early renewal
extends the same row and never resets remaining quota; an upgrade runs
beside the old subscription — both benefit, nothing paid is ever lost,
`src/lib/tier-limits.ts`); saved-results capacity and export on top. Free
keeps the full free product (tools, libraries, content, EVO chat
10 messages/day) — generation and swaps start with Premium, and quota
exhaustion offers renewal/upgrade through the existing /checkout path
(`renewalCheckoutUrlFor`/`upgradeCheckoutUrlFor` in `src/lib/memberships.ts`).
Prices, quotas, and tier features are defined in a single source:
`src/lib/memberships.ts` + the quota engine `src/lib/tier-limits.ts` (the
aggregate resolver: `src/lib/membership-tier.ts`). Every paid tier carries
a 7-day conditional refund (no-features-used, ledger-based —
`src/lib/refund.ts`).

### Notifications
- **Member bell** (`src/components/NotificationBell.tsx`) — per-user rows in
  `notifications`, localized at display time from the structured payload;
  clicking deep-links to the linked item
- **Staff bell** (`src/components/AdminNotificationBell.tsx`) —
  `admin_notifications` routed per coach
- Structured emits carry event-identity keys with dedup guards — double-clicks
  and retries never double-fire

### Support tickets (member ↔ coach ↔ admin, bilingual)
- **Member tickets** (`/support`, signed-in members —
  `src/components/views/SupportView.tsx`) — open a ticket (server-side
  priority routing: an active coaching subscription → high priority) and
  reply in a thread dialog. **SUPPORT-TICKETS-UI-REPAIR (2026-12-24):**
  sending a reply is EXCLUSIVELY the visible «إرسال / Send reply» button
  (Enter just types), a failed send rolls back honestly (optimistic
  bubble removed, draft restored, error toast), and refreshes after the
  first load update silently — an auth event or background reload can no
  longer collapse the view and destroy the typed reply.
- **Coach client-support inbox** (`/coach/support`,
  `src/components/views/CoachSupportView.tsx`) — every assigned client's
  ticket in one inbox (polls in the background WITHOUT collapsing the
  open thread; the reply draft survives every poll cycle; deep links
  `?ticket=<id>` auto-open the announced thread).
- **Coach → site support** (`/coach/help`, `src/components/views/`
  `CoachHelpView.tsx`) and the **admin mirror** (`/admin/coach-support`,
  `src/components/views/AdminCoachSupportView.tsx`) — the platform-side
  channels (wallet / activation / ads / public pages); the admin replies
  from a textarea (Enter = newline) and his draft likewise survives the
  background refresh.
- **Shared hardening:** every Radix dialog in the app is bounded by the
  dynamic viewport (`max-h-[calc(100dvh-2rem)]` + internal scroll —
  `src/components/ui/dialog.tsx`) so no popup can exceed the screen on
  mobile or desktop, and the auth context emits a reference-stable
  profile (content-equality gate in `src/lib/profile-equal.ts` +
  `onAuthChange`) so token refreshes no longer re-trigger data-loading
  effects app-wide. Storage: `support_tickets` + `ticket_messages`
  behind RLS; regression canaries:
  `src/lib/__tests__/support-tickets-regression.test.ts` +
  `src/lib/__tests__/profile-equal.test.ts`.

### For coaches (B2B)
- **Client dashboard** — lifecycle filters and per-client management
  (overview, subscription, plans, AI plans, questionnaires, progress); every
  staff surface shows the effectively-active subscription first with honest
  status badges
- **AI plans with gated quality** — generation draws from the client's own
  balance (ownership-checked); the nutrition generator computes all
  calories/macros server-side (Mifflin-St Jeor BMR → activity TDEE → goal
  adjustment) and re-enforces them on the parsed output. Every AI payload —
  full plans and every regeneration level — passes a mandatory validator
  (calorie targets, bounded real numbers, recomputed totals,
  food-library-grounded estimates) with one named-reason repair retry before
  an honest fallback (`src/lib/plan-ai-validation.ts`,
  `src/lib/plan-food-grounding.ts` + its merged successor
  `src/lib/plan-food-grounding-v2.ts` — F4-أ: the curated library stays the
  tier-0 anchor, and names it misses now anchor to the warmed in-memory
  open-catalog index through the same ranked tiers). The coach picks the diet type
  (balanced / keto / low-carb / vegetarian / vegan) before generating —
  `src/lib/diet-types.ts` is the shared contract. Every meal may carry up to
  two validated whole-meal alternatives (owner directive #2 — same item
  constraints and keto laws as the primary meal, recomputed totals), shown
  in the member plan view, the coach editor and the print export; meal
  titles are a saved contract (the 2026-10-25 base-title set in
  `src/lib/ai-local.ts`, written by `canonicalizeMealTitles` and read back
  by `detectMealSlot`, which reads both the stored «سناك» and the MSA
  light-meal label «الوجبة الخفيفة» as the same slot) and the member surfaces show the snack slot as the
  MSA «الوجبة الخفيفة» through the render-time-only presenter
  `src/lib/meal-title-display.ts` (never persisted; coach/admin editors
  keep the stored title); workout plans keep their AI-written overview /
  weekly volume / progression, ship
  a deterministic multi-week training-intelligence stamp (WOR-7: a 4-week
  periodization wave — base / loading / peak / week-4 deload — per-muscle
  weekly volume bands, warm-up & cool-down contract, and a goal-keyed
  cardio prescription; server math via `src/lib/workout-periodization.ts`,
  attached to every AI and local-fallback generation, rendered in the
  member plan view, the coach editor and both print exports), and a
  critical independent-audit finding (injury-unsafe pick, home-equipment
  mismatch) raises a needs-review banner on the plan instead of being saved
  silently. The audit's exercise lookup is world-agnostic (it resolves every
  exercise in the full library to learn its TRUE equipment, level and slug —
  so a barbell/cable/machine exercise inside a HOME client's plan surfaces
  as a critical finding instead of silently passing, GAP-19 of the
  operational test plan), rides BOTH generation paths (AI chain and local
  fallback — one attachment, `attachIndependentWorkoutAudit`), and a
  word-level gym-equipment name belt (Barbell/Cable/Machine/Smith —
  Arabic or Latin) fires the same finding even when no library entry
  matches, while the image/link enrichment keeps its client-world
  equipment honesty. AI plans also carry observable generation provenance
  (INF-4): the provider chain tags every answer with a quality tier, and a
  plan answered by the chain's small/last-resort tail models is badged
  «موديل ذيل — راجع العمق» in the coach's plan modal (the serving
  model/provider are persisted on the plan content) — plus the structured
  plan tasks sample at aligned low temperatures (INF-9: 0.5-0.6, rollback
  via `AI_ROUTER_MODE=legacy`)
- **Durable swaps** — every swap kind (meal / item / exercise) on every
  surface survives a closed tab: the queue runner materializes the gated
  replacement straight into the plan row, with enqueue-time and runner-time
  ownership verification. Exercise swaps honor the client's training
  location and experience level (from the fitness questionnaire) — home
  clients get home-equipment substitutes and beginners never draw advanced
  moves
- **Plan editor** — a food-library combobox over `/api/food-search`, one pure
  recompute chain for every edit (`src/lib/nutrition-totals.ts`), a separate
  calorie-target control that regenerates the plan when the change exceeds
  the consistency band, and verified draft/plan deletion
- **Unified food search** (`/api/food-search` — openCalory review Wave-1 items
  F1-أ + F1-ج) — the search behind the meal planner, the coach plan editor and the
  free tools reads THREE layers in a strict tier order: the private Alkemos
  library first, then the open food catalog (`food_catalog` — 147k ODbL rows,
  trigram-indexed names via PostgREST public read), then live Open Food
  Facts. A four-channel dedup engine (barcode / canonical name key /
  token-similarity + macro affinity / tier ladder —
  `src/lib/food-catalog-search.ts`) guarantees the merged results carry no
  duplicate food: a catalog or OFF row that duplicates ANY library food is
  dropped (the library's values stay canonical). The external layers ride
  the first page only, run in parallel (the response waits
  max(catalog, off), never the sum), fail silently (a down external source
  never breaks the search), and expose their timing per half through a
  `Server-Timing` header (local/external/off/fallback/total). Catalog rows
  carry additive optional fields (barcode, micronutrients, serving options,
  brand, tier) — the historical response contract is unchanged for existing
  consumers. The live OFF half is hardened (F1-ج): its whole operation —
  connect, headers and body parse — lives inside ONE closed 2.5s window that
  leaves zero pending timers, and when OFF FAILS (transport error, non-2xx,
  or the deadline — never an honest empty answer) the catalog stands in for
  it: the catalog layer's kept cap widens to the full over-fetched budget,
  plus one bounded compensating fetch when the first budget was the binding
  constraint — an OFF outage can never thin a search page, lose local
  results, or hang the response past the window. The OFF User-Agent policy
  is preserved verbatim, and a failed half is observable live via
  `off;dur=…;desc="failed"` in Server-Timing
- **Wallet system** — fixed per-client activation pricing paid to the
  platform, receipt-reviewed top-ups (InstaPay / Vodafone Cash / PayPal),
  activation gated on sufficient balance
- **Public coach pages** — claimable slug, landing editor, certificates
  (`/coaches/[slug]`), with admin approve/reject and on-demand cache
  invalidation
- **Affiliate program** — commission on referred subscription payments,
  minimum payout, holding period, automatic reversal on refunds
  (`src/lib/affiliate-engine-server.ts`)

### Site coaches (B2C) & the admin platform
- Every coach is `site` (platform-employed) or `b2b` (independent business) —
  one-tap toggle in the admin roster; site coaches follow up platform
  members 1↔1 through a dedicated assignments surface
- **Admin panel** (`/admin`, admin-only): unified client roster with
  role/lifecycle filters, finances (site money vs coach money), payments and
  the refund console, blog CMS, coach-system center, wallets, leads,
  referrals, saved results, EVO analytics, admin-editable site copy
  (`/admin/site-content`), and local EGP pricing
- **Payments** — PayPal (create / capture / webhook, idempotent capture) plus
  manual review (InstaPay / Vodafone Cash / bank transfer); the Egyptian
  manual rails display an auto-converted EGP twin refreshed daily from
  ExchangeRate-API by a scheduled workflow (`src/lib/local-prices.ts`)
- **Dual-currency price display (site-wide)** — every price surface shows
  USD first with its EGP equivalent beside it («$14.99 أو 830 جنيه مصري» /
  «$14.99 or 830 EGP»): landing, memberships, coaching, checkout (including
  the PayPal total, where the twin is labeled indicative — the charge stays
  USD), about, comparison tables, the affiliate page and the coach app
  (`src/lib/egp-display.tsx` + `src/components/egp/EgpTwin.tsx`). One shared
  client reader reuses the daily ExchangeRate-API layer — one
  `/api/local-prices` request per page load, no parallel conversion system,
  and zero changes to any charge amount or transaction currency; the
  manual rails keep the exact locked EGP transfer figure. Governing report:
  `docs/DUAL-CURRENCY-DISPLAY-2026-11-13.md`

### AI-agent surface — read-only agent tools (agent readiness)

What it is: the machine-facing surface that lets AI agents (search
assistants, IDE agents, in-browser assistants) DISCOVER and QUERY the
platform's public data without scraping pages — shipped first-party with
no third-party service (Phase 576; hardened + content-signal corrected
by the Phase-576 corrective review; governing reports:
`docs/archive/CLOUDFLARE-AGENT-READINESS-2026-12-11.md` +
`docs/archive/CLOUDFLARE-AGENT-READINESS-CORRECTIVE-2026-12-11.md`):

- `/.well-known/search?q=…` — the "Search for Agents" endpoint: one
  query, Markdown (or JSON by `Accept`) results across foods,
  exercises, programs, tools, plans and pages, every row with its
  English + Arabic source URL. Backed by `src/lib/agent-search.ts`
  (local data only — no DB, no egress).
- `POST /api/mcp` — a stateless MCP server (JSON-RPC 2.0, streamable
  http) with read-only tools (`search_foods`, `get_food`,
  `search_exercises`, `get_programs`, `get_diet_plans`,
  `get_memberships`, `get_tools`, `search_site`, `get_llms_index`);
  definitions + dispatch in `src/lib/mcp-server.ts`. **Every tool is
  `readOnlyHint` — there is no write surface and no member action**
  (purchases, plan generation and diary stay on the authenticated
  website, as declared in `/auth.md`). The endpoint is guarded against
  abuse (corrective review): a per-IP rate limit, a hard request-body
  size cap and a JSON-RPC batch cap — constants live in the route and
  `mcp-server.ts`; legitimate agents (initialize + tools/list + a few
  tools/call) sit far below every cap.
- Discovery family: `/.well-known/mcp/server-card.json` (+ the
  `server-cards.json` / `mcp.json` aliases), `/.well-known/api-catalog`
  (RFC 9727 linkset), `/.well-known/agent-skills/index.json` +
  `SKILL.md` (how to use the tools + citation rules), the `Link`
  response header on every public page (RFC 8288), the
  `agent:endpoint`/`agent:instructions` meta pair, and the
  `Content-Signal` line in `robots.txt` — whose values declare the
  site's AI-content policy: search indexing allowed and
  retrieval-grounded answers with citation allowed; **AI training NOT
  permitted** (`ai-train=no` — no training consent exists; the value
  is an owner decision, documented in the corrective report).
- In-browser WebMCP: `src/components/webmcp-tools.tsx` registers the
  same read-only search tools with `navigator.modelContext` when the
  browser supports it (feature-detected no-op otherwise).

How to use: point any MCP client at `https://alkemos.com/api/mcp`, or
just fetch `https://alkemos.com/.well-known/search?q=protein`.

---

## 🏗️ Architecture at a glance

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| UI | React 19 · Tailwind CSS 4 · shadcn/ui |
| Language | TypeScript 5 (strict) |
| Database | Supabase — Postgres, Auth, Storage, Row Level Security |
| AI | OpenRouter · Groq · NVIDIA NIM · Gemini · Cloudflare Workers AI + Tavily/Exa search — one unified layer (`src/lib/ai-provider.ts`) |
| Payments | PayPal + manual review rails |
| Email | Brevo REST API |
| Charts | Recharts (lazy-loaded) |
| Testing | Vitest + Testing Library |
| PWA | manifest + service worker (installable) |
| Origin | AWS Lightsail — PM2 + Caddy |
| Edge | Cloudflare (DNS, TLS, cache, rate limiting) |

### Repository layout

```
alkemos/
├── src/
│   ├── app/                    # Next.js App Router — public site, /ar Arabic
│   │                           #   mirror, authenticated member area, /admin,
│   │                           #   and /api routes
│   ├── components/             # Page-level views, shadcn/ui primitives,
│   │                           #   shared components (header, footer, EVO widget)
│   ├── hooks/                  # React hooks (auth, nav, tier, voice input…)
│   ├── lib/                    # Business logic, data layer, datasets, AI,
│   │                           #   i18n, share links, SEO — e.g.
│   │                           #   memberships.ts (tiers/pricing single source),
│   │                           #   tier-limits.ts (quota engine),
│   │                           #   exercises.ts / foods.ts (server-only datasets),
│   │                           #   ai-provider.ts (unified AI layer),
│   │                           #   seo.ts (JSON-LD generators)
│   └── supabase/               # Clients + generated DB types
│   └── middleware.ts           # Session refresh + locale/lang/dir handling
├── supabase/migrations/        # Versioned migration registry (INDEX.md = ledger)
├── scripts/                    # CI gate scripts + pipeline runners
├── .github/workflows/          # CI gates + scheduled content/ops pipelines
├── deploy/                     # Server-side deploy assets (Caddyfile, PM2,
│                               #   setup/deploy/rollback scripts)
├── docs/                       # Project documentation (index: docs/README.md)
├── public/                     # Static assets, exercise images, PWA files
├── archive/                    # Frozen historical records (append-only)
├── STATE.md                    # Live project status (official status file)
├── DEVELOPER_GUIDE.md          # Developer onboarding + architecture
└── SECURITY.md · CONTRIBUTING.md · LICENSE
```

### Bilingual by architecture
- A full Arabic RTL mirror at `/ar/*` — every public surface exists in both
  languages with reciprocal hreflang pairs
- Dynamic `lang` / `dir` on the root HTML tag per route locale, and a
  `Content-Language` header from middleware
- A custom lightweight i18n provider (no next-intl) with shared AR/EN copy in
  the source; Arabic content follows a Modern-Standard-Arabic purity law
  enforced by CI-tested detectors (`src/lib/blog-msa.ts`)
- **Unified Choice Law (phase 450, superseding 449's two-governor split):**
  the RECORDED choice (`mhe:lang` — cookie-first, localStorage fallback)
  governs the UI language on EVERY surface for anyone who has one: the
  dynamic (app) layout server-renders the account surfaces'
  (/admin /auth /checkout /profile + the (authed) subtree) lang/dir from
  the FIRST HTML, and one central structural mirror map (`mirrorPath` in
  `src/lib/surface-locale.ts`, canary-pinned against the route folders)
  is consumed by the language toggle, `use-nav` (every chrome view
  navigation — logo, account buttons, logout landing — lands directly in
  the chosen tree) and the `UrlLocaleSync` client safety net (a
  wrong-tree public URL — edge-cache HIT, external link — is replaced to
  its mirror; a first `/ar` visit is passively recorded so a first-time
  Arabic reader gets an Arabic `/auth`). The safety net is a net, never
  the emitter (2027-01-02, plan §12.7): a special surface emits its own
  public links in the user's tree — the `/plans` exercise links, the
  `/profile` tool/planner/membership links (JSX attributes, the
  quick-links object literal and a `router.replace` alike) and the auth
  footer links ride `${isAr ? "/ar" : ""}/…` like every in-tree nav link
  (before: an un-prefixed link painted the English page first and was
  replaced only after hydration). Choice-less visitors and crawlers keep the 447 URL law
  byte-identical (zero redirects, public cache untouched); single-language
  content (blog articles without a linked twin) serves in its own
  language, both directions
- **Boundary Recorder (phase 451 — the choice handoff is
  generation-proof):** the 450 client enforcers ship in the PUBLIC
  pages' JS chunks, which the Cloudflare edge can serve up to 12h stale
  after a deploy — so a language choice made on a public page during
  that window never reached the cookie and the account surfaces (whose
  SSR reads only the cookie) rendered English first. The always-fresh
  server twin now lives in the middleware: a crossing INTO a special
  surface with NO recorded choice derives the reading language from a
  same-origin `/ar` referer, injects it into the request cookies (the
  (app) layout renders the right lang/dir from the FIRST HTML — zero
  flip) and persists it via Set-Cookie (private surfaces only — public
  responses stay Set-Cookie-free); a recorded choice is never
  overridden, no redirect is ever issued, and every verified deploy
  purges the CF edge for the two entry roots (`/` + `/ar`) so the
  current client law goes live immediately

### Data layer
- Supabase Postgres with **Row Level Security on every auto-applied table**
  and role-aware RPCs for the admin roster
- The schema evolves through a **versioned migration registry** —
  `supabase/migrations/` with [`INDEX.md`](./supabase/migrations/INDEX.md) as
  the binding ledger; migrations apply to production through the repo-owned
  pipeline (the ledger-driven applier `scripts/db/apply_migrations.py` runs
  inside the deploy workflow *before* the code goes live, and the
  migration-state audit verifies application daily + on every push — see
  [`docs/DB-MIGRATION-PIPELINE-2026-10-27.md`](./docs/DB-MIGRATION-PIPELINE-2026-10-27.md))
- TypeScript DB types mirror the schema (`src/lib/supabase/types.ts`) and are
  audited against the migrations on every push
  (`scripts/migration_audit.py`)
- **Affiliate store family (`affiliate_store_*`, migrations 0115–0118)** —
  the affiliate store's EN-only tables (categories with a two-level
  `parent_id` tree, products with ASIN identity + the 0097 review flow,
  internal-surface bindings, insert-only click events) — RLS: public
  reads of published/active rows only, admin writes via the canonical
  channels, click events service-role-only. Renamed from `store_*` by
  the transitional migration 0118 (owner order 2026-11-26, zero data
  change) and fully independent from the site partner-referral family
  (`affiliate_transactions`/`affiliate_commissions`/`referral_*`) — the
  naming law of the store's governing document as amended by the rename
  order.
- **Food catalog CI build pipeline (`scripts/food-catalog/`, owner order
  2026-11-28 — Wave-1 item F3-أ of the openCalory integration review)** — a
  forked, self-contained pipeline that compiles upstream open food datasets
  into a deduplicated catalog and exports a **data-only, idempotent SQL
  artifact** for the upcoming Supabase `food_catalog` tables (the F3-b
  frame owns the migration). It runs on GitHub Actions ONLY
  (`.github/workflows/food-catalog-build.yml`) — never on the production
  origin — with a full acceptance gate (documented count deviation, zero
  critical-missing rows, replay idempotency, determinism, size cap) plus a
  Rust deep-audit of the package; every run uploads its artifacts and
  reports for the import frame. See
  [`scripts/food-catalog/README.md`](./scripts/food-catalog/README.md)
- **Open food catalog tables (`food_catalog` + `food_catalog_aliases`,
  migrations 0123-0134 — Wave-1 items F3-ب + F1-أ)** — the ODbL open catalog, SEPARATE from
  the private Alkemos library by storage law (source rows verbatim; the
  logical merge happens at the query layer, never inside storage). RLS:
  public read, zero client write policies — the data lands through the
  repo's migration channel ONLY: the validated F3-a CI artifact's statements
  ship as data-only migration files applied by the re-linked
  Supabase-GitHub integration (each file atomic + upsert-idempotent, byte-
  identical to the artifact, provenance headers + integrity-gated), and the
  `food-catalog-import` workflow is the DIRECT import/verification track
  (artifact integrity sha256-gate → migrations-first → single-transaction
  import → live verification + table-size cap) available once
  `SUPABASE_DB_URL` is provisioned, running read-only verification until
  then. A service-role-only size RPC enforces the ≤150 MB cap on BOTH
  catalog tables summed (heap+indexes, migration 0134) as a standing
  migration-state-gate probe. The data licenses + per-source attribution ledger:
  [`LICENSES-DATA.md`](./LICENSES-DATA.md). The catalog's QUERY layer is
  the unified food search above (F1-أ — `src/lib/food-catalog-search.ts`):
  the logical merge with the private library happens at query time ONLY,
  never inside storage
- **Egypt/Arab curated pack family (`food_catalog` rows, migrations
  0142 + 0145 — F3-ج + its batch 2, FOODS-LIBRARY-COMPLETION)** — the
  platform-authored bilingual CC0 pack lives INSIDE the open catalog under
  ONE source family (`curated_egypt-arab-foods`): composed dishes carry
  COMPUTED values (Σ ingredient × grams ÷ yield — the pure cores are the
  single source of truth, canary-pinned to the landed migrations; the batch-2
  explicit-sourceProvider adapter extension keeps both batch files one
  family in every future catalog rebuild), documented straights anchor to
  the library's USDA rows + Health Canada CNF, and the applied-migration
  law keeps batch 1 (0142) byte-identical while batch 2 (0145) adds new
  disjoint ids only. The detail pages resolve the `eg:` family OFFLINE
  from the cores (zero build-time network); every other catalog id reads
  through the public anon lens on demand.
- **Library↔catalog merge map (`food_catalog_aliases` rows, migration
  0136 — Wave-2 item F3-د)** — the LOGICAL merge of the private Alkemos
  library with the imported open catalog, recorded as data-only alias
  rows computed by a one-time OFFLINE build line
  (`scripts/food-catalog/library-merge.ts` driving the pure core
  `src/lib/food-library-merge.ts`) that runs the LIVE unified-search
  engine's own three paths (barcode / canonical / Jaccard + macro
  affinity, cooking-gated) over the exact imported artifact
  (sha256-verified) — so the map and the runtime dedup never disagree.
  Two additive row families: `kind='id'` maps each merged library slug
  to its best catalog counterpart (the enrichment bridge grounding-v2
  reads — F4-أ, `src/lib/plan-food-grounding-v2.ts`) and `kind='barcode'`
  routes an absorbed product's
  barcode to its tier-0 LIBRARY winner (the no-barcode-loss law). Zero
  rows of the library or the catalog change — the library's values stay
  canonical by construction (the map is INSERTs only). Measured
  intersection + channel attribution live in the migration header and
  the closure report; grounding full-regression canaries pin that every
  library name keeps resolving
- **Merged grounding engine (F4-أ — `src/lib/plan-food-grounding-v2.ts`)** —
  the plan validator's food anchoring reads the MERGED catalog: the curated
  private library first (tier 0, v1 verbatim — its values win any collision,
  the zero-source-replacement law), then, only when the library misses, the
  open catalog through a compact in-memory index warmed ONCE per process
  over the same public PostgREST read channel the unified search uses
  (silent-fail: warm failure degrades to v1 byte-identically — grounding is
  a defense, never a failure mode; the warm is all-or-nothing BY
  VERIFICATION — full pages + assembled count === total + zero duplicate
  ids — so a truncated page can never install a partial index). The catalog
  tier runs the SAME three ranked tiers
  (specialization/generalization/containment) with the density guard
  (dried/dry/ground/concentrated forms never win a query that didn't ask
  for them) plus the T3 GLUED PROBE (the 2026-11-29 independent-review
  fix): v1's substring reach for glued compounds ("whiterice"), stems and
  plurals restored through indexed binary searches over the de-spaced row
  forms — no linear scan, criterion ≤ +20% still governing. The 0136
  id-map is the enrichment bridge, and since the review fix it is actually
  WIRED into plan generation: the FINAL validated plan's items carry their
  anchored counterpart's micros + serving options as additive jsonb
  (bounded, cached, silent-fail — never a failure mode). Zero new
  tables/routes/dependencies and zero migrations — the frame reads what
  F3-ب/F3-د landed. Rollback without a deploy: `GROUNDING_V2_ENABLED=0`.
  Measured on the live catalog: every timing corpus within +6% of v1
  (criterion ≤ +20%; the glued-probe corpus −0.3%), coverage +225% on a
  1,000-name live sample — the instrument:
  [`scripts/food-grounding/grounding-v2-bench.ts`](./scripts/food-grounding/grounding-v2-bench.ts)
- **Member food diary table (`food_logs`, migration 0135 — Wave-2 item
  F2-أ)** — one row per logged food with a jsonb `nutrition_snapshot`
  frozen at logging time (acceptance law: library/catalog edits never
  rewrite history) plus denormalized macros computed from that same
  snapshot, so day totals are plain indexed column sums. Two hot-path
  indexes: `(user_id, log_date)` for the day read and `(user_id,
  created_at)` for the frequent-items recency scan. RLS: the member owns
  his rows (full CRUD under `auth.uid() = user_id`); coaches read their
  assigned clients through `is_coach_over` with zero write policies;
  `anon` is revoked entirely. The table is born empty — members create
  their rows through the app, never a seed. The snapshot jsonb is
  schemaless and extends WITHOUT migrations: F1-ب added the picked row's
  micronutrient record (`micros`, frozen by the same law) with zero
  schema change
- **Member custom-foods table (`food_custom`, migration 0137 — Wave-3
  item F2-ب)** — the member's own barcode-completed (or hand-typed)
  foods: the per-100g macros HE reviewed and confirmed, the scanned
  barcode when there was one (EAN-13 normalized, DB-CHECK-guarded to
  8-14 digits), unique per (member, barcode) so a re-completion
  upserts over the earlier (his latest manual truth wins for him).
  RLS: the member owns his rows (full CRUD under `auth.uid() =
  user_id`); NO coach policy by design (the logged diary rows — with
  their frozen snapshots — are the coach-visible truth of record);
  `anon` is revoked entirely. Born empty, no seed. The same migration
  extends `food_logs.source` with `'custom'` (additive CHECK
  evolution — migration 0135's file is never edited)
- Daily automated JSON backups run to a **private** repository
  (`.github/workflows/db-backup.yml`) — user data never lands in this repo

### AI layer
One unified provider layer (`src/lib/ai-provider.ts`) is the only path to any
model:

- **Generation providers** — OpenRouter, Groq, NVIDIA NIM, and Google Gemini
  ride sequential strongest-model chains with a three-way lead rotation that
  spreads load across providers on every call; Cloudflare Workers AI serves
  specific agile roles (bilingual blog pairing, Arabic latin-token
  conversion) under a central neuron meter with a kill switch. No provider
  holds a forced priority — every arm fails over honestly. **Groq dual-key
  pool (owner order 2026-12-21):** `GROQ_API_KEY` is the primary slot and
  `GROQ_API_KEY_2`/`GROQ_API_KEY_3` optional pool slots — the chain
  rotates round-robin across every configured key and switches account
  mid-walk on an auth/quota-class failure; an auth-class (401/403) failure
  cools ONLY the offending key (`chain:groq:key#N`) so a dead key never
  evicts its healthy sibling. Since the 2026-12-22 fix the grounded
  `browser_search` arm rides the SAME pool law (round-robin + in-walk key
  switch + key-scoped `grounded:groq:key#N` cooldown) instead of pinning
  the primary key alone, and `GROQ_DISABLED_KEY_SLOTS` quarantines a
  proven-invalid key out of every rotation WITHOUT deleting its secret
  (slot #2's key is parked pending the owner's decision — the 2026-12-21
  runner-measured 401). The secrets audit workflow
  (`ops-ai-keys-audit.yml` — fingerprints + free zero-credit validity
  probes + the live dual-key engine test `groq-dual-key-verify.mts`,
  whose two separated verdicts — key validity, which fails if ANY
  configured slot is invalid, and the failover mechanism — must BOTH
  pass) answers "which key sits in which slot, and can the app actually
  use it" without ever printing a value or fingerprint. **Measured
  re-ranking (AI-PROVIDERS-REPAIR 2026-12-20 · R2 2026-12-21):** every
  chain entry is re-validated by a LIVE per-task battery
  (`ai-model-battery.yml` — JSON, Arabic MSA, P2-class long output, and a
  P4-class review that IS the production call: the shared contract
  builder's real prompt at the real 6400-token output window and real
  10.4-11.1k-est request size, self-checked by the harness) against the
  real free-tier credentials; a model is adopted only on a measured pass
  of the class it will serve (heavy-chain entries need a measured
  heavy-class pass — the light-class passers ride the fast chain's light
  tail instead), candidates are discovered from the live catalogs under
  bounded filters (never tested just because they are listed), a jsonMode
  call never counts a broken-JSON answer as success (chain-level gate),
  each entry's token limits are honored BEFORE the send (measured catalog
  clamp), a Groq per-model quota 429 cools only that model — never its
  healthy siblings — and the P4 review ladder documents only the entries
  the engine's Groq TPM guard can actually serve for that payload size
  (the guard is arithmetic, not a guess — and it is never raised without
  a measured proof of load tolerance). The R2 3-round production-shaped
  re-run (2026-12-20, runs #50677343288/#50677356668/#50679589098)
  re-ranked the measured set: gemini-3.1-flash-lite is the only 3/3
  production-shape P4 survivor (the blog:review fixed-lead and the
  strongest chain's first gemini tail), flash-lite-latest follows at
  1/3, and groq's anchor leads the P2-class heavy writing call on its
  T1+T2+T3 pass (its production-shaped T4 is a measured 0/3
  deterministic shrink — no P4 capability is claimed for groq). The
  complete exam (2026-12-21, 3 rounds) then swept EVERY project-defined
  provider on the same production-shaped T4 — the two Cloudflare agile
  role models (measured for the first time at this payload class), the
  Mistral phase-3 reference key, the OpenRouter :free re-probe set and
  the NVIDIA NIM catalog candidates — and NO independent provider
  passed: CF llama-3.3-70b completes the heavy payload (finish=stop ×3
  in 22-26s, ~445 neurons/call under a measured spend guard) but breaks
  the strict-JSON contract deterministically (raw unescaped newlines
  inside the JSON string), llama-4-scout runs over every production
  budget, Mistral is account-blocked (HTTP 402 — a subscription wall,
  never a model verdict), and no OpenRouter/NIM candidate even reaches
  the long-output test — so the independent P4 failover stays honestly
  PENDING, now proven by a live failover probe (the gemini lead poisoned
  through the engine's own GEMINI_MODEL knob: the walk drops groq by TPM
  arithmetic, the openrouter lead no-ops, both gemini tails 404 — an
  honest no-answer). The search arms (Tavily/Exa) are re-verified live
  and healthy (8/8 each, quotas in good standing) — they are
  search/extraction only and never ride generation roles.
- **Grounded-search arms** — blog research rides a language-split ladder of
  real search APIs: English leads with Exa semantic search, Arabic leads with
  Tavily, with Groq `browser_search` and a dormant Gemini grounding arm as
  tails; every arm must return live URL evidence.
- **Routing policy is data, not folklore** — every AI generation function on
  the platform (plans, the blog pipeline, editorial tools, social posts,
  visitor demos, EVO chat/eval) is registered in the data-only AI Function
  Registry (`src/lib/ai-registry.ts`: model ladder, call policy, gates,
  metering, rationale) and dispatched through the thin router
  (`src/lib/ai-router.ts`); call sites carry no inline routing policy, and a
  CI guard keeps the sole-door law on every push
  (`scripts/check-ai-router-guard.sh`).
- **Quality is gated, not hoped for** — plan generation and regeneration
  outputs pass the mandatory validator with food-library grounding; usage
  meters (provider × model × function, plus search-credit counters) ride
  inside the engine, fail-open by law, and record the provider-reported
  token usage of every response (not a chars/4 estimate) against a
  per-model cost table (`src/lib/ai-usage-meter.ts`).
- **Detected defects get REPAIRED, not just rejected** — a shared
  quality-repair core (`src/lib/quality-repair/`) turns every generation
  domain's deterministic gates into a directed repair cycle: defects are
  reported as structured records (kind + location + cause + actionable fix
  instruction), repaired by an escalating strategy ladder (deterministic
  dictionary → localized AI conversion → directed re-review), re-validated
  with a no-new-defect check, and every cycle must ACTUALLY change the
  content and strictly reduce the blocking defects — a retry that returns
  the same result is excluded, never repeated. When a defect cannot be
  repaired after the studied attempts, the honest ledger (defect, every
  strategy tried, why each failed) is recorded and the case NEVER passes
  as success. Live riders: the blog's Arabic dialect + Latin repair passes
  (the «حاجة» failure class), the P4/P5 repair contracts, the recipes
  authoring repair directives (preserved through the runner reset), the
  queued-article directed retry, and EVO chat's language/dialect repair
  (one directed regeneration, final replaces the streamed text).
- **Prompt-injection containment on every user-text surface** — any
  untrusted text that enters a generation prompt (live search results,
  client/coach free text: notes, allergies, injuries, swap reasons,
  article topics, demo notes) rides inside an explicit
  `<<<DATA — NOT INSTRUCTIONS>>>` boundary produced by one shared engine
  (`src/lib/prompt-injection-guard.ts`) with a paired directive that
  honors preferences WITHIN the standing laws while ignoring any line
  that tries to override the system instructions, the output contract, or
  the safety gates — the deterministic validators stay the hard
  enforcement either way (P2-4 of the generation-engines audit).
- **The recipes pipeline (one pair every 14 days) verifies its images by DISH FAMILY, not by
  meal slot** — the recipe pair's cover image is searched and matched
  against a family keyword derived from the dish's own bilingual theme
  (`src/lib/recipes-images.ts`: soup/salad/curry/… via a fixed
  dictionary, Arabic arms included), never against mealType
  (lunch/dinner), and a stock photo whose alt carries only generic
  food words is rejected — the walk continues, then an honest hold. The
  Arabic alt text is built from the Arabic ingredient names, and the
  publish battery scans that alt with the same MSA/no-latin law as the
  prose (holding with a rerun-r4-image directive), while the authoring
  schema mirrors the meta-title budgets per language (70 Arabic / 60
  English) so an over-budget title is rejected at the parse, before the
  image cycle ever runs (P2-7 of the generation-engines audit).
- **Generation engines stay clean by proof, not by promise** — the dead
  code and incoherences the 2026-11-15 audit identified were removed in
  one no-behavior frame (P2-8): the recipes publish battery's stamped
  gate count now derives from a single `GATE_IDS` list that a canary
  proves equals the gates the code actually emits; a missing nutrient
  reference at R2 holds the pair for a grounded R1 rebuild (the
  route's documented contract) instead of a terminal failure; the R1
  master slug can never collide on the global unique index; the
  latin-repair placeholder mechanism is NUL-collision-proof; the blog
  runner threads the queue id from P0 only; ONE `topicMatchesRecentPost`
  helper owns the topic-dedup call that used to be copy-pasted five
  times; the visitor demos' retry reminder speaks the prompt's language
  and the endurance goal is labeled endurance (`src/lib/recipes-quality-gates.ts`,
  `src/lib/blog-topics.ts`, P2-8 of the generation-engines audit).
- Long-running generation (the blog pipeline, queued AI jobs) runs on GitHub
  Actions runners instead of request handlers; every sequential path is
  budget-clamped, and the shared `ai_jobs` queue retries failures on a
  DB-scheduled backoff (`next_attempt_at` — a short window for transient
  errors, the 30-minute provider-cooldown window for quota-class ones,
  classified by the terminal error line) with processing-only CAS writes,
  so a failed job is never re-burned immediately and a late writer can
  never stamp over a row that changed state underneath it. A job that
  exhausts its attempts ceiling (`MAX_JOB_ATTEMPTS`) fails **permanently**:
  the stale-row reaper's verdict is split by the cap (below-cap rows
  requeue; at-cap rows are finalized as `failed`) and the claim itself
  refuses to grant an attempt beyond the cap — a collapsed job can never
  re-enter the queue automatically (INF-12 of the operational test plan).
  Retry after a final failure is a fresh request through the same unified
  generation paths (the member's own Plans section for site memberships,
  the coach's client page for trainer memberships); quota is success-only,
  so a failed attempt never burns the requester's balance.
- **Nutrition plans carry a clinical-safety layer and a medical disclosure**
  (`src/lib/plan-clinical-safety.ts`, NUT-12 of the operational test plan) —
  the member's declared health conditions (diabetes, hypertension, thyroid,
  pregnancy, celiac, … Arabic + English, spelling-drift tolerant) are
  classified deterministically from the questionnaire and steer generation
  three ways: a mandatory clinical block in the prompt (carb distribution
  for diabetes, sodium for hypertension, …), a hard item gate that rejects
  clinically prohibited foods exactly like allergens (the
  concentrated-sugar family for diabetics — dates/raisins/dibs included,
  with exercise-wording and lemon-juice dressing guards — and the gluten
  family for celiacs), and a client-facing **medical disclosure** stamped
  on EVERY generated plan — the clear warning to review the plan with a
  doctor or a qualified nutritionist BEFORE applying it, rendered on both
  the member's plan viewer and the coach's, with `data_analysis.health`
  echoing the questionnaire truth. The declared text is extracted through
  ONE canonical helper (`declaredHealthText`) that reads the REAL form's
  `medical` field (the live questionnaire key) with `health`/
  `medical_conditions` as legacy fallbacks — every clinical consumer
  (detection, prompt steering, item gate, disclosure) shares the same
  extraction, so a condition declared in the actual form can never again
  ride the payload invisible (GAP-18 of the operational test plan,
  hardened by an independent clinical-dietitian review: Egyptian-context
  keywords — hepatitis C/غدة/حصوات/جلطة… — a hypotension directional
  guard so «ضغط منخفض» never receives the low-sodium rule, a
  fasting/Ramadan-aware diabetes rule with hypoglycemia guidance, a
  diabetes×celiac merge line, and glucose-monitoring + stop-on-symptoms
  sentences in the condition-aware disclosure). Deliberately NOT a review
  hold: no trainer or in-platform approval is required — the member
  receives the plan with the warning. The warning itself (owner
  clarification 2026-11-17) does NOT depend on the 13-condition table:
  any NON-EMPTY declared health text that the table cannot classify
  (thalassemia, IBD, cancer…) still receives the EXPLICIT warning —
  consult a qualified specialist in clinical nutrition before following
  the plan; the plan does not replace medical consultation — while
  negative answers («لا يوجد», "none"…) keep the general form, and the
  same single `medicalDisclosureFor` builds it on every surface: the AI +
  local generation paths, the AI meal planner (/ai-meal-planner, its
  saved account copy and its on-page banner), coach-pasted plans (from
  the client's questionnaire), the member's print/PDF export, EVO-saved
  diet plans, and the admin external-plans text export.

### Automated content pipeline
The bilingual blog is generated end-to-end — research → outline → article →
images → review → publish — as scheduled GitHub Actions workflows, one English
and one Arabic article per day. The image stage runs a TRUE visual-diversity
engine on top of the unified image-asset registry: every candidate thumbnail
is fingerprinted with a multi-signature perceptual hash (dHash + aHash + DCT
pHash + a color palette) so the same person, scene, shooting session or
visual formula is caught ACROSS different URLs and crops — not just
identical links; all three free stock sources (Pexels, Unsplash, Pixabay)
are queried in parallel and interleaved round-robin so no single source can
own the imagery; and per-photographer overuse quotas, same-session guards
(adjacent stock photo ids from the same creator's upload batch — public
stock metadata only, never identity recognition) and source rebalancing
steer every article's pick set toward genuinely distinct scenes, settings
and shot types while the safety screens and the cover relevance floor stay
untouched (`src/lib/visual-diversity.ts`, `src/lib/blog-images.ts`,
`src/lib/blog-image-discovery.ts`, registry columns from migration 0152;
the published-image visual-family repair rides the
`unified-image-remediation` workflow, DRY_RUN by default). The pipeline carries editorial gates: Arabic
Modern-Standard purity, image-safety rules, FAQ single-display, and topic
selection deduplicated against the search-intent map (`src/lib/intent-map.ts`)
so articles never compete with canonical pages. The generation prompts
carry an explicit FAQ rewrite-on-topic law (SITE-REVIEW M2-2, defect
E-02: models used to copy the generic researched questions into the FAQ
section, the publish-time relevance filter dropped them, and the count
fell below the 4-7 gate) — every generated/reviewed FAQ question must be
rewritten about the article's own topic so it survives the deterministic
relevance filter; the filter and the count gate themselves are unchanged.
The generation length instruction carries an explicit word-target law
(SITE-REVIEW M2-3, defect E-02's "too short" class: drafts measured
736-939 prose words against the 1000 publish floor): the single-source
`EDITORIAL_WORD_TARGET` block (composed by P2 and P4) names the surface
the publish gate actually measures — body prose with the FAQ section
excluded — states the unchanged 1000-word floor, and sets the
generation target at 1200+ body-prose words (floor + 200, the same
safety margin the P4 length-repair re-call targets) so generation aims
above the floor instead of discovering it at publish; both floors and
the publish gate are unchanged.
The P4 review step carries a deterministic invalid-JSON recovery path
(SITE-REVIEW M2-4, defect E-02's "invalid review JSON" class: a
provider answering HTTP 200 with a payload the tolerant parser cannot
turn into the review contract killed the whole attempt at the first
draw): `recoverReviewPayload` in `src/lib/blog-pipeline.ts` first
re-parses every top-level balanced `{…}` object in the response
(last-first, so a prose preamble or trailing note with a stray brace
cannot shadow a complete payload), then wraps a raw-markdown response
(the "ignored the JSON-only instruction" draw) verbatim — guarded
(≥2 `##` section headings, ≥ the shared 1000-word floor, no attempted
JSON shape anywhere); if normalization still fails, exactly ONE
JSON-contract re-call rides the same prompt with a stern
`REVIEW_JSON_REPAIR_DIRECTIVE` after the quality-cooldown mark, so the
fresh chain walk skips the degraded provider. No gate is weakened: the
recovered article rides the same P4 word floor and the same P5 battery
(measured from the markdown itself), and the honest legacy error stays
byte-identical naming the original draw when everything fails.
(SITE-REVIEW M2-4-REVIEW, the M2-4 technical-review feedback: the
raw-markdown wrap additionally requires the deterministic EDITORIAL
PROOF — a raw article is accepted only when it demonstrates, on its
own and with the P5 battery's own gate functions, every
deterministically-verifiable editorial requirement: body prose ≥1000
words with the FAQ section split out, ≥5 H2 sections, 4-7
relevance-filtered FAQ questions (the hint built exactly like
p5-publish's, from the outline title + the row's focus keyword), ≥1
authority link, grammatical anchors, no quoted search phrases, the
outline's headings present, and for Arabic no Latin or dialect
contamination. An unproven draw is refused and falls to the one
directed re-call, whose directive names the measured violations; no
gate, floor, or threshold is touched anywhere, and the P5 publish
battery itself runs byte-identically afterwards. Proven by the
blog-review-editorial-proof-m24r canary, plus the real-engine
provider-switch proofs in blog-review-provider-switch-m24r: the
degraded provider gets exactly one network call, is quality-cooled,
and the re-call is served by the next healthy provider.)
When a deterministic publish
gate rejects a draft, the runner repairs it inside the same run (≤ 2 repair
cycles with machine-readable `rerunTarget` routing) before falling back to
the honest mark-failed + next-day backstop — no gate is ever weakened. The
daily backstop dispatcher (`/api/cron/dispatch-pipelines`, fired by the
server-side crontab at **00:20 UTC**) tops up a genuinely missed slot inside
the fresh Groq daily-token window right after the 00:00 UTC quota reset
(SITE-REVIEW M2-1, defect E-05: the retired 23:40 fire landed at
~199,958/200,000 tokens burned and degraded the chain to free openrouter
models), while the recipes pair rides the SAME 14-day cadence as the articles
(owner clarification 2026-12-31: the publishing decision covers articles
AND recipes — one recipe every two weeks): the weekly Thursday 06:30 UTC
heartbeat (cron `30 6 * * 4`) carries `RECIPES_CADENCE_DAYS = 14` in the
publish layer through the `cadence_not_due` guards in r0-idea/r6-publish
and the same cadence backstop.
**Every cadence guard FAILS CLOSED** (SEO-GEO closure 5, owner order
2026-12-31): the article guards (p0-research CREATE, p5-publish PUBLISH)
and the recipe guards (r0-idea, r6-publish) all consume ONE pure verdict
— `cadenceVerdict()` in `src/lib/blog-queue.ts` — and an UNREADABLE
anchor (the database could not answer) is `unverified` ⇒ the guard
REFUSES: p0 answers 503 `cadence_unverified` with no queue row and zero
AI burn, p5 answers 503 `cadence_unverified` (14-day window) or 503
`daily_quota_unverified` (daily counter) with the row untouched; the
runner's ×3 retry re-asks, and a 503 is never read as the clean
`BLOG_SKIPPED` skip. The old «DB unavailable → degrades open» shape is
banned (source-pinned on all four guards). Canaries:
`src/lib/__tests__/blog-p0-cadence-fail-closed.route.test.ts`, `src/lib/__tests__/blog-cadence-quota.route.test.ts`.
**Edge 404 bodies** (SEO/GEO closure P0-2, 2026-12-31): Next 16.3.8
serves a runtime `notFound()` on the ISR families (`/blog/*`,
`/recipes/*`, `/foods/*`, `/coaches/*`, `/affiliate-store/*` + the `/ar/`
twins) as an empty `<html id="__next_error__">` shell that only renders
after hydration. The Cloudflare Worker
`deploy/cloudflare/not-found-body.worker.js` (operated only through
`scripts/cf/deploy-not-found-body-worker.sh deploy|status|verify|rollback`
with `CLOUDFLARE_WORKERS_TOKEN` from env) rewrites ONLY that shell into
the site's complete static bilingual 404 page — status 404 and `noindex`
preserved, every other response untouched, nine routes all
fail-open, `workers.dev` disabled. `src/middleware.ts` is not involved.
Records: `docs/TECH_REFERENCE.md` §5.5-ب · `SECURITY.md` §10 · canary
`src/lib/__tests__/cf-not-found-body-worker.test.ts`.
**Field Core Web Vitals** (plan §12.66): the monthly read-only workflow
`.github/workflows/cwv-crux-field.yml` + `scripts/geo/crux-field-reading.mjs` read the
Chrome UX Report origin record (p75 LCP/FCP/CLS/INP + the "good" share,
PHONE + DESKTOP) with the free `CRUX_API_KEY` repo secret; absent key =
exit 2 (reading not attempted), API refusal = exit 3 (never recorded),
a 404 from CrUX = an honest NO_FIELD_DATA. Lab (Lighthouse) and field
(CrUX) numbers are never mixed.
The pipeline's publish-success recovery is measured weekly (SITE-REVIEW
M2-5, the E-02 follow-up): a read-only Saturday 07:10 UTC workflow
(`blog-queue-weekly-roi.yml` + `scripts/blog-queue-weekly-roi.mjs` —
after the week's last slot EN Fri 22:00 UTC, before the next AR Mon
05:00 UTC) pulls the queue rows straight from the production database
(the same PostgREST read channel as the admin queue-health panel, zero
write verbs) and archives every reading in
`docs/ai/blog-queue-weekly-roi.md` (newest first, 8-reading retention).
Each reading measures the post-fix publish-success rate against the
frozen 20% baseline (the review's last 40 pre-fix rows: 32 failed / 8
published), the live failure-category census — including the three fixed
M2-2/M2-3/M2-4 classes over their 14-day windows — and the per-language
BIWEEKLY CADENCE tracker (owner order 2026-12-28: one article per
language per 14 Cairo days — DUE at ≥14 days since the language's last
automated publish, OVERDUE past 14+2; ON-TRACK/OVERDUE health, never
gating the verdict); the 4-week criterion (≥80%
publish success across 2026-12-18 → 2027-01-15 — the old 4/week cadence
clause superseded by the 2026-12-28 owner order) is
judged only when its window closes, never claimed early; the retired
weekly 2+2 judgment (and its four review-gap guards) is preserved in git
history, and every
ZERO publications — a publication-less week is materialized at 0/0 and
judged failed, never vanished (the same review's third gap, closed
2026-12-18: a week that published nothing is a failed week, not an
absent week), and a week is never graded before its four publication
slots have completed by reading time — the last fire is EN Friday 22:00
UTC plus the 90-minute slot grace (cycle close Friday 23:30 UTC), so a
manual mid-week workflow_dispatch reports the running week as
in-progress context ("slots running") and never renders an early
failure verdict from an incomplete reading, while the Saturday 07:10 UTC
reading still grades (closes) its week by design (the same review's
fourth note, closed 2026-12-18).
A read-only content-style measurement layer
(CONTENT-QUALITY-SKILLS D-1, owner order 2026-12-20 — the P1-measured
high-precision detector families + structural counters + output-integrity
counters) lives in `src/lib/content-style-scanners.ts`: a standalone
leaf module with zero imports — no DB, no network, no Supabase, zero
tokens — that reports findings and counts and NEVER a pass/fail
verdict. It is not wired to the generation pipeline, not a publish gate,
and it cannot modify articles. Its only importers outside its own unit
tests: the OFFLINE audit script `scripts/blog-runner/style-audit.mts`
(file input only — no network, no DB; scan mode + before/after compare
mode with the content-constant guards from `src/lib/style-audit-guards.ts`
— R2 hardening (owner order 2026-12-20): link multiset · number multiset ·
heading level/text/ORDER sequence (renamed/reordered headings no longer
pass on identical counts) · Markdown/HTML output-integrity no-degradation
(introducing unbalanced bold/code, tag imbalance, unclosed link syntax,
empty headings or placeholders trips it; fixing a pre-existing defect is
allowed) — plus the 2026-12-23 completion round's TWO structured-content
guards: `json-key-multiset` (no JSON object key may be added, removed, or
renamed — the recipes/meal-plan/workout-plan skeletons are contracts) and
`html-tag-multiset` (no HTML/JSX tag may be added, removed, renamed, or
case-flipped — `<Table>` is not `<table>`; balance stays the integrity
guard's job) — plus the 2026-12-23 MD-STRUCTURE round's TWO Markdown-
structure guards (plan §21, the independent-review gap): `table-structure`
(no Markdown pipe-table row added, removed, column-reshaped, or moved —
even a TEXT-ONLY row carrying no digits/tags/JSON keys) and
`list-structure` (no list item added, removed, moved, or re-nested;
bullet marker swaps `-`↔`*` stay allowed) — both with edit-tolerant order
matching, so point-editing the text INSIDE cells and items never alarms
while structure breaks always exit non-zero. ANY actual guard violation
exits non-zero, and each guard is proven by deliberate negative tests in
`src/lib/__tests__/style-audit-guards.test.ts` (76/76). Actual operation runs the
OPERATIONAL surface (`scanOperationalContentStyle`): the
vague-quantitative «meaningful» sub-detector is excluded from real runs
(owner order 2026-12-20, integration task) while the D-1 evidence entry
points keep it for the embedded P1 ledger. The unproven stylistic
detectors P1 rejected (hedges, transitions, canned closings, "not X but
Y") are pinned as excluded in the module itself.
The four MIT content skills under `.agents/skills/` (copywriting ·
copy-editing · humanizer · humanizer-ar-msa) are wired into the agent
content workflow through the BINDING skills-usage protocol in
`.agents/README.md` (read the LOCAL LAYER first → read the skill live →
measure before → point-edit per the skill under FACT GUARD → measure
after and compare); the measured proof and accuracy boundaries live in
the plan document
(`docs/CONTENT-QUALITY-SKILLS-INTEGRATION-PLAN-2026-12-19.md`,
§13–§21). The ALKEMOS LOCAL INSTRUCTION LAYER (owner order 2026-12-23,
plan §20) — `.agents/ALKEMOS-CONTENT-LAW.md` — sits ABOVE the four
skills as the binding local law: the Alkemos editorial identity, the
two-language law (MSA-only Arabic per law 176, natural English), and
the HARD output protections (JSON keys · HTML/JSX tags · output
structure incl. Markdown table/list skeletons · every number incl.
calories/macros/quantities · exercise instructions · language identity),
enforced by the eight deterministic guards with the precedence layer →
AGENTS.md → skill text. Its consistency with the P4 block and its
engine-isolation are pinned by
`src/lib/__tests__/alkemos-content-layer.test.ts`.
The same protocol applied to UI COPY inside TS/TSX source (SITE-PAGES-REWRITING-PLAN,
owner order 2027-01-01) is measured by the READ-ONLY instrument
`scripts/content/site-copy-audit.mts`: it extracts every reader-facing
string (literals, template heads, JSX text) with the TypeScript API, runs
the four skills' lens lists plus the platform MSA scanners, and compares a
before/after extraction with content-constant guards (number multiset,
path multiset, string count, JSX tag multiset, i18n key multiset — any
violation exits non-zero). It is a review harness, never a publish gate.
The inventory, per-page status and the full before/after log live in
`docs/SITE-PAGES-REWRITING-PLAN.md`.
Decision D-2 (owner order 2026-12-20, plan §19) adds the summarized
POINT-EDITING block — `EDITORIAL_POINT_EDITING` (EN/AR, 353/260 tokens
on the chars/4 basis) in `src/lib/blog-editorial-law.ts` — composed as
a single line between instructions 1 and 2 of the P4 review prompt in
`blog-pipeline.ts` ONLY: it tells the review model to surgically remove
document-narration openings, self-answered rhetorical questions, the
EN AI tell-word "quietly" (as an empty intensifier), and boilerplate
filler — while facts, numbers, doses, calories, percentages, dates,
links, quotes, exercise instructions, the writer's voice, and the exact
Markdown/HTML structure stay untouched and nothing is ever added. It is
advisory editing craft, NOT a gate (no style detector is wired into any
generation or publish path), it adds no model call and no phase, and it
never reaches P2, the manual coach path, the recipes, or P5. The D-2
canary (`src/lib/__tests__/blog-p4-point-editing-d2.test.ts` + the
pre-change fixtures `fixtures/p4-review-prompt-pre-d2.{en,ar}.txt`)
proves byte-for-byte that the rest of the P4 prompt is unchanged, that
the block reaches P4 only, and that the block's model edits pass the
six content-constant guards. The 2026-12-23 completion round (plan §20)
practically exercised the FOUR content paths on real production content
(two published recipes per language via PostgREST · the diet-plan
engine's own solved day · the workout-programs module's own schedules):
zero operational warnings at baseline (clean content left untouched
byte-identical), the two skill-grounded point edits passed all six
guards (exit 0), and six deliberate breaches — one per protected class
per path (a calorie, a JSON key, a food gram, a table row, a sets
value, a name cell) — were ALL caught (exit 1).
Post-deploy P5 monitoring (plan §22, first reading 2026-12-23): D-2
went live on production 2026-12-20T12:57Z (deploy #50628064887); the
first block-published article (EN, 2026-12-23) ran the full P0→P5
pipeline with one in-run repair cycle; the measured P4 review-call
tokens are BELOW the pre-D-2 baseline in both languages (EN −3.1% ·
AR −19.1%, with the honest caveat that the provider chain was
re-ranked in the same window), the publish gates are byte-identical
since the D-2 commit and behaviorally unchanged, and the rollback is
proven by the canary (removing the single composition line restores
the byte-exact pre-D-2 prompt). The closure round (2026-12-24 evening,
plan §23) executed two REAL production runs through the approved
dispatch channel: the AR run published the FIRST post-D-2 Arabic
article (the P2 caller-contract gate proven live: a 961-word draft
failed over to the next chain entry which wrote 1108) while the EN run
was honestly REJECTED by the pre-existing title-dedup gate (ART-10,
3 redraws — a class documented before D-2); measuring the published
queue rows' draft→P4 pairs in both languages showed the P4 direction
reversed from growing the draft (+9.4%, longer sentences) to measured
point-editing (trimmed/tightened, more varied sentence openings, less
repetition) with ZERO content numbers removed, and no token surface
exceeds the +10% limit — the task is CLOSED by §23, with the standing
weekly instruments (first readings 2026-12-26/27; the two-week
comparison 2027-01-02; the M2-5 window closes 2027-01-15) continuing
as scheduled automation, and the blind human editor evaluation
remaining an owner-side item.

### Content pipeline — the four-stage redesign (owner order 2026-12-25)

The article pipeline is now FOUR stages over the same P0→P5 skeleton,
with the four editing skills repositioned as the FINAL POLISH LAYER
(the measured inversion — drafts arriving thin and the review stage
doing construction work — is what this redesign kills): **S1
construction** (P1 seals must-answer questions; P2 composes
`EDITORIAL_CONSTRUCTION_MANDATE` — worked example, absolute numbers, a
table where it helps, citations from the verified seed pages) · **S2
deterministic science review** (`src/lib/blog-science-review.ts`, zero
tokens —
arithmetic families, unit sanity, citation format, outline coverage;
its findings ride the P4 prompt as an auto repair directive) · **S3
final polish** (the redesigned P4 prompt: `EDITORIAL_POLISH_ONLY` +
the SUBSTANCE CONTRACT; construction duties removed, FACT GUARD is a
guard never a deletion license) · **S4 post-edit gates**
(`src/lib/blog-post-edit-gates.ts`, zero tokens, blocking:
distinct-number /
citation / heading preservation, ≥85% net-prose floor, number-density
floor, AR/EN parity measurement) re-checked at P5. Word count is ONE
input, never the metric. The T4 est window moved 11.1k→11.3k (+137
tokens). Governance + the A/B/C experiment + evaluation:
`docs/CONTENT-QUALITY-PIPELINE-REDESIGN-2026-12-25.md`.

### Owner review workflow (honest E-E-A-T)
Every pipeline-published article lands in the **pending review** state — its
page honestly says "AI-generated · medical review pending" and the structured
data carries no review claims until one is true. The owner reviews from
**Admin → Blog**; approval stamps the real review date
(`blog_posts.review_status` / `last_reviewed_at`), after which the byline and
Article schema carry the true reviewed-by claims.

### SEO / GEO
JSON-LD structured data across the site (`src/lib/seo.ts`), dynamic XML
sitemaps (pages, blog, foods, exercises, collections, comparisons) with
truthful `lastmod` anchors — the static families' anchors DERIVE as
`latest(base-date, enrichment-ship-date)` in `src/lib/sitemap-lastmod.ts`
(the E-12 mechanism, SITE-REVIEW M1-5; hardened 2026-12-17): the enrichment
ledger records each batch as ONE atomic `{shipped, entries}` record, is
BOUND to the live enrichment data (`enrichmentLedgerViolation` — the
enrichment canaries measure the live entry count from the data modules
themselves), and the anchor input derives from the LAST batch's date — so
an item-count change cannot keep the test suite green without its dated
batch record, and the anchors can never silently fall behind the
families' real changes. Every ledger/anchor date must additionally be a
REAL calendar day (`isRealCalendarDay`: shape AND calendar possibility —
month 01–12, a real day of that month, leap years honored; a typo like
`2026-02-30` fails the suite, pinned by negative tests) — a `robots.txt`
that welcomes AI crawlers,
`llms.txt` + `llms-full.txt` for generative engines, bilingual RSS feeds,
IndexNow + Bing submission, and dedicated Open Graph cards per surface
family. The internal-linking net is deliberate: generated articles get
deterministic tool links (`src/lib/blog-tool-links.ts` — Arabic articles link
the `/ar/` mirrors, and any EN tool URL a review model plants inside an AR
article is rewritten to the mirror), the eight tool
pages carry contextual article links and every paired article carries the
reverse tool link — one pair source, both directions
(`src/lib/tool-article-links.ts`). Citations in generated articles are allowed only as links to
whitelisted health authorities, and every external link is verified live at
publish. Internal `/blog/` links are verified deterministically at publish too
(`src/lib/blog-link-verify.ts`): each must resolve to a published slug of the
article's own language, and a dead or wrong-language link is unwrapped to its
anchor text. The article writer itself is grounded on the research stage's
extracted evidence — the top full-text pages (≤3 excerpts) ride the writing
prompt inside a data boundary, so body facts follow the live evidence instead
of model memory. A scheduled GEO probe measures how often Alkemos appears in AI
answers (`.github/workflows/geo-answer-visibility.yml`).

### Automated quality gates
Every push and pull request is audited on GitHub Actions by gates that
re-derive the truth from the code itself:

- **quality** — `tsc --noEmit` (0 errors), ESLint, and the full Vitest suite
  (path-scoped: doc-only pushes skip what they cannot change)
- **parity** — migration-registry heading vs filesystem truth, schema ↔ types
  mirror audit, and the knowledge-system consistency audit (state file
  integrity, number-free docs, registry coverage)
- **guard** — anti-regression scan for retired identifiers + broken UI wiring
  + the AI-router sole-door law
- **Supabase Preview** — migrations run against a preview database before
  production

Full narrative — what each gate derives and why: [`docs/CI_GATES.md`](./docs/CI_GATES.md)

---

## 🚀 Getting started

### Prerequisites
- **Node.js 20.9+** (CI runs Node 22 — or **Bun 1.3+**)
- A **Supabase** project (free tier works)
- An **OpenRouter** API key (free tier works — the platform uses free models;
  Groq, NVIDIA NIM, Gemini, and Cloudflare keys extend the chain)

### Install & run

```bash
git clone https://github.com/muscleshubfit-cpu/alkemos-aws.git
cd alkemos-aws
bun install                  # or: npm install
cp .env.example .env.local   # then fill in your keys
bun dev                      # or: npm run dev
```

Open http://localhost:3000.

Minimum environment for a working instance (full annotated reference in
[`.env.example`](./.env.example)):

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
OPENROUTER_API=sk-or-v1-xxxxxxxxxxxxx
```

**Demo mode:** without Supabase variables the app runs on localStorage —
demo coach `ahmed@coach.app` / `coach123`, demo client
`client@demo.app` / `client123` (seeded in `src/lib/data/auth.ts`).

### Database setup
Apply `supabase/migrations/` to your Supabase project (numeric files first,
then timestamped files in order — or simply `supabase db push` with the CLI).
The registry, naming laws, and manual-script rules live in
[`supabase/migrations/INDEX.md`](./supabase/migrations/INDEX.md). On this
repo's production the apply is automated by the repo-owned pipeline (the
`migrate` job in `deploy-aws.yml` + the daily migration-state audit), with
application verified — a green deploy is never assumed as proof.

---

## 🌍 Production hosting & deployment

The production origin is an **AWS Lightsail** instance (DNS cutover from
Vercel completed 2026-10-10; the migration record lives in
[`docs/archive/VERCEL-TO-AWS-HOSTING-MIGRATION-PLAN-2026-10-09.md`](./docs/archive/VERCEL-TO-AWS-HOSTING-MIGRATION-PLAN-2026-10-09.md)):

- **Runtime** — PM2 runs the Next.js server on `127.0.0.1:3000` in fork mode
  with a memory-restart valve (`ecosystem.config.js`); releases live under
  `/srv/alkemos/releases/<sha>` with an atomic `current` symlink flip
  (capistrano-style)
- **Edge on the box** — Caddy terminates TLS and reverse-proxies to PM2;
  `deploy/Caddyfile` replicates the platform's security headers and static
  cache rules
- **Global edge** — Cloudflare fronts the domain (DNS, TLS, the production
  HTML/image/sitemap cache layers, and `/api/*` rate limiting)
- **Deploy pipeline** — every code push to `main` runs the required tests
  (`tsc --noEmit` • ESLint • Vitest) in
  [`.github/workflows/deploy-aws.yml`](./.github/workflows/deploy-aws.yml)
  and deploys automatically on green: build → stage env (values synced from
  GitHub Secrets, never echoed) → safe activation with a
  `/api/build-info` health check → **automatic rollback** to the previous
  release on failure → a post-deploy verify battery (server vitals over SSH +
  edge checks). Doc-only pushes skip the deploy safely; manual
  `workflow_dispatch` stays for drills and re-runs. Manual rollback:
  `deploy/rollback.sh` on the server
- **Legacy posture** — [`vercel.json`](./vercel.json) is kept only for the
  documented DNS-rollback path; site URL, analytics, and ads integrations are
  env-configured

---

## 📚 Documentation

| Doc | What it covers |
|---|---|
| [`STATE.md`](./STATE.md) | Live project status — the single official status file |
| [`docs/README.md`](./docs/README.md) | Documentation index & lifecycle registry |
| [`DEVELOPER_GUIDE.md`](./DEVELOPER_GUIDE.md) | Developer onboarding + architecture deep-dive (Arabic) |
| [`docs/TECH_REFERENCE.md`](./docs/TECH_REFERENCE.md) | Supabase, RLS, migrations, storage — deep technical reference (Arabic) |
| [`docs/CI_GATES.md`](./docs/CI_GATES.md) | The CI quality gates — what each derives and why |
| [`supabase/migrations/INDEX.md`](./supabase/migrations/INDEX.md) | Binding migration registry |
| [`.env.example`](./.env.example) | Annotated environment variable reference |
| [`SECURITY.md`](./SECURITY.md) | Security policy |
| [`docs/archive/AUTHORITY-ENGINE-RELATION-2026-11-09.md`](./docs/archive/AUTHORITY-ENGINE-RELATION-2026-11-09.md) | The independent Authority Growth Engine (backlinks) project — its relation to this site, isolation guarantees, and verified results (Arabic) |
| [`docs/healthy-recipes-platform/`](./docs/healthy-recipes-platform/) | The Healthy Recipes platform — the full repository audit and the executable implementation plan for the bilingual daily recipes engine (Arabic; executed in full P1→P9 on 2026-11-10; the daily pair's failure forensics + root-cause fix lives in `docs/archive/RECIPES-WORKFLOW-FAILURE-FORENSICS-2026-11-12.md`) |
| [`CONTRIBUTING.md`](./CONTRIBUTING.md) | Contribution policy (proprietary — issues only) |
| [`worklog.md`](./worklog.md) | Active task log (full history in `archive/`) |
| [`CHANGELOG.md`](./CHANGELOG.md) | How change history is tracked in this repo |
| [`LICENSE`](./LICENSE) | Proprietary license terms |

Living docs stay slim by law; the dated files under `docs/` are the governing
reports of past work (audit, incident, and implementation records), and
`archive/` holds the frozen history.

---

## 🤝 Contributing & security

See [`CONTRIBUTING.md`](./CONTRIBUTING.md) for the contribution policy
(proprietary project — issues first, no unauthorized redistribution) and
[`SECURITY.md`](./SECURITY.md) for the security policy, secrets handling, and
vulnerability reporting. Agents and automation working on this repo are bound
by [`AGENTS.md`](./AGENTS.md).

---

## 📝 License

This project is **proprietary**. All rights reserved — see
[`LICENSE`](./LICENSE).

You may **NOT** redistribute it, deploy a competing service, remove the
license notice, or use it to train commercial code-generation models.
Production infrastructure, customer data, financial data, and confidential
business information never appear in this repository.
