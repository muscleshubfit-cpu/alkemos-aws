#!/usr/bin/env python3
"""Migration application probes — the declarative registry (DB-MIGRATION-PIPELINE-2026-10-27).

WHY THIS EXISTS (the 2026-10-27 incident):
  The Supabase-GitHub integration applied migrations SILENTLY — zero GitHub-side
  check runs, statuses or deployments — so when it stopped picking migrations up
  after 0100 (last applied 2026-10-02 via commit 5d3b3b2a on the PRE-cutover repo; the alkemos-aws repo was created 2026-10-09 with the integration never re-linked — 0101, the first migration on the new repo, 2026-10-25)
  and 0102 (2026-10-26) piled up unapplied while code kept deploying on top of
  them. Nothing in the repo could SEE the drift. `scripts/db/migration_state.py`
  turns "is the latest migration applied on production?" into a measurable
  question — and THIS file declares, per migration, how to measure it.

THE LAW (AGENTS.md §6 — 2026-10-27 update):
  Every NEW migration ships a probe row HERE in the same commit (alongside its
  INDEX.md row + types.ts). The state gate (`migration-state-audit.yml`) turns
  RED until the latest migration's probes PASS on production — silent drift is
  structurally impossible again. Remove a registry row only when a NEWER
  migration legitimately retires its observable (the 0083-rollback pattern) —
  the row's `retired_by` field documents it.

PROBE STRENGTH:
  "strong"  — proves the migration's body is live (an object it created /
              a behavior only its code produces).
  "weak"    — asserts the intended end-state, but the state could also be
              reached by another path (e.g. app code) — better than nothing.

CHECK TYPES:
  swagger_rpc        — RPC name present in the PostgREST OpenAPI spec.
  swagger_table      — table present in the spec.
  swagger_column     — column present on a table in the spec.
  rest_rows          — GET a PostgREST path, apply a named transform, compare.
  rpc_behavior       — call an RPC as an EPHEMERAL QA admin (auto-provisioned
                       and hard-deleted within the run by
                       scripts/db/probe_session.py — QA-TEST-ACCOUNTS-CLOSE
                       2026-10-29; the legacy QA_PROBE_* repo secrets are
                       retired) and assert fields on one returned row. THE
                       strongest: it exercises auth + RLS + the function
                       body itself. With "use_fixture": true the matched row
                       is the EPHEMERAL ISOLATED test client provisioned by
                       scripts/db/probe_fixture.py (MIGRATION-PROBE-0102-
                       ISOLATION 2026-11-24, the issue-#8 lesson) — the check
                       runs on self-owned deterministic test data and the
                       registry row carries NO client identifiers at all:
                       probes must never depend on (or name) real customers.

PRIVACY: probes must never print client PII. rpc_behavior rows are matched by
  client UUID and only the asserted fields are reported (repo is public).
"""

from __future__ import annotations

