"use client";

import { useCallback, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * CLIENT DATA EXPORT BUTTON — F5-د (Wave-5 item 4 — owner order
 * 2026-12-03 «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة
 * في المستودع»
 * [04-PHASED-PLAN-AR.md §F5-د «تصدير CSV لبيانات العميل (يوميات +
 * قياسات) من سطح المدرب»]).
 *
 * One button on the coach's client page: downloads the client's data
 * (the whole food diary + every measurement) as ONE RFC-4180 CSV —
 * served by /api/coach/export after the server-side coach-over
 * verification (the route's own gates: staff + assigned-coach + rate
 * limit — this component carries no auth logic of its own, it only
 * renders the honest bilingual error the route answers with).
 */

export function ClientExportButton({ isAr, clientId }: { isAr: boolean; clientId: string }) {
  const [exporting, setExporting] = useState(false);

  const download = useCallback(async () => {
    setExporting(true);
    try {
      const res = await fetch(`/api/coach/export?clientId=${encodeURIComponent(clientId)}`);
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as
          | { error?: string; errorEn?: string }
          | null;
        const message =
          body?.[isAr ? "error" : "errorEn"] ??
          (isAr ? "تعذر التصدير — حاول لاحقًا" : "Export failed — try again later");
        alert(message);
        return;
      }
      const disposition = res.headers.get("Content-Disposition") ?? "";
      const match = disposition.match(/filename="([^"]+)"/);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = match?.[1] ?? "alkemos-client-export.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }, [clientId, isAr]);

  return (
    <div className="flex justify-end">
      <Button
        variant="outline"
        size="sm"
        onClick={download}
        disabled={exporting}
        title={
          isAr
            ? "تصدير بيانات هذا العميل (اليوميات + القياسات) بملف CSV"
            : "Export this client's data (diary + measurements) as a CSV file"
        }
      >
        {exporting ? (
          <Loader2 className="me-1 h-3.5 w-3.5 animate-spin" />
        ) : (
          <Download className="me-1 h-3.5 w-3.5" />
        )}
        {isAr ? "تصدير تقرير CSV" : "Export CSV report"}
      </Button>
    </div>
  );
}
