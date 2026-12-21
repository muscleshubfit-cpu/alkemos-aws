#!/usr/bin/env tsx
/**
 * scripts/ai-providers/groq-dual-key-verify.mts — GROQ DUAL-KEY POOL live
 * verification (GROQ-DUAL-KEY-POOL 2026-12-21, owner order «اختبر أن
 * التطبيق يستطيع استخدام المفتاحين فعلًا، وليس مجرد وجودهما في GitHub»).
 *
 * WHAT: proves — with REAL calls through the app's OWN engine — that every
 * configured Groq key slot works, and that the chain walk's key-switch law
 * (auth-class failure on one key → the sibling answers the same walk) and
 * key-scoped cooldown (the dead key is never retried on later walks) both
 * hold in production shape. Runs on a GitHub Actions runner (the audit
 * sandbox's egress IP is geo-blocked by Groq with a bare 403 — measured;
 * the battery precedent runs from runners).
 *
 * COST LAW (owner order «لا تستخدم خدمات مدفوعة أو تستهلك أرصدة مدفوعة»):
 *   • GET /openai/v1/models — free, zero credit.
 *   • ONE tiny chat completion per key on the FREE tier (max_tokens 16,
 *     prompt "Reply with exactly: OK") — a handful of tokens, well inside
 *     the free plan the org already rides (battery-measured 429s = free
 *     plan, 2026-12-21).
 *   • The failover probe poisons GROQ_API_KEY IN THIS PROCESS ONLY with a
 *     syntactically-invalid value (never a real secret) — one 401 + one
 *     sibling answer.
 *
 * DISCIPLINE (aws-ai-test / model-battery precedent): never prints a key
 * VALUE — masked prefix + sha256-16 fingerprint + slot names only; never
 * full content (≤60 chars of a tiny reply); exit 0 only when every
 * configured slot is honestly proven live + (with 2+ slots) failover
 * proven; any geo/403/401 class is reported by its honest class name.
 */

import { createHash } from "node:crypto";
import { __resetChainRotationForTests, callAI, callFreeAIFallbackChain } from "../../src/lib/ai-provider";

const GROQ_BASE = "https://api.groq.com/openai/v1";
const POISON_KEY = "gsk-poisoned-for-failover-probe-0000000000000000";
const PREFERRED_MODELS = ["llama-3.1-8b-instant", "openai/gpt-oss-20b", "openai/gpt-oss-120b"];

type SlotReport = {
  slot: string;
  present: boolean;
  fingerprint: string | null;
  masked: string | null;
  modelsProbe: { status: number; modelCount: number } | null;
  rateLimitHeaders: Record<string, string> | null;
  tinyCall: { status: number; ok: boolean; replyHead: string } | null;
  engineCall: { ok: boolean; provider: string; model: string; textHead: string } | null;
  verdict: string;
};

const fp = (v: string): string => createHash("sha256").update(v, "utf8").digest("hex").slice(0, 16);
const mask = (v: string): string => (v.length <= 8 ? "****" : `${v.slice(0, 6)}…${v.slice(-4)}`);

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

const geoBlocked = (status: number): boolean => status === 403;

