"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
 Dialog,
 DialogContent,
 DialogHeader,
 DialogTitle,
 DialogFooter,
} from "@/components/ui/dialog";
import {
 listTickets,
 createTicket,
 listTicketMessages,
 addTicketMessage,
} from "@/lib/data";
import type { SupportTicket, TicketMessage } from "@/lib/supabase/types";
import { toast } from "sonner";

/**
 * SUPPORT-TICKETS-UI-REPAIR (2026-12-24, owner task «إصلاح أعطال واجهة
 * تذاكر الدعم») — the three regression classes this file pins:
 *
 * 1. RELOAD-WHILE-TYPING: `load()` used to key on the `profile` OBJECT
 *    (a fresh reference on every Supabase auth event — token refresh,
 *    USER_UPDATED, …), and the top-level loading branch collapsed
 *    the WHOLE view, unmounting the open ticket thread and destroying
 *    the typed reply. The effect now keys on the STABLE `profile.id`
 *    string and the full collapse renders ONLY before the first load
 *    (bootstrapped gate); later refreshes are silent.
 * 2. ENTER-TO-SEND: the reply input fired `send()` on Enter. Sending is
 *    now EXCLUSIVELY the visible «إرسال» button (owner requirement);
 *    Enter just types (the input sits in no form element, so the
 *    browser never natively submits/reloads either).
 * 3. SILENT SEND FAILURES: `send()` had no catch — a failed insert left
 *    the optimistic bubble in place and the text gone, so the reply
 *    «vanished» on the next refresh. Now: optimistic bubble + rollback
 *    (bubble removed, draft restored — only if the user hasn't started
 *    a new one) + explicit success/error toasts. A sendingRef guards
 *    double-submit alongside the disabled button.
 *
 * Layout: the thread dialog is bounded by `max-h-[85dvh]` with a
 * min-h-0 scroll region, so on mobile (where `vh` ignores the software
 * keyboard) the messages, reply field and buttons stay inside the
 * visible frame; message bodies wrap (`whitespace-pre-wrap
 * break-words`) so long unbroken tokens (URLs/emails) can no longer
 * push bubbles past the dialog edge.
 */

export function SupportView() {
 const { t } = useI18n();
 const { profile } = useAuth();
 // STABLE dep: the load only needs the user id — keying the effect on
 // the profile OBJECT re-ran load() on every auth event (new reference,
 // same content) and collapsed the view mid-typing.
 const profileId = profile?.id ?? null;
 const [tickets, setTickets] = useState<SupportTicket[]>([]);
 const [loading, setLoading] = useState(true);
 // First-load gate: the top-level loading screen renders ONLY before
 // the first load completes; every later refresh updates in place.
 const [bootstrapped, setBootstrapped] = useState(false);
 const [open, setOpen] = useState(false);
 const [subject, setSubject] = useState("");
 const [message, setMessage] = useState("");
 const [saving, setSaving] = useState(false);
 const savingRef = useRef(false);
 const [activeTicket, setActiveTicket] = useState<SupportTicket | null>(null);

 const load = useCallback(async () => {
 if (!profileId) return;
 setLoading(true);
 try {
 const data = await listTickets(profileId);
 setTickets(data);
 } catch (e) {
 console.error("[SupportView] load failed:", e instanceof Error ? e.message : e);
 } finally {
 setLoading(false);
 setBootstrapped(true);
 }
 }, [profileId]);

 useEffect(() => {
 void load();
 }, [load]);

 const create = async () => {
 if (!profile || !subject.trim() || !message.trim() || savingRef.current) return;
 savingRef.current = true;
 setSaving(true);
 try {
 await createTicket(profile.id, subject.trim(), message.trim());
 setSubject("");
 setMessage("");
 setOpen(false);
 await load();
 toast.success(t("support.created"));
 } catch (e) {
 toast.error(e instanceof Error ? e.message : t("common.error"));
 } finally {
 savingRef.current = false;
 setSaving(false);
 }
 };

 if (loading && !bootstrapped)
 return <div className="text-muted-foreground">{t("common.loading")}</div>;

 return (
 <div className="space-y-8">
 <div className="flex flex-wrap items-center justify-between gap-4">
 <div className="min-w-0">
 <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{t("support.title")}</h1>
 <p className="mt-2 text-base font-normal text-[#6e6e73] md:text-lg">{t("support.subtitle")}</p>
 </div>
 <button
 onClick={() => setOpen(true)}
 className="shrink-0 rounded-full bg-[#0071e3] px-5 py-2.5 text-sm font-normal text-white transition-opacity hover:opacity-90"
 >
 {t("support.newTicket")}
 </button>
 </div>

 {tickets.length === 0 ? (
 <div className="rounded-2xl bg-[#f5f5f7] p-12 text-center text-base font-normal text-[#6e6e73]">
 {t("support.noTickets")}
 </div>
 ) : (
 <div className="space-y-3">
 {tickets.map((tk) => (
 <div
 key={tk.id}
 className="cursor-pointer rounded-2xl bg-[#f5f5f7] p-5 transition-colors hover:bg-[#ececf0]"
 onClick={() => setActiveTicket(tk)}
 >
 <div className="flex items-center justify-between gap-3">
 <div className="min-w-0">
 <h3 className="truncate text-base font-medium">{tk.subject}</h3>
 <p className="mt-1 text-xs font-normal text-[#6e6e73]">
 {new Date(tk.created_at).toLocaleString()}
 </p>
 </div>
 <span className="shrink-0">
 <StatusBadge status={tk.status} t={t} />
 </span>
 </div>
 </div>
 ))}
 </div>
 )}

 <Dialog open={open} onOpenChange={setOpen}>
 <DialogContent>
 <DialogHeader>
 <DialogTitle>{t("support.newTicket")}</DialogTitle>
 </DialogHeader>
 <div className="space-y-3">
 <div>
 <Label htmlFor="subject">{t("support.subject")}</Label>
 <Input
 id="subject"
 dir="auto"
 value={subject}
 onChange={(e) => setSubject(e.target.value)}
 className="mt-1.5"
 />
 </div>
 <div>
 <Label htmlFor="message">{t("support.message")}</Label>
 <Textarea
 id="message"
 dir="auto"
 value={message}
 onChange={(e) => setMessage(e.target.value)}
 className="mt-1.5 min-h-32"
 />
 </div>
 </div>
 <DialogFooter>
 <Button variant="secondary" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
 <Button onClick={create} disabled={saving || !subject.trim() || !message.trim()}>
 {saving ? t("common.saving") : t("support.create")}
 </Button>
 </DialogFooter>
 </DialogContent>
 </Dialog>

 {activeTicket && (
 <TicketDetail
 ticket={activeTicket}
 onClose={() => setActiveTicket(null)}
 />
 )}
 </div>
 );
}

