"use client";

// F2-ب (nutrition development plan — Wave 3 item 1, owner order
// 2026-11-29): the barcode scanner dialog. Camera scanning through
// html5-qrcode (loaded LAZILY — the dependency only enters the bundle
// when a member actually opens the scanner, the EVO-widget lazy
// pattern), with the two honest gates and one always-available
// fallback:
//
//   · HTTPS GATE (acceptance criterion 3): getUserMedia requires a
//     secure context — window.isSecureContext is checked BEFORE the
//     camera is ever requested; an insecure context (or a browser
//     without mediaDevices) shows the honest explanation, never a
//     silent dead button, and the manual-entry fallback stays usable.
//   · CAMERA CLEANUP: the scanner is stopped in a finally-style
//     unmount/close path — zero live camera streams the moment the
//     dialog leaves (the F1-ج zero-pending-timers spirit).
//   · MANUAL ENTRY (always present): typing the digits off a damaged
//     or awkward package — the same normalized-law input, validated
//     client-side with the shared law before it ever leaves (the
//     server re-validates: defense in depth, criterion 2).
//
// Bilingual (AR/EN — every string an isAr ternary, the DiaryView law).

import { useCallback, useEffect, useRef, useState } from "react";
import { ScanLine, Loader2, CameraOff, Keyboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { normalizeBarcode } from "@/lib/data/food-custom";
import { toast } from "sonner";

/** The html5-qrcode element id (a stable DOM anchor for the lib). */
const SCANNER_ELEMENT_ID = "alkemos-barcode-scanner-region";

/** Camera formats: the retail food world is EAN-13/EAN-8/UPC-A/UPC-E —
 * narrowing the decoder keeps scans fast and false positives rare. */
const FOOD_BARCODE_FORMATS = () => {
  // Lazy-typed import shape (the real enum arrives with the dynamic
  // import below — this file never imports html5-qrcode statically).
  return import("html5-qrcode").then(({ Html5QrcodeSupportedFormats }) => [
    Html5QrcodeSupportedFormats.EAN_13,
    Html5QrcodeSupportedFormats.EAN_8,
    Html5QrcodeSupportedFormats.UPC_A,
    Html5QrcodeSupportedFormats.UPC_E,
  ]);
};

type ScannerHandle = {
  start: (
    camera: { facingMode: string } | string,
    config: Record<string, unknown>,
    qrCodeSuccessCallback: (decodedText: string) => void,
  ) => Promise<void>;
  stop: () => Promise<void>;
  clear: () => void;
};

export function BarcodeScanner({
  open,
  isAr,
  onCode,
  onClose,
}: {
  open: boolean;
  isAr: boolean;
  /** Receives the RAW decoded text (server+client normalize it — the
   * single-law principle: this component never owns the law). */
  onCode: (raw: string) => void;
  onClose: () => void;
}) {
  const [starting, setStarting] = useState(false);
  const [cameraFailed, setCameraFailed] = useState(false);
  const [manual, setManual] = useState("");
  const scannerRef = useRef<ScannerHandle | null>(null);
  const stoppedRef = useRef(false);
  const onCodeRef = useRef(onCode);

  useEffect(() => {
    onCodeRef.current = onCode;
  }, [onCode]);

  // The two honest gates (criterion 3): secure context + mediaDevices.
  const secure = typeof window !== "undefined" ? window.isSecureContext : true;
  const hasCameraApi =
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    !!navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === "function";

  const stopScanner = useCallback(async () => {
    const s = scannerRef.current;
    scannerRef.current = null;
    if (s) {
      try {
        await s.stop();
        s.clear();
      } catch {
        // already stopped / never started — nothing live either way
      }
    }
  }, []);

  // Cleanup on close/unmount: ZERO live camera streams afterwards.
  useEffect(() => {
    if (!open) {
      stoppedRef.current = false;
      setStarting(false);
      setCameraFailed(false);
      setManual("");
      void stopScanner();
    }
    return () => void stopScanner();
  }, [open, stopScanner]);

  // Start the camera when the dialog opens and both gates pass.
  useEffect(() => {
    if (!open || !secure || !hasCameraApi) return;
    let cancelled = false;
    setStarting(true);
    (async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        const formats = await FOOD_BARCODE_FORMATS();
        if (cancelled) return;
        const scanner = new Html5Qrcode(SCANNER_ELEMENT_ID, {
          formatsToSupport: formats,
          verbose: false,
        }) as unknown as ScannerHandle;
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 260, height: 160 } },
          (decodedText: string) => {
            if (stoppedRef.current) return;
            stoppedRef.current = true;
            // One clean handoff: stop the camera, then deliver the code.
            void stopScanner().finally(() => onCodeRef.current(decodedText));
          },
        );
      } catch {
        if (!cancelled) setCameraFailed(true);
      } finally {
        if (!cancelled) setStarting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, secure, hasCameraApi, stopScanner]);

  const submitManual = () => {
    const normalized = normalizeBarcode(manual.trim());
    if (!normalized) {
      toast.error(
        isAr
          ? "رقم غير صالح — الباركود من 8 إلى 14 رقمًا"
          : "Invalid code — a barcode is 8 to 14 digits",
      );
      return;
    }
    void stopScanner().finally(() => onCodeRef.current(normalized));
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ScanLine className="h-4 w-4" />
            {isAr ? "مسح الباركود" : "Scan a barcode"}
          </DialogTitle>
        </DialogHeader>

        {secure && hasCameraApi ? (
          <div>
            <div
              id={SCANNER_ELEMENT_ID}
              className="overflow-hidden rounded-2xl border border-[var(--edge)] bg-[var(--card)]"
              style={{ minHeight: starting ? 220 : cameraFailed ? 120 : 220 }}
            />
            {starting && (
              <p className="mt-2 flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {isAr ? "جارٍ تشغيل الكاميرا…" : "Starting the camera…"}
              </p>
            )}
            {cameraFailed && (
              <p className="mt-2 text-xs text-[#b4451c]">
                {isAr
                  ? "تعذّر تشغيل الكاميرا — تأكد من إذن الكاميرا للمتصفح، أو اكتب الرقم يدويًا."
                  : "Could not start the camera — check the browser camera permission, or type the code manually."}
              </p>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-4">
            <p className="flex items-start gap-2 text-sm text-[var(--muted-foreground)]">
              <CameraOff className="mt-0.5 h-4 w-4 shrink-0" />
              {isAr
                ? "الكاميرا تتطلب اتصالًا آمنًا (HTTPS) — اكتب رقم الباركود يدويًا بالأسفل."
                : "The camera requires a secure (HTTPS) connection — type the barcode digits manually below."}
            </p>
          </div>
        )}

        {/* Manual entry — ALWAYS available (damaged codes, no camera,
            insecure context): the honest fallback, never an afterthought. */}
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--muted-foreground)]">
            <Keyboard className="h-3.5 w-3.5" />
            {isAr ? "أو اكتب الرقم يدويًا" : "Or type the code manually"}
          </p>
          <div className="flex gap-2">
            <Input
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitManual()}
              inputMode="numeric"
              autoComplete="off"
              placeholder={isAr ? "مثال: 6221031491214" : "e.g. 6221031491214"}
              className="font-mono"
            />
            <Button variant="outline" onClick={submitManual}>
              {isAr ? "بحث" : "Look up"}
            </Button>
          </div>
        </div>

        <p className="text-xs text-[var(--muted-foreground)]">
          {isAr
            ? "يُبحث في مكتبة Alkemos ثم كتالوج الأغذية المفتوح ثم منتجات OFF الحية — وإن لم يوجد، تُكمل القيم بنفسك وتُحفظ لمسحاتك القادمة."
            : "We look in the Alkemos library, then the open food catalog, then live product data — and if nothing is found, you complete the values yourself and they are saved for your next scans."}
        </p>
      </DialogContent>
    </Dialog>
  );
}
