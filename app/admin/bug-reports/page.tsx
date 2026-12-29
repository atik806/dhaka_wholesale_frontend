"use client";

import { useCallback, useState } from "react";
import { ExternalLink } from "lucide-react";
import { DataTable, type Column } from "@/src/components/admin/DataTable";
import { StatusBadge } from "@/src/components/admin/StatusBadge";
import { Field, PageTitle, Segmented, SidePanel, dateTime, day, inputClass } from "@/src/components/admin/operations/shared";
import { Button } from "@/src/components/ui/Button";
import { isSafeHttpUrl } from "@/src/lib/utils";
import { fetchBugReports, updateBugReport, type BugReport } from "@/src/lib/admin-api";
import { useRealtimeData } from "@/src/hooks/useRealtimeData";
import { useToast } from "@/src/providers/ToastProvider";

const STATUSES = [
  { value: "pending", label: "New" },
  { value: "reviewed", label: "Looked at" },
  { value: "resolved", label: "Fixed" },
] as const;
const PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
] as const;
const statusLabel = (status: string) => STATUSES.find((item) => item.value === status)?.label;
/** "/shop/hair" reads better than the full address. */
const pagePath = (url: string) => {
  try {
    const { pathname, search } = new URL(url);
    return pathname + search;
  } catch {
    return url;
  }
};

export default function AdminBugReportsPage() {
  const { addToast } = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | BugReport["status"]>("all");
  const [updating, setUpdating] = useState(false);
  const [replyText, setReplyText] = useState("");

  const { data: reports, reload, setData, loading, error } = useRealtimeData<BugReport>({
    table: "bug_reports",
    initialFetch: useCallback(async () => {
      const res = await fetchBugReports({ page: 1, limit: 1000 });
      return res.reports;
    }, []),
  });

  // Derive the open report from its id so realtime updates are always
  // reflected without an effect syncing state.
  const selected = reports.find((r) => r.id === selectedId) ?? null;

  const save = async (report: BugReport, change: Partial<Pick<BugReport, "status" | "priority">> & { admin_reply?: string }, done: string) => {
    setUpdating(true);
    try {
      await updateBugReport(report.id, change);
      setData((list) => list.map((item) => (item.id === report.id ? { ...item, ...change } : item)));
      addToast(done, "success");
    } catch (err) {
      addToast(err instanceof Error ? err.message : "This was not saved. Try again.", "error");
    } finally {
      setUpdating(false);
    }
  };

  const query = search.trim().toLowerCase();
  const filtered = reports.filter(
    (r) =>
      (statusFilter === "all" || r.status === statusFilter) &&
      (!query || r.message.toLowerCase().includes(query) || r.page_url.toLowerCase().includes(query)),
  );
  const waiting = reports.filter((r) => r.status === "pending").length;

  const shot = (r: BugReport) => isSafeHttpUrl(r.screenshot_url) && (
    // eslint-disable-next-line @next/next/no-img-element -- screenshots uploaded by shoppers
    <img src={r.screenshot_url} alt="" className="h-12 w-16 shrink-0 rounded-lg bg-surface-3 object-cover" onError={(e) => { e.currentTarget.hidden = true; }} />
  );
  const columns: Column<BugReport>[] = [
    {
      key: "message",
      label: "Report",
      render: (r) => (
        <div className="flex max-w-xl items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 font-semibold text-fg">{r.message}</p>
            <p className="truncate text-[13px] text-muted">On {pagePath(r.page_url)}</p>
          </div>
          {shot(r)}
        </div>
      ),
    },
    { key: "priority", label: "Priority", render: (r) => <StatusBadge status={r.priority} /> },
    { key: "status", label: "Status", render: (r) => <StatusBadge status={r.status} label={statusLabel(r.status)} /> },
    { key: "created_at", label: "Sent", end: true, render: (r) => <span className="whitespace-nowrap text-muted">{day(r.created_at)}</span> },
  ];

  return (
    <div>
      <PageTitle title="Bug Reports" description={waiting ? `${waiting} new, ${reports.length} in total.` : "Problems that shoppers told us about."} />
      <DataTable<BugReport>
        columns={columns}
        data={filtered}
        keyExtractor={(r) => r.id}
        onRowClick={(r) => {
          setSelectedId(r.id);
          setReplyText(r.admin_reply || "");
        }}
        searchable
        searchValue={search}
        searchPlaceholder="Search reports"
        onSearchChange={setSearch}
        tools={<Segmented label="Show" value={statusFilter} onChange={setStatusFilter} options={[{ value: "all", label: "All" }, ...STATUSES]} />}
        loading={loading}
        error={error}
        onRetry={reload}
        emptyTitle="No reports here"
        emptyText="When a shopper reports a problem, it lands here."
        drawing="tea"
        mobileCard={(r) => (
          <div>
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="line-clamp-3 text-sm font-semibold text-fg">{r.message}</p>
                <p className="mt-0.5 truncate text-[13px] text-muted">On {pagePath(r.page_url)}</p>
              </div>
              {shot(r)}
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[13px] text-muted">
              <StatusBadge status={r.status} label={statusLabel(r.status)} />
              <StatusBadge status={r.priority} />
              <span className="ml-auto">{day(r.created_at)}</span>
            </div>
          </div>
        )}
      />

      <SidePanel
        open={!!selected}
        onClose={() => setSelectedId(null)}
        title="Bug report"
        description={selected && <>{selected.user_id ? "From a customer with an account" : "From a guest"}, {dateTime(selected.created_at)}</>}
      >
        {selected && (
          <>
            <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-fg">{selected.message}</p>
            <p className="text-sm text-muted">
              Happened on{" "}
              {isSafeHttpUrl(selected.page_url) ? (
                <a href={selected.page_url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1 break-all font-semibold text-link hover:underline">
                  {pagePath(selected.page_url)}
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              ) : <span className="break-all">{selected.page_url}</span>}
            </p>
            {isSafeHttpUrl(selected.screenshot_url) ? (
              <a href={selected.screenshot_url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl bg-surface-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={selected.screenshot_url} alt="Screenshot sent with the report" className="max-h-80 w-full object-contain" onError={(e) => { (e.target as HTMLImageElement).src = "/placeholder.svg"; }} />
              </a>
            ) : <p className="text-sm text-muted">No screenshot was sent.</p>}
            <fieldset disabled={updating} className="min-w-0 space-y-4 border-t border-line pt-5">
              <div className="space-y-1.5">
                <p className="text-[13px] font-semibold text-fg">Status</p>
                <Segmented label="Status" value={selected.status} options={[...STATUSES]} onChange={(status) => void save(selected, { status }, `Marked as ${statusLabel(status)?.toLowerCase()}`)} className="w-fit" />
              </div>
              <div className="space-y-1.5">
                <p className="text-[13px] font-semibold text-fg">Priority</p>
                <Segmented label="Priority" value={selected.priority} options={[...PRIORITIES]} onChange={(priority) => void save(selected, { priority }, `Priority is ${priority} now`)} className="w-fit" />
              </div>
            </fieldset>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                void save(selected, { admin_reply: replyText, status: selected.status === "pending" ? "reviewed" : selected.status }, "Note saved");
              }}
            >
              <Field label="Note" hint={`${replyText.length} of 2000 letters`}>
                <textarea value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="What you found, or what you told the customer" rows={4} maxLength={2000} className={inputClass} />
              </Field>
              <Button type="submit" loading={updating}>Save note</Button>
            </form>
          </>
        )}
      </SidePanel>
    </div>
  );
}
