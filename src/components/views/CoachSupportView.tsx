"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  listAllTickets,
  listTicketMessagesStaff,
  addTicketMessageStaff,
  updateTicketStatusStaff,
  type StaffTicket,
} from "@/lib/data";
import type { TicketMessage } from "@/lib/supabase/types";
import { toast } from "sonner";

/**
 * SUPPORT-TICKETS-UI-REPAIR (2026-12-24, owner task «إصلاح أعطال واجهة
 * تذاكر الدعم») — regression pins for the STAFF client-support inbox:
 *
 * 1. RELOAD-WHILE-TYPING (the 20s poll): the inbox polled `load()` every
 *    20s (+ on every tab refocus), and the top-level `if (loading)`
 *    collapsed the ENTIRE view — unmounting the open thread and
 *    DESTROYING the coach's typed reply mid-composition. The full
 *    loading screen now renders ONLY before the first load
 *    (bootstrapped gate); polls refresh the list silently, and `active`
 *    is re-synced to the fresh row (same id → the thread never
 *    remounts, so the draft survives every poll).
 * 2. ENTER-TO-SEND: the reply input fired `send()` on Enter. Sending is
 *    now EXCLUSIVELY the visible «إرسال الرد» button (owner
 *    requirement); Enter just types.
 * 3. SILENT/OPTIMISTIC LIES: a failed staff reply kept the optimistic
 *    bubble (it then vanished on the next poll — «my reply
 *    disappeared»). Now: rollback (bubble removed, draft restored
 *    unless a new one started) + toasts; the 10s message poll pauses
 *    while a send is in flight so it can never wipe the optimistic
 *    bubble before the server confirms.
 *
 * Layout: `dvh` thread height (mobile-keyboard aware) + wrapping
 * message bodies (`whitespace-pre-wrap break-words`) so long
 * unbroken tokens can no longer push bubbles past the frame.
 */