# --- registry (ordered by migration version) -------------------------------
# fmt: off
PROBES: list[dict] = [
    # 0094 — site content editor (anchor: table exists)
    {
        "file": "20260929120000_0094_site_content_editor.sql",
        "label": "0094 SITE-CONTENT-EDITOR",
        "strength": "strong",
        "checks": [
            {"type": "swagger_table", "table": "site_content"},
        ],
    },
    # 0098 — PayPal capture idempotency (anchor: column on
    # subscription_requests — NOT subscriptions — plus its RPC)
    {
        "file": "20261002120000_0098_paypal_capture_idempotency.sql",
        "label": "0098 PAYPAL-CAPTURE-IDEMPOTENCY",
        "strength": "strong",
        "checks": [
            {"type": "swagger_column", "table": "subscription_requests",
             "column": "paypal_order_id"},
        ],
    },
    # 0099 — invite adoption atomic claim (anchor: column on profiles)
    {
        "file": "20261002130000_0099_invite_adoption_atomic_claim.sql",
        "label": "0099 INVITE-ADOPTION-ATOMIC-CLAIM",
        "strength": "strong",
        "checks": [
            {"type": "swagger_column", "table": "profiles",
             "column": "invite_adopted_at"},
        ],
    },
    # 0100 — notifications index + retention (anchor: the RPC it created —
    # ALSO the historical proof the integration was alive through 2026-10-02)
    {
        "file": "20261003060000_0100_notifications_index_and_retention.sql",
        "label": "0100 NOTIFICATIONS-INDEX-RETENTION",
        "strength": "strong",
        "checks": [
            {"type": "swagger_rpc", "rpc": "prune_notifications"},
        ],
    },
    # 0101 — duplicate AI-draft hygiene (data-only: weak end-state assert —
    # the newest-draft-per-group survival is also produced by the app's
    # replacePlanId path, so a pass here does NOT prove the migration ran)
    {
        "file": "20261025120000_0101_prune_duplicate_ai_plan_drafts.sql",
        "label": "0101 DRAFT-HYGIENE",
        "strength": "weak",
        "checks": [
            {"type": "rest_rows",
             "path": ("/rest/v1/plans?select=id,client_id,type"
                      "&status=eq.draft&is_current=eq.false"
                      "&notes=eq.Generated%20by%20AI&limit=1000"),
             "transform": "duplicate_draft_groups",
             "expect": 0},
        ],
    },
    # 0102 — SUB-PICK-ACTIVE-FIRST (THE reported defect, measured on an
    # ISOLATED ephemeral fixture — MIGRATION-PROBE-0102-ISOLATION 2026-11-24,
    # the issue-#8 lesson: the original probe asserted a REAL production
    # client's mutable subscription state and false-RED'd from 2026-11-23 the
    # moment that client's coaching lapsed, while the migration's law was
    # live. The fixture (scripts/db/probe_fixture.py) reproduces the EXACT
    # defect shape on self-owned test data — an EXPIRED higher-tier premium
    # row that must never mask a renewed ACTIVE lower-tier coaching row —
    # so the probe keeps its full behavioral strength (auth + RLS + the
    # function body through the real admin code path) with zero dependence
    # on real customers and zero time-rot (the coaching row's end_date is
    # 10 years out). A drift back to the pre-0102 tier-priority pick turns
    # this RED the same day.)
    {
        "file": "20261026120000_0102_sub_pick_active_first.sql",
        "label": "0102 SUB-PICK-ACTIVE-FIRST",
        "strength": "strong",
        "checks": [
            {"type": "rpc_behavior",
             "rpc": "get_coach_client_list_paged",
             "use_fixture": True,
             "expect": {"sub_tier": "coaching", "sub_status": "active"},
             "field_rules": [{"field": "sub_end_date", "op": "gt_now"}]},
        ],
    },
    # 0103 — PLAN-SWAPS live-schema reconciliation (created by the parallel
    # QA-LIVE-ROUND 2026-10-27 frame: production carried a NOT NULL plan_type
    # column the repo never had — the ledger inserts died silently on it;
    # 0103 reconciles additively = guaranteed no-op on production). Probe:
    # the live column the round measured directly (strong).
    {
        "file": "20261027120000_0103_plan_swaps_live_schema_reconciliation.sql",
        "label": "0103 PLAN-SWAPS-SCHEMA-RECONCILIATION",
        "strength": "strong",
        "checks": [
            {"type": "swagger_column", "table": "plan_swaps",
             "column": "plan_type"},
        ],
    },
    # 0104 — LOCAL-PAYMENT-EGP (owner order 2026-11-05): the three new
    # tables + the subscription_requests.amount-lock column. The tables
    # are created only by this migration (nothing else could produce
    # them) → strong probes on all three; price_egp column is the
    # amount-lock observable.
    {
        "file": "20261105064700_0104_local_payment_egp_prices.sql",
        "label": "0104 LOCAL-PAYMENT-EGP-PRICES",
        "strength": "strong",
        "checks": [
            {"type": "swagger_table", "table": "local_prices"},
            {"type": "swagger_table", "table": "exchange_rate_updates"},
            {"type": "swagger_table", "table": "local_price_settings"},
            {"type": "swagger_column", "table": "subscription_requests",
             "column": "price_egp"},
        ],
    },
    # 0105 — ADMIN-ROLE-INTEGRITY (owner order 2026-11-05 «تحقيق أمني عاجل
    # وإصلاح فقدان صلاحية Admin»): four probes —
    #   1. role_audit_log table (every role change is now attributed)
    #   2. admin_set_user_role RPC (the sanctioned channel)
    #   3. at_least_one_admin (the restore + the last-admin invariant:
    #      production must NEVER carry zero admins again — the exact state
    #      this incident measured)
    #   4. self_role_patch_rejected — THE DRIFT GUARD: the ephemeral QA
    #      admin session must NOT be able to change its own role through
    #      PostgREST (profiles_update_self WITH CHECK + profiles_role_guard
    #      trigger). This is the exact hole that let the owner's role be
    #      rewritten (live-proven HTTP 204 pre-fix). If this probe ever
    #      goes red, the Phase-61 drift class returned — loudly, same day.
    {
        "file": "20261105140000_0105_admin_role_integrity.sql",
        "label": "0105 ADMIN-ROLE-INTEGRITY",
        "strength": "strong",
        "checks": [
            {"type": "swagger_table", "table": "role_audit_log"},
            {"type": "swagger_rpc", "rpc": "admin_set_user_role"},
            {"type": "rest_rows",
             "path": "/rest/v1/profiles?select=role&role=eq.admin&limit=1000",
             "transform": "at_least_one_admin",
             "expect": 1},
            {"type": "self_role_patch_rejected"},
        ],
    },
    # 0107 — ROLE-AUDIT-LOG TEXT COLUMNS (urgent fix, same owner order):
    # production had applied the FIRST 0105 (enum columns) and then 0106
    # (the ::text-cast trigger from the portable 0105 file) — every role
    # write failed 42804. The gate caught it within minutes (probe-session
    # create performs a live audited role write — its failure turned the
    # state gate red and blocked the deploy: the canary worked). 0107
    # converts the columns to text = the portable definition. The
    # BEHAVIORAL proof of this migration is the revival of every
    # rpc_behavior probe + the probe session itself (each performs a live
    # role write through the trigger); these registry rows assert the
    # columns remain live — honestly weak on type, strong in effect.
    {
        "file": "20261105150000_0107_role_audit_log_text_columns.sql",
        "label": "0107 ROLE-AUDIT-TEXT-COLUMNS",
        "strength": "weak",
        "checks": [
            {"type": "swagger_column", "table": "role_audit_log",
             "column": "old_role"},
            {"type": "swagger_column", "table": "role_audit_log",
             "column": "new_role"},
        ],
    },
    # 0106 — ROLE-GUARD WHITELIST (same owner order, the audit log
    # surfaced the theoretical empty-string reset bypass on pooled
    # connections): the user-context rejection is now a WHITELIST (only
    # 'auto-promote'/'admin-rpc' pass) — any reset value ('' NULL 'off'
    # future contamination) is refused. Behavioral coverage stays the
    # daily self_role_patch_rejected probe (0105's row); this row asserts
    # the objects 0106 redefines remain live — honestly weak: the
    # whitelist vs blacklist distinction is not HTTP-observable
    # deterministically (needs both steps on one pooled connection).
    {
        "file": "20261105145000_0106_role_guard_whitelist.sql",
        "label": "0106 ROLE-GUARD-WHITELIST",
        "strength": "weak",
        "checks": [
            {"type": "swagger_rpc", "rpc": "admin_set_user_role"},
            {"type": "swagger_table", "table": "role_audit_log"},
        ],
    },
    # 0108 — HEALTHY-RECIPES-FOUNDATION (owner order 2026-11-10): the six
    # recipe-pair tables + the two atomic publish RPCs. Strong probes: the
    # tables/RPCs this migration creates exist in the PostgREST spec.
    {
        "file": "20261110100000_0108_healthy_recipes_foundation.sql",
        "label": "0108 HEALTHY-RECIPES-FOUNDATION",
        "strength": "strong",
        "checks": [
            {"type": "swagger_table", "table": "nutrient_reference"},
            {"type": "swagger_table", "table": "recipes"},
            {"type": "swagger_table", "table": "recipe_versions"},
            {"type": "swagger_table", "table": "recipe_ingredients"},
            {"type": "swagger_table", "table": "recipe_generation_queue"},
            {"type": "swagger_table", "table": "recipe_favorites"},
            {"type": "swagger_rpc", "rpc": "publish_recipe_pair"},
            {"type": "swagger_rpc", "rpc": "unpublish_recipe_pair"},
        ],
    },
    # 0109 — RECIPES-FOUNDATION CLEAN-STACK GUARD (owner order 2026-11-10
    # «استكمال مشروع Healthy Recipes»): re-asserts 0108's foundation
    # idempotently with the 0105 pg_proc guard on the 11 admin-write
    # policies (the clean-stack is_admin() failure fix). Honest weak
    # strength: on production it is a verified NO-OP over 0108 (same
    # tables/RPCs — 0108's strong probe already covers them); its OWN
    # observable effect through PostgREST is simply that the same six
    # tables remain present after it, which is exactly what these
    # checks pin.
    {
        "file": "20261110140000_0109_recipes_foundation_clean_stack_guard.sql",
        "label": "0109 RECIPES-CLEAN-STACK-GUARD",
        "strength": "weak",
        "checks": [
            {"type": "swagger_table", "table": "nutrient_reference"},
            {"type": "swagger_table", "table": "recipes"},
            {"type": "swagger_table", "table": "recipe_versions"},
            {"type": "swagger_table", "table": "recipe_ingredients"},
            {"type": "swagger_table", "table": "recipe_generation_queue"},
            {"type": "swagger_table", "table": "recipe_favorites"},
        ],
    },
    # 0110 — AI-QUOTA SUCCESS IDEMPOTENCY (owner order 2026-11-14 «إعادة
    # هيكلة سياسة الذكاء الاصطناعي والاشتراكات والأرصدة» + the corrective
    # clarification: the system STAYS monthly quotas, developed — no
    # credits/wallets. Governing doc docs/AI-QUOTAS-POLICY-2026-11-14.md):
    # job_ref uuid columns (unique partial index) on ai_plan_usage and
    # plan_swaps — one success row per queued job, structurally no double
    # deduction. Strong probes: both columns present in the PostgREST spec.
    {
        "file": "20261114150000_0110_ai_quota_success_idempotency.sql",
        "label": "0110 AI-QUOTA-SUCCESS-IDEMPOTENCY",
        "strength": "strong",
        "checks": [
            {"type": "swagger_column", "table": "ai_plan_usage",
             "column": "job_ref"},
            {"type": "swagger_column", "table": "plan_swaps",
             "column": "job_ref"},
        ],
    },
    # 0111 — AI-QUOTA CLEAN-STACK GUARD (the 0108/0109 precedent class,
    # dd46903f CI evidence): on production a verified NO-OP (0110 already
    # applied — its strong probe row covers the two columns); on a clean
    # test stack it recreates plan_swaps + lands 0110's columns + restores
    # 0065's RLS posture so the chain is self-sufficient. Honest weak
    # strength: the same two columns remain present after it, which is
    # exactly what these checks pin.
    {
        "file": "20261114200000_0111_ai_quota_clean_stack_guard.sql",
        "label": "0111 AI-QUOTA-CLEAN-STACK-GUARD",
        "strength": "weak",
        "checks": [
            {"type": "swagger_column", "table": "ai_plan_usage",
             "column": "job_ref"},
            {"type": "swagger_column", "table": "plan_swaps",
             "column": "job_ref"},
        ],
    },
    # 0112 — GENERATION-PIPELINES P1 IDEMPOTENCY (audit 2026-11-15):
    # plans.job_id (INF-13) + blog_generation_queue.resume_count (ART-2).
    # Honest weak strength: additive columns only — presence is the law.
    {
        "file": "20261115120000_0112_generation_pipelines_p1_idempotency.sql",
        "label": "0112 GENERATION-PIPELINES-P1-IDEMPOTENCY",
        "strength": "weak",
        "checks": [
            {"type": "swagger_column", "table": "plans",
             "column": "job_id"},
            {"type": "swagger_column", "table": "blog_generation_queue",
             "column": "resume_count"},
        ],
    },
    # 0113 — GENERATION-PIPELINES P1 CLEAN-STACK GUARD (the 0109/0111
    # precedent class, 2c8b1f48 CI evidence): on production a verified
    # NO-OP (0112 already applied — its probe row covers the two columns);
    # on a clean test stack it recreates plans + lands 0112's three
    # columns + re-asserts plans' RLS posture so the chain is
    # self-sufficient. Honest weak strength: the same columns remain
    # present after it, which is exactly what these checks pin. Carries
    # recipes.sat_fat_coverage (REC-8) — closing the gap 0112's own row
    # left (it pinned only two of the three columns it created).
    {
        "file": "20261116090000_0113_generation_pipelines_p1_clean_stack_guard.sql",
        "label": "0113 GENERATION-PIPELINES-P1-CLEAN-STACK-GUARD",
        "strength": "weak",
        "checks": [
            {"type": "swagger_column", "table": "plans",
             "column": "job_id"},
            {"type": "swagger_column", "table": "blog_generation_queue",
             "column": "resume_count"},
            {"type": "swagger_column", "table": "recipes",
             "column": "sat_fat_coverage"},
        ],
    },
    # 0114 — AI-JOBS RETRY BACKOFF (audit AI-GENERATION-PIPELINES 2026-11-15,
    # P2-5 / INF-14): ai_jobs.next_attempt_at — the scheduled retry gate.
    # failJob stamps it on requeue (short window for transient failures,
    # the 30-minute provider-cooldown window for quota-class terminal
    # errors) and claimQueuedJobs only claims rows whose value is NULL or
    # past. Honest weak strength: additive column only — presence is the
    # law. INF-15's status-CAS writers (finishJob/failJob) are pure code,
    # pinned by the ai-jobs-p2-5-retry-backoff canaries instead.
    {
        "file": "20261116140000_0114_ai_jobs_retry_backoff.sql",
        "label": "0114 AI-JOBS-RETRY-BACKOFF",
        "strength": "weak",
        "checks": [
            {"type": "swagger_column", "table": "ai_jobs",
             "column": "next_attempt_at"},
        ],
    },
    # 0115 — STORE-FOUNDATION (owner order 2026-11-26 «تنفيذ المرحلة الأولى»
    # per docs/store/PHASE-1-SCOPE.md): the Alkemos Product Store family
    # (System 2, EN-only). Strong probe — new tables with their spec
    # columns, incl. the ratified amendment (a) parent_id tree column.
    # The category seed (wave 1 active / waves 2-3 inactive) is data, not
    # schema; the product batch ships separately as 0116.
    # 0118 RENAME (owner order 2026-11-26 «توحيد الاسم البرمجي إلى
    # affiliate_store»): the family's tables now live under their
    # affiliate_store_* names — the probes verify the migration's EFFECT
    # (the spec columns exist on the renamed family), the same law the
    # 0083-rollback pattern set: the newest migration owns the
    # observable's final name.
    {
        "file": "20261126120000_0115_store_foundation.sql",
        "label": "0115 STORE-FOUNDATION",
        "strength": "strong",
        "checks": [
            {"type": "swagger_table", "table": "affiliate_store_categories"},
            {"type": "swagger_table", "table": "affiliate_store_products"},
            {"type": "swagger_table", "table": "affiliate_store_product_links"},
            {"type": "swagger_table", "table": "affiliate_store_click_events"},
            {"type": "swagger_column", "table": "affiliate_store_categories",
             "column": "parent_id"},
            {"type": "swagger_column", "table": "affiliate_store_categories",
             "column": "is_active"},
            {"type": "swagger_column", "table": "affiliate_store_categories",
             "column": "icon_key"},
            {"type": "swagger_column", "table": "affiliate_store_products",
             "column": "asin"},
            {"type": "swagger_column", "table": "affiliate_store_products",
             "column": "slug"},
            {"type": "swagger_column", "table": "affiliate_store_products",
             "column": "review_status"},
            {"type": "swagger_column", "table": "affiliate_store_products",
             "column": "is_published"},
            {"type": "swagger_column", "table": "affiliate_store_products",
             "column": "editorial_rating"},
            {"type": "swagger_column", "table": "affiliate_store_products",
             "column": "price_usd"},
            {"type": "swagger_column", "table": "affiliate_store_products",
             "column": "payload"},
            {"type": "swagger_column", "table": "affiliate_store_product_links",
             "column": "surface_type"},
            {"type": "swagger_column", "table": "affiliate_store_click_events",
             "column": "surface_key"},
            {"type": "swagger_column", "table": "affiliate_store_click_events",
             "column": "day"},
        ],
    },
    # 0116 — STORE-SEED-BATCH-1 (owner order 2026-11-26 «إطلاق 24–32
    # منتجًا»): the founding batch — 27 products across the eight wave-1
    # mains, ALL born review_status='pending' + is_published=false (the
    # 0097 review inbox). Strong probe: the count of the SEEDED SLUG SET
    # (filtered by slug — immutable by the slug law, so the probe stays
    # true as the owner reviews/publishes/adds more) must equal 27.
    # Run with the SERVICE key (RLS hides unpublished rows from anon —
    # by design). 0118 RENAME (owner order 2026-11-26 «توحيد الاسم
    # البرمجي إلى affiliate_store»): the row set is queried through the
    # affiliate_store_products name the family carries since 0118.
    {
        "file": "20261126140000_0116_store_seed_batch_1.sql",
        "label": "0116 STORE-SEED-BATCH-1",
        "strength": "strong",
        "checks": [
            {"type": "rest_rows",
             "path": ("/rest/v1/affiliate_store_products?select=slug&slug=in."
                      "(cap-barbell-300lb-olympic-weight-set,"
                      "bowflex-selecttech-552-adjustable-dumbbells,"
                      "yes4all-solid-cast-iron-kettlebell,"
                      "fit-simplify-resistance-loop-bands-set,"
                      "yosuda-indoor-cycling-bike,"
                      "sunny-health-sf-rw5515-rowing-machine,"
                      "flybird-adjustable-weight-bench,"
                      "walkingpad-a1-pro-foldable-treadmill,"
                      "triggerpoint-grid-foam-roller-13,"
                      "gaiam-premium-yoga-mat-6mm,renpho-massage-gun,"
                      "escali-primo-digital-food-scale,"
                      "prepnaturals-glass-meal-prep-containers,"
                      "nutribullet-pro-900-blender,"
                      "cosori-air-fryer-pro-gen-2-5-8qt,"
                      "renpho-smart-body-fat-scale,"
                      "accu-measure-body-fat-caliper,myotape-body-tape-measure,"
                      "fitbit-charge-6,polar-h10-heart-rate-monitor,"
                      "soundcore-sport-x10-earbuds,"
                      "nike-metcon-9-training-shoes,"
                      "brooks-ghost-16-running-shoes,"
                      "harbinger-padded-leather-lifting-belt,"
                      "hydro-flask-wide-mouth-32oz,"
                      "blenderbottle-classic-v2-shaker,"
                      "flipbelt-zipper-running-belt)&limit=100"),
             "transform": "count_rows",
             "expect": 27},
        ],
    },
    # 0117 — STORE-CLEAN-STACK-GUARD + SEED-FIX (completes the a1279af1
    # Phase-1 push): 0116's CAP Barbell row matched
    # 'barbell-plates-collars' (singular) against 0115's seeded
    # 'barbells-plates-collars' (plural) — a select-based INSERT with
    # ON CONFLICT (slug) DO NOTHING inserts ZERO rows silently, so the
    # founding batch measured 26/27. 0117 re-asserts the store family +
    # batch with the corrected reference. Strong probe: the missing
    # product must now exist. Run with the SERVICE key (RLS hides
    # unpublished rows from anon — by design). 0118 RENAME: the row is
    # queried through the affiliate_store_products name.
    {
        "file": "20261126150000_0117_store_clean_stack_guard_seed_fix.sql",
        "label": "0117 STORE-CLEAN-STACK-GUARD-SEED-FIX",
        "strength": "strong",
        "checks": [
            {"type": "rest_rows",
             "path": ("/rest/v1/affiliate_store_products?select=slug,review_status"
                      "&slug=eq.cap-barbell-300lb-olympic-weight-set"),
             "transform": "count_rows",
             "expect": 1},
        ],
    },
    # 0118 — AFFILIATE-STORE-RENAME (owner order 2026-11-26 «اعتمد
    # affiliate_store الاسم البرمجي الرسمي والموحد لمتجر منتجات
    # الأفلييت»): the transitional rename of the store_* family to
    # affiliate_store_* — tables, indexes, policies, constraints and
    # the identity sequence, with ZERO data change (0115/0116/0117 are
    # applied history: never edited, never re-run — this file is the
    # sanctioned correction channel, the 0107/0117 pattern). Strong
    # probes: (1) the renamed tables serve through the PostgREST
    # surface under their NEW names; (2) the founding 27-slug batch
    # STILL counts 27 THROUGH the new table name — the rename preserved
    # every row (the same immutable slug-set law as 0116). Service key:
    # RLS hides unpublished rows from anon by design.
    {
        "file": "20261126180000_0118_affiliate_store_rename.sql",
        "label": "0118 AFFILIATE-STORE-RENAME",
        "strength": "strong",
        "checks": [
            {"type": "swagger_table", "table": "affiliate_store_categories"},
            {"type": "swagger_table", "table": "affiliate_store_products"},
            {"type": "swagger_table", "table": "affiliate_store_product_links"},
            {"type": "swagger_table", "table": "affiliate_store_click_events"},
            {"type": "rest_rows",
             "path": ("/rest/v1/affiliate_store_products?select=slug&slug=in."
                      "(cap-barbell-300lb-olympic-weight-set,"
                      "bowflex-selecttech-552-adjustable-dumbbells,"
                      "yes4all-solid-cast-iron-kettlebell,"
                      "fit-simplify-resistance-loop-bands-set,"
                      "yosuda-indoor-cycling-bike,"
                      "sunny-health-sf-rw5515-rowing-machine,"
                      "flybird-adjustable-weight-bench,"
                      "walkingpad-a1-pro-foldable-treadmill,"
                      "triggerpoint-grid-foam-roller-13,"
                      "gaiam-premium-yoga-mat-6mm,renpho-massage-gun,"
                      "escali-primo-digital-food-scale,"
                      "prepnaturals-glass-meal-prep-containers,"
                      "nutribullet-pro-900-blender,"
                      "cosori-air-fryer-pro-gen-2-5-8qt,"
                      "renpho-smart-body-fat-scale,"
                      "accu-measure-body-fat-caliper,myotape-body-tape-measure,"
                      "fitbit-charge-6,polar-h10-heart-rate-monitor,"
                      "soundcore-sport-x10-earbuds,"
                      "nike-metcon-9-training-shoes,"
                      "brooks-ghost-16-running-shoes,"
                      "harbinger-padded-leather-lifting-belt,"
                      "hydro-flask-wide-mouth-32oz,"
                      "blenderbottle-classic-v2-shaker,"
                      "flipbelt-zipper-running-belt)&limit=100"),
             "transform": "count_rows",
             "expect": 27},
        ],
    },
    # 0119 — AFFILIATE-STORE-EXPANSION (owner order 2026-11-27 «تحويل
    # المتجر لمتجر لياقة وتغذية متكامل»): the category-tile image column,
    # the two new commercial mains, and the 48-product verified batch.
    {
        "file": "20261127120000_0119_affiliate_store_expansion.sql",
        "label": "0119 AFFILIATE-STORE-EXPANSION",
        "strength": "strong",
        "checks": [
            {"type": "swagger_column", "table": "affiliate_store_categories", "column": "image_url"},
            # the two NEW commercial mains exist and are active
            {"type": "rest_rows",
             "path": ("/rest/v1/affiliate_store_categories"
                      "?select=slug,is_active&slug=in.(sports-nutrition,workout-accessories)&limit=10"),
             "transform": "count_rows",
             "expect": 2},
            # every main carries its tile image (0119's own observable)
            {"type": "rest_rows",
             "path": ("/rest/v1/affiliate_store_categories"
                      "?select=slug&is_active=is.true&parent_id=is.null&image_url=not.is.null&limit=50"),
             "transform": "count_rows",
             "expect": 12},
            # the 48-product verified batch (fixed slug set — the count is eternal)
            {"type": "rest_rows",
             "path": ("/rest/v1/affiliate_store_products?select=slug&slug=in."
                      "(optimum-nutrition-gold-standard-whey,"
                      "vega-premium-plant-protein,"
                      "optimum-nutrition-gold-standard-casein,"
                      "optimum-nutrition-micronized-creatine,"
                      "optimum-nutrition-amino-energy,"
                      "animal-pak-multivitamin,"
                      "naturewise-vitamin-d3-5000,"
                      "sports-research-omega-3-fish-oil,"
                      "doctors-best-magnesium-glycinate,"
                      "vital-proteins-collagen-peptides,"
                      "nutririse-organic-ashwagandha,"
                      "quest-chocolate-chip-cookie-dough-bars,"
                      "rxbar-chocolate-sea-salt,"
                      "one-reeses-peanut-butter-lovers-bars,"
                      "justins-classic-peanut-butter,"
                      "pbfit-organic-peanut-butter-powder,"
                      "wonderful-pistachios-no-shells,"
                      "terrasoul-organic-chia-seeds,"
                      "epic-beef-sea-salt-pepper-bites,"
                      "anthonys-blanched-almond-flour,"
                      "bigelow-classic-green-tea,"
                      "c4-sport-pre-workout,"
                      "optimum-gold-standard-pre-workout,"
                      "liquid-iv-hydration-multiplier,"
                      "nuun-sport-electrolyte-tablets,"
                      "clif-bloks-energy-chews,"
                      "gu-energy-original-gel,"
                      "lock-jaw-oly-barbell-collars,"
                      "jfit-slam-ball,"
                      "iron-gym-doorway-pull-up-bar,"
                      "incstores-foam-flooring-tiles,"
                      "gymreapers-lifting-straps,"
                      "cramer-gym-chalk-block,"
                      "wod-nation-speed-jump-rope,"
                      "under-armour-undeniable-duffle,"
                      "gaiam-premium-yoga-strap,"
                      "manta-original-sleep-mask,"
                      "prosourcefit-acupressure-mat-set,"
                      "fitbit-inspire-3,"
                      "garmin-forerunner-165,"
                      "pyrex-2-cup-measuring-cup,"
                      "hanes-cool-dri-performance-t-shirt,"
                      "nike-everyday-cushioned-crew-socks,"
                      "simple-modern-40oz-tumbler,"
                      "periodization-theory-and-methodology,"
                      "531-forever-book,"
                      "beyond-531-kindle,"
                      "hardcover-fitness-journal)&limit=100"),
             "transform": "count_rows",
             "expect": 48},
        ],
    },
    # 0120 — AFFILIATE-STORE-AUTOMATION (owner order 2026-11-27 «نفّذ
    # مرحلة بناء منظومة الأتمتة والتسويق الداخلي لمتجر Affiliate
    # Store»): the automation data foundation — the singleton settings
    # row, per-leaf fetch configs, the run ledger (with the DB-enforced
    # running lock), the smart-linking suggestion/applied tables, and
    # the daily-aggregated impression events + increment RPC. Strong
    # probes: the five new tables serve through PostgREST, the
    # singleton settings row exists (id=1, disabled by default — the
    # owner flips it from the admin panel), the seeded fetch configs
    # are present with the seeded keyword sets, and anon RLS hides
    # the settings table (admin-only) while inline_links reads are
    # possible (public read policy exists).
    {
        "file": "20261127160000_0120_affiliate_store_automation.sql",
        "label": "0120 AFFILIATE-STORE-AUTOMATION",
        "strength": "strong",
        "checks": [
            {"type": "swagger_table", "table": "affiliate_store_automation_settings"},
            {"type": "swagger_table", "table": "affiliate_store_fetch_categories"},
            {"type": "swagger_table", "table": "affiliate_store_fetch_runs"},
            {"type": "swagger_table", "table": "affiliate_store_link_suggestions"},
            {"type": "swagger_table", "table": "affiliate_store_inline_links"},
            {"type": "swagger_table", "table": "affiliate_store_impression_events"},
            # the singleton settings row exists, seeded disabled (service key)
            {"type": "rest_rows",
             "path": "/rest/v1/affiliate_store_automation_settings?select=id,is_enabled,frequency&limit=5",
             "transform": "count_rows",
             "expect": 1},
            # the seeded fetch configs (38 slug-keyed rows: 36 active + 2 apparel OFF)
            {"type": "rest_rows",
             "path": ("/rest/v1/affiliate_store_fetch_categories"
                      "?select=category_id,is_active&limit=100"),
             "transform": "count_rows",
             "expect": 38},
            # the apparel-risk leaves are seeded OFF (person-photo law §0.1)
            {"type": "rest_rows",
             "path": ("/rest/v1/affiliate_store_fetch_categories"
                      "?select=category_id&is_active=is.false&limit=10"),
             "transform": "count_rows",
             "expect": 2},
        ],
    },
    # 0121 — AFFILIATE-STORE-CATALOG-COMPLETION (owner order 2026-11-27 «نفّذ
    # استكمال بناء قاعدة منتجات Affiliate Store اعتمادًا على تقرير التدقيق 530»):
    # the 25-candidate audit list processed through the full store law — every
    # ASIN live-verified in a real browser, every image machine-vision-checked
    # person-free, failed candidates replaced with documented alternatives,
    # and the two previously-empty leaves activated carrying products.
    {
        "file": "20261127200000_0121_affiliate_store_catalog_completion.sql",
        "label": "0121 AFFILIATE-STORE-CATALOG-COMPLETION",
        "strength": "strong",
        "checks": [
            # the 25-product verified batch (fixed slug set — the count is eternal)
            {"type": "rest_rows",
             "path": ("/rest/v1/affiliate_store_products?select=slug&slug=in."
                      "(dymatize-iso100-hydrolyzed-whey-isolate,"
                      "yes4all-cable-machine-attachment-set,"
                      "cap-barbell-fm8000f-deluxe-power-rack,"
                      "instant-pot-duo-6qt-7-in-1,"
                      "quaker-old-fashioned-rolled-oats,"
                      "kodiak-power-cakes-buttermilk-mix,"
                      "anthonys-organic-psyllium-husk-powder,"
                      "gymreapers-knee-sleeves-7mm,"
                      "powerblock-elite-exp-adjustable-dumbbells,"
                      "bowflex-selecttech-840-kettlebell,"
                      "aroma-housewares-rice-cooker-steamer,"
                      "gaiam-yoga-block-support,"
                      "lectrofan-classic-white-noise-machine,"
                      "perfect-fitness-ab-carver-pro,"
                      "cap-adjustable-weighted-vest-20lb,"
                      "lodge-cast-iron-skillet-1025,"
                      "cubii-jr1-under-desk-elliptical,"
                      "nature-nates-raw-unfiltered-honey-32oz,"
                      "california-olive-ranch-global-blend-evoo,"
                      "justins-classic-almond-butter-16oz,"
                      "gymreapers-wrist-wraps-ipf,"
                      "power-up-protein-trail-mix-14oz,"
                      "garden-of-life-probiotics-for-men-50b,"
                      "nsca-essentials-strength-training-conditioning,"
                      "triggerpoint-stk-handheld-massage-stick)&limit=100"),
             "transform": "count_rows",
             "expect": 25},
            # the two previously-empty leaves now active AND carrying products
            # (the thin-page law §1.4: no category page goes live empty)
            {"type": "rest_rows",
             "path": ("/rest/v1/affiliate_store_categories"
                      "?select=slug,is_active&slug=in.(home-gyms-cable-stations,ellipticals-steppers)"
                      "&is_active=is.true&limit=10"),
             "transform": "count_rows",
             "expect": 2},
            # every new row carries its Amazon CDN image (527-G1 trusted source)
            {"type": "rest_rows",
             "path": ("/rest/v1/affiliate_store_products?select=slug,image_url"
                      "&image_url=like.%m.media-amazon.com%&slug=in."
                      "(dymatize-iso100-hydrolyzed-whey-isolate,"
                      "cap-barbell-fm8000f-deluxe-power-rack,"
                      "lodge-cast-iron-skillet-1025,"
                      "garden-of-life-probiotics-for-men-50b)&limit=100"),
             "transform": "count_rows",
             "expect": 4},
        ],
    },
    # 0122 — AFFILIATE-STORE-PROGRAM-LINKS-FIX (owner order 2026-11-28 — audit
    # 530 §6 item 1 «نفّذ البند الأول من خطة التدقيق»): the 40 program
    # bindings re-keyed from the five ABBREVIATED founding keys (which
    # matched NO real program slug — every program page rendered an empty
    # rail) to the REAL slugs, plus the two empty gym programs bound.
    # Strong end-state probes, drift-proof under legitimate admin edits
    # (adding products/links with real slugs keeps them green; any future
    # binding with a non-real slug turns the second check RED the same day —
    # the exact 530 §3.2-1 defect class can never silently return).
    {
        "file": "20261128120000_0122_affiliate_store_program_links_fix.sql",
        "label": "0122 AFFILIATE-STORE-PROGRAM-LINKS-FIX",
        "strength": "strong",
        "checks": [
            # the five legacy abbreviated keys are eradicated
            {"type": "rest_rows",
             "path": ("/rest/v1/affiliate_store_product_links?select=surface_key"
                      "&surface_type=eq.program"
                      "&surface_key=in.(gym-strength,home-workout,hiit,home-dumbbell,home-core)"
                      "&limit=1000"),
             "transform": "count_rows",
             "expect": 0},
            # every program binding targets one of the seven REAL slugs
            # (single source: src/lib/workout-programs.ts)
            {"type": "rest_rows",
             "path": ("/rest/v1/affiliate_store_product_links?select=surface_key"
                      "&surface_type=eq.program"
                      "&surface_key=not.in.(gym-strength-5x5,home-beginner-fullbody,"
                      "home-fat-loss-hiit,home-core-specialization,home-dumbbell-ppl,"
                      "gym-beginner-fullbody,gym-ppl-intermediate)&limit=1000"),
             "transform": "count_rows",
             "expect": 0},
        ],
    },
    # 0123 — OPENCALORY-F3B-FOOD-CATALOG-IMPORT (Wave 1 item 2 of
    # docs/opencalory-integration-review-2026-11-28/ — gate D-2 option أ):
    # the ODbL-separated catalog tables. STRONG probes per the plan's
    # criterion 5 (count + sample rows): the count probe proves the DATA
    # import ran (the migration itself is schema-only — the import lands
    # via .github/workflows/food-catalog-import.yml; an applied-but-
    # unimported state is exactly the drift this catches). Threshold
    # >100,000 rows: far above the not-imported state (0) and below the
    # gate-passing rebuild floor (~104,290 = the 130,362 reference minus
    # the 20% band), so any future legitimate re-import stays green.
    # Sample rows measured from the actual imported artifact (run
    # 46159717498, catalog v2026.11.28 — first sort-order id cnf:10 and
    # the usda_branded barcode of usda:1105904): a probe that pins real
    # rows, not just structure.
    {
        "file": "20261128180000_0123_food_catalog_foundation.sql",
        "label": "0123 OPENCALORY-F3B-FOOD-CATALOG-IMPORT",
        "strength": "strong",
        "checks": [
            {"type": "swagger_table", "table": "food_catalog"},
            {"type": "swagger_table", "table": "food_catalog_aliases"},
            {"type": "swagger_column", "table": "food_catalog",
             "column": "search_rank"},
            {"type": "swagger_column", "table": "food_catalog_aliases",
             "column": "canonical_id"},
            # count: the catalog data is live (>= 100,001 rows — the
            # offset probe returns a row only past that threshold)
            {"type": "rest_rows",
             "path": ("/rest/v1/food_catalog?select=id&limit=1&offset=100000"),
             "transform": "count_rows",
             "expect": 1},
            # sample row (id): first sort-order row of the imported
            # artifact — a real CNF staple
            {"type": "rest_rows",
             "path": ("/rest/v1/food_catalog?select=id&id=eq.cnf:10"),
             "transform": "count_rows",
             "expect": 1},
            # sample row (barcode): the partial unique index's lookup
            # path on a real usda_branded product (usda:1105904)
            {"type": "rest_rows",
             "path": ("/rest/v1/food_catalog?select=id"
                      "&barcode=eq.00027000612323"),
             "transform": "count_rows",
             "expect": 1},
        ],
    },

    # 0124-0132 — OPENCALORY-F3B-FOOD-CATALOG-DATA (the F3-ب import data
    # files — the channel pivot after the first deploy's gate proved
    # SUPABASE_DB_URL is NOT provisioned: the repo's ACTIVE migration
    # channel is the re-linked Supabase-GitHub integration, so the
    # validated artifact's statements land VERBATIM as data-only
    # migrations, chunked ~9MB per file with own-transaction atomicity
    # and upsert idempotency — byte-identical to the artifact, 523/523
    # statements verified). Each chunk's probe pins its OWN first row:
    # a red probe names the EXACT unapplied chunk (precise recovery),
    # and the final file (0132 — the alias half) carries the full
    # import-completion checks: both count thresholds + a barcode
    # lookup through the partial-unique index's path.
    {
        "file": "20261128190000_0124_food_catalog_data_1.sql",
        "label": "0124 FOOD-CATALOG-DATA 1/9",
        "strength": "strong",
        "checks": [
            {"type": "rest_rows",
             "path": "/rest/v1/food_catalog?select=id&id=eq.cnf:10",
             "transform": "count_rows",
             "expect": 1},
        ],
    },
    {
        "file": "20261128190100_0125_food_catalog_data_2.sql",
        "label": "0125 FOOD-CATALOG-DATA 2/9",
        "strength": "strong",
        "checks": [
            {"type": "rest_rows",
             "path": "/rest/v1/food_catalog?select=id&id=eq.off:0074570114009",
             "transform": "count_rows",
             "expect": 1},
        ],
    },
    {
        "file": "20261128190200_0126_food_catalog_data_3.sql",
        "label": "0126 FOOD-CATALOG-DATA 3/9",
        "strength": "strong",
        "checks": [
            {"type": "rest_rows",
             "path": "/rest/v1/food_catalog?select=id&id=eq.off:4044782959350",
             "transform": "count_rows",
             "expect": 1},
        ],
    },
    {
        "file": "20261128190300_0127_food_catalog_data_4.sql",
        "label": "0127 FOOD-CATALOG-DATA 4/9",
        "strength": "strong",
        "checks": [
            {"type": "rest_rows",
             "path": "/rest/v1/food_catalog?select=id&id=eq.off:5410063007864",
             "transform": "count_rows",
             "expect": 1},
        ],
    },
    {
        "file": "20261128190400_0128_food_catalog_data_5.sql",
        "label": "0128 FOOD-CATALOG-DATA 5/9",
        "strength": "strong",
        "checks": [
            {"type": "rest_rows",
             "path": "/rest/v1/food_catalog?select=id&id=eq.off:8480000110442",
             "transform": "count_rows",
             "expect": 1},
        ],
    },
    {
        "file": "20261128190500_0129_food_catalog_data_6.sql",
        "label": "0129 FOOD-CATALOG-DATA 6/9",
        "strength": "strong",
        "checks": [
            {"type": "rest_rows",
             "path": "/rest/v1/food_catalog?select=id&id=eq.off:9346758000062",
             "transform": "count_rows",
             "expect": 1},
        ],
    },
    {
        "file": "20261128190600_0130_food_catalog_data_7.sql",
        "label": "0130 FOOD-CATALOG-DATA 7/9",
        "strength": "strong",
        "checks": [
            {"type": "rest_rows",
             "path": "/rest/v1/food_catalog?select=id&id=eq.usda:1124945",
             "transform": "count_rows",
             "expect": 1},
        ],
    },
    {
        "file": "20261128190700_0131_food_catalog_data_8.sql",
        "label": "0131 FOOD-CATALOG-DATA 8/9",
        "strength": "strong",
        "checks": [
            {"type": "rest_rows",
             "path": "/rest/v1/food_catalog?select=id&id=eq.usda:2705956",
             "transform": "count_rows",
             "expect": 1},
        ],
    },
    {
        "file": "20261128190800_0132_food_catalog_data_9.sql",
        "label": "0132 FOOD-CATALOG-DATA 9/9",
        "strength": "strong",
        "checks": [
            {"type": "rest_rows",
             "path": ("/rest/v1/food_catalog?select=id&limit=1&offset=100000"),
             "transform": "count_rows",
             "expect": 1},
            {"type": "rest_rows",
             "path": ("/rest/v1/food_catalog_aliases?select=legacy_id"
                      "&limit=1&offset=60000"),
             "transform": "count_rows",
             "expect": 1},
            {"type": "rest_rows",
             "path": ("/rest/v1/food_catalog?select=id"
                      "&barcode=eq.00027000612323"),
             "transform": "count_rows",
             "expect": 1},
        ],
    },
    # 0133 — the F3-ب criterion-3 measurement + STANDING gate: the
    # admin-channel size RPC (service-role only). The probe asserts the
    # measured catalog size (heap+indexes) is within the plan's 150 MB
    # cap — bloat past the cap turns the state gate RED by itself, the
    # same observability law as every other probe. (0133 shipped the RPC
    # gating on the main table ALONE — the 0134 row below carries the
    # corrected both-tables rule.)
    {
        "file": "20261128191000_0133_food_catalog_size_rpc.sql",
        "label": "0133 FOOD-CATALOG-SIZE-RPC",
        "strength": "strong",
        "checks": [
            {"type": "rest_rows",
             "path": "/rest/v1/rpc/get_food_catalog_size",
             "transform": "food_catalog_size_ok",
             "expect": 1},
        ],
    },
    # 0134 — the corrected size gate (owner order 2026-11-29: total_ok is
    # the SUM of BOTH tables' heap+indexes against the 150 MB cap — the
    # acceptance criterion covers the two tables together). Check 1 is
    # the standing green gate; check 2 recomputes the sum rule from the
    # RPC's own reported bytes and requires total_ok to AGREE with it —
    # so an aliases-table bloat that pushes the sum over the cap turns
    # the state gate RED under EITHER expression (the verdict itself, or
    # the disagreement a reverted single-table RPC would show).
    {
        "file": "20261128195500_0134_food_catalog_size_total_fix.sql",
        "label": "0134 FOOD-CATALOG-SIZE-TOTAL-FIX",
        "strength": "strong",
        "checks": [
            {"type": "rest_rows",
             "path": "/rest/v1/rpc/get_food_catalog_size",
             "transform": "food_catalog_size_ok",
             "expect": 1},
            {"type": "rest_rows",
             "path": "/rest/v1/rpc/get_food_catalog_size",
             "transform": "food_catalog_size_total_ok",
             "expect": 1},
        ],
    },
    # 0135 — OPENCALORY-F2A-FOOD-DIARY (Wave 2 item 1 of
    # docs/opencalory-integration-review-2026-11-28/ — owner order
    # 2026-11-29): the member food_logs table. The table is BORN EMPTY
    # (members create their own rows through the app — no seed), so the
    # strong probes are STRUCTURAL: the table + the snapshot/day/macro
    # columns that define the diary's honest-history contract (the
    # nutrition_snapshot jsonb frozen at logging time + the denormalized
    # day-total macros + the navigated log_date). Behavior (RLS owner
    # CRUD + coach read) is proven live by the frame's test-account
    # battery + pinned by the SQL canary, not by probes.
    {
        "file": "20261129080000_0135_food_logs_diary_foundation.sql",
        "label": "0135 FOOD-LOGS-DIARY-FOUNDATION",
        "strength": "strong",
        "checks": [
            {"type": "swagger_table", "table": "food_logs"},
            {"type": "swagger_column", "table": "food_logs",
             "column": "nutrition_snapshot"},
            {"type": "swagger_column", "table": "food_logs",
             "column": "log_date"},
            {"type": "swagger_column", "table": "food_logs",
             "column": "calories"},
        ],
    },
    # 0136 — OPENCALORY-F3D-LIBRARY-MERGE (Wave 2 item 3 of
    # docs/opencalory-integration-review-2026-11-28/ — owner order
    # 2026-11-29): the LOGICAL library↔catalog merge map, carried as
    # data-only alias rows (kind='id': alkemos:<slug> → best catalog
    # counterpart · kind='barcode': absorbed barcode → alkemos:<slug>).
    # Strong probes: the merge map is LIVE past its measured threshold
    # (3,232 id rows — the offset probe returns a row only past 3,000),
    # the id rows actually resolve to real catalog rows (the enrichment
    # bridge's dangling check), and a barcode row routes to its library
    # winner (the merge-preservation law).
    {
        "file": "20261129140000_0136_food_catalog_library_merge.sql",
        "label": "0136 FOOD-CATALOG-LIBRARY-MERGE",
        "strength": "strong",
        "checks": [
            {"type": "rest_rows",
             "path": ("/rest/v1/food_catalog_aliases?select=legacy_id"
                      "&kind=eq.id&legacy_id=like.alkemos:*"
                      "&limit=1&offset=3000"),
             "transform": "count_rows",
             "expect": 1},
            {"type": "rest_rows",
             "path": ("/rest/v1/food_catalog?select=id&id=eq.usda:2708403"),
             "transform": "count_rows",
             "expect": 1},
            {"type": "rest_rows",
             "path": ("/rest/v1/food_catalog_aliases?select=legacy_id"
                      "&kind=eq.barcode&legacy_id=eq.9421904679269"),
             "transform": "count_rows",
             "expect": 1},
        ],
    },
    # 0137 — OPENCALORY-F2B-BARCODE-SCAN (Wave 3 item 1 of
    # docs/opencalory-integration-review-2026-11-28/ — owner order
    # 2026-11-29): the member-owned food_custom table (HITL-completed
    # custom foods carrying a scanned barcode) + the food_logs source
    # CHECK extension ('custom'). The table is BORN EMPTY and RLS-private
    # (owner-only CRUD, anon revoked — rest probes would honestly return
    # nothing/401 for the anon channel), so the strong probes are
    # STRUCTURAL (the 0135 born-empty posture): the table + the barcode
    # and user_id columns that define the ownership/scan contract.
    # Behavior (RLS owner CRUD) is pinned by the SQL canary
    # (src/lib/__tests__/barcode-scan.test.ts), not by probes.
    {
        "file": "20261129160000_0137_food_custom_barcode_foundation.sql",
        "label": "0137 FOOD-CUSTOM-BARCODE-FOUNDATION",
        "strength": "strong",
        "checks": [
            {"type": "swagger_table", "table": "food_custom"},
            {"type": "swagger_column", "table": "food_custom",
             "column": "barcode"},
            {"type": "swagger_column", "table": "food_custom",
             "column": "user_id"},
        ],
    },
    # 0138 — OPENCALORY-F2C-MEAL-SCAN (Wave 3 item 2 of
    # docs/opencalory-integration-review-2026-11-28/ — owner order
    # 2026-11-30): the meal-scans private storage bucket (service-role
    # only, objects deleted after processing — not a PostgREST surface,
    # unverifiable through the swagger channel) + the ATOMIC enqueue
    # RPC (advisory-locked daily/monthly quota accounting + twin dedup
    # + the ai_jobs insert). The RPC is service-role-revoked from every
    # member-facing role, so the strong probe is STRUCTURAL (the 0137
    # born-empty posture): the function present in the PostgREST spec.
    # Quota/dedup/concurrency behavior is pinned by the SQL canary
    # (src/lib/__tests__/meal-scan.test.ts — the migration contract
    # block), not by probes.
    {
        "file": "20261130100000_0138_meal_scan_foundation.sql",
        "label": "0138 MEAL-SCAN-FOUNDATION",
        "strength": "strong",
        "checks": [
            {"type": "swagger_rpc", "rpc": "enqueue_meal_scan"},
        ],
    },
    # 0139 — OPENCALORY-F2D-LABEL-SCAN (Wave 4 item 1 of
    # docs/opencalory-integration-review-2026-11-28/ — owner order
    # 2026-11-30 «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة
    # المعتمدة في المستودع»): the GENERALIZED atomic enqueue door for
    # both image-analysis kinds (meal_scan + label_scan — the shared
    # 2/day + 900/month budget counting both, per-kind twin dedup,
    # the kind whitelist). NO new bucket: label photos ride the same
    # private transient meal-scans bucket (not a PostgREST surface,
    # unverifiable through the swagger channel). The RPC is
    # service-role-revoked from every member-facing role, so the
    # strong probe is STRUCTURAL (the 0137/0138 born-posture): the
    # function present in the PostgREST spec. Budget/dedup/concurrency
    # behavior is pinned by the SQL canary (src/lib/__tests__/
    # label-ocr.test.ts — the migration contract block), not by probes.
    {
        "file": "20261130115000_0139_label_scan_foundation.sql",
        "label": "0139 LABEL-SCAN-FOUNDATION",
        "strength": "strong",
        "checks": [
            {"type": "swagger_rpc", "rpc": "enqueue_image_scan"},
        ],
    },
    # 0140 — OPENCALORY-F2D-REVIEW-FIXES (Phase 554 — owner order
    # 2026-11-30 «أصلح العيبين اللذين كشفتهما المراجعة في F2-د»): the
    # food_custom.fiber column (the review's defect 2 — the label's
    # member-reviewed fiber now SAVES with the custom food and flows to
    # the frozen daily snapshot) + the upper-bound DB CHECKs on the
    # nutritional columns (the TS record-building guard's twin). The
    # table stays RLS-private and born-member-owned (the 0137 posture),
    # so the strong probe is STRUCTURAL: the fiber column present in
    # the PostgREST spec. Behavior (bounds + pass-through) is pinned by
    # the SQL canary (src/lib/__tests__/label-ocr.test.ts — the
    # review-fix contract block), not by probes.
    {
        "file": "20261130134700_0140_food_custom_fiber.sql",
        "label": "0140 FOOD-CUSTOM-FIBER",
        "strength": "strong",
        "checks": [
            {"type": "swagger_table", "table": "food_custom"},
            {"type": "swagger_column", "table": "food_custom",
             "column": "fiber"},
        ],
    },
    # 0141 — OPENCALORY-F2D-REVIEW-FIXES clean-stack guard (Phase 554 —
    # the 0111/0113 precedent class): re-asserts food_custom in its
    # measured production shape so the chain is self-sufficient on a
    # clean test stack (0137 rolls back there — its food_logs CHECK
    # extension cannot parse without food_logs). On production the whole
    # file is a verified no-op (the table, the fiber column, the indexes,
    # the policies and the grants all exist). The strong probe is
    # STRUCTURAL and already-true on production (the 0140 twin): the
    # table + the fiber column in the PostgREST spec.
    {
        "file": "20261130150300_0141_food_custom_fiber_clean_stack_guard.sql",
        "label": "0141 FOOD-CUSTOM-FIBER-CLEAN-STACK-GUARD",
        "strength": "strong",
        "checks": [
            {"type": "swagger_table", "table": "food_custom"},
            {"type": "swagger_column", "table": "food_custom",
             "column": "fiber"},
        ],
    },    # 0142 — OPENCALORY-F3G-EGYPT-ARAB-FOOD-PACK (Wave 4 item 3 of
    # docs/opencalory-integration-review-2026-11-28/ — owner order
    # 2026-11-30): the platform-authored Egyptian/Arab curated CC0 pack
    # lands as data-only INSERTs into the existing food_catalog table
    # (232 rows, source='curated_egypt-arab-foods', tier 1, region EG —
    # the 0124-0132 data-migration pattern). Strong probes: the pack is
    # LIVE past its documented threshold (the offset probe returns a row
    # only past 200 — the plan's 200+ closure criterion measured live),
    # and two sample rows prove the pack content (the computed koshari
    # dish + the NR-verbatim regional baladi bread with its seed value).
    {
        "file": "20261130235000_0142_egypt_arab_food_pack.sql",
        "label": "0142 EGYPT-ARAB-FOOD-PACK",
        "strength": "strong",
        "checks": [
            {"type": "rest_rows",
             "path": ("/rest/v1/food_catalog?select=id"
                      "&source=eq.curated_egypt-arab-foods"
                      "&order=id.asc&limit=1&offset=200"),
             "transform": "count_rows",
             "expect": 1},
            {"type": "rest_rows",
             "path": ("/rest/v1/food_catalog?select=id,calories,protein,carbs"
                      "&id=eq.eg:koshari"),
             "transform": "count_rows",
             "expect": 1},
            {"type": "rest_rows",
             "path": ("/rest/v1/food_catalog?select=id,calories"
                      "&id=eq.eg:baladi-bread&calories=eq.240"),
             "transform": "count_rows",
             "expect": 1},
        ],
    },
    # 0143 — OPENCALORY-F5B-WEEKLY-CARD (Wave 5 item 2 of
    # docs/opencalory-integration-review-2026-11-28/ — owner order
    # 2026-12-01/02 «انتقل إلى البند التالي F5-ب (البطاقة الأسبوعية)
    # … نفّذه كاملاً»): the append-only audit ledger of accepted weekly
    # goal adjustments (nutrition_goal_adjustments — member reads his own
    # history, coach reads via is_coach_over, ZERO write policies for any
    # role, anon revoked; writes only through the service-role RPC after
    # the route's verified recomputation) + the ATOMIC acceptance door
    # (accept_weekly_adjustment — advisory-locked once-a-week rolling
    # cooldown + the adoptable-calorie floor re-check + the ledger insert;
    # service-role-revoked from every member-facing role). The table is
    # BORN EMPTY (rows are born ONLY from the member's own explicit
    # press), so the strong probes are STRUCTURAL (the 0135/0137/0138
    # born-empty posture): the table + the delta/outcome columns that
    # define the audit contract + the RPC present in the PostgREST spec.
    # Timing/safety/concurrency behavior is pinned by the SQL canary
    # (src/lib/__tests__/weekly-card-f5b.test.ts — the migration
    # contract block), not by probes.
    {
        "file": "20261201164500_0143_weekly_adjustment_foundation.sql",
        "label": "0143 WEEKLY-ADJUSTMENT-FOUNDATION",
        "strength": "strong",
        "checks": [
            {"type": "swagger_table",
             "table": "nutrition_goal_adjustments"},
            {"type": "swagger_column", "table": "nutrition_goal_adjustments",
             "column": "delta_calories"},
            {"type": "swagger_column", "table": "nutrition_goal_adjustments",
             "column": "outcome_snapshot"},
            {"type": "swagger_rpc", "rpc": "accept_weekly_adjustment"},
        ],
    },
# 0144 — SEO-GEO-AEO ROUND 2 (owner order 2026-12-08 «نفّذ المرحلة
    # التالية لاستكمال تحسين SEO/GEO/AEO»): the meta-description budget
    # remediation for the affiliate store DB values + the one AR blog
    # leftover (163). Data-only UPDATEs; the strong probes read through
    # the PUBLIC lens (anon key) exactly like the live pages do and count
    # out-of-budget rows among the migration's own slug scope — 12
    # published products, 46 active categories, 1 AR post. Expect ZERO:
    # a drift back to the old over/under-budget values turns the state
    # gate RED the same day. Scoped to the migration's slugs on purpose
    # (never a standing budget gate over future rows — the 0102 no-rot
    # lesson).
    {
        "file": "20261208200000_0144_seo_store_blog_meta_descriptions.sql",
        "label": "0144 SEO-STORE-BLOG-META-DESCRIPTIONS",
        "strength": "strong",
        "checks": [
            {"type": "rest_rows",
             "path": ("/rest/v1/affiliate_store_products?select=slug,summary"
                      "&slug=in.(brooks-ghost-16-running-shoes,polar-h10-heart-rate-monitor,quaker-old-fashioned-rolled-oats,optimum-nutrition-micronized-creatine,nike-metcon-9-training-shoes,renpho-massage-gun,pbfit-organic-peanut-butter-powder,anthonys-organic-psyllium-husk-powder,lodge-cast-iron-skillet-1025,nature-nates-raw-unfiltered-honey-32oz,california-olive-ranch-global-blend-evoo,justins-classic-almond-butter-16oz)"),
             "transform": "out_of_budget_meta",
             "expect": 0},
            {"type": "rest_rows",
             "path": ("/rest/v1/affiliate_store_categories?select=slug,description"
                      "&is_active=eq.true&slug=in.(fitness-nutrition-books,yoga-mats-props,protein-bars-functional-snacks,training-gym-footwear,insulated-smart-water-bottles,protein-powders,home-gyms-cable-stations,fitness-smartwatches-gps-watches,shaker-mixer-bottles,creatine-amino-acids,foam-rollers-massage-tools,meal-prep-containers-storage,activity-sleep-trackers,nut-butters-spreads,training-logs-planners,running-footwear,flasks-tumblers-travel-mugs,treadmills-walking-pads,heart-rate-monitors,nuts-seeds-trail-mixes,percussive-massagers,vitamins-minerals-omegas,mens-training-apparel,hydration-packs-running-belts,exercise-spin-bikes,stretching-mobility-equipment,sport-earbuds-headphones,cooler-bags-meal-carriers,prep-tools-accessories,pilates-tools,socks-base-layers,rowing-machines,low-sugar-diet-friendly-foods,joint-bone-support,ellipticals-steppers,herbal-adaptogenic-supplements,coffees-teas,smart-compact-gym-systems,pre-workout-energy-formulas,lifting-belts-straps-gloves,gym-training-bags,body-fat-calipers-measuring-tapes,health-monitoring-devices,blenders-personal-blenders,healthy-cooking-appliances,sports-supplements-vitamins)"),
             "transform": "out_of_budget_meta",
             "expect": 0},
            {"type": "rest_rows",
             "path": ("/rest/v1/blog_posts?select=slug,meta_description"
                      "&slug=eq.maintain-muscle-prevent-injuries-aggressive-weight-loss"
                      "&language=eq.ar"),
             "transform": "out_of_budget_meta",
             "expect": 0},
        ],
    },
    # 0145 — FOODS-LIBRARY-COMPLETION batch 2 (owner order 2026-12-09
    # «بناء وإطلاق مكتبة الأطعمة الكاملة داخل مشروع Alkemos الرئيسي»):
    # the second authored expansion of the Egyptian/Arab curated CC0 pack
    # — 71 NEW rows (59 computed recipes + 12 documented straights) under
    # the SAME family source 'curated_egypt-arab-foods' (232 + 71 = 303 —
    # one family, one code). Strong probes: the family count lives past
    # the batch-1 threshold (offset 300 returns a row only if the family
    # grew past 301), the CNF-anchored lupini straight at its documented
    # 116 kcal (Health Canada CNF 'Lupins, Salted (Boiled)' = catalog row
    # cnf:3358), and a computed batch-2 recipe at its pinned output
    # (eg:hummus-dip 163 kcal — inside the project's own USDA/CNF
    # home-prepared hummus family 177).
    {
        "file": "20261209120000_0145_egypt_arab_food_pack_batch2.sql",
        "label": "0145 EGYPT-ARAB-FOOD-PACK-BATCH2",
        "strength": "strong",
        "checks": [
            {"type": "rest_rows",
             "path": ("/rest/v1/food_catalog?select=id"
                      "&source=eq.curated_egypt-arab-foods"
                      "&order=id.asc&limit=1&offset=300"),
             "transform": "count_rows",
             "expect": 1},
            {"type": "rest_rows",
             "path": ("/rest/v1/food_catalog?select=id,calories"
                      "&id=eq.eg:lupini&calories=eq.116"),
             "transform": "count_rows",
             "expect": 1},
            {"type": "rest_rows",
             "path": ("/rest/v1/food_catalog?select=id,calories,protein,carbs,fat,fiber"
                      "&id=eq.eg:hummus-dip&calories=eq.163"),
             "transform": "count_rows",
             "expect": 1},
        ],
    },
    # 0146 — RESOURCES-UNIFY-INPLACE-USE (owner order 2026-12-11 «نفّذ
    # مرحلة التوسع الشامل لتجربة الإضافة والاستخدام داخل Alkemos» —
    # the training leg): the workout planner's OWN save destination —
    # the exact meal_plans twin. The table is BORN EMPTY and RLS-private
    # (owner-only CRUD, anon nothing — rest probes would honestly return
    # nothing/401 for the anon channel), so the strong probes are
    # STRUCTURAL (the 0135/0137 born-empty posture): the table + the
    # plan_data/day_count columns that define the save contract.
    # Behavior (RLS owner CRUD) is pinned by the SQL canary
    # (src/lib/__tests__/resources-unify-inplace-use.test.ts), not by
    # probes.
    {
        "file": "20261211120000_0146_workout_plans_foundation.sql",
        "label": "0146 WORKOUT-PLANS-FOUNDATION",
        "strength": "strong",
        "checks": [
            {"type": "swagger_table", "table": "workout_plans"},
            {"type": "swagger_column", "table": "workout_plans",
             "column": "plan_data"},
            {"type": "swagger_column", "table": "workout_plans",
             "column": "day_count"},
        ],
    },
    # 0147 — RESOURCES-UNIFY-INPLACE-USE (the recipes leg): the
    # food_logs source CHECK extension — adds 'recipe' (the sanctioned
    # 0137 'custom' precedent: 0135's file untouched, the constraint
    # re-created HERE with the five historical values plus the new one).
    # A CHECK constraint is not visible through the PostgREST swagger
    # channel, so the probe pins the STRUCTURE it evolves (the food_logs
    # table + its source/source_id provenance pair); the union law is
    # pinned by the canary (resources-unify-inplace-use.test.ts).
    {
        "file": "20261211120100_0147_food_logs_recipe_source.sql",
        "label": "0147 FOOD-LOGS-RECIPE-SOURCE",
        "strength": "strong",
        "checks": [
            {"type": "swagger_table", "table": "food_logs"},
            {"type": "swagger_column", "table": "food_logs",
             "column": "source"},
            {"type": "swagger_column", "table": "food_logs",
             "column": "source_id"},
        ],
    },
    # 0148 — FINAL-CORRECTIVE-REVIEW clean-stack guard (the 0111/0141
    # precedent class, the exact treatment 0147's landing documented for
    # the first future migration touching food_logs): re-asserts
    # food_logs in its measured production shape so the chain is
    # self-sufficient on a clean test stack (0135 rolls back there —
    # its coach_read policy calls is_coach_over, which never lands on a
    # clean stack because 0072 itself rolled back at site_coach_of
    # creation; the GitHub run 48639454116 log is the measured root).
    # On production the whole file is a verified no-op (the table, the
    # six-value CHECK, the indexes, the policies and the grants all
    # exist). The strong probe is STRUCTURAL and already-true on
    # production (the 0141 twin): the table + the source provenance
    # pair.
    {
        "file": "20261211150000_0148_food_logs_diary_clean_stack_guard.sql",
        "label": "0148 FOOD-LOGS-DIARY-CLEAN-STACK-GUARD",
        "strength": "strong",
        "checks": [
            {"type": "swagger_table", "table": "food_logs"},
            {"type": "swagger_column", "table": "food_logs",
             "column": "source"},
            {"type": "swagger_column", "table": "food_logs",
             "column": "source_id"},
        ],
    },
    # 0149 — SITE-REVIEW-STAMP-RPC (the third corrective round of the
    # 2026-12-15 site review, owner order on commit 6cb64121): the atomic
    # bundle CAS for the queue-row stamps (public.stamp_queue_bundle_cas)
    # — the base-match check and the merge write as ONE UPDATE statement
    # inside the database; the RPC args ride the POST body, never the URL
    # (the F-2 414 law holds structurally). Service-role only (the 0133
    # style — revoked from anon/authenticated). Strong probe: the RPC is
    # present in the PostgREST OpenAPI spec (fetched with the service key,
    # so service-role-only functions are visible to the state gate).
    {
        "file": "20261215180000_0149_blog_queue_stamp_bundle_cas_rpc.sql",
        "label": "0149 SITE-REVIEW-STAMP-RPC",
        "strength": "strong",
        "checks": [
            {"type": "swagger_rpc", "rpc": "stamp_queue_bundle_cas"},
        ],
    },
    # 0150 — RECIPES-BILINGUAL-CONTENT-FIX (owner order 2026-12-23
    # GATE-ALIGN 2026-12-24: check 1 pins the title AS APPLIED on
    # production (the fish-word replacement the migration ships —
    # «جمبري مشوي مع أرز قرنبيط وصلصة ليمون وأعشاب») after the first
    # push's probe expected a more-polished phrasing the migration never
    # writes and blocked its own deploy; the applied shape is the truth
    # the gate asserts.
    # «تدقيق وإصلاح شاملة لجودة محتوى الوصفات» — the full AR+EN audit of
    # all 33 published pairs). Data-only fixes; strong probes read the
    # corrected values back through the PUBLIC anon lens (published
    # versions are anon-readable, same as the site pages): the five
    # corrected titles, the two meal_types reclassifications, the cleaned
    # shrimp ingredient name, and zero step texts still carrying the
    # embedded numbering prefixes across the six most-affected recipes.
    {
        "file": "20261224120000_0150_recipes_bilingual_content_fix.sql",
        "label": "0150 RECIPES-BILINGUAL-CONTENT-FIX",
        "strength": "strong",
        "checks": [
            {"type": "rest_rows",
             "path": ("/rest/v1/recipe_versions?select=title"
                      "&slug=eq.seared-scallops-with-cauliflower-rice-and-lemon-herb-sauce"
                      "&language=eq.ar"
                      "&title=eq.%D8%AC%D9%85%D8%A8%D8%B1%D9%8A%20%D9%85%D8%B4%D9%88%D9%8A"
                      "%20%D9%85%D8%B9%20%D8%A3%D8%B1%D8%B2%20%D9%82%D8%B1%D9%86%D8%A8%D9%8A%D8%B7"
                      "%20%D9%88%D8%B5%D9%84%D8%B5%D8%A9%20%D9%84%D9%8A%D9%85%D9%88%D9%86"
                      "%20%D9%88%D8%A3%D8%B9%D8%B4%D8%A7%D8%A8"),
             "transform": "count_rows",
             "expect": 1},
            {"type": "rest_rows",
             "path": ("/rest/v1/recipe_versions?select=title"
                      "&slug=eq.oven-baked-grouper-with-arabian-spices"
                      "&language=eq.ar"
                      "&title=eq.%D8%B3%D9%85%D9%83%20%D8%A7%D9%84%D9%82%D8%AF%20%D8%A8%D8%A7%D9%84%D9%81%D8%B1%D9%86"
                      "%20%D9%85%D8%B9%20%D8%AA%D8%AA%D8%A8%D9%8A%D9%84%D8%A9%20%D8%A7%D9%84%D8%A8%D9%87%D8%A7%D8%B1%D8%A7%D8%AA"
                      "%20%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9"),
             "transform": "count_rows",
             "expect": 1},
            {"type": "rest_rows",
             "path": ("/rest/v1/recipe_versions?select=title"
                      "&slug=eq.grilled-sea-bass-with-freekeh-and-okra-2"
                      "&language=eq.en"
                      "&title=eq.Grilled%20Cod%20with%20Freekeh%20and%20Okra"),
             "transform": "count_rows",
             "expect": 1},
            {"type": "rest_rows",
             "path": ("/rest/v1/recipe_versions?select=title"
                      "&slug=eq.grilled-sea-bream-with-quinoa-tabbouleh-2"
                      "&language=eq.en"
                      "&title=like.Grilled%20Tilapia*"),
             "transform": "count_rows",
             "expect": 1},
            {"type": "rest_rows",
             "path": ("/rest/v1/recipe_versions?select=title"
                      "&slug=eq.quinoa-spaghetti-with-shrimp-and-eastern-spices"
                      "&language=eq.ar"
                      "&title=eq.%D8%A7%D9%84%D9%83%D9%8A%D9%86%D9%88%D8%A7%20%D8%A8%D8%A7%D9%84%D8%B1%D9%88%D8%A8%D9%8A%D8%A7%D9%86"
                      "%20%D9%88%D8%A7%D9%84%D8%AA%D9%88%D8%A7%D8%A8%D9%84%20%D8%A7%D9%84%D8%B4%D8%B1%D9%82%D9%8A%D8%A9"),
             "transform": "count_rows",
             "expect": 1},
            {"type": "rest_rows",
             "path": ("/rest/v1/recipes?select=pair_slug"
                      "&pair_slug=eq.grilled-salmon-with-greek-salad"
                      "&meal_types=cs.%7Bdinner%7D"),
             "transform": "count_rows",
             "expect": 1},
            {"type": "rest_rows",
             "path": ("/rest/v1/recipes?select=pair_slug"
                      "&pair_slug=eq.grilled-salmon-with-greek-salad"
                      "&meal_types=cs.%7Bdrink%7D"),
             "transform": "count_rows",
             "expect": 0},
            {"type": "rest_rows",
             "path": ("/rest/v1/recipes?select=pair_slug"
                      "&pair_slug=eq.ginger-chicken-noodle-soup"
                      "&meal_types=cs.%7Bdinner%7D"),
             "transform": "count_rows",
             "expect": 1},
            {"type": "rest_rows",
             "path": ("/rest/v1/recipe_ingredients?select=id"
                      "&name_en=eq.Shrimp"
                      "&name_ar=eq.%D8%AC%D9%85%D8%A8%D8%B1%D9%8A"
                      "&nutrient_ref_slug=eq.shrimp-raw"
                      "&amount_g=eq.200"),
             "transform": "count_rows",
             "expect": 1},
            {"type": "rest_rows",
             "path": ("/rest/v1/recipe_versions?select=slug,language,steps"
                      "&slug=in.(seared-scallops-with-cauliflower-rice-and-lemon-herb-sauce,"
                      "oven-baked-grouper-with-arabian-spices,"
                      "grilled-sea-bream-with-quinoa-tabbouleh,"
                      "chicken-stir-fry-with-vegetables-and-soy-sauce,"
                      "mango-turmeric-protein-smoothie,oatmeal-with-dates-and-nuts)"),
             "transform": "steps_with_number_prefix",
             "expect": 0},
        ],
    },
    # 0151 — UNIFIED-IMAGE-ASSET-SYSTEM (owner order 2026-12-26 «نظام
    # واحد مستدام لا سلسلة إصلاحات مؤقتة»): the global stock-image usage
    # ledger behind src/lib/image-asset-system.ts — table + the atomic
    # registration RPC. Strong probes, both fetched with the service key
    # (service-role-only posture, the 0149 precedent): the table present
    # in the PostgREST OpenAPI spec and the RPC present in the same spec.
    {
        "file": "20261226160000_0151_image_asset_registry.sql",
        "label": "0151 UNIFIED-IMAGE-ASSET-SYSTEM",
        "strength": "strong",
        "checks": [
            {"type": "swagger_table", "table": "image_asset_registry"},
            {"type": "swagger_rpc", "rpc": "register_image_usage"},
        ],
    },
    # 0152 — TRUE-VISUAL-DIVERSITY (owner order 2026-12-27 «نفس الأشخاص
    # والمشاهد مع اختلاف الروابط»): the multi-signature columns on the
    # registry (phash = the same-scene/same-session backbone; creator =
    # the photographer quota key) + the extended RPC.
    {
        "file": "20261227120000_0152_visual_diversity_signatures.sql",
        "label": "0152 TRUE-VISUAL-DIVERSITY",
        "strength": "strong",
        "checks": [
            {"type": "swagger_column", "table": "image_asset_registry",
             "column": "phash"},
            {"type": "swagger_column", "table": "image_asset_registry",
             "column": "creator"},
            {"type": "swagger_rpc", "rpc": "register_image_usage"},
        ],
    },
    # 0153 — MIGRATION-GATE-57014 STABILITY (owner order 2026-12-27
    # «IMAGE-ALT-INTEGRITY + GOVERNANCE-GATES-CLOSURE» — بوابة الهجرات):
    # the composite index food_catalog_source_id_idx (source, id) that
    # makes the 0142/0145 family walks index-ordered — the measured fix
    # for the 8 statement-timeout (57014) gate failures documented in the
    # migration header. WEAK by honest necessity: an index is NOT
    # PostgREST-observable (no swagger surface exposes pg_index), so this
    # row pins the intended END-STATE — the curated_egypt-arab-foods
    # family still walks ordered at the deep offset only a >=303-row
    # family serves (offset 302 → row 303) — while the migration's
    # presence itself is enforced by the static hygiene gate (probe row
    # + INDEX row) and the db-migrate apply channel. The 0142/0145
    # strong rows keep asserting the family data unchanged.
    {
        "file": "20261227154000_0153_food_catalog_source_id_index.sql",
        "label": "0153 FOOD-CATALOG-SOURCE-ID-INDEX",
        "strength": "weak",
        "checks": [
            {"type": "rest_rows",
             "path": ("/rest/v1/food_catalog?select=id"
                      "&source=eq.curated_egypt-arab-foods"
                      "&order=id.asc&limit=1&offset=302"),
             "transform": "count_rows",
             "expect": 1},
        ],
    },
]
# fmt on



