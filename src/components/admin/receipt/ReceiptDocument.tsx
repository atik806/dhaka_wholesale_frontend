/* eslint-disable @next/next/no-img-element -- a plain <img> is already loaded when the print dialog opens; next/image may still be lazy. */
import {
  DELIVERY_AREAS,
  PAYMENT_LABELS,
  RECEIPT_SOURCES,
  amountInWords,
  formatBdPhone,
  formatReceiptDate,
  itemDetail,
  lineAmount,
  receiptTotals,
  type ManualReceipt,
} from "@/src/lib/manual-receipt";

/** Shop details printed in the receipt header. */
export interface ReceiptShop {
  name: string;
  tagline: string;
  address: string;
  email: string;
  website: string;
  /** Call numbers, formatted for display. */
  phones: string[];
  /** WhatsApp numbers, formatted for display. */
  whatsapp: string[];
}

// Fixed print colours taken from the logo, independent of the admin theme.
const NAVY = "#0f2557";
const RED = "#e31c23";
const AMBER = "#f5a623";

function taka(value: number) {
  return `৳${value.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function ReceiptDocument({
  receipt,
  shop,
  className = "",
}: {
  receipt: ManualReceipt;
  shop: ReceiptShop;
  className?: string;
}) {
  const totals = receiptTotals(receipt);
  const items = receipt.items.filter((item) => item.name.trim());
  const statusStyle =
    totals.status === "paid"
      ? "bg-[#e8f6ee] text-[#16794a] ring-[#16794a]/25"
      : totals.status === "partial"
        ? "bg-[#fff6e5] text-[#9a5b00] ring-[#9a5b00]/25"
        : "bg-[#fdecec] text-[#b4141a] ring-[#b4141a]/25";

  return (
    <article
      className={`dw-receipt relative overflow-hidden bg-white text-[#1f2937] text-[12px] leading-snug ${className}`}
      style={{ fontVariantNumeric: "tabular-nums" }}
    >
      {/* Brand stripe */}
      <div className="flex h-2" aria-hidden>
        <div className="flex-1" style={{ background: NAVY }} />
        <div className="w-1/4" style={{ background: RED }} />
        <div className="w-10" style={{ background: AMBER }} />
      </div>

      {totals.status === "paid" && (
        <div
          aria-hidden
          className="pointer-events-none absolute right-10 top-[42%] rotate-[-14deg] rounded-lg border-[3px] border-[#16794a]/35 px-4 py-1 text-[28px] font-black tracking-[0.25em] text-[#16794a]/30"
        >
          PAID
        </div>
      )}

      <div className="px-7 pb-5 pt-6">
        {/* Header */}
        <header className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/logo.png"
              alt=""
              width={60}
              height={60}
              className="h-[60px] w-[60px] shrink-0 rounded-lg ring-1 ring-[#e5e7eb]"
            />
            <div className="min-w-0">
              <p className="text-[19px] font-extrabold leading-tight tracking-tight" style={{ color: NAVY }}>
                {shop.name}
              </p>
              <p className="mt-0.5 text-[10.5px] text-[#6b7280]">{shop.tagline}</p>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[20px] font-light uppercase tracking-[0.32em]" style={{ color: NAVY }}>
              Receipt
            </p>
            <p className="mt-1 text-[11px] font-semibold text-[#111827]">No. {receipt.number}</p>
            <p className="text-[11px] text-[#6b7280]">{formatReceiptDate(receipt.date)}</p>
          </div>
        </header>

        {/* Shop contacts */}
        <div className="mt-4 flex flex-wrap gap-x-3 gap-y-0.5 border-y border-[#e5e7eb] py-2 text-[10px] text-[#4b5563]">
          <span>{shop.address}</span>
          {shop.phones.map((phone) => (
            <span key={`p${phone}`}>
              <span className="text-[#9ca3af]">Phone</span> {phone}
            </span>
          ))}
          {shop.whatsapp.map((phone) => (
            <span key={`w${phone}`}>
              <span className="text-[#9ca3af]">WhatsApp</span> {phone}
            </span>
          ))}
          <span>{shop.email}</span>
          <span className="font-semibold" style={{ color: NAVY }}>
            {shop.website}
          </span>
        </div>

        {/* Customer and order */}
        <section className="mt-4 grid grid-cols-[1.35fr_1fr] gap-4">
          <div>
            <p className="text-[9.5px] font-bold uppercase tracking-[0.18em]" style={{ color: RED }}>
              Billed to
            </p>
            <p className="mt-1 text-[13.5px] font-bold text-[#111827]">
              {receipt.customerName.trim() || "Customer name"}
            </p>
            <p className="mt-0.5 font-medium">{formatBdPhone(receipt.phone) || "Phone number"}</p>
            {receipt.address.trim() && (
              <p className="mt-0.5 whitespace-pre-line text-[#4b5563]">{receipt.address.trim()}</p>
            )}
          </div>
          <dl className="grid grid-cols-[auto_1fr] content-start gap-x-3 gap-y-1 rounded-lg bg-[#f6f7fb] p-3 text-[11px]">
            <dt className="text-[#6b7280]">Order via</dt>
            <dd className="text-right font-semibold">{RECEIPT_SOURCES[receipt.source]}</dd>
            <dt className="text-[#6b7280]">Delivery</dt>
            <dd className="text-right font-semibold">{DELIVERY_AREAS[receipt.area]}</dd>
            <dt className="self-center text-[#6b7280]">Payment</dt>
            <dd className="text-right">
              <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ${statusStyle}`}>
                {PAYMENT_LABELS[totals.status]}
              </span>
            </dd>
          </dl>
        </section>

        {/* Items */}
        <table className="mt-4 w-full border-collapse text-[11.5px]">
          <thead>
            <tr className="text-left text-[9.5px] uppercase tracking-[0.12em] text-white" style={{ background: NAVY }}>
              <th className="w-7 rounded-l-md py-2 pl-3 font-semibold">#</th>
              <th className="py-2 pl-1 font-semibold">Item</th>
              <th className="w-10 py-2 text-center font-semibold">Qty</th>
              <th className="w-20 py-2 text-right font-semibold">Price</th>
              <th className="w-24 rounded-r-md py-2 pr-3 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-6 text-center text-[#9ca3af]">
                  Products you add appear here
                </td>
              </tr>
            ) : (
              items.map((item, index) => (
                <tr key={item.id} className="border-b border-[#eef0f4] [break-inside:avoid] even:bg-[#fafbfd]">
                  <td className="py-2 pl-3 align-top text-[#9ca3af]">{index + 1}</td>
                  <td className="py-2 pl-1 pr-2 align-top">
                    <p className="font-semibold text-[#111827]">{item.name.trim()}</p>
                    {itemDetail(item) && <p className="text-[10.5px] text-[#6b7280]">{itemDetail(item)}</p>}
                  </td>
                  <td className="py-2 text-center align-top">{item.quantity}</td>
                  <td className="py-2 text-right align-top">{taka(item.unitPrice || 0)}</td>
                  <td className="py-2 pr-3 text-right align-top font-semibold text-[#111827]">
                    {taka(lineAmount(item))}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Totals */}
        <section className="mt-3 flex items-start justify-between gap-5 [break-inside:avoid]">
          <div className="min-w-0 flex-1 pt-1">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-[#9ca3af]">Amount in words</p>
            <p className="mt-0.5 text-[11px] font-medium italic text-[#374151]">{amountInWords(totals.total)}</p>
            {receipt.note.trim() && (
              <div className="mt-3 rounded-md border-l-[3px] bg-[#fffaf0] px-3 py-2" style={{ borderColor: AMBER }}>
                <p className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-[#9a5b00]">Note</p>
                <p className="mt-0.5 whitespace-pre-line text-[11px]">{receipt.note.trim()}</p>
              </div>
            )}
          </div>
          <dl className="w-[46%] shrink-0 text-[11.5px]">
            <div className="flex justify-between py-1">
              <dt className="text-[#6b7280]">Subtotal</dt>
              <dd>{taka(totals.subtotal)}</dd>
            </div>
            {totals.discount > 0 && (
              <div className="flex justify-between py-1">
                <dt className="text-[#6b7280]">Discount</dt>
                <dd className="text-[#16794a]">-{taka(totals.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between py-1">
              <dt className="text-[#6b7280]">Delivery charge</dt>
              <dd>{taka(totals.delivery)}</dd>
            </div>
            <div
              className="mt-1 flex justify-between rounded-md px-3 py-2 text-[13.5px] font-bold text-white"
              style={{ background: NAVY }}
            >
              <dt>Total</dt>
              <dd>{taka(totals.total)}</dd>
            </div>
            {totals.advance > 0 && (
              <div className="flex justify-between px-3 pt-2">
                <dt className="text-[#6b7280]">Paid in advance</dt>
                <dd>-{taka(totals.advance)}</dd>
              </div>
            )}
            {totals.status !== "paid" && (
              <div className="mt-1 flex justify-between px-3 py-1 text-[13px] font-bold" style={{ color: RED }}>
                <dt>Due on delivery</dt>
                <dd>{taka(totals.due)}</dd>
              </div>
            )}
          </dl>
        </section>

        {/* Sign-off */}
        <footer className="mt-8 [break-inside:avoid]">
          <div className="grid grid-cols-2 gap-10 text-[10px] text-[#6b7280]">
            <p className="border-t border-dashed border-[#cbd0d8] pt-1.5">Customer signature</p>
            <p className="border-t border-dashed border-[#cbd0d8] pt-1.5 text-right">Authorised signature</p>
          </div>
          <p className="mt-5 text-center text-[12px] font-semibold" style={{ color: NAVY }}>
            Thank you for shopping with {shop.name}!
          </p>
          <p className="mt-0.5 text-center text-[9.5px] text-[#9ca3af]">
            Please check your items when they arrive. For any help, message us with receipt no.{" "}
            <span className="whitespace-nowrap">{receipt.number}</span>.
          </p>
        </footer>
      </div>
      <div className="h-1" style={{ background: NAVY }} aria-hidden />
    </article>
  );
}
