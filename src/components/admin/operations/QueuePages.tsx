"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { isSteadfast, steadfastSummary, syncSteadfast } from "@/src/lib/steadfast";
import Link from "next/link";
import useSWR, { mutate } from "swr";
import { Check, ChevronDown, ChevronRight, MapPin, Package, Phone, RefreshCw, Truck, X } from "lucide-react";
import {
  opsGet,
  opsSave,
  type Review,
  type Shipment,
  type Activity,
  type Notification,
} from "@/src/lib/operations-api";
import { StatusBadge } from "@/src/components/admin/StatusBadge";
import { cn, formatPrice } from "@/src/lib/utils";
import {
  useOpsList,
  PageTitle,
  Panel,
  Pager,
  ListState,
  Row,
  Rows,
  Segmented,
  pillSelect,
  secondaryClass,
  labelFor,
  dateTime,
  day,
  ErrorMessage,
} from "./shared";

/** "3 hours" or "2 days", for things that wait on somebody. */
function waited(ms: number) {
  const hours = Math.max(1, Math.round(ms / 3600000));
  if (hours < 48) return `${hours} ${hours === 1 ? "hour" : "hours"}`;
  return `${Math.round(hours / 24)} days`;
}
const statusOptions = (all: string, statuses: string[]) => [{ value: "", label: all }, ...statuses.map((s) => ({ value: s, label: labelFor(s) }))];
const rowLink = "transition-colors duration-200 hover:bg-surface-2 relative group";
const Arrow = () => <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-muted transition-transform duration-300 ease-soft group-hover:translate-x-1 max-sm:hidden" />;

