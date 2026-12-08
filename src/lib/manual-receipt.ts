/**
 * Manual receipts for orders taken outside the website: phone calls,
 * Facebook, Messenger, WhatsApp or walk-in customers. The admin types the
 * customer, items and agreed prices; nothing is stored on the server, so
 * recent receipts are kept in this browser for reprinting.
 *
 * No runtime imports: tests load this file directly.
 */

export const RECEIPT_SOURCES = {
  phone: "Phone call",
  facebook: "Facebook",
  messenger: "Messenger",
  whatsapp: "WhatsApp",
  "walk-in": "Walk-in",
  other: "Other",
} as const;
export type ReceiptSource = keyof typeof RECEIPT_SOURCES;

export const DELIVERY_AREAS = {
  inside: "Inside Dhaka",
  outside: "Outside Dhaka",
  pickup: "Store pickup",
} as const;
export type DeliveryArea = keyof typeof DELIVERY_AREAS;

export interface ReceiptItem {
  id: string;
  name: string;
  /** Size, colour or any detail, e.g. "Gold · Free size". */
  variant: string;
  quantity: number;
  unitPrice: number;
  /** Set when the item was picked from the shop; needed to save an order. */
  productId?: string;
  /** The product's options; a choice is required when there are any. */
  sizes?: string[];
  colors?: string[];
  size?: string;
  color?: string;
}

export interface ManualReceipt {
  number: string;
  /** Calendar date, YYYY-MM-DD. */
  date: string;
  customerName: string;
  phone: string;
  address: string;
  area: DeliveryArea;
  source: ReceiptSource;
  items: ReceiptItem[];
  delivery: number;
  discount: number;
  /** Money already received (bKash, cash, …) before delivery. */
  advance: number;
  note: string;
  /** Set once the receipt was saved as a real order. */
  orderId?: string;
}

export type PaymentState = "paid" | "partial" | "due";

export interface ReceiptTotals {
  subtotal: number;
  discount: number;
  delivery: number;
  total: number;
  advance: number;
  due: number;
  status: PaymentState;
}

const money = (value: number) =>
  Number.isFinite(value) ? Math.round(Math.max(0, value) * 100) / 100 : 0;

export function lineAmount(item: ReceiptItem): number {
  return money(money(item.unitPrice) * Math.max(0, Math.floor(item.quantity || 0)));
}

export function receiptTotals(receipt: ManualReceipt): ReceiptTotals {
  const subtotal = money(
    receipt.items.reduce((sum, item) => sum + lineAmount(item), 0),
  );
  // A discount can never make the goods cost less than nothing.
  const discount = Math.min(money(receipt.discount), subtotal);
  const delivery = money(receipt.delivery);
  const total = money(subtotal - discount + delivery);
  const advance = Math.min(money(receipt.advance), total);
  const due = money(total - advance);
  const status: PaymentState =
    total > 0 && due === 0 ? "paid" : advance > 0 ? "partial" : "due";
  return { subtotal, discount, delivery, total, advance, due, status };
}

export const PAYMENT_LABELS: Record<PaymentState, string> = {
  paid: "Paid",
  partial: "Partly paid",
  due: "Cash on delivery",
};

/** Bangladeshi mobile in local form (01XXXXXXXXX), or null. */
export function normalizeBdPhone(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("880")) digits = digits.slice(2);
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}

/** 01712345678 → "01712-345678"; anything else is shown as typed. */
export function formatBdPhone(input: string): string {
  const local = normalizeBdPhone(input);
  return local ? `${local.slice(0, 5)}-${local.slice(5)}` : input.trim();
}

