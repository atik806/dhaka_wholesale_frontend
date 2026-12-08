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