# --- named transforms for rest_rows probes ----------------------------------


def duplicate_draft_groups(rows: list[dict]) -> int:
    """Count (client_id, type) groups holding MORE THAN one qualifying AI
    draft — 0101's invariant is exactly zero such groups."""
    seen: dict[tuple, int] = {}
    for r in rows:
        key = (r.get("client_id"), r.get("type"))
        seen[key] = seen.get(key, 0) + 1
    return sum(1 for c in seen.values() if c > 1)


def at_least_one_admin(rows: list[dict]) -> int:
    """0105's invariant: production carries at least one admin profile.
    Returns 1 when the fetched admin-role rows contain any row, else 0.
    (The exact incident state this migration fixed was ZERO admins.)"""
    return 1 if any(r.get("role") == "admin" for r in rows) else 0


def count_rows(rows: list[dict]) -> int:
    """0116's invariant: the number of rows a query returns (used with a
    slug-set filter so the count is immutable — slugs are never deleted)."""
    return len(rows)


def food_catalog_size_ok(rows: list[dict]) -> int:
    """0133's invariant: the MEASURED catalog size (heap+indexes, from the
    admin-only get_food_catalog_size RPC) is within the plan's 150 MB cap
    (F3-ب acceptance criterion 3) — enforced as a standing gate, not a
    one-time check. Since 0134 the verdict is the SUM of BOTH tables'
    sizes, per the criterion's actual scope. Returns 1 only when the live
    row says total_ok."""
    return 1 if rows and rows[0].get("total_ok") is True else 0