function StatusBadge({ status, t }: { status: string; t: (k: string) => string }) {
 const cls = cn(
 "border",
 status === "open" && "border-success text-success",
 status === "pending" && "border-warning text-warning",
 status === "closed" && "border-muted-foreground text-muted-foreground",
 );
 const label =
 status === "open" ? t("support.open") : status === "pending" ? t("support.pending") : t("support.closed");
 return <Badge variant="outline" className={cls}>{label}</Badge>;
}

function TicketDetail({ ticket, onClose }: { ticket: SupportTicket; onClose: () => void }) {
 const { t } = useI18n();
 const { profile } = useAuth();
 const [messages, setMessages] = useState<TicketMessage[]>([]);
 const [input, setInput] = useState("");
 const [sending, setSending] = useState(false);
 // Double-submit guard: the button is disabled while sending, but the
 // ref also shields against any programmatic double fire.
 const sendingRef = useRef(false);
 const listRef = useRef<HTMLDivElement | null>(null);

 useEffect(() => {
 (async () => {
 try {
 const data = await listTicketMessages(ticket.id);
 setMessages(data);
 } catch (e) {
 console.error("[SupportView] messages load failed:", e instanceof Error ? e.message : e);
 }
 })();
 }, [ticket.id]);

 // Keep the newest message visible without touching the page scroll
 // behind the dialog (Radix scroll-locks it anyway).
 useEffect(() => {
 const el = listRef.current;
 if (el) el.scrollTop = el.scrollHeight;
 }, [messages.length]);

 // SEND — exclusively the visible button (Enter does NOT send; the
 // owner requirement). Optimistic bubble + honest rollback.
 const send = async () => {
 if (!profile || sendingRef.current) return;
 const text = input.trim();
 if (!text) return;
 sendingRef.current = true;
 setSending(true);
 const optimistic: TicketMessage = {
 id: "tmp-" + Date.now(),
 ticket_id: ticket.id,
 sender_id: profile.id,
 body: text,
 created_at: new Date().toISOString(),
 };
 setMessages((prev) => [...prev, optimistic]);
 setInput("");
 try {
 await addTicketMessage(ticket.id, profile.id, text);
 toast.success(t("support.sent"));
 } catch (e) {
 // Rollback: drop the optimistic bubble and RESTORE the draft —
 // unless the user already started typing the next reply.
 setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
 setInput((cur) => (cur.trim() === "" ? text : cur));
 toast.error(e instanceof Error ? e.message : t("common.error"));
 } finally {
 sendingRef.current = false;
 setSending(false);
 }
 };

 return (
 <Dialog open onOpenChange={(o) => !o && onClose()}>
 {/* dvh-bound flex column: on mobile the reply row stays inside the
 visible frame even with the software keyboard open (vh ignores it);
 `pr-8` clears the absolute close X in BOTH text directions. */}
 <DialogContent className="flex max-h-[85dvh] flex-col p-4 sm:max-w-xl sm:p-6">
 <DialogHeader>
 <DialogTitle className="pr-8">
 <span className="flex min-w-0 items-center justify-between gap-2">
 <span className="truncate">{ticket.subject}</span>
 <StatusBadge status={ticket.status} t={t} />
 </span>
 </DialogTitle>
 </DialogHeader>
 <div ref={listRef} className="scrollbar-thin min-h-36 flex-1 space-y-2 overflow-y-auto p-1">
 {messages.map((m) => {
 const mine = m.sender_id === profile?.id;
 return (
 <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
 <div
 dir="auto"
 className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm break-words whitespace-pre-wrap ${
 mine ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
 }`}
 >
 {m.body}
 </div>
 </div>
 );
 })}
 </div>
 <div className="mt-3 flex shrink-0 items-center gap-2 border-t border-border pt-3">
 <Input
 dir="auto"
 value={input}
 onChange={(e) => setInput(e.target.value)}
 placeholder={t("support.reply")}
 aria-label={t("support.reply")}
 disabled={sending}
 />
 <Button
 onClick={send}
 disabled={sending || !input.trim()}
 className="shrink-0 gap-2"
 aria-label={t("support.send")}
 >
 <Send className="h-4 w-4" />
 <span className="hidden sm:inline">{sending ? t("support.sending") : t("support.send")}</span>
 </Button>
 </div>
 </DialogContent>
 </Dialog>
 );
}
