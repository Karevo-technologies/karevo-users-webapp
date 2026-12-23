import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CustomerSupportIcon } from "@hugeicons/core-free-icons";
import { api, errorMessage, type Ticket, type TicketStatus, type TicketSummary } from "../../../lib/api";
import { cn } from "../../../lib/utils";
import { Input } from "../../../components/ui/input";
import { SkeletonRow } from "../../../components/ui/skeleton";
import TopBar from "../../_components/topbar";
import { BackButton, EmptyState, PageBody, PageIntro, Panel, PillButton, StatusBadge, type Tone } from "../../_components/kit";

const STATUS: Record<TicketStatus, { label: string; tone: Tone }> = {
  open: { label: "With Karevo", tone: "warning" },
  waiting: { label: "Karevo replied", tone: "brand" },
  resolved: { label: "Resolved", tone: "success" },
  closed: { label: "Closed", tone: "neutral" },
};

const textareaClass =
  "block w-full rounded-2xl border-[1.5px] border-transparent bg-muted px-4 py-3 text-15 text-ink placeholder:text-ink-soft/70 focus-visible:border-ink-soft/60 focus-visible:outline-none";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

function NewRequest({ onCreated, onCancel }: { onCreated: (t: Ticket) => void; onCancel?: () => void }) {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const create = useMutation({
    mutationFn: () => api<Ticket>("/support/tickets", { method: "POST", body: { subject: subject.trim(), message: message.trim() } }),
    onSuccess: onCreated,
  });

  return (
    <Panel
      title="Ask Karevo for help"
      description="Our team replies here, usually within one working day. We'll email you when there's a reply."
      bodyClassName="space-y-4 py-4"
    >
      <div className="space-y-1.5">
        <label htmlFor="support-subject" className="text-14 font-semibold text-ink">
          Subject
        </label>
        <Input id="support-subject" maxLength={120} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. A record is missing" />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="support-message" className="text-14 font-semibold text-ink">
          How can we help?
        </label>
        <textarea id="support-message" rows={5} maxLength={5000} className={textareaClass} value={message} onChange={(e) => setMessage(e.target.value)} />
        <p className="text-13 text-ink-soft">Karevo will never ask for your password, PIN or a sign-in code.</p>
      </div>
      {create.isError && (
        <p role="alert" className="rounded-2xl bg-danger-soft p-3 text-14 text-danger">
          {errorMessage(create.error)}
        </p>
      )}
      <div className="flex justify-end gap-2">
        {onCancel && (
          <PillButton variant="secondary" onClick={onCancel}>
            Cancel
          </PillButton>
        )}
        <PillButton onClick={() => create.mutate()} disabled={create.isPending || subject.trim().length < 3 || message.trim().length < 10}>
          {create.isPending ? "Sending…" : "Send request"}
        </PillButton>
      </div>
    </Panel>
  );
}

