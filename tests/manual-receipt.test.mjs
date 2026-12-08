import assert from "node:assert/strict";
import { test } from "node:test";
import { loadTypeScriptModule } from "./load-typescript.mjs";

const r = await loadTypeScriptModule(new URL("../src/lib/manual-receipt.ts", import.meta.url));

const item = (name, quantity, unitPrice, variant = "") => ({
  id: name,
  name,
  variant,
  quantity,
  unitPrice,
});
const receipt = (patch = {}) => ({
  ...r.blankReceipt(new Date(2026, 11, 8), 80),
  customerName: "Rahim Uddin",
  phone: "01712345678",
  address: "House 4, Road 2, Mirpur",
  items: [item("Claw Clip", 3, 150), item("Pearl Earrings", 1, 420, "Gold")],
  ...patch,
});

test("totals use the agreed prices, discount, delivery and advance", () => {
  assert.deepEqual(r.receiptTotals(receipt({ discount: 70, advance: 200 })), {
    subtotal: 870,
    discount: 70,
    delivery: 80,
    total: 880,
    advance: 200,
    due: 680,
    status: "partial",
  });
});

test("nothing paid is cash on delivery; full payment is paid", () => {
  assert.equal(r.receiptTotals(receipt()).status, "due");
  const paid = r.receiptTotals(receipt({ advance: 5000 }));
  assert.equal(paid.advance, 950);
  assert.equal(paid.due, 0);
  assert.equal(paid.status, "paid");
});

test("a discount larger than the goods never goes below zero", () => {
  const t = r.receiptTotals(receipt({ discount: 99999 }));
  assert.equal(t.discount, 870);
  assert.equal(t.total, 80);
});

test("negative or broken numbers count as zero", () => {
  const t = r.receiptTotals(
    receipt({ items: [item("A", -2, 100), item("B", 2, -5), item("C", 1.7, 99.999)], delivery: NaN }),
  );
  assert.equal(t.subtotal, 100);
  assert.equal(t.delivery, 0);
});

test("phone numbers are checked and formatted the Bangladeshi way", () => {
  assert.equal(r.normalizeBdPhone("+880 1712-345678"), "01712345678");
  assert.equal(r.normalizeBdPhone("01212345678"), null);
  assert.equal(r.formatBdPhone("8801712345678"), "01712-345678");
});

test("a receipt lists what is still missing", () => {
  assert.deepEqual(r.receiptProblems(receipt()), []);
  assert.deepEqual(
    r.receiptProblems(receipt({ customerName: " ", phone: "123", address: "", items: [item("", 1, 0)] })),
    [
      "Add the customer's name",
      "Check the phone number (11 digits, starts with 01)",
      "Add the delivery address",
      "Add at least one product",
    ],
  );
  assert.deepEqual(r.receiptProblems(receipt({ area: "pickup", address: "" })), []);
  assert.deepEqual(r.receiptProblems(receipt({ items: [item("A", 0, 10)] })), [
    "Every product needs a quantity of 1 or more",
  ]);
});

test("receipt numbers carry the date and a readable code", () => {
  const number = r.newReceiptNumber(new Date(2026, 11, 8), () => 0);
  assert.equal(number, "DW-261208-AAAA");
  assert.match(r.newReceiptNumber(new Date()), /^DW-\d{6}-[A-HJ-NP-Z2-9]{4}$/);
});

test("dates print in full without timezone shifts", () => {
  assert.equal(r.formatReceiptDate("2026-12-08"), "8 December 2026");
  assert.equal(r.formatReceiptDate("bad"), "bad");
});

test("amounts are written in words with lakh and crore", () => {
  assert.equal(r.amountInWords(0), "Taka Zero Only");
  assert.equal(r.amountInWords(880), "Taka Eight Hundred Eighty Only");
  assert.equal(r.amountInWords(1215), "Taka One Thousand Two Hundred Fifteen Only");
  assert.equal(r.amountInWords(125050), "Taka One Lakh Twenty Five Thousand Fifty Only");
  assert.equal(r.amountInWords(30000000), "Taka Three Crore Only");
});

test("the WhatsApp message carries items, total and the amount due", () => {
  const text = r.receiptMessage(receipt({ advance: 200 }), "Dhaka Wholesale");
  assert.match(text, /Receipt DW-261208-\w{4} · 8 December 2026/);
  assert.match(text, /• Pearl Earrings \(Gold\): 1 × ৳420 = ৳420/);
  assert.match(text, /\*Total: ৳950\*/);
  assert.match(text, /\*Due on delivery: ৳750\*/);
  const link = r.customerWhatsAppLink(receipt(), "Dhaka Wholesale");
  assert.ok(link.startsWith("https://wa.me/8801712345678?text="));
  assert.equal(r.customerWhatsAppLink(receipt({ phone: "12" }), "X"), null);
});

