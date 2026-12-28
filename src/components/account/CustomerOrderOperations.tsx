"use client";
import { useRef, useState } from "react";
import useSWR from "swr";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, ImagePlus, X } from "lucide-react";
import { authFetch, type UserOrder } from "@/src/lib/auth-api";
import { uploadReportScreenshot } from "@/src/lib/api";
import { API_BASE } from "@/src/lib/constants";
import { EASE_SOFT } from "@/src/lib/motion";
import { shrinkImage } from "@/src/lib/shrink-image";
import { formatPrice } from "@/src/lib/utils";
import { useToast } from "@/src/providers/ToastProvider";
import { Button, buttonClasses } from "@/src/components/ui/Button";
import { StatusBadge } from "@/src/components/admin/StatusBadge";
import {
  Panel,
  Field,
  ErrorMessage,
  Row,
  Rows,
  day,
  inputClass,
  labelFor,
} from "@/src/components/admin/operations/shared";
type CustomerOps = {
  shipments: {
    courier: string;
    tracking_number: string;
    tracking_url: string | null;
    status: string;
    expected_delivery: string | null;
  }[];
  returns: {
    id: string;
    quantity: number;
    kind: string;
    status: string;
    decision_reason: string | null;
    refunds: { amount: number; status: string }[];
  }[];
};
async function request(path: string, body?: unknown) {
  const res = await authFetch(API_BASE + path, {
    ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
    headers: { "Content-Type": "application/json" },
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message ?? "Request failed");
  return json.data;
}
/** The API takes up to five photos with a return. */
const MAX_PHOTOS = 5;
type Photo = { file: File; url: string };

export function CustomerOrderOperations({ order }: { order: UserOrder }) {
  const { data, error, mutate } = useSWR<CustomerOps>(
    "customer-operations:" + order.id,
    () => request("/orders/" + order.id + "/operations"),
  );
  return (
    <div className="space-y-6">
      <ErrorMessage message={(error as Error)?.message || ""} />
      {data?.shipments.map((s) => (
        <Panel key={s.tracking_number} title="Track your parcel" action={<StatusBadge status={s.status} />}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm">
              <p className="text-fg">{s.courier}, <span className="font-mono font-semibold">{s.tracking_number}</span></p>
              {s.expected_delivery && <p className="mt-0.5 text-muted">Expected on {day(s.expected_delivery)}</p>}
            </div>
            {s.tracking_url && (
              <a href={s.tracking_url} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "outline", size: "sm" })}>
                Track parcel
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        </Panel>
      ))}
      {data?.returns && data.returns.length > 0 && (
        <Panel title="Your returns">
          <Rows>
            {data.returns.map((r, i) => (
              <Row key={r.id} index={i} className="text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-fg">{labelFor(r.kind)}, {r.quantity} {r.quantity === 1 ? "piece" : "pieces"}</p>
                  <StatusBadge status={r.status} />
                </div>
                {r.decision_reason && <p className="mt-1 text-muted">{r.decision_reason}</p>}
                {r.refunds?.map((f, n) => (
                  <p key={n} className="tabular mt-1 text-fg">{formatPrice(f.amount)} refund, {labelFor(f.status).toLowerCase()}</p>
                ))}
              </Row>
            ))}
          </Rows>
        </Panel>
      )}
      {order.status === "delivered" && <ReturnForm order={order} onSent={() => void mutate()} />}
    </div>
  );
}

function ReturnForm({ order, onSent }: { order: UserOrder; onSent: () => void }) {
  const { addToast } = useToast();
  const [itemId, setItemId] = useState(order.order_items[0]?.id ?? "");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const bought = order.order_items.find((item) => item.id === itemId)?.quantity ?? 1;

  const addPhotos = (files: FileList | null) => {
    const images = Array.from(files ?? []).filter((file) => file.type.startsWith("image/")).slice(0, MAX_PHOTOS - photos.length);
    setPhotos((list) => [...list, ...images.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
    if (fileRef.current) fileRef.current.value = "";
  };
  const removePhoto = (photo: Photo) => {
    URL.revokeObjectURL(photo.url);
    setPhotos((list) => list.filter((item) => item !== photo));
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setError("");
    setBusy(true);
    try {
      const urls = await Promise.all(photos.map(async ({ file }) => uploadReportScreenshot(await shrinkImage(file))));
      await request("/orders/" + order.id + "/operations/returns", {
        order_item_id: itemId,
        quantity: Number(f.get("quantity")),
        kind: f.get("kind"),
        reason: f.get("reason"),
        photos: urls,
      });
      photos.forEach((photo) => URL.revokeObjectURL(photo.url));
      setPhotos([]);
      form.reset();
      addToast("Request sent. The answer will show up here.", "success");
      onSent();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel title="Return or exchange something" description="For damaged or wrong items, within 7 days of delivery. Our answer shows up on this page.">
      <form className="space-y-5" onSubmit={submit}>
        <Field label="Item">
          <select value={itemId} onChange={(e) => setItemId(e.target.value)} className={inputClass}>
            {order.order_items.map((i) => (
              <option value={i.id} key={i.id}>
                {[i.product_name, i.selected_size, i.selected_color].filter(Boolean).join(", ")}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Quantity" hint={`You bought ${bought}.`}>
            <input key={itemId} name="quantity" className={inputClass} type="number" inputMode="numeric" min="1" max={bought} defaultValue="1" required />
          </Field>
          <Field label="What would you like?">
            <select name="kind" className={inputClass}>
              <option value="refund">My money back</option>
              <option value="exchange">Another one</option>
            </select>
          </Field>
        </div>
        <Field label="What is wrong with it?">
          <textarea name="reason" className={inputClass} rows={3} maxLength={2000} required />
        </Field>
        <div className="space-y-1.5">
          <p className="text-[13px] font-semibold text-fg">Photos, optional</p>
          <div className="flex flex-wrap gap-2.5">
            <AnimatePresence initial={false} mode="popLayout">
              {photos.map((photo, i) => (
                <motion.div key={photo.url} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.15 } }} transition={{ duration: 0.4, ease: EASE_SOFT }} className="relative h-24 w-20 overflow-hidden rounded-xl bg-surface-3">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
                  <img src={photo.url} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
                  <button type="button" onClick={() => removePhoto(photo)} disabled={busy} aria-label={`Remove photo ${i + 1}`} className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-surface text-fg shadow-md transition-colors hover:bg-danger hover:text-danger-fg">
                    <X className="h-4 w-4" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
            {photos.length < MAX_PHOTOS && (
              <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className="group flex h-24 w-20 flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-line-strong text-[13px] font-semibold text-muted transition-colors duration-300 hover:border-accent hover:bg-accent-soft hover:text-accent-text">
                <ImagePlus aria-hidden="true" className="h-5 w-5 transition-transform duration-300 ease-swing group-hover:scale-110" />
                Add
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => addPhotos(e.target.files)} className="hidden" aria-label="Choose photos" tabIndex={-1} />
        </div>
        <ErrorMessage message={error} />
        <Button type="submit" loading={busy}>{busy ? "Sending" : "Send request"}</Button>
      </form>
    </Panel>
  );
}