export function ReviewQueue() {
  const [now] = useState(() => Date.now());
  const [page, setPage] = useState(1),
    [status, setStatus] = useState("awaiting"),
    [assignee, setAssignee] = useState(""),
    [from, setFrom] = useState(""),
    [to, setTo] = useState("");
  const list = useOpsList<Review>("reviews", {
    page,
    status,
    assigned_to: assignee,
    from: from ? new Date(from + "T00:00:00+06:00").toISOString() : undefined,
    to: to
      ? new Date(
          new Date(to + "T00:00:00+06:00").getTime() + 86400000,
        ).toISOString()
      : undefined,
  });
  const { data: assignees } = useSWR("ops-assignees", () =>
    opsGet<{ id: string; name: string }[]>("assignees"),
  );
  const { data: settings } = useSWR("ops-settings", () =>
    opsGet<{ review_after_hours: number }>("settings"),
  );
  const overdueAfter = (settings?.data.review_after_hours ?? 24) * 3600000;
  const filter = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setPage(1);
  };
  const filtered = Boolean(assignee || from || to);
  return (
    <>
      <PageTitle
        title="Order review"
        description="Call the customer, check the address and the stock, then approve."
      />
      <Segmented label="Review status" options={[...statusOptions("All", ["awaiting", "in_progress", "approved", "rejected"]).slice(1), { value: "", label: "All" }]} value={status} onChange={filter(setStatus)} className="mb-4 w-fit" />
      <Panel>
        <div className="flex flex-wrap items-center gap-3">
          <select aria-label="Assigned staff" className={pillSelect} value={assignee} onChange={(e) => filter(setAssignee)(e.target.value)}>
            <option value="">Everyone&apos;s orders</option>
            {assignees?.data.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <span className="flex min-w-0 items-center gap-2 text-sm text-muted">
            <input type="date" aria-label="Orders from" className={pillSelect} value={from} onChange={(e) => filter(setFrom)(e.target.value)} />
            to
            <input type="date" aria-label="Orders through" className={pillSelect} value={to} onChange={(e) => filter(setTo)(e.target.value)} />
          </span>
          {filtered && (
            <button type="button" className="pop inline-flex h-11 items-center gap-1.5 px-2 text-sm font-semibold text-link" onClick={() => { setAssignee(""); setFrom(""); setTo(""); setPage(1); }}>
              <X className="h-4 w-4" />
              Clear
            </button>
          )}
        </div>
        <ListState
          loading={list.loading}
          error={list.error}
          onRetry={list.refresh}
          empty={!list.data.length}
          drawing="tea"
          emptyTitle={status === "awaiting" && !filtered ? "All caught up" : "No orders here"}
          emptyText={status === "awaiting" && !filtered ? "Every order has been looked at. Time for tea." : "Try another status or date."}
        />
        {!list.loading && list.data.length > 0 && (
          <Rows>
            {list.data.map((r, i) => {
              const order = r.orders;
              const age = order ? now - Date.parse(order.created_at) : 0;
              const overdue = order?.status === "pending" && age > overdueAfter;
              return (
                <Row key={r.order_id} index={i} className={rowLink}>
                  <div className="flex items-center gap-4">
                    <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-2 lg:grid-cols-[minmax(0,1fr)_auto_9rem_6rem]">
                      <div className="min-w-0">
                        <Link href={"/admin/orders/" + r.order_id} className="text-base font-semibold text-fg after:absolute after:inset-0">
                          {[order?.shipping_address.firstName, order?.shipping_address.lastName].filter(Boolean).join(" ") || "Order"}{" "}
                          <span className="ml-1 font-mono text-[13px] font-normal text-muted">#{r.order_id.slice(0, 8)}</span>
                        </Link>
                        <p className={cn("text-sm", overdue ? "font-semibold text-danger" : "text-muted")}>
                          {order?.status === "pending" ? `Waiting ${waited(age)}` : order && dateTime(order.created_at)}
                          {r.contact_attempts > 0 && `, called ${r.contact_attempts} ${r.contact_attempts === 1 ? "time" : "times"}`}
                          {overdue && <span className="sr-only">, review overdue</span>}
                        </p>
                      </div>
                      <span className="tabular text-right text-[15px] font-bold text-price lg:order-last">{formatPrice(order?.total ?? 0)}</span>
                      <Checks review={r} />
                      <span className="flex max-lg:justify-end"><StatusBadge status={r.status} /></span>
                    </div>
                    <Arrow />
                  </div>
                </Row>
              );
            })}
          </Rows>
        )}
        <Pager meta={list.meta} onPage={setPage} />
      </Panel>
    </>
  );
}
/** Which of the three checks are done. */
function Checks({ review }: { review: Review }) {
  const checks = [
    { done: review.phone_confirmed, label: "Phone", icon: Phone },
    { done: review.address_checked, label: "Address", icon: MapPin },
    { done: review.stock_checked, label: "Stock", icon: Package },
  ];
  return (
    <span className="flex items-center gap-1.5">
      {checks.map(({ done, label, icon: Icon }) => (
        <span key={label} title={`${label}: ${done ? "checked" : "not checked yet"}`} className={cn("relative flex h-8 w-8 items-center justify-center rounded-full", done ? "bg-success-soft text-success" : "bg-surface-3 text-muted")}>
          <Icon className="h-4 w-4" aria-hidden="true" />
          {done && <Check aria-hidden="true" strokeWidth={4} className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full bg-success p-0.5 text-white dark:text-brand-deep" />}
          <span className="sr-only">{label} {done ? "checked" : "not checked yet"}</span>
        </span>
      ))}
    </span>
  );
}
export function DeliveryPage() {
  const [page, setPage] = useState(1),
    [status, setStatus] = useState("");
  const list = useOpsList<Shipment>("shipments", { page, status });
  return (
    <>
      <PageTitle
        title="Deliveries"
        description="Every parcel that left the shop, and the ones coming back."
      />
      <SteadfastSyncBar onSynced={list.refresh} />
      <Segmented
        label="Shipment status"
        options={statusOptions("All", ["preparing", "dispatched", "in_transit", "delivered", "delivery_failed", "returning", "returned"])}
        value={status}
        onChange={(value) => {
          setStatus(value);
          setPage(1);
        }}
        className="mb-4 w-fit"
      />
      <Panel>
        <ListState
          loading={list.loading}
          error={list.error}
          onRetry={list.refresh}
          empty={!list.data.length}
          drawing="bag"
          emptyTitle="No parcels here"
          emptyText="Book a courier from an order page and the parcel shows up in this list."
        />
        {!list.loading && list.data.length > 0 && (
          <Rows>
            {list.data.map((s, i) => (
              <Row key={s.id} index={i} className={rowLink}>
                <div className="flex items-center gap-4">
                  <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1">
                    <Link href={"/admin/orders/" + s.order_id} className="truncate text-base font-semibold text-fg after:absolute after:inset-0">
                      {s.courier} <span className="ml-1 font-mono text-sm font-normal text-muted">{s.tracking_number}</span>
                    </Link>
                    <StatusBadge status={s.status} />
                    <p className="col-span-2 text-sm text-muted">
                      Order <span className="font-mono">#{s.order_id.slice(0, 8)}</span>
                      {s.expected_delivery && !["delivered", "returned"].includes(s.status) && `, expected ${day(s.expected_delivery)}`}
                      {s.attempts > 0 && <span className="font-semibold text-danger">, {s.attempts} failed {s.attempts === 1 ? "attempt" : "attempts"}</span>}
                      {isSteadfast(s) && s.tracking_url && ", live tracking on the order page"}
                    </p>
                    {s.reason && <p className="col-span-2 text-sm text-fg">{s.reason}</p>}
                  </div>
                  <Arrow />
                </div>
              </Row>
            ))}
          </Rows>
        )}
        <Pager meta={list.meta} onPage={setPage} />
      </Panel>
    </>
  );
}
/** Steadfast connection, balance and a sync of all live parcels. */
function SteadfastSyncBar({ onSynced }: { onSynced: () => void }) {
  const summary = useSWR("steadfast-summary", steadfastSummary, { revalidateOnFocus: false });
  const [busy, setBusy] = useState(false),
    [note, setNote] = useState("");
  const sync = useCallback(async () => {
    setBusy(true);
    setNote("");
    try {
      const r = await syncSteadfast();
      setNote(
        r.checked
          ? `Checked ${r.checked} parcel${r.checked === 1 ? "" : "s"}, ${r.updated} updated${r.failed ? `, ${r.failed} failed` : ""}.`
          : "No Steadfast parcels on the road.",
      );
      onSynced();
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, [onSynced]);
  // Opening Deliveries pulls fresh statuses once.
  const synced = useRef(false);
  useEffect(() => {
    if (!summary.data?.connected || synced.current) return;
    synced.current = true;
    const t = window.setTimeout(() => void sync(), 0);
    return () => window.clearTimeout(t);
  }, [summary.data?.connected, sync]);
  if (!summary.data) return null;
  const { connected, balance, webhook } = summary.data;
  return (
    <div className="relative mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 overflow-hidden rounded-2xl bg-brand px-4 py-4 text-brand-fg sm:px-6">
      <div className="flex min-w-0 items-center gap-4">
        <Truck className="h-7 w-7 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-base font-semibold">Steadfast {connected ? "is connected" : "is not connected"}</p>
          <p role="status" className="text-sm text-brand-fg/75">
            {note || (!connected ? "Add the API keys in the backend settings." : webhook ? "Parcel news arrives by itself." : "Press Sync to fetch parcel news.")}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-6">
        {balance !== null && (
          <p className="text-sm text-brand-fg/75">Balance <span className="tabular ml-1 text-lg font-bold text-brand-fg">{formatPrice(balance)}</span></p>
        )}
        {connected && (
          <button type="button" className="inline-flex h-11 items-center gap-2 rounded-md bg-accent px-5 text-sm font-semibold text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-60" disabled={busy} onClick={() => void sync()}>
            <RefreshCw className={cn("h-4 w-4", busy && "animate-spin")} aria-hidden="true" />
            {busy ? "Syncing" : "Sync"}
          </button>
        )}
      </div>
      {busy && (
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-brand-fg/15">
          <span className="road absolute -top-px h-1 w-6 rounded-full bg-accent" />
        </span>
      )}
    </div>
  );
}

const areas = ["orders", "order_reviews", "order_notes", "shipments", "products", "inventory_variants", "return_requests", "refunds", "admin_access", "site_settings", "operations_settings"];

/** Only the fields that differ, as readable text. */
function changes(before: unknown, after: unknown): { field: string; was: string; now: string }[] {
  const a = (before ?? {}) as Record<string, unknown>;
  const b = (after ?? {}) as Record<string, unknown>;
  const text = (value: unknown) => (value === null || value === undefined || value === "" ? "empty" : typeof value === "object" ? JSON.stringify(value) : String(value));
  return [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .filter((key) => JSON.stringify(a[key]) !== JSON.stringify(b[key]) && !["version", "updated_at"].includes(key))
    .map((key) => ({ field: labelFor(key), was: text(a[key]), now: text(b[key]) }));
}

export function ActivityPage() {
  const [page, setPage] = useState(1),
    [entity, setEntity] = useState(""),
    [actor, setActor] = useState<{ id: string; name: string } | null>(null),
    [record, setRecord] = useState("");
  const list = useOpsList<Activity>("activity", {
    page,
    entity_type: entity,
    actor_id: actor?.id,
    entity_id: record,
  });
  const chip = "pop inline-flex h-11 items-center gap-2 rounded-full bg-accent-soft pl-4 pr-3 text-sm font-semibold text-accent-text";
  return (
    <>
      <PageTitle
        title="Activity"
        description="Who changed what, and when. Nothing here can be edited."
      />
      <Panel>
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Area"
            className={pillSelect}
            value={entity}
            onChange={(e) => {
              setEntity(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Everything</option>
            {areas.map((s) => <option key={s} value={s}>{labelFor(s)}</option>)}
          </select>
          {actor && <button type="button" className={chip} onClick={() => { setActor(null); setPage(1); }}>Only {actor.name}<X className="h-4 w-4" aria-label="Remove filter" /></button>}
          {record && <button type="button" className={chip} onClick={() => { setRecord(""); setPage(1); }}>One record<X className="h-4 w-4" aria-label="Remove filter" /></button>}
          {!actor && !record && <p className="text-sm text-muted">Click a name to see only that person.</p>}
        </div>
        <ListState
          loading={list.loading}
          error={list.error}
          onRetry={list.refresh}
          empty={!list.data.length}
          emptyTitle="No changes found"
        />
        {!list.loading && list.data.length > 0 && (
          <Rows>
            {list.data.map((a, i) => {
              const changed = changes(a.before_data, a.after_data);
              const name = a.actor_name ?? (a.actor_id ? "Staff" : "Automatic");
              return (
                <Row key={a.id} index={i}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                    <p className="text-[15px] font-semibold text-fg">{a.summary ?? labelFor(a.action)}</p>
                    <time className="tabular text-sm text-muted">{dateTime(a.created_at)}</time>
                  </div>
                  <p className="mt-0.5 text-sm text-muted">
                    {a.actor_id ? (
                      <button type="button" className="font-semibold text-link hover:underline" onClick={() => { setActor({ id: a.actor_id!, name }); setPage(1); }}>{name}</button>
                    ) : name}
                    {" in "}{labelFor(a.entity_type).toLowerCase()}{" "}
                    <button type="button" title="Show everything that happened to this record" className="font-mono text-[13px] hover:text-fg hover:underline" onClick={() => { setRecord(a.entity_id); setPage(1); }}>#{a.entity_id.slice(0, 8)}</button>
                  </p>
                  {changed.length > 0 && (
                    <details className="group mt-2 text-sm">
                      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 font-semibold text-link [&::-webkit-details-marker]:hidden">
                        {changed.length === 1 ? "1 change" : `${changed.length} changes`}
                        <ChevronDown aria-hidden="true" className="h-4 w-4 transition-transform duration-300 ease-soft group-open:rotate-180" />
                      </summary>
                      <dl className="mt-2 divide-y divide-line rounded-xl bg-surface-2 px-4">
                        {changed.map((c) => (
                          <div key={c.field} className="grid gap-x-4 gap-y-0.5 py-2.5 sm:grid-cols-[11rem_minmax(0,1fr)]">
                            <dt className="font-semibold text-fg">{c.field}</dt>
                            <dd className="min-w-0 break-words"><span className="text-muted line-through">{c.was}</span> <span className="ml-1 font-medium text-fg">{c.now}</span></dd>
                          </div>
                        ))}
                      </dl>
                    </details>
                  )}
                </Row>
              );
            })}
          </Rows>
        )}
        <Pager meta={list.meta} onPage={setPage} />
      </Panel>
    </>
  );
}
export function NotificationsPage() {
  const [page, setPage] = useState(1),
    [error, setError] = useState("");
  const list = useOpsList<Notification>("notifications", { page });
  async function read(n: Notification) {
    try {
      await opsSave("notifications/" + n.id + "/read", {});
      list.refresh();
      await mutate("admin-notification-count");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <>
      <PageTitle
        title="Notifications"
        description="New work, low stock and anything that needs a second look."
      >
        <button type="button" className={secondaryClass} onClick={list.refresh}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </PageTitle>
      <Panel>
        <ErrorMessage message={error} />
        <ListState
          loading={list.loading}
          error={list.error}
          onRetry={list.refresh}
          empty={!list.data.length}
          drawing="tea"
          emptyTitle="Nothing new"
          emptyText="You will hear from us when an order comes in."
        />
        {!list.loading && list.data.length > 0 && (
          <Rows>
            {list.data.map((n, i) => {
              const unread = !n.notification_reads?.length;
              return (
                <Row key={n.id} index={i} className={unread ? "bg-accent-soft/50" : ""}>
                  <div className="flex items-center gap-4">
                    <span aria-hidden="true" className={cn("h-2.5 w-2.5 shrink-0 rounded-full transition-colors duration-500", unread ? "bg-accent" : "bg-line-strong")} />
                    <div className="min-w-0 flex-1">
                      <Link className={cn("text-[15px] text-fg hover:underline", unread ? "font-semibold" : "font-medium")} href={n.href} onClick={() => { if (unread) void read(n); }}>
                        {n.title}
                      </Link>
                      <p className="tabular text-sm text-muted">{dateTime(n.created_at)}</p>
                    </div>
                    {unread && (
                      <button type="button" className={secondaryClass} onClick={() => read(n)}>
                        Mark read
                      </button>
                    )}
                  </div>
                </Row>
              );
            })}
          </Rows>
        )}
        <Pager meta={list.meta} onPage={setPage} />
      </Panel>
    </>
  );
}