/** What still has to be filled in before the receipt is printable. */
export function receiptProblems(receipt: ManualReceipt): string[] {
  const problems: string[] = [];
  if (!receipt.customerName.trim()) problems.push("Add the customer's name");
  if (!receipt.phone.trim()) problems.push("Add the customer's phone number");
  else if (!normalizeBdPhone(receipt.phone))
    problems.push("Check the phone number (11 digits, starts with 01)");
  if (!receipt.address.trim() && receipt.area !== "pickup")
    problems.push("Add the delivery address");
  const items = receipt.items.filter((item) => item.name.trim());
  if (items.length === 0) problems.push("Add at least one product");
  if (items.some((item) => !(item.quantity >= 1)))
    problems.push("Every product needs a quantity of 1 or more");
  return problems;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Local calendar date as YYYY-MM-DD. */
export function isoDate(now: Date): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** "DW-261208-K7P4": date plus 4 characters that are easy to read aloud. */
export function newReceiptNumber(now: Date, random: () => number = Math.random): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) code += alphabet[Math.floor(random() * alphabet.length)];
  const day = `${String(now.getFullYear()).slice(2)}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  return `DW-${day}-${code}`;
}

let itemCounter = 0;
export function blankItem(): ReceiptItem {
  itemCounter += 1;
  return {
    id: `item-${Date.now().toString(36)}-${itemCounter}`,
    name: "",
    variant: "",
    quantity: 1,
    unitPrice: 0,
  };
}

/** `delivery` starts at the website's Inside Dhaka charge (DELIVERY_CHARGES). */
export function blankReceipt(now: Date = new Date(), delivery = 80): ManualReceipt {
  return {
    number: newReceiptNumber(now),
    date: isoDate(now),
    customerName: "",
    phone: "",
    address: "",
    area: "inside",
    source: "facebook",
    items: [blankItem()],
    delivery,
    discount: 0,
    advance: 0,
    note: "",
  };
}

/** "2026-12-08" → "8 December 2026" (no timezone shifts). */
export function formatReceiptDate(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return date;
  const months = [
    "January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December",
  ];
  const month = months[Number(match[2]) - 1];
  return month ? `${Number(match[3])} ${month} ${match[1]}` : date;
}

function taka(value: number): string {
  return `৳${value.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

/** Plain-text copy of the receipt for WhatsApp or Messenger. */
export function receiptMessage(receipt: ManualReceipt, shopName: string): string {
  const totals = receiptTotals(receipt);
  const lines = [
    `*${shopName}*`,
    `Receipt ${receipt.number} · ${formatReceiptDate(receipt.date)}`,
    "",
    `Customer: ${receipt.customerName.trim()}`,
    `Phone: ${formatBdPhone(receipt.phone)}`,
  ];
  if (receipt.address.trim()) lines.push(`Address: ${receipt.address.trim()}`);
  lines.push("");
  for (const item of receipt.items.filter((i) => i.name.trim())) {
    const detail = itemDetail(item);
    const variant = detail ? ` (${detail})` : "";
    lines.push(
      `• ${item.name.trim()}${variant}: ${item.quantity} × ${taka(money(item.unitPrice))} = ${taka(lineAmount(item))}`,
    );
  }
  lines.push("", `Subtotal: ${taka(totals.subtotal)}`);
  if (totals.discount > 0) lines.push(`Discount: -${taka(totals.discount)}`);
  lines.push(`Delivery: ${taka(totals.delivery)}`, `*Total: ${taka(totals.total)}*`);
  if (totals.advance > 0) lines.push(`Paid in advance: ${taka(totals.advance)}`);
  if (totals.status !== "paid") lines.push(`*Due on delivery: ${taka(totals.due)}*`);
  else lines.push("*Fully paid*");
  if (receipt.note.trim()) lines.push("", receipt.note.trim());
  lines.push("", "Thank you for your order!");
  return lines.join("\n");
}

/** WhatsApp chat link for a Bangladeshi customer, or null if the number is off. */
export function customerWhatsAppLink(receipt: ManualReceipt, shopName: string): string | null {
  const local = normalizeBdPhone(receipt.phone);
  if (!local) return null;
  return `https://wa.me/88${local}?text=${encodeURIComponent(receiptMessage(receipt, shopName))}`;
}

export const RECENT_RECEIPTS_KEY = "dw-manual-receipts";
export const RECENT_RECEIPTS_MAX = 30;

/** Newest first, one entry per receipt number, capped. */
export function rememberReceipt(list: ManualReceipt[], receipt: ManualReceipt): ManualReceipt[] {
  return [receipt, ...list.filter((r) => r.number !== receipt.number)].slice(
    0,
    RECENT_RECEIPTS_MAX,
  );
}

/** Read stored receipts defensively: bad or foreign data is dropped. */
export function parseRecentReceipts(raw: string | null): ManualReceipt[] {
  if (!raw) return [];
  try {
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value
      .filter(
        (r) =>
          r &&
          typeof r.number === "string" &&
          typeof r.customerName === "string" &&
          Array.isArray(r.items),
      )
      .slice(0, RECENT_RECEIPTS_MAX);
  } catch {
    return [];
  }
}

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
  "Seventeen", "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function belowHundred(n: number): string {
  if (n < 20) return ONES[n];
  return [TENS[Math.floor(n / 10)], ONES[n % 10]].filter(Boolean).join(" ");
}

