"use client";
import { useState } from "react";
import Link from "next/link";
import {
  can,
  opsSave,
  type InventoryProduct,
  type InventoryVariant,
} from "@/src/lib/operations-api";
import { ArrowRight } from "lucide-react";
import { RollingNumber } from "@/src/components/motion/RollingNumber";
import { cn, formatPrice } from "@/src/lib/utils";
import { useAdminAccess } from "./AccessContext";
import {
  useOpsList,
  PageTitle,
  Panel,
  SidePanel,
  SearchBox,
  Row,
  Rows,
  dateTime,
  labelFor,
  Field,
  Pager,
  ListState,
  ErrorMessage,
  inputClass,
  buttonClass,
  secondaryClass,
} from "./shared";
type Movement = {
  id: string;
  inventory_variants?: { sku: string } | null;
  delta: number;
  balance: number;
  reason: string;
  variant_id: string | null;
  created_at: string;
};
function Allocation({
  product,
  busy,
  save,
}: {
  product: InventoryProduct;
  busy: boolean;
  save: (path: string, data: unknown) => Promise<void>;
}) {
  const sizes = product.sizes?.length ? product.sizes : [""];
  const colors = product.colors?.length
    ? product.colors.map((c) => c.name)
    : [""];
  const choices = sizes.flatMap((size) =>
    colors.map((color) => ({ size, color })),
  );
  const [placed, setPlaced] = useState(
    choices.length === 1 ? product.stock_quantity : 0,
  );
  const left = product.stock_quantity - placed;
  return (
    <form
      onInput={(e) => {
        const f = new FormData(e.currentTarget);
        setPlaced(choices.reduce((sum, _, i) => sum + Number(f.get("quantity" + i) || 0), 0));
      }}
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        void save("inventory/" + product.id + "/configure", {
          variants: choices.map((v, i) => ({
            ...v,
            sku: f.get("sku" + i),
            stock_quantity: Number(f.get("quantity" + i)),
            low_stock_threshold: Number(f.get("threshold" + i)),
            unit_cost:
              f.get("cost" + i) === "" ? null : Number(f.get("cost" + i)),
          })),
        });
      }}
      className="space-y-4"
    >
      <p className="text-[15px] text-muted">
        Share the {product.stock_quantity} units between the choices below. After
        this, each choice keeps its own stock. Finish active orders first.
      </p>
      <p role="status" className={cn("flex items-baseline justify-between gap-4 rounded-xl px-4 py-3 text-sm font-semibold transition-colors duration-300", left === 0 ? "bg-success-soft text-success" : left < 0 ? "bg-danger-soft text-danger" : "bg-accent-soft text-accent-text")}>
        {left === 0 ? "Every unit has a place" : left < 0 ? "Too many units" : "Units left to place"}
        <RollingNumber value={String(Math.abs(left))} className="text-xl font-bold" />
      </p>
      <div className="space-y-4">
        {choices.map((v, i) => (
          <fieldset
            key={i}
            className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2"
          >
            <legend className="pr-3 text-base font-semibold text-fg">
              {[v.size, v.color].filter(Boolean).join(" / ") || "Default item"}
            </legend>
            <Field label="SKU">
              <input
                name={"sku" + i}
                className={inputClass}
                defaultValue={[product.slug, v.size, v.color]
                  .filter(Boolean)
                  .join("-")
                  .toUpperCase()}
                maxLength={100}
                required
              />
            </Field>
            <Field label="Allocate units">
              <input
                name={"quantity" + i}
                type="number"
                min="0"
                max="1000000"
                defaultValue={choices.length === 1 ? product.stock_quantity : 0}
                className={inputClass}
                required
              />
            </Field>
            <Field label="Low stock alert at">
              <input
                name={"threshold" + i}
                type="number"
                min="0"
                defaultValue={product.low_stock_threshold}
                className={inputClass}
                required
              />
            </Field>
            <Field label="Unit cost (BDT)">
              <input
                name={"cost" + i}
                type="number"
                min="0"
                step="0.01"
                defaultValue={product.unit_cost ?? ""}
                className={inputClass}
              />
            </Field>
          </fieldset>
        ))}
      </div>
      <button disabled={busy || choices.length > 200} className={buttonClass}>
        Allocate variant stock
      </button>
      {choices.length > 200 && (
        <p className="text-danger text-sm">
          Reduce product options before allocating more than 200 combinations.
        </p>
      )}
    </form>
  );
}
function Adjustment({
  product,
  busy,
  save,
}: {
  product: InventoryProduct;
  busy: boolean;
  save: (path: string, data: unknown) => Promise<void>;
}) {
  const [variantId, setVariantId] = useState(
    product.inventory_variants?.[0]?.id ?? "",
  );
  const [delta, setDelta] = useState("0");
  const change = Number(delta) || 0;
  const selected =
    product.inventory_mode === "variant"
      ? product.inventory_variants.find((v) => v.id === variantId)
      : product;
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!selected) return;
        const f = new FormData(e.currentTarget);
        void save("inventory/" + product.id + "/adjust", {
          variant_id: product.inventory_mode === "variant" ? variantId : null,
          expected_quantity: selected.stock_quantity,
          expected_version: selected.inventory_version,
          delta: Number(f.get("delta")),
          reason: f.get("reason"),
          request_key: crypto.randomUUID(),
          low_stock_threshold: Number(f.get("threshold")),
          unit_cost: f.get("cost") === "" ? null : Number(f.get("cost")),
        });
      }}
    >
      {product.inventory_mode === "variant" && (
        <Field label="SKU">
          <select
            className={inputClass}
            value={variantId}
            onChange={(e) => {
              setVariantId(e.target.value);
              setDelta("0");
            }}
          >
            {product.inventory_variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.sku} ({v.stock_quantity} units)
              </option>
            ))}
          </select>
        </Field>
      )}
      {selected && (
        <div key={variantId} className="space-y-4">
          <div className="flex items-end justify-between gap-4 rounded-xl bg-surface-2 px-5 py-4">
            <p className="text-sm text-muted">
              Now
              <span className="tabular block text-3xl font-bold leading-tight text-fg">{selected.stock_quantity}</span>
            </p>
            <ArrowRight aria-hidden="true" className={cn("mb-2 h-6 w-6 transition-colors duration-300", change === 0 ? "text-line-strong" : "text-accent")} />
            <p className="text-right text-sm text-muted">
              After saving
              <RollingNumber value={String(Math.max(0, selected.stock_quantity + change))} className={cn("flex! justify-end text-3xl font-bold leading-tight", change < 0 ? "text-danger" : change > 0 ? "text-success" : "text-fg")} />
            </p>
          </div>
          <Field label="Stock change">
            <input
              name="delta"
              type="number"
              min={-selected.stock_quantity}
              max="1000000"
              value={delta}
              onChange={(e) => setDelta(e.target.value)}
              className={inputClass}
              required
            />
            <span className="block text-[13px] text-muted">12 adds units, -12 takes them away.</span>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Low stock alert at">
              <input
                name="threshold"
                type="number"
                min="0"
                defaultValue={selected.low_stock_threshold}
                className={inputClass}
                required
              />
            </Field>
            <Field label="Unit cost (BDT)">
              <input
                name="cost"
                type="number"
                min="0"
                step="0.01"
                defaultValue={selected.unit_cost ?? ""}
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="Reason for this adjustment">
            <textarea
              name="reason"
              maxLength={2000}
              className={inputClass}
              placeholder="For example: received 12 units from supplier"
              required
            />
          </Field>
          <button disabled={busy} className={buttonClass}>
            Save adjustment
          </button>
        </div>
      )}
    </form>
  );
}
export function InventoryPage() {
  const { permissions } = useAdminAccess();
  const [page, setPage] = useState(1),
    [search, setSearch] = useState(""),
    [selected, setSelected] = useState<InventoryProduct | null>(null),
    [mode, setMode] = useState("adjust"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const list = useOpsList<InventoryProduct>("inventory", { page, search });
  const movements = useOpsList<Movement>("movements", {
    product_id: selected?.id,
    limit: 25,
  });
  async function save(path: string, data: unknown) {
    setBusy(true);
    setError("");
    try {
      await opsSave(path, data);
      setSelected(null);
      list.refresh();
      movements.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const stockOf = (p: InventoryProduct) =>
    p.stock_quantity === 0 ? "text-danger" : p.stock_quantity <= p.low_stock_threshold ? "text-accent-text" : "text-fg";
  const open = (p: InventoryProduct, how: string) => {
    setSelected(p);
    setMode(how);
    setError("");
  };
  return (
    <>
      <PageTitle
        title="Inventory"
        description="How many units are on the shelf, by product and by SKU."
      />
      <Panel>
        <SearchBox
          label="Search products"
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          className="max-w-md"
        />
        <ListState
          loading={list.loading}
          error={list.error}
          onRetry={list.refresh}
          empty={!list.data.length}
          drawing={search ? "search" : "clip"}
          emptyTitle={search ? "No match" : "No products yet"}
        />
        {!list.loading && list.data.length > 0 && (
          <Rows>
            {list.data.map((p, i) => (
              <Row key={p.id} index={i}>
                <div className="flex flex-wrap items-start gap-x-5 gap-y-3 sm:items-center">
                  <p className={cn("tabular w-16 shrink-0 text-3xl font-bold leading-none tracking-tight", stockOf(p))}>
                    {p.stock_quantity}
                    <span className="mt-1 block text-xs font-normal tracking-normal text-muted">units</span>
                  </p>
                  <div className="min-w-0 flex-1 basis-48">
                    <Link className="text-[15px] font-semibold text-fg hover:underline" href={"/admin/products/" + p.slug}>
                      {p.name}
                    </Link>
                    <p className="mt-0.5 text-sm text-muted">
                      {p.inventory_mode === "variant"
                        ? p.inventory_variants.length + " SKUs"
                        : "One shared stock"}
                      , {p.unit_cost === null
                        ? "cost not set"
                        : "costs " + formatPrice(p.unit_cost)}
                    </p>
                    {p.inventory_variants?.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {p.inventory_variants.map((v: InventoryVariant) => (
                          <span
                            key={v.id}
                            className={cn(
                              "tabular rounded-full px-3 py-1 text-[13px] font-medium",
                              v.stock_quantity <= v.low_stock_threshold ? "bg-danger-soft text-danger" : "bg-surface-3 text-fg",
                            )}
                          >
                            {v.sku}: {v.stock_quantity}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  {can(permissions, "inventory.manage") && (
                    <div className="flex gap-2">
                      {p.inventory_mode !== "variant" && (
                        <button type="button" className={secondaryClass} onClick={() => open(p, "allocate")}>
                          Allocate SKUs
                        </button>
                      )}
                      <button type="button" className={secondaryClass} onClick={() => open(p, "adjust")}>
                        Adjust stock
                      </button>
                    </div>
                  )}
                </div>
              </Row>
            ))}
          </Rows>
        )}
        <Pager meta={list.meta} onPage={setPage} />
      </Panel>
      <SidePanel
        open={selected !== null}
        title={mode === "allocate" ? "Stock for each choice" : "Change the stock"}
        description={selected?.name}
        onClose={() => !busy && setSelected(null)}
      >
        <ErrorMessage message={error} />
        {selected &&
          (mode === "allocate" ? (
            <Allocation key={selected.id} product={selected} save={save} busy={busy} />
          ) : (
            <Adjustment key={selected.id} product={selected} save={save} busy={busy} />
          ))}
        <section className="border-t border-line pt-5">
          <h3 className="text-base font-semibold text-fg">Recent stock movements</h3>
          {movements.loading ? <p className="mt-2 text-sm text-muted">Loading</p> : movements.error ? <ErrorMessage message={movements.error} /> : !movements.data.length ? <p className="mt-2 text-sm text-muted">No movements yet.</p> : (
            <ul className="mt-1 divide-y divide-line">
              {movements.data.map((m) => (
                <li key={m.id} className="flex items-center gap-4 py-3 text-sm">
                  <span className={cn("tabular w-12 shrink-0 text-lg font-bold", m.delta > 0 ? "text-success" : "text-danger")}>{m.delta > 0 ? "+" : "−"}{Math.abs(m.delta)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-fg">{labelFor(m.reason)}</span>
                    <span className="tabular text-muted">{dateTime(m.created_at)}{m.inventory_variants?.sku && `, ${m.inventory_variants.sku}`}</span>
                  </span>
                  <span className="tabular shrink-0 text-muted">{m.balance} left</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </SidePanel>
    </>
  );
}
