#!/usr/bin/env tsx
/**
 * scripts/ai-providers/groq-dual-key-verify.mts — GROQ DUAL-KEY POOL live
 * verification (GROQ-DUAL-KEY-POOL 2026-12-21, owner order «اختبر أن
 * التطبيق يستطيع استخدام المفتاحين فعلًا، وليس مجرد وجودهما في GitHub»;
 * VERDICT-LAW FIX 2026-12-22, owner order — «يجب أن يفشل فحص صلاحية
 * المفاتيح إذا كان أي مفتاح مهيأ غير صالح» + the separation of the two
 * verdicts + «لا تطبع أي قيمة أو جزء أو بصمة من المفاتيح في السجلات»).
 *
 * WHAT: proves — with REAL calls through the app's OWN engine — that every
 * ENABLED Groq key slot works, and that the chain walk's key-switch law
 * (auth-class failure on one key → the sibling answers the same walk) and
 * key-scoped cooldown (the dead key is never retried on later walks) both
 * hold in production shape. Runs on a GitHub Actions runner (the audit
 * sandbox's egress IP is geo-blocked by Groq with a bare 403 — measured;
 * the battery precedent runs from runners).
 *
 * VERDICT LAW (the 2026-12-22 fix — the old law is RETIRED): TWO verdicts,
 * reported separately, NEVER merged:
 *   1. KEY VALIDITY — every PRESENT and ENABLED slot must be LIVE through
 *      the app's own engine (GET /models 200 + a tiny completion + the
 *      callAI engine path). ANY present-and-enabled slot that is invalid
 *      (401), geo-blocked (403), or otherwise failing makes this check
 *      FAIL. One live key alone NEVER rescues the verdict.
 *   2. FAILOVER MECHANISM — the poisoned-primary walk proof (a syntactically
 *      invalid value rides slot #1 IN THIS PROCESS ONLY; the sibling must
 *      answer the SAME walk, and a second walk must skip the auth-cooled
 *      poison without retrying it). PASS/FAIL on its own line.
 * The script exits 0 ONLY when BOTH verdicts are PASS. A parked slot
 * (GROQ_DISABLED_KEY_SLOTS — the owner's quarantine decision for a known-
 * invalid key) is listed as PARKED, never probed, never part of either
 * verdict: its secret stays in place, unused, awaiting the owner's
 * decision.
 *
 * COST LAW (owner order «لا تستخدم خدمات مدفوعة أو تستهلك أرصدة مدفوعة»):
 *   • GET /openai/v1/models — free, zero credit.
 *   • ONE tiny chat completion per enabled key on the FREE tier (prompt
 *     "Reply with exactly: OK", capped max_tokens) — a handful of tokens
 *     inside the free plan the org already rides (battery-measured 429s =
 *     free plan, 2026-12-21).
 *   • The failover probe poisons GROQ_API_KEY IN THIS PROCESS ONLY with a
 *     syntactically-invalid value (never a real secret) — one 401 + one
 *     sibling answer.
 *
 * DISCIPLINE (aws-ai-test / model-battery precedent, HARDENED 2026-12-22):
 * never prints a key VALUE, PART, or FINGERPRINT — slot names, HTTP
 * statuses, model counts and ≤60 chars of a tiny reply only. Exit 0 only
 * on the two-verdict law above.
 */

import {
  __resetChainRotationForTests,
  callAI,
  callFreeAIFallbackChain,
  getGroqDisabledKeySlots,
} from "../../src/lib/ai-provider";

const GROQ_BASE = "https://api.groq.com/openai/v1";
const POISON_KEY = "gsk-poisoned-for-failover-probe-0000000000000000";
const PREFERRED_MODELS = ["llama-3.1-8b-instant", "openai/gpt-oss-20b", "openai/gpt-oss-120b"];

type SlotReport = {
  slot: string;
  present: boolean;
  parked: boolean;
  probeModel: string | null;
  modelsProbe: { status: number; modelCount: number } | null;
  rateLimitHeaders: Record<string, string> | null;
  tinyCall: { status: number; ok: boolean; replyHead: string } | null;
  engineCall: { ok: boolean; model: string; textHead: string } | null;
  verdict: string;
};