function belowThousand(n: number): string {
  const hundreds = Math.floor(n / 100);
  return [hundreds ? `${ONES[hundreds]} Hundred` : "", belowHundred(n % 100)]
    .filter(Boolean)
    .join(" ");
}

/**
 * Whole taka in words, Bangladeshi style (lakh, crore):
 * 125050 → "Taka One Lakh Twenty Five Thousand Fifty Only".
 */
export function amountInWords(amount: number): string {
  let n = Math.round(Number.isFinite(amount) ? Math.max(0, amount) : 0);
  if (n === 0) return "Taka Zero Only";
  const parts: string[] = [];
  const crore = Math.floor(n / 10_000_000);
  n %= 10_000_000;
  const lakh = Math.floor(n / 100_000);
  n %= 100_000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  if (crore) parts.push(`${crore >= 1000 ? amountInWords(crore).slice(5, -5) : belowThousand(crore)} Crore`);
  if (lakh) parts.push(`${belowHundred(lakh)} Lakh`);
  if (thousand) parts.push(`${belowHundred(thousand)} Thousand`);
  if (n) parts.push(belowThousand(n));
  return `Taka ${parts.join(" ")} Only`;
}

/** Colour, size and any extra detail, as printed under the item name. */
export function itemDetail(item: ReceiptItem): string {
  return [item.color, item.size, item.variant.trim()].filter(Boolean).join(" · ");
}

/**
 * What stops this receipt from being saved as an order: everything a
 * printable receipt needs, plus a shop product (and its size/colour) for
 * every line, because stock is tracked per shop product.
 */
export function orderProblems(receipt: ManualReceipt): string[] {
  const problems = receiptProblems(receipt);
  for (const item of receipt.items.filter((i) => i.name.trim())) {
    const name = item.name.trim();
    if (!item.productId) {
      problems.push(
        `"${name}" is a custom item. Pick it from the shop search to save an order.`,
      );
      continue;
    }
    if (item.colors?.length && !item.color) problems.push(`Choose a colour for "${name}"`);
    if (item.sizes?.length && !item.size) problems.push(`Choose a size for "${name}"`);
  }
  return problems;
}

/** Body for POST /admin/orders/manual. */
export function manualOrderPayload(receipt: ManualReceipt, idempotencyKey: string) {
  const note = receipt.note.trim();
  return {
    idempotency_key: idempotencyKey,
    receipt_number: receipt.number.trim().slice(0, 40) || undefined,
    source: receipt.source,
    area: receipt.area,
    customer: {
      name: receipt.customerName.trim(),
      phone: receipt.phone.trim(),
      address: receipt.address.trim(),
    },
    items: receipt.items
      .filter((item) => item.name.trim() && item.productId)
      .map((item) => ({
        product_id: item.productId as string,
        quantity: Math.floor(item.quantity),
        unit_price: Math.max(0, Math.round((item.unitPrice || 0) * 100) / 100),
        selected_size: item.size || null,
        selected_color: item.color || null,
      })),
    delivery_charge: Math.max(0, receipt.delivery || 0),
    discount: Math.max(0, receipt.discount || 0),
    advance: Math.max(0, receipt.advance || 0),
    ...(note ? { note } : {}),
  };
}

export interface ManualOrderInfo {
  source: string;
  area: string;
  receiptNumber: string | null;
  advance: number;
}

/**
 * The manual-order details the backend keeps on an order's address snapshot
 * (`manual_order`), or null for website orders.
 */
export function manualOrderInfo(address: unknown): ManualOrderInfo | null {
  const raw = (address as { manual_order?: unknown } | null | undefined)?.manual_order;
  if (!raw || typeof raw !== "object") return null;
  const m = raw as Record<string, unknown>;
  const source = RECEIPT_SOURCES[m.source as ReceiptSource] ?? "Manual";
  const area = DELIVERY_AREAS[m.area as DeliveryArea] ?? "";
  const advance = Number(m.advance);
  return {
    source,
    area,
    receiptNumber: typeof m.receipt_number === "string" && m.receipt_number ? m.receipt_number : null,
    advance: Number.isFinite(advance) && advance > 0 ? advance : 0,
  };
}