function Thread({ id, onBack }: { id: string; onBack: () => void }) {
  const queryClient = useQueryClient();
  const ticket = useQuery({ queryKey: ["support-ticket", id], queryFn: () => api<Ticket>(`/support/tickets/${id}`) });
  const [reply, setReply] = useState("");
  const send = useMutation({
    mutationFn: () => api<Ticket>(`/support/tickets/${id}/messages`, { method: "POST", body: { message: reply.trim() } }),
    onSuccess: (t) => {
      queryClient.setQueryData(["support-ticket", id], t);
      queryClient.invalidateQueries({ queryKey: ["support-tickets"] });
      setReply("");
    },
  });
  const t = ticket.data;

  return (
    <>
      <BackButton onClick={onBack} label="Back to your requests" />
      <PageIntro title={t?.subject ?? "Support request"} description={t ? `Request #${t.ref} · opened ${when(t.createdAt)}` : undefined} />
      {ticket.isError ? (
        <p role="alert" className="rounded-2xl bg-danger-soft p-4 text-14 text-danger">
          {errorMessage(ticket.error)}
        </p>
      ) : !t ? (
        <SkeletonRow className="py-4" />
      ) : (
        <Panel bodyClassName="space-y-4 py-4">
          <StatusBadge tone={STATUS[t.status].tone}>{STATUS[t.status].label}</StatusBadge>
          <ol className="space-y-3" aria-label="Messages">
            {t.messages.map((m) => (
              <li key={m.id} className={cn("max-w-[88%] rounded-2xl px-4 py-3 text-15", m.from === "you" ? "ml-auto bg-brand-50 dark:bg-brand-950" : "bg-muted")}>
                <p className="mb-1 text-12 font-semibold text-ink-soft">
                  {m.from === "you" ? "You" : "Karevo support"} · {when(m.createdAt)}
                </p>
                <p className="whitespace-pre-wrap break-words text-ink">{m.body}</p>
              </li>
            ))}
          </ol>
          {t.status === "closed" ? (
            <p className="rounded-2xl bg-muted p-4 text-14 text-ink-soft">This request is closed. If you still need help, open a new request.</p>
          ) : (
            <div className="space-y-2 border-t border-cloud pt-4">
              <label htmlFor="support-reply" className="text-14 font-semibold text-ink">
                Reply
              </label>
              <textarea id="support-reply" rows={3} maxLength={5000} className={textareaClass} value={reply} onChange={(e) => setReply(e.target.value)} />
              {send.isError && (
                <p role="alert" className="rounded-2xl bg-danger-soft p-3 text-14 text-danger">
                  {errorMessage(send.error)}
                </p>
              )}
              <div className="flex justify-end">
                <PillButton onClick={() => send.mutate()} disabled={send.isPending || !reply.trim()}>
                  {send.isPending ? "Sending…" : "Send reply"}
                </PillButton>
              </div>
            </div>
          )}
        </Panel>
      )}
    </>
  );
}

export default function SupportPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const list = useQuery({ queryKey: ["support-tickets"], queryFn: () => api<TicketSummary[]>("/support/tickets") });
  const [openId, setOpenId] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const tickets = list.data ?? [];
  const showForm = writing || (list.isSuccess && tickets.length === 0);

  return (
    <div>
      <TopBar title="Help & support" />
      <PageBody className="max-w-2xl">
        {openId ? (
          <Thread id={openId} onBack={() => setOpenId(null)} />
        ) : (
          <>
            <BackButton onClick={() => navigate("/dashboard/settings")} label="Back to settings" />
            <PageIntro title="Help & support" description="Questions or problems with Karevo? Ask our team here. Only you can see your requests.">
              {!showForm && tickets.length > 0 && <PillButton onClick={() => setWriting(true)}>New request</PillButton>}
            </PageIntro>

            {showForm && (
              <NewRequest
                onCreated={(t) => {
                  setWriting(false);
                  queryClient.invalidateQueries({ queryKey: ["support-tickets"] });
                  queryClient.setQueryData(["support-ticket", t.id], t);
                  setOpenId(t.id);
                }}
                onCancel={tickets.length > 0 ? () => setWriting(false) : undefined}
              />
            )}

            {list.isError ? (
              <p role="alert" className="rounded-2xl bg-danger-soft p-4 text-14 text-danger">
                {errorMessage(list.error)}
              </p>
            ) : list.isLoading ? (
              <SkeletonRow className="py-4" />
            ) : tickets.length === 0 ? (
              !showForm && <EmptyState icon={CustomerSupportIcon} title="No requests yet" body="Requests you send appear here." />
            ) : (
              <Panel title="Your requests">
                {tickets.map((t) => (
                  <button key={t.id} type="button" onClick={() => setOpenId(t.id)} className="flex w-full flex-wrap items-center justify-between gap-3 py-4 text-left">
                    <div className="min-w-0">
                      <p className="truncate text-15 font-semibold text-ink">{t.subject}</p>
                      <p className="text-13 text-ink-soft">
                        #{t.ref} · last message {when(t.lastMessageAt)}
                      </p>
                    </div>
                    <StatusBadge tone={STATUS[t.status].tone}>{STATUS[t.status].label}</StatusBadge>
                  </button>
                ))}
              </Panel>
            )}
          </>
        )}
      </PageBody>
    </div>
  );
}