export function CoachSupportView() {
  const { t, lang: uiLang } = useI18n();
  const [tickets, setTickets] = useState<StaffTicket[]>([]);
  const [loading, setLoading] = useState(true);
  // First-load gate: the top-level loading screen renders ONLY before
  // the first load completes; the 20s poll refreshes silently.
  const [bootstrapped, setBootstrapped] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<StaffTicket | null>(null);

  // Phase 55: staff inbox reads through /api/support/tickets (service-side).
  // Failures are now SHOWN instead of silently rendering an empty inbox.
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listAllTickets();
      setTickets(data);
      setError(null);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error("[CoachSupportView] load failed:", msg);
      setError(msg || "تعذر تحميل التذاكر");
    } finally {
      setLoading(false);
      setBootstrapped(true);
    }
  }, []);

  // NOTIF→PLAN 2026-10-24 (owner order item 3 — التوجيه): the new_ticket
  // notification deep link (/coach/support?ticket=<id>) auto-opens the
  // announced ticket's thread instead of dropping the coach on the inbox
  // to hunt for it. Applied once the first load finishes; a coach's own
  // later selection is never hijacked.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("ticket");
    if (!wanted) return;
    if (tickets.some((tk) => tk.id === wanted)) {
      const match = tickets.find((tk) => tk.id === wanted);
      if (match && (!active || active.id !== wanted)) setActive(match);
    }
  }, [tickets, active]);

  // POLL-SAFE ACTIVE SYNC: each silent poll replaces the tickets array
  // with fresh rows; the open thread must follow its fresh row (status
  // pill, subject) WITHOUT remounting — keying on the same id, the
  // TicketDetail keeps its state (the typed draft). A ticket that
  // vanished from a successful fetch closes the stale detail.
  useEffect(() => {
    if (!active) return;
    const fresh = tickets.find((tk) => tk.id === active.id);
    if (!fresh) {
      setActive(null);
      return;
    }
    if (fresh !== active) setActive(fresh);
  }, [tickets, active]);

  useEffect(() => {
    void load();
    // VERCEL-USAGE cleanup (2026-09-16): pause polling while the tab is
    // hidden (same law as NotificationBell) — background tabs no longer
    // burn API invocations all day.
    let interval: ReturnType<typeof setInterval> | undefined;
    const handleVisibility = () => {
      if (document.hidden) {
        clearInterval(interval);
      } else {
        void load();
        interval = setInterval(load, 20000);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    interval = setInterval(load, 20000);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [load]);

  if (loading && !bootstrapped)
    return (
      <div className="py-20 text-center text-base font-normal text-[#6e6e73]">
        {t("common.loading")}
      </div>
    );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{t("nav.support.coach")}</h1>
        <p className="mt-2 text-base font-normal text-[#6e6e73] md:text-lg">{t("coach.support.subtitle")}</p>
      </div>

      {error && tickets.length === 0 ? (
        <div className="rounded-2xl border border-[#ff3b30]/30 bg-[#ff3b30]/5 p-8 text-center">
          <p className="text-base font-normal text-[#ff3b30]">تعذر تحميل صندوق الدعم: {error}</p>
          <button
            onClick={load}
            className="mt-4 rounded-full bg-[#0071e3] px-5 py-2 text-sm font-normal text-white transition-opacity hover:opacity-90"
          >
            إعادة المحاولة
          </button>
        </div>
      ) : (
      <div className="grid gap-4 md:grid-cols-[340px_1fr]">
        {/* List */}
        <div className={cn("space-y-2", active && "hidden md:block")}>
          {tickets.length === 0 ? (
            <div className="rounded-2xl bg-[#f5f5f7] p-12 text-center text-base font-normal text-[#6e6e73]">
              {t("support.noTickets")}
            </div>
          ) : (
            tickets.map((tk) => (
              <button
                key={tk.id}
                onClick={() => setActive(tk)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-2xl p-4 text-start transition-colors",
                  active?.id === tk.id ? "bg-[#0071e3]/10" : "bg-[#f5f5f7] hover:bg-[#ececf0]",
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {tk.profiles?.full_name || tk.client_id.slice(0, 8)}
                  </span>
                  <span className="block truncate text-xs font-normal text-[#6e6e73]">{tk.subject}</span>
                </span>
                {/* PHASE 68 — priority support (coaching tier → high) */}
                {tk.priority === "high" && (
                  <span className="shrink-0 rounded-full bg-[#ff3b30]/10 px-2 py-0.5 text-[10px] font-semibold text-[#ff3b30]">
                    {uiLang === "ar" ? "أولوية" : "PRIORITY"}
                  </span>
                )}
                <StatusPill status={tk.status} t={t} />
              </button>
            ))
          )}
        </div>

        {/* Detail */}
        <div className={cn("overflow-hidden rounded-3xl bg-[#f5f5f7]", !active && "hidden md:block")}>
          {active ? (
            <TicketDetail ticket={active} onClose={() => setActive(null)} onReplied={load} onStatusChange={load} />
          ) : (
            <div className="grid h-[60dvh] place-items-center text-base font-normal text-[#6e6e73]">
              {t("support.noTickets")}
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
}

function StatusPill({ status, t }: { status: string; t: (k: string) => string }) {
  const cls = cn(
    status === "open" && "bg-[#0071e3]/10 text-[#0071e3]",
    status === "pending" && "bg-[#ff9500]/10 text-[#ff9500]",
    status === "closed" && "bg-[#f5f5f7] text-[#6e6e73]",
  );
  const label = status === "open" ? t("support.open") : status === "pending" ? t("support.pending") : t("support.closed");
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-normal ${cls}`}>
      {label}
    </span>
  );
}

function TicketDetail({ ticket, onClose, onReplied, onStatusChange }: { ticket: StaffTicket; onClose: () => void; onReplied: () => void; onStatusChange: () => void }) {
  const { t } = useI18n();
  const isAr = useI18n().lang === "ar";
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  // Double-submit guard + in-flight flag for the message poll below.
  const sendingRef = useRef(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);

  const refreshMessages = useCallback(async () => {
    try {
      const data = await listTicketMessagesStaff(ticket.id);
      setMessages(data);
    } catch {
      /* keep the last snapshot on transient failures */
    }
  }, [ticket.id]);

  useEffect(() => {
    void refreshMessages();
    // M20 fix: poll for new messages every 10s while the ticket is open
    // so the coach sees client replies in real-time.
    // VERCEL-USAGE cleanup (2026-09-16): pause while the tab is hidden —
    // an open ticket in a background tab no longer polls every 10s.
    // SUPPORT-REPAIR 2026-12-24: the poll also SKIPS while a reply is in
    // flight (sendingRef) — it must never replace the list and wipe the
    // optimistic bubble before the server confirms the send.
    let interval: ReturnType<typeof setInterval> | undefined;
    const handleVisibility = () => {
      if (document.hidden) {
        clearInterval(interval);
      } else {
        interval = setInterval(() => {
          if (!sendingRef.current) void refreshMessages();
        }, 10000);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    interval = setInterval(() => {
      if (!sendingRef.current) void refreshMessages();
    }, 10000);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [refreshMessages]);

  // Keep the newest message visible (container-local scroll only).
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  // SEND — exclusively the visible button (Enter does NOT send; the
  // owner requirement). Optimistic bubble + honest rollback.
  const send = async () => {
    if (sendingRef.current) return;
    const text = input.trim();
    if (!text) return;
    sendingRef.current = true;
    setSending(true);
    const optimistic: TicketMessage = { id: "tmp-" + Date.now(), ticket_id: ticket.id, sender_id: "coach", body: text, created_at: new Date().toISOString() };
    setMessages((prev) => [...prev, optimistic]);
    setInput("");
    try {
      // Phase 55: staff replies run server-side — sender identity comes
      // from the session on the server (same rule as admin replies).
      await addTicketMessageStaff(ticket.id, text);
      toast.success(t("support.sent"));
      onReplied();
    } catch (e) {
      // Rollback: drop the optimistic bubble and RESTORE the draft —
      // unless the coach already started typing the next reply.
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setInput((cur) => (cur.trim() === "" ? text : cur));
      toast.error(e instanceof Error ? e.message : t("common.error"));
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const toggleStatus = async () => {
    setStatusLoading(true);
    try {
      const newStatus = ticket.status === "closed" ? "open" : "closed";
      await updateTicketStatusStaff(ticket.id, newStatus);
      toast.success(isAr ? (newStatus === "closed" ? "تم إغلاق التذكرة" : "تم إعادة فتح التذكرة") : (newStatus === "closed" ? "Ticket closed" : "Ticket reopened"));
      onStatusChange();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("common.error"));
    } finally {
      setStatusLoading(false);
    }
  };

  return (
    <div className="flex h-[60dvh] flex-col">
      <div className="flex shrink-0 items-center gap-3 border-b border-[#d2d2d7] p-4">
        <button onClick={onClose} aria-label={isAr ? "رجوع" : "Back"} className="shrink-0 text-sm font-normal text-[#0071e3] md:hidden">
          ‹
        </button>
        <span className="min-w-0 flex-1 truncate text-base font-medium">{ticket.subject}</span>
        <StatusPill status={ticket.status} t={t} />
        <button
          onClick={toggleStatus}
          disabled={statusLoading}
          className="shrink-0 rounded-full px-3 py-1 text-xs font-medium text-[#0071e3] transition-colors hover:bg-[#0071e3]/10 disabled:opacity-50"
        >
          {statusLoading
            ? "..."
            : ticket.status === "closed"
              ? (isAr ? "إعادة فتح" : "Reopen")
              : (isAr ? "إغلاق" : "Close")}
        </button>
      </div>
      <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((m) => {
          const mine = m.sender_id !== ticket.client_id;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                dir="auto"
                className={`max-w-[80%] rounded-3xl px-5 py-3 text-sm font-normal break-words whitespace-pre-wrap ${
                  mine ? "bg-[#0071e3] text-white" : "bg-white text-[#1d1d1f]"
                }`}
              >
                {m.body}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex shrink-0 gap-2 border-t border-[#d2d2d7] bg-white p-4">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t("support.reply")}
          aria-label={t("support.reply")}
          className="min-w-0 flex-1 rounded-full border border-[#d2d2d7] bg-[#f5f5f7] px-5 py-2.5 text-sm font-normal outline-none focus:border-[#0071e3] disabled:opacity-50"
          disabled={sending}
        />
        <button
          onClick={send}
          disabled={sending || !input.trim()}
          className="shrink-0 rounded-full bg-[#0071e3] px-5 py-2.5 text-sm font-normal text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {sending ? t("support.sending") : t("support.send")}
        </button>
      </div>
    </div>
  );
}
