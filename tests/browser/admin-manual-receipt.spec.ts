import { test, expect, type Page } from "@playwright/test";

const id = "00000000-0000-4000-8000-000000000040";
const shots = process.env.RECEIPT_SHOTS_DIR;

async function setup(page: Page) {
  await page.context().addCookies([{ name: "dw_session", value: "isolated-ui-test", url: "http://127.0.0.1:3107" }]);
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace("/api/", "");
    let data: unknown = [];
    if (path === "admin/operations/session") data = { user_id: id, enabled: true, groups: ["owner"], permissions: ["*"] };
    else if (path === "auth/profile") data = { id, name: "QA Admin", email: "qa@example.test", role: "admin" };
    else if (path === "admin/dashboard") data = { stats: {} };
    else if (path === "site-settings/whatsapp_numbers") data = { numbers: [{ label: "Orders", number: "8801711000000" }] };
    else if (path === "products" && url.searchParams.get("search"))
      data = [{ id, name: "Pearl Drop Earrings", slug: "pearl-drop", price: 450, stock: "in-stock", stock_quantity: 9, images: ["/logo.png"], sizes: [], colors: [], tags: [], categories: { name: "Earrings", slug: "earrings" } }];
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data, meta: { page: 1, limit: 8, totalPages: 1, total: 1 } }) });
  });
  await page.goto("/admin/receipt");
  await expect(page.getByRole("heading", { name: "Manual Receipt" })).toBeVisible();
}

test("an admin writes up a Facebook order with a custom price and prints only the receipt", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await setup(page);

  // Nothing filled in yet: printing explains what is missing instead.
  await page.getByRole("button", { name: "Print / PDF" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Add the" })).toContainText("Add the customer's name");

  await page.getByLabel("Name *").fill("Rahima Akter");
  await page.getByLabel("Mobile number *").fill("+880 1712-345678");
  await page.getByLabel(/Address \/ location/).fill("House 12, Road 5, Block C, Bashundhara R/A, Dhaka");
  await page.getByRole("radio", { name: "Messenger" }).click();

  await page.getByLabel("Search shop products").fill("pearl");
  await page.getByRole("button", { name: /Pearl Drop Earrings/ }).click();
  await page.getByLabel("Product 1 extra detail").fill("Gold");
  await page.getByLabel("Product 1 quantity").fill("2");
  // Agreed a lower price on the chat.
  await page.getByLabel("Product 1 price").fill("400");

  await page.getByRole("button", { name: "Custom item" }).click();
  await page.getByLabel("Product 2 name").fill("Velvet Scrunchie Set (6 pcs)");
  await page.getByLabel("Product 2 price").fill("250");

  await page.getByLabel("Discount").fill("50");
  await page.getByLabel("Paid in advance").fill("300");
  await page.getByLabel(/Note on receipt/).fill("Please call before delivery.");

  const preview = page.locator("main .dw-receipt, .dw-receipt").first();
  await expect(preview).toContainText("Rahima Akter");
  await expect(preview).toContainText("01712-345678");
  await expect(preview).toContainText("Messenger");
  await expect(preview).toContainText("৳1,050"); // 800 + 250
  await expect(preview).toContainText("৳1,080"); // - 50 + 80 delivery
  await expect(preview).toContainText("৳780"); // due after ৳300 advance
  await expect(preview).toContainText("Taka One Thousand Eighty Only");
  await expect(preview).toContainText("contact@dhakawholesale.com");
  await expect(preview).toContainText("Bashundhara R/A, Dhaka");
  await expect(preview).toContainText("01711-000000");

  if (shots) await page.screenshot({ path: `${shots}/screen.png`, fullPage: true });

  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#dw-print-root .dw-receipt")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Manual Receipt" })).toBeHidden();
  if (shots) {
    await page.pdf({ path: `${shots}/receipt-a5.pdf`, preferCSSPageSize: true, printBackground: true });
    await page.emulateMedia({ media: "screen" });
    await page.getByRole("radio", { name: "A4 paper" }).click();
    await page.emulateMedia({ media: "print" });
    await page.pdf({ path: `${shots}/receipt-a4.pdf`, preferCSSPageSize: true, printBackground: true });
  }
  await page.emulateMedia({ media: "screen" });

  // The receipt is kept for reprinting in this browser.
  await page.evaluate(() => (window.print = () => {}));
  await page.getByRole("button", { name: "Print / PDF" }).click();
  await expect(page.getByRole("heading", { name: /Recent receipts/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("cell", { name: /Rahima Akter/ })).toBeVisible();
});

const orderId = "00000000-0000-4000-8000-0000000000a1";
const earrings = "00000000-0000-4000-8000-0000000000e1";

/** Receipt page and order page with a recording fake API. */
async function orderSetup(page: Page) {
  const posts: Record<string, unknown>[] = [];
  const manualOrder = {
    id: orderId,
    user_id: id,
    status: "pending",
    payment_status: "pending",
    payment_method: "cod",
    subtotal: 750,
    shipping_cost: 80,
    tax: 0,
    total: 830,
    original_subtotal: 800,
    combo_discount: 0,
    coupon_discount: 50,
    discount_total: 50,
    coupon_code: null,
    created_at: new Date().toISOString(),
    shipping_address: {
      firstName: "Rahima Akter",
      lastName: "",
      phone: "01712345678",
      address: "House 12, Road 5, Bashundhara R/A",
      city: "Inside Dhaka",
      manual_order: { source: "messenger", area: "inside", receipt_number: "DW-261208-TEST", advance: 300, created_by: id },
    },
    order_items: [{ id: orderId, product_id: earrings, product_name: "Pearl Drop Earrings", price: 400, quantity: 2, selected_size: null, selected_color: "Gold" }],
  };
  await page.context().addCookies([{ name: "dw_session", value: "isolated-ui-test", url: "http://127.0.0.1:3107" }]);
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace("/api/", "");
    const method = route.request().method();
    let data: unknown = [];
    if (method === "POST" && path === "admin/orders/manual") {
      posts.push(route.request().postDataJSON());
      data = manualOrder;
    } else if (path === "admin/operations/session") data = { user_id: id, enabled: true, groups: ["owner"], permissions: ["*"] };
    else if (path === "auth/profile") data = { id, name: "QA Admin", email: "qa@example.test", role: "admin" };
    else if (path === "admin/dashboard") data = { stats: {} };
    else if (path === "site-settings/whatsapp_numbers") data = { numbers: [] };
    else if (path === "admin/orders/" + orderId) data = manualOrder;
    else if (path === "admin/operations/order/" + orderId)
      data = {
        review: { order_id: orderId, status: "awaiting", version: 1, assigned_to: null, phone_confirmed: false, address_checked: false, stock_checked: false, contact_attempts: 0, reason: "", updated_at: new Date().toISOString() },
        shipment: null,
        notes: [],
        activity: [],
        assignees: [],
        settings: { review_after_hours: 24, return_window_days: 14 },
        permissions: ["*"],
      };
    else if (path === "products" && url.searchParams.get("search"))
      data = [{ id: earrings, name: "Pearl Drop Earrings", slug: "pearl-drop", price: 450, stock: "in-stock", stock_quantity: 9, images: ["/logo.png"], sizes: [], colors: [{ name: "Gold", hex: "#d4af37" }, { name: "Silver", hex: "#c0c0c0" }], tags: [], categories: { name: "Earrings", slug: "earrings" } }];
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data, meta: { page: 1, limit: 8, totalPages: 1, total: 1 } }) });
  });
  return posts;
}

