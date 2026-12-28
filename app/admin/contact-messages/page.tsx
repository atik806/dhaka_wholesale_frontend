"use client";

import { useCallback, useState } from "react";
import { Reply, Trash2 } from "lucide-react";
import { DataTable, type Column } from "@/src/components/admin/DataTable";
import { useConfirm } from "@/src/components/admin/ConfirmDialog";
import { Avatar, PageTitle, Segmented, SidePanel, dateTime, day } from "@/src/components/admin/operations/shared";
import { Button, buttonClasses } from "@/src/components/ui/Button";
import { cn } from "@/src/lib/utils";
import {
  fetchContactMessages,
  markMessageRead,
  deleteContactMessage,
  type ContactMessage,
} from "@/src/lib/admin-api";
import { useRealtimeData } from "@/src/hooks/useRealtimeData";
import { useToast } from "@/src/providers/ToastProvider";

export default function AdminContactMessagesPage() {
  const { addToast } = useToast();
  const { confirm, dialog } = useConfirm();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState("");
  const [show, setShow] = useState<"all" | "unread">("all");

  const { data: messages, reload, loading, error, setData } = useRealtimeData<ContactMessage>({
    table: "contact_messages",
    initialFetch: useCallback(async () => {
      const res = await fetchContactMessages({ page: 1, limit: 1000 });
      return res.messages;
    }, []),
  });

  // Derive the open message from its id so realtime updates (read status,
  // new fields) are always reflected without an effect syncing state.
  const selected = messages.find((m) => m.id === selectedId) ?? null;

  // Opening a message reads it: mark it read straight away (optimistically),
  // and quietly put it back to unread if the server refuses.
  const markRead = useCallback(async (msg: ContactMessage) => {
    if (msg.is_read) return;
    const flip = (is_read: boolean) =>
      setData((list) => list.map((m) => (m.id === msg.id ? { ...m, is_read } : m)));
    flip(true);
    try {
      await markMessageRead(msg.id);
    } catch {
      flip(false);
      addToast("The message could not be marked as read", "error");
    }
  }, [addToast, setData]);

  const openMessage = useCallback((msg: ContactMessage) => {
    setSelectedId(msg.id);
    void markRead(msg);
  }, [markRead]);

  const handleDelete = async (selectedMsg: ContactMessage) => {
    const ok = await confirm("Delete this message?", "This cannot be undone.", { confirmLabel: "Delete", danger: true });
    if (!ok) return;
    setDeleting(true);
    try {
      await deleteContactMessage(selectedMsg.id);
      setSelectedId(null);
      setData((list) => list.filter((m) => m.id !== selectedMsg.id));
      addToast("Message deleted", "success");
    } catch {
      addToast("The message was not deleted", "error");
    } finally { setDeleting(false); }
  };

  const query = search.trim().toLowerCase();
  const filtered = messages.filter(
    (m) =>
      (show === "all" || !m.is_read) &&
      (!query || [`${m.first_name} ${m.last_name}`, m.email, m.subject, m.message].some((value) => value.toLowerCase().includes(query))),
  );
  const unread = messages.filter((m) => !m.is_read).length;
  const fullName = (m: ContactMessage) => `${m.first_name} ${m.last_name}`.trim();
  const dot = (m: ContactMessage) => !m.is_read && <span role="img" aria-label="Unread" className="pop h-2.5 w-2.5 shrink-0 rounded-full bg-accent" />;

  const columns: Column<ContactMessage>[] = [
    {
      key: "name",
      label: "From",
      render: (m) => (
        <div className="flex items-center gap-3">
          <Avatar name={fullName(m)} muted={m.is_read} />
          <div className="min-w-0">
            <p className={cn("flex items-center gap-2 text-fg", !m.is_read && "font-bold")}>{fullName(m)}{dot(m)}</p>
            <p className="text-[13px] text-muted">{m.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "subject",
      label: "Message",
      render: (m) => (
        <div className="max-w-xl">
          <p className={cn("truncate text-fg", !m.is_read && "font-bold")}>{m.subject}</p>
          <p className="truncate text-muted">{m.message}</p>
        </div>
      ),
    },
    { key: "created_at", label: "Sent", end: true, render: (m) => <span className="whitespace-nowrap text-muted">{dateTime(m.created_at)}</span> },
  ];

  return (
    <div>
      {dialog}
      <PageTitle title="Contact Messages" description={<><span>{messages.length} in total, </span><span>{unread} unread</span></>} />
      <DataTable<ContactMessage>
        columns={columns}
        data={filtered}
        keyExtractor={(m) => m.id}
        onRowClick={openMessage}
        searchable
        searchValue={search}
        searchPlaceholder="Search messages"
        onSearchChange={setSearch}
        tools={<Segmented label="Show" value={show} onChange={setShow} options={[{ value: "all", label: "All" }, { value: "unread", label: "New" }]} />}
        loading={loading}
        error={error}
        onRetry={reload}
        emptyTitle={show === "unread" ? "You have read everything" : "No messages yet"}
        emptyText={show === "unread" ? undefined : "Messages from the contact page land here."}
        drawing={show === "unread" ? "tea" : "clip"}
        mobileCard={(m) => (
          <div className="flex items-start gap-3">
            <Avatar name={fullName(m)} muted={m.is_read} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className={cn("flex min-w-0 items-center gap-2 text-fg", !m.is_read && "font-bold")}><span className="truncate">{fullName(m)}</span>{dot(m)}</p>
                <span className="shrink-0 text-[13px] text-muted">{day(m.created_at)}</span>
              </div>
              <p className={cn("truncate text-sm text-fg", !m.is_read && "font-semibold")}>{m.subject}</p>
              <p className="line-clamp-2 text-sm text-muted">{m.message}</p>
            </div>
          </div>
        )}
      />

      <SidePanel
        open={!!selected}
        onClose={() => setSelectedId(null)}
        title={selected?.subject}
        description={selected && <>{fullName(selected)}, {dateTime(selected.created_at)}</>}
      >
        {selected && (
          <>
            <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-fg">{selected.message}</p>
            <p className="text-sm text-muted">Reply goes to <a href={`mailto:${selected.email}`} className="font-semibold text-link hover:underline">{selected.email}</a></p>
            <div className="flex flex-wrap justify-between gap-3 border-t border-line pt-5">
              <a href={`mailto:${selected.email}?subject=${encodeURIComponent("Re: " + selected.subject)}`} className={buttonClasses({ className: "sheen" })}>
                <Reply className="h-4 w-4" />
                Reply by email
              </a>
              <Button variant="ghost" onClick={() => void handleDelete(selected)} loading={deleting} className="text-danger! hover:bg-danger-soft"><Trash2 className="h-4 w-4" />Delete</Button>
            </div>
          </>
        )}
      </SidePanel>
    </div>
  );
}