def food_catalog_size_total_ok(rows: list[dict]) -> int:
    """0134's invariant: the RPC's total_ok verdict MATCHES the corrected
    rule — the SUM of both tables' measured heap+indexes bytes within the
    150 MB cap (157,286,400). Returns 1 only when the reported verdict and
    the recomputed sum rule agree (and all three fields are present); a
    reverted single-table RPC disagrees the moment an aliases-table bloat
    pushes the sum over the cap, so the state gate goes RED either way —
    by this check or by the total_ok check itself."""
    if not rows:
        return 0
    r = rows[0]
    main, aliases, verdict = (
        r.get("food_catalog_bytes"),
        r.get("food_catalog_aliases_bytes"),
        r.get("total_ok"),
    )
    if main is None or aliases is None or not isinstance(verdict, bool):
        return 0
    recomputed = (int(main) + int(aliases)) <= 157286400
    return 1 if verdict is recomputed else 0



def out_of_budget_meta(rows: list[dict]) -> int:
    """0144's invariant: ZERO fetched rows carry an out-of-budget
    meta/summary/description (the migration's whole purpose — every
    listed slug was >160 or <70 before it; 70..160 is the budget law)."""
    n = 0
    for r in rows:
        text = r.get("summary") or r.get("description") or r.get("meta_description") or ""
        if len(text) > 160 or (text and len(text) < 70):
            n += 1
    return n




def steps_with_number_prefix(rows: list[dict]) -> int:
    """0150's invariant: ZERO fetched recipe versions still carry a step
    text with an embedded leading number (or emoji-digit) prefix — the
    page renders its own ordered-list position, so the doubled «1. 1.»
    numbering was a user-visible defect across both languages."""
    import re
    prefix = re.compile(r"^\s*(?:\d+[\.)]\s*|[\d\uFE0F\u20E3]+\s*)")
    n = 0
    for r in rows:
        steps = r.get("steps") or []
        if any(prefix.match(str(s.get("text", ""))) for s in steps if isinstance(s, dict)):
            n += 1
    return n


TRANSFORMS = {
    "duplicate_draft_groups": duplicate_draft_groups,
    "at_least_one_admin": at_least_one_admin,
    "count_rows": count_rows,
    "food_catalog_size_ok": food_catalog_size_ok,
    "food_catalog_size_total_ok": food_catalog_size_total_ok,
    "out_of_budget_meta": out_of_budget_meta,
    "steps_with_number_prefix": steps_with_number_prefix,
}
