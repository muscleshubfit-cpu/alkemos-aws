"use client";

import { useI18n } from "@/lib/i18n";
import { toolQuickAnswer, type QuickAnswerTool } from "@/lib/tool-quick-answer";

/**
 * ANSWER-FIRST LINE (SEO_GEO_AUDIT_2026-12 §4-3): one sentence with the
 * tool's key reference number, printed directly under the page subtitle —
 * before the form — so the first text a crawler or an answer engine meets
 * on a calculator page carries the number. The copy comes from the pure
 * src/lib/tool-quick-answer.ts (numbers computed from the tool's own math).
 */
export function ToolQuickAnswer({ tool }: { tool: QuickAnswerTool }) {
  const { lang } = useI18n();
  const { lead, text } = toolQuickAnswer(tool, lang === "ar" ? "ar" : "en");
  return (
    <p
      data-quick-answer={tool}
      className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[var(--text)] md:text-base"
    >
      <strong className="font-semibold">{lead}</strong> {text}
    </p>
  );
}