test("a receipt is saved once as a real order with the agreed prices", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const posts = await orderSetup(page);
  await page.goto("/admin/receipt");
  await page.getByLabel("Name *").fill("Rahima Akter");
  await page.getByLabel("Mobile number *").fill("01712345678");
  await page.getByLabel(/Address \/ location/).fill("House 12, Road 5, Bashundhara R/A");
  await page.getByRole("radio", { name: "Messenger" }).click();

  // A typed item can be printed but not saved: stock is tracked per shop product.
  await page.getByLabel("Product 1 name").fill("Hand-made gift box");
  await page.getByLabel("Product 1 price").fill("100");
  await page.getByRole("button", { name: "Save as order" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "custom item" })).toContainText('"Hand-made gift box" is a custom item');
  expect(posts).toHaveLength(0);
  await page.getByLabel("Product 1 name").fill("");

  await page.getByLabel("Search shop products").fill("pearl");
  await page.getByRole("button", { name: /Pearl Drop Earrings/ }).click();
  await expect(page.getByText("Shop product")).toBeVisible();
  await page.getByLabel("Product 1 quantity").fill("2");
  await page.getByLabel("Product 1 price").fill("400");
  await page.getByLabel("Discount").fill("50");
  await page.getByLabel("Paid in advance").fill("300");

  // Two colours: the admin has to pick one first.
  await page.getByRole("button", { name: "Save as order" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Choose a colour" })).toBeVisible();
  expect(posts).toHaveLength(0);
  await page.getByLabel("Product 1 colour").selectOption("Gold");
  await expect(page.locator(".dw-receipt").first()).toContainText("Gold");

  await page.getByRole("button", { name: "Save as order" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved as order" })).toContainText("Saved as order #00000000");
  await expect(page.getByRole("button", { name: "Save as order" })).toHaveCount(0);
  expect(posts).toHaveLength(1);
  expect(posts[0]).toMatchObject({
    source: "messenger",
    area: "inside",
    customer: { name: "Rahima Akter", phone: "01712345678", address: "House 12, Road 5, Bashundhara R/A" },
    items: [{ product_id: earrings, quantity: 2, unit_price: 400, selected_color: "Gold", selected_size: null }],
    delivery_charge: 80,
    discount: 50,
    advance: 300,
  });
  expect(String(posts[0].idempotency_key)).toMatch(/^[A-Za-z0-9_-]{16,100}$/);
  await expect(page.getByRole("cell", { name: /Order/ }).first()).toBeVisible();

  await page.getByRole("link", { name: /Open order/ }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/orders/${orderId}$`));
  await expect(page.getByText("Manual order · via Messenger")).toBeVisible();
  await expect(page.getByText("Receipt DW-261208-TEST", { exact: false })).toBeVisible();
  await expect(page.getByText("Collect on delivery")).toBeVisible();
  await expect(page.getByText("Discount", { exact: true })).toBeVisible();
  await expect(page.getByText("[object Object]")).toHaveCount(0);
  if (shots) await page.screenshot({ path: `${shots}/order-page.png`, fullPage: true });
});
