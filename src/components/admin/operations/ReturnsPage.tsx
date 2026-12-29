"use client";
import { useState } from "react";
import Link from "next/link";
import {
  can,
  opsSave,
  returnTransitions,
  type ReturnRequest,
} from "@/src/lib/operations-api";
import { StatusBadge } from "@/src/components/admin/StatusBadge";
import { formatPrice } from "@/src/lib/utils";
import { useAdminAccess } from "./AccessContext";
import {
  useOpsList,
  PageTitle,
  Panel,
  SidePanel,
  Segmented,
  Row,
  Rows,
  Field,
  Pager,
  ListState,
  ErrorMessage,
  inputClass,
  buttonClass,
  secondaryClass,
  labelFor,
} from "./shared";
export function ReturnsPage() {
  const { permissions } = useAdminAccess();
  const [page, setPage] = useState(1),
    [status, setStatus] = useState(""),
    [selected, setSelected] = useState<ReturnRequest | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const list = useOpsList<ReturnRequest>("returns", { page, status });
  async function save(path: string, data: unknown, method = "POST") {
    setBusy(true);
    setError("");
    try {
      await opsSave(path, data, method);
      list.refresh();
      setSelected(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const refund = selected?.refunds?.[0];
  const choice = (r: ReturnRequest) => [r.order_items?.selected_size, r.order_items?.selected_color].filter(Boolean).join(", ");
  return (
    <>
      <PageTitle
        title="Returns and refunds"
        description="Check the request, look at what came back, then pay the customer."
      />
      <Segmented
        label="Return status"
        options={["", "requested", "under_review", "approved", "received", "inspected", "resolved", "rejected"].map((value) => ({ value, label: value ? labelFor(value) : "All" }))}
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
          emptyTitle="No returns here"
          emptyText={status ? "Try another status." : "Customers can ask for a return from their order page."}
        />
        {!list.loading && list.data.length > 0 && (
          <Rows>
            {list.data.map((r, i) => (
              <Row key={r.id} index={i}>
                <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                  <div className="min-w-0 flex-1 basis-64">
                    <p className="text-[15px] font-semibold text-fg">{r.reason}</p>
                    <p className="mt-1 text-sm text-muted">
                      {labelFor(r.kind)} for {r.quantity} × {r.order_items?.product_name}
                      {choice(r) && ` (${choice(r)})`}, order{" "}
                      <Link className="font-mono text-link hover:underline" href={"/admin/orders/" + r.order_id}>#{r.order_id.slice(0, 8)}</Link>
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-3">
                      <StatusBadge status={r.status} />
                      {r.refunds?.[0] && <span className="tabular text-sm font-semibold text-success">Refund {r.refunds[0].status} {formatPrice(r.refunds[0].amount)}</span>}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={secondaryClass}
                    onClick={() => {
                      setSelected(r);
                      setError("");
                    }}
                  >
                    Review request
                  </button>
                </div>
              </Row>
            ))}
          </Rows>
        )}
        <Pager meta={list.meta} onPage={setPage} />
      </Panel>
      <SidePanel
        open={selected !== null}
        title={selected?.order_items.product_name}
        description={selected && `${labelFor(selected.kind)} for ${selected.quantity} ${selected.quantity === 1 ? "unit" : "units"}${choice(selected) ? `, ${choice(selected)}` : ""}`}
        onClose={() => !busy && setSelected(null)}
      >
        {selected && (
          <>
            <Steps request={selected} />
            <ErrorMessage message={error} />
            <blockquote className="rounded-xl rounded-tl-none bg-surface-2 px-4 py-3 text-[15px] text-fg">{selected.reason}</blockquote>
            {selected.photos?.length > 0 && (
              <div className="grid grid-cols-4 gap-2.5">
                {selected.photos.map((url, i) => (
                  <a key={url} href={url} target="_blank" rel="noopener noreferrer" aria-label={`Open photo ${i + 1}`} className="group relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-surface-3 text-sm font-semibold text-link">
                    Photo {i + 1}
                    {/* eslint-disable-next-line @next/next/no-img-element -- links customers pasted, any host */}
                    <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-soft group-hover:scale-105" onError={(e) => { e.currentTarget.hidden = true; }} />
                  </a>
                ))}
              </div>
            )}
            {selected.decision_reason && (
              <p className="text-sm text-muted">Staff note: <span className="text-fg">{selected.decision_reason}</span></p>
            )}
            {can(permissions, "returns.request") &&
              (returnTransitions[selected.status]?.length ?? 0) > 0 && (
                <form
                  className="space-y-4"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void save(
                      "returns/" + selected.id,
                      {
                        version: selected.version,
                        status: f.get("status"),
                        decision_reason: f.get("decision_reason"),
                        ...(f.get("restock_quantity") !== null
                          ? {
                              restock_quantity: Number(
                                f.get("restock_quantity"),
                              ),
                            }
                          : {}),
                        replacement_order_id:
                          f.get("replacement_order_id") || null,
                      },
                      "PATCH",
                    );
                  }}
                >
                  <Field label="Next step">
                    <select name="status" className={inputClass}>
                      {returnTransitions[selected.status].map((s) => (
                        <option key={s} value={s}>
                          {labelFor(s)}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Decision or inspection notes">
                    <textarea
                      name="decision_reason"
                      className={inputClass}
                      maxLength={2000}
                    />
                  </Field>
                  {selected.status === "received" && (
                    <Field label="Units in sellable condition to restock">
                      <input
                        name="restock_quantity"
                        type="number"
                        min="0"
                        max={selected.quantity}
                        defaultValue="0"
                        className={inputClass}
                        required
                      />
                      <span className="text-xs text-muted">
                        Adding units back requires inventory permissions.
                      </span>
                    </Field>
                  )}
                  {selected.kind === "exchange" &&
                    selected.status === "inspected" && (
                      <Field label="Replacement order ID">
                        <input
                          name="replacement_order_id"
                          className={inputClass}
                          placeholder="Link the replacement order for this customer"
                          required
                        />
                      </Field>
                    )}
                  <button className={buttonClass} disabled={busy}>
                    Save next step
                  </button>
                </form>
              )}
            {selected.kind === "refund" &&
              selected.status === "inspected" &&
              !refund &&
              can(permissions, "refunds.approve") && (
                <form
                  className="space-y-4 border-t border-line pt-5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void save("returns/" + selected.id + "/refund", {
                      amount: Number(f.get("amount")),
                    });
                  }}
                >
                  <p className="text-sm text-muted">
                    Count the discount too. Approving only reserves the amount,
                    it does not send money.
                  </p>
                  <Field label="Refund amount (BDT)">
                    <input
                      name="amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      className={inputClass}
                      required
                    />
                  </Field>
                  <button className={buttonClass} disabled={busy}>
                    Approve refund
                  </button>
                </form>
              )}
            {refund?.status === "approved" &&
              can(permissions, "refunds.complete") && (
                <form
                  className="space-y-4 border-t border-line pt-5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void save("returns/" + selected.id + "/refund/complete", {
                      method: f.get("method"),
                      reference: f.get("reference"),
                    });
                  }}
                >
                  <p className="text-sm">
                    Approved amount:{" "}
                    <strong>{formatPrice(refund.amount)}</strong>. Record
                    completion after paying the customer.
                  </p>
                  <Field label="Paid through">
                    <select name="method" className={inputClass}>
                      {["cash", "bank", "bkash", "nagad"].map((s) => (
                        <option key={s} value={s}>
                          {labelFor(s)}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Payment or receipt reference">
                    <input
                      name="reference"
                      minLength={3}
                      maxLength={200}
                      className={inputClass}
                      required
                    />
                  </Field>
                  <button className={buttonClass} disabled={busy}>
                    Record completed refund
                  </button>
                </form>
              )}
            {refund?.status === "completed" && (
              <p className="rounded-xl bg-success-soft px-4 py-3 text-sm font-medium text-success">
                Refund completed: {formatPrice(refund.amount)} through{" "}
                {refund.method && labelFor(refund.method)}, reference {refund.reference}
              </p>
            )}
          </>
        )}
      </SidePanel>
    </>
  );
}
const path = ["requested", "under_review", "approved", "received", "inspected", "resolved"];
/** How far the return has come, as a filling line. */
function Steps({ request }: { request: ReturnRequest }) {
  const at = path.indexOf(request.status);
  if (at < 0) return <StatusBadge status={request.status} />;
  return (
    <div>
      <div className="flex gap-1.5" aria-hidden="true">
        {path.map((step, i) => (
          <span key={step} className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3">
            {i <= at && <span className="grow-x block h-full rounded-full bg-accent" style={{ "--d": `${200 + i * 110}ms` } as React.CSSProperties} />}
          </span>
        ))}
      </div>
      <p className="mt-2 text-sm text-muted">Step {at + 1} of {path.length}: <span className="font-semibold text-fg">{labelFor(request.status)}</span></p>
    </div>
  );
}