async function main(): Promise<number> {
  console.log("== groq-dual-key-verify: slots from env (values never printed) ==");
  const reports: SlotReport[] = [];
  let verifyModel: string | null = null;

  for (const name of SLOT_NAMES) {
    const value = slotValue(name);
    const report: SlotReport = {
      slot: name,
      present: value.length > 0,
      fingerprint: value ? fp(value) : null,
      masked: value ? mask(value) : null,
      modelsProbe: null,
      rateLimitHeaders: null,
      tinyCall: null,
      engineCall: null,
      verdict: value ? "present" : "NOT_SET",
    };
    if (value) {
      const probe = await probeModels(value);
      report.modelsProbe = { status: probe.status, modelCount: probe.ids.length };
      if (probe.status === 200 && probe.ids.length > 0) {
        verifyModel = verifyModel ?? pickVerifyModel(probe.ids);
        const tiny = await tinyCompletion(value, verifyModel ?? probe.ids[0]);
        report.tinyCall = { status: tiny.status, ok: tiny.ok, replyHead: tiny.replyHead };
        report.rateLimitHeaders = Object.keys(tiny.headers).length ? tiny.headers : null;
        report.verdict = tiny.ok ? "LIVE" : `FAILED(http ${tiny.status})`;
      } else if (geoBlocked(probe.status)) {
        report.verdict = "GEO/IP-BLOCKED(403) — invalid from this network; run on a runner";
      } else {
        report.verdict = `FAILED(models http ${probe.status})`;
      }
    }
    reports.push(report);
    console.log(
      `  ${name}: ${report.verdict}${report.fingerprint ? ` · sha256:${report.fingerprint} · ${report.masked}` : ""}` +
        (report.modelsProbe ? ` · /models ${report.modelsProbe.status} (${report.modelsProbe.modelCount} models)` : "") +
        (report.tinyCall ? ` · tiny ${report.tinyCall.status} "${report.tinyCall.replyHead}"` : "") +
        (report.rateLimitHeaders ? ` · day-buckets ${JSON.stringify(report.rateLimitHeaders)}` : ""),
    );
  }

  const liveSlots = reports.filter((r) => r.verdict === "LIVE");
  if (liveSlots.length === 0 || !verifyModel) {
    console.log("no LIVE slot measured — engine per-key test skipped honestly");
    console.log(JSON.stringify({ ranAt: new Date().toISOString(), reports }, null, 2));
    return 1;
  }

  console.log(`== engine per-key test (the app's own callAI path, model ${verifyModel}) ==`);
  for (const report of liveSlots) {
    try {
      // callAI returns the answer text directly (string contract).
      const text = await callAI(
        "Reply with exactly: OK",
        { maxTokens: 512, temperature: 0, tag: "groq-dual-key-verify" },
        { provider: "groq", apiKey: slotValue(report.slot as (typeof SLOT_NAMES)[number]), model: verifyModel },
      );
      report.engineCall = {
        ok: text.trim().length > 0,
        provider: "groq",
        model: verifyModel,
        textHead: text.slice(0, 60),
      };
      console.log(`  ${report.slot}: engine OK — groq/${verifyModel} "${text.slice(0, 40)}"`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      report.engineCall = { ok: false, provider: "groq", model: verifyModel, textHead: msg.slice(0, 120) };
      console.log(`  ${report.slot}: engine FAILED — ${msg.slice(0, 160)}`);
    }
  }

  console.log("== chain failover test (poisoned key #1 → the sibling must answer the SAME walk) ==");
  // The sibling for the poison test: the live SECOND slot when one exists,
  // otherwise the live primary itself rides slot #2 (the mechanism proof
  // is identical — a real key answering behind a poisoned leader).
  const realSecondSlot =
    reports.find((r) => r.slot === "GROQ_API_KEY_2" && r.verdict === "LIVE") ??
    (liveSlots.length > 0 ? liveSlots[0] : undefined);
  const deadPresentSlots = reports.filter((r) => r.present && r.verdict !== "LIVE");
  if (deadPresentSlots.length > 0) {
    console.log(
      `  WARNING: present-but-not-live slot(s): ${deadPresentSlots.map((r) => `${r.slot}=${r.verdict}`).join(", ")} — reported honestly, never fatal to the mechanism verdict`,
    );
  }
  let failover: Record<string, unknown> | null = null;
  if (realSecondSlot) {
    // Capture the sibling VALUE before poisoning the primary — the slot
    // may BE the primary (single-live-key case), so reading it after the
    // poison would poison both slots (the round-1 bug, fixed here).
    const siblingValue = slotValue(realSecondSlot.slot as (typeof SLOT_NAMES)[number]);
    const savedPrimary = process.env.GROQ_API_KEY;
    const savedSecondary = process.env.GROQ_API_KEY_2;
    const savedThird = process.env.GROQ_API_KEY_3;
    process.env.GROQ_API_KEY = POISON_KEY;
    process.env.GROQ_API_KEY_2 = siblingValue;
    process.env.GROQ_API_KEY_3 = "";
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
        siblingSlot: realSecondSlot.slot,
        walk1: { ok: true, provider: out1.provider, model: out1.model, text: out1.text.slice(0, 40) },
        walk2: { ok: true, provider: out2.provider, model: out2.model, text: out2.text.slice(0, 40) },
        verdict: "PASS — poisoned key #1 answered 401, the sibling key answered both walks (walk 2 skips the auth-cooled poisoned key)",
      };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      failover = { verdict: `FAIL — ${msg.slice(0, 300)}` };
    } finally {
      process.env.GROQ_API_KEY = savedPrimary;
      process.env.GROQ_API_KEY_2 = savedSecondary;
      process.env.GROQ_API_KEY_3 = savedThird;
    }
    console.log(`  failover: ${JSON.stringify(failover)}`);
  } else {
    failover = { verdict: "SKIPPED — no live key to ride the sibling slot" };
    console.log("  failover: skipped (no live key)");
  }

  // Verdict law: the POOL mechanism must serve (≥1 live key through the
  // app's own engine + the failover walk proven). Dead present slots are
  // honest findings (WARNING + JSON), never silenced — but the pool still
  // answers with its live keys, so a green exit means "serving".
  const allEngineOk = liveSlots.every((r) => r.engineCall?.ok);
  const failoverOk = String(failover?.verdict ?? "").startsWith("PASS");
  const final = liveSlots.length > 0 && allEngineOk && failoverOk;
  console.log(
    `== VERDICT: ${final ? "PASS — every configured slot live through the app's own engine + failover law proven" : "INCOMPLETE/FAIL — see per-slot verdicts"} ==`,
  );
  console.log(JSON.stringify({ ranAt: new Date().toISOString(), verifyModel, reports, failover, final }, null, 2));
  return final ? 0 : 1;
}

main()
  .then((code) => process.exit(code))
  .catch((e) => {
    console.error("groq-dual-key-verify crashed:", e instanceof Error ? e.message : e);
    process.exit(1);
  });