test("recent receipts keep the newest copy of each number and survive bad storage", () => {
  const a = receipt({ number: "A" });
  const b = receipt({ number: "B" });
  const list = r.rememberReceipt(r.rememberReceipt([a], b), { ...a, customerName: "New" });
  assert.deepEqual(list.map((x) => [x.number, x.customerName]), [["A", "New"], ["B", "Rahim Uddin"]]);
  assert.deepEqual(r.parseRecentReceipts("not json"), []);
  assert.deepEqual(r.parseRecentReceipts('[{"number":1},null]'), []);
  assert.equal(r.parseRecentReceipts(JSON.stringify(list)).length, 2);
});

const shop = (patch = {}) => ({
  ...item("Pearl Earrings", 2, 400),
  productId: "00000000-0000-4000-8000-000000000002",
  colors: ["Gold", "Silver"],
  sizes: [],
  color: "Gold",
  ...patch,
});

test("items print their chosen colour, size and extra detail", () => {
  assert.equal(r.itemDetail(shop({ size: "M", variant: " gift wrap " })), "Gold · M · gift wrap");
  assert.equal(r.itemDetail(item("Clip", 1, 10, "Red")), "Red");
  assert.match(
    r.receiptMessage(receipt({ items: [shop()] }), "Dhaka Wholesale"),
    /• Pearl Earrings \(Gold\): 2 × ৳400 = ৳800/,
  );
});

test("only shop products with their options chosen can become an order", () => {
  assert.deepEqual(r.orderProblems(receipt({ items: [shop()] })), []);
  assert.deepEqual(r.orderProblems(receipt()), [
    '"Claw Clip" is a custom item. Pick it from the shop search to save an order.',
    '"Pearl Earrings" is a custom item. Pick it from the shop search to save an order.',
  ]);
  assert.deepEqual(r.orderProblems(receipt({ items: [shop({ color: undefined, sizes: ["S", "M"] })] })), [
    'Choose a colour for "Pearl Earrings"',
    'Choose a size for "Pearl Earrings"',
  ]);
  // Missing customer details come first, exactly as for printing.
  assert.equal(r.orderProblems(receipt({ customerName: "", items: [shop()] }))[0], "Add the customer's name");
});

test("the order request carries the agreed prices and skips empty rows", () => {
  const body = r.manualOrderPayload(
    receipt({
      items: [shop({ unitPrice: 399.999, quantity: 2.6 }), item("", 1, 0)],
      discount: 50,
      advance: 300,
      note: "  Call first ",
      source: "messenger",
    }),
    "manual-key-0123456789",
  );
  assert.deepEqual(body, {
    idempotency_key: "manual-key-0123456789",
    receipt_number: body.receipt_number,
    source: "messenger",
    area: "inside",
    customer: { name: "Rahim Uddin", phone: "01712345678", address: "House 4, Road 2, Mirpur" },
    items: [
      {
        product_id: "00000000-0000-4000-8000-000000000002",
        quantity: 2,
        unit_price: 400,
        selected_size: null,
        selected_color: "Gold",
      },
    ],
    delivery_charge: 80,
    discount: 50,
    advance: 300,
    note: "Call first",
  });
  assert.match(body.receipt_number, /^DW-261208-/);
  assert.equal("note" in r.manualOrderPayload(receipt({ items: [shop()] }), "k"), false);
});

test("manual order details are read back from an order's address", () => {
  assert.deepEqual(
    r.manualOrderInfo({
      firstName: "Rahima",
      manual_order: { source: "whatsapp", area: "pickup", receipt_number: "DW-261208-K7P4", advance: "250" },
    }),
    { source: "WhatsApp", area: "Store pickup", receiptNumber: "DW-261208-K7P4", advance: 250 },
  );
  assert.equal(r.manualOrderInfo({ firstName: "Web" }), null);
  assert.equal(r.manualOrderInfo(null), null);
  assert.deepEqual(r.manualOrderInfo({ manual_order: { source: "x", advance: -5 } }), {
    source: "Manual",
    area: "",
    receiptNumber: null,
    advance: 0,
  });
});