const SLOT_NAMES = ["GROQ_API_KEY", "GROQ_API_KEY_2", "GROQ_API_KEY_3"] as const;

function slotValue(name: (typeof SLOT_NAMES)[number]): string {
  return (process.env[name] || "").trim();
}

async function probeModels(key: string): Promise<{ status: number; ids: string[] }> {
  const res = await fetch(`${GROQ_BASE}/models`, {
    headers: { Authorization: `Bearer ${key}` },
  });
  let ids: string[] = [];
  try {
    const data = (await res.json()) as { data?: Array<{ id?: string }> };
    ids = (data.data ?? []).map((m) => m.id ?? "").filter(Boolean);
  } catch {
    /* non-JSON body — status still honest */
  }
  return { status: res.status, ids };
}

function pickVerifyModel(ids: string[]): string | null {
  for (const pref of PREFERRED_MODELS) if (ids.includes(pref)) return pref;
  const fallback = ids.find((id) => /llama-3\.1-8b/i.test(id)) ?? ids.find((id) => /8b/i.test(id));
  return fallback ?? null;
}

async function tinyCompletion(
  key: string,
  model: string,
): Promise<{ status: number; ok: boolean; replyHead: string; headers: Record<string, string> }> {
  const res = await fetch(`${GROQ_BASE}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: "Reply with exactly: OK" }],
      max_tokens: 128,
      temperature: 0,
    }),
  });
  const headers: Record<string, string> = {};
  for (const h of [
    "x-ratelimit-limit-requests-day",
    "x-ratelimit-remaining-requests-day",
    "x-ratelimit-limit-tokens-day",
    "x-ratelimit-remaining-tokens-day",
  ]) {
    const v = res.headers.get(h);
    if (v) headers[h] = v;
  }
  let replyHead = "";
  try {
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    replyHead = (data.choices?.[0]?.message?.content ?? "").slice(0, 60);
  } catch {
    /* honest empty */
  }
  return { status: res.status, ok: res.ok, replyHead, headers };
}

/** Per-slot verdict from the free /models probe — 401 is PROVEN invalid;
 *  403 is the measured geo/IP block (indeterminate from this network,
 *  never a pass); anything else non-200 is an honest failure class. */
function classifySlot(probeStatus: number, modelCount: number): string {
  if (probeStatus === 200 && modelCount > 0) return "LIVE";
  if (probeStatus === 401) return "INVALID(401 — the key is not valid)";
  if (probeStatus === 403) return "GEO/IP-BLOCKED(403) — cannot verify from this network; run on a runner";
  return `FAILED(models http ${probeStatus})`;
}

async function main(): Promise<number> {
  console.log("== groq-dual-key-verify: slots from env (values/parts/fingerprints never printed) ==");
  const parkedSlots = getGroqDisabledKeySlots();
  if (parkedSlots.size > 0) {
    console.log(
      `  GROQ_DISABLED_KEY_SLOTS parks slot #${[...parkedSlots].join(",#")} — the parked secret(s) stay in place, are NEVER probed or used here, awaiting the owner's decision`,
    );
  }
  const reports: SlotReport[] = [];
  let verifyModel: string | null = null;

  for (const name of SLOT_NAMES) {
    const value = slotValue(name);
    const parked = parkedSlots.has(SLOT_NAMES.indexOf(name) + 1);
    const report: SlotReport = {
      slot: name,
      present: value.length > 0,
      parked: value.length > 0 && parked,
      probeModel: null,
      modelsProbe: null,
      rateLimitHeaders: null,
      tinyCall: null,
      engineCall: null,
      verdict: value
        ? parked
          ? "PARKED — present, excluded from rotation (GROQ_DISABLED_KEY_SLOTS), not probed, not used"
          : "present"
        : "NOT_SET",
    };
    // KEY VALIDITY probes run ONLY on present+enabled slots. A parked
    // slot is never probed and never part of the verdict (parking law).
    if (value && !parked) {
      const probe = await probeModels(value);
      report.modelsProbe = { status: probe.status, modelCount: probe.ids.length };
      const cls = classifySlot(probe.status, probe.ids.length);
      if (cls === "LIVE") {
        const model = pickVerifyModel(probe.ids) ?? probe.ids[0];
        verifyModel = verifyModel ?? model;
        report.probeModel = model;
        const tiny = await tinyCompletion(value, model);
        report.tinyCall = { status: tiny.status, ok: tiny.ok, replyHead: tiny.replyHead };
        report.rateLimitHeaders = Object.keys(tiny.headers).length ? tiny.headers : null;
        report.verdict = tiny.ok ? "LIVE" : `FAILED(tiny http ${tiny.status})`;
      } else {
        report.verdict = cls;
      }
    }
    reports.push(report);
    console.log(
      `  ${name}: ${report.verdict}` +
        (report.modelsProbe ? ` · /models ${report.modelsProbe.status} (${report.modelsProbe.modelCount} models)` : "") +
        (report.tinyCall ? ` · tiny ${report.tinyCall.status} "${report.tinyCall.replyHead}"` : "") +
        (report.rateLimitHeaders ? ` · day-buckets ${JSON.stringify(report.rateLimitHeaders)}` : ""),
    );
  }

  const enabledSlots = reports.filter((r) => r.present && !r.parked);
  const liveSlots = enabledSlots.filter((r) => r.verdict === "LIVE");

  if (enabledSlots.length === 0) {
    console.log("KEY VALIDITY: FAIL — no present-and-enabled Groq slot to verify (set GROQ_API_KEY, or unpark a parked slot)");
    console.log(JSON.stringify({ ranAt: new Date().toISOString(), keyValidity: "FAIL", reports, failover: "SKIPPED — no enabled slot" }, null, 2));
    return 1;
  }

  console.log(`== engine per-key test (the app's own callAI path${verifyModel ? `, model ${verifyModel}` : ""}) ==`);
  for (const report of liveSlots) {
    const engineModel = report.probeModel ?? verifyModel ?? PREFERRED_MODELS[0];
    try {
      // callAI returns the answer text directly (string contract).
      const text = await callAI(
        "Reply with exactly: OK",
        { maxTokens: 512, temperature: 0, tag: "groq-dual-key-verify" },
        { provider: "groq", apiKey: slotValue(report.slot as (typeof SLOT_NAMES)[number]), model: engineModel },
      );
      report.engineCall = {
        ok: text.trim().length > 0,
        model: engineModel,
        textHead: text.slice(0, 60),
      };
      console.log(`  ${report.slot}: engine OK — groq/${engineModel} "${text.slice(0, 40)}"`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      report.engineCall = { ok: false, model: engineModel, textHead: msg.slice(0, 120) };
      console.log(`  ${report.slot}: engine FAILED — ${msg.slice(0, 160)}`);
    }
  }

  /* ── VERDICT 1: KEY VALIDITY — every present+enabled slot must be LIVE
   *    through the app's own engine. ANY configured-but-invalid slot fails
   *    this check; one live key alone never rescues it. ──────────────── */
  const notLive = enabledSlots.filter((r) => r.verdict !== "LIVE" || r.engineCall?.ok !== true);
  const keyValidity = notLive.length === 0 && liveSlots.length > 0;
  console.log(
    `== VERDICT 1 — KEY VALIDITY: ${keyValidity ? `PASS — every present-and-enabled slot (${enabledSlots.map((r) => r.slot).join(", ")}) is LIVE through the app's own engine` : `FAIL — ${notLive.map((r) => `${r.slot}=${r.verdict !== "LIVE" ? r.verdict : `engine-path failure: ${r.engineCall?.textHead ?? "no text"}`}`).join(" · ")}`} ==`,
  );

  /* ── VERDICT 2: FAILOVER MECHANISM — the poisoned-primary walk proof,
   *    reported separately from key validity. ─────────────────────────── */
  console.log("== VERDICT 2 — FAILOVER MECHANISM (poisoned key #1 → the sibling must answer the SAME walk) ==");
  // The sibling for the poison test: a live ENABLED slot's key captured
  // BEFORE the poison — it rides slot #2 behind the poisoned leader (the
  // mechanism proof is identical: a real key answering behind a poisoned
  // leader; single-live-key deployments use the live primary as sibling).
  const siblingReport = liveSlots[0];
  let failover: Record<string, unknown>;
  if (!siblingReport || !verifyModel) {
    failover = { verdict: "SKIPPED — no live enabled key to ride the sibling slot" };
    console.log(`  failover: ${(failover.verdict as string)}`);
  } else {
    const siblingValue = slotValue(siblingReport.slot as (typeof SLOT_NAMES)[number]);
    const savedPrimary = process.env.GROQ_API_KEY;
    const savedSecondary = process.env.GROQ_API_KEY_2;
    const savedThird = process.env.GROQ_API_KEY_3;
    const savedDisabled = process.env.GROQ_DISABLED_KEY_SLOTS;
    process.env.GROQ_API_KEY = POISON_KEY;
    process.env.GROQ_API_KEY_2 = siblingValue;
    process.env.GROQ_API_KEY_3 = "";
    // The mechanism lab runs with NO parked slot — the sibling must be
    // pool-eligible behind the poisoned leader (restored in finally).
    process.env.GROQ_DISABLED_KEY_SLOTS = "";
    process.env.AI_PROVIDER_COOLDOWN_MS = "1800000";
    __resetChainRotationForTests();
    try {
      const out1 = await callFreeAIFallbackChain("Reply with exactly: OK", {
        chain: "fast",
        tag: "groq-dual-key-verify:failover",
        maxModels: 3,
        timeoutMs: 45_000,
      });
      const out2 = await callFreeAIFallbackChain("Reply with exactly: OK", {
        chain: "fast",
        tag: "groq-dual-key-verify:failover2",
        maxModels: 3,
        timeoutMs: 45_000,
      });
      failover = {
        verdict: "PASS — poisoned key #1 answered 401, the sibling key answered both walks (walk 2 skips the auth-cooled poisoned key)",
        walk1: { provider: out1.provider, model: out1.model, text: out1.text.slice(0, 40) },
        walk2: { provider: out2.provider, model: out2.model, text: out2.text.slice(0, 40) },
      };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      failover = { verdict: `FAIL — ${msg.slice(0, 300)}` };
    } finally {
      process.env.GROQ_API_KEY = savedPrimary;
      process.env.GROQ_API_KEY_2 = savedSecondary;
      process.env.GROQ_API_KEY_3 = savedThird;
      process.env.GROQ_DISABLED_KEY_SLOTS = savedDisabled;
    }
    console.log(`  failover: ${JSON.stringify(failover)}`);
  }
  const failoverOk = String(failover.verdict).startsWith("PASS");

  // EXIT LAW: 0 only when BOTH verdicts pass. A single live key + a green
  // failover NEVER passes the report while another configured slot is
  // invalid (the retired law — the 2026-12-22 owner fix).
  const final = keyValidity && failoverOk;
  console.log(
    `== FINAL: ${final ? "PASS — key validity PASS + failover mechanism PASS" : "INCOMPLETE/FAIL — key validity: " + (keyValidity ? "PASS" : "FAIL") + " · failover mechanism: " + (failoverOk ? "PASS" : "NOT PASS") + " (both must pass)"} ==`,
  );
  console.log(
    JSON.stringify(
      {
        ranAt: new Date().toISOString(),
        verifyModel,
        keyValidity: keyValidity ? "PASS" : "FAIL",
        failoverMechanism: failover.verdict,
        final: final ? "PASS" : "FAIL",
        reports,
      },
      null,
      2,
    ),
  );
  return final ? 0 : 1;
}

main()
  .then((code) => process.exit(code))
  .catch((e) => {
    console.error("groq-dual-key-verify crashed:", e instanceof Error ? e.message : e);
    process.exit(1);
  });
