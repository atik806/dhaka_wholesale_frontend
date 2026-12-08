import { test, expect, type Page, type Route } from "@playwright/test";

const admin = "00000000-0000-4000-8000-000000000040";
const orderId = "00000000-0000-4000-8000-0000000000b1";
const msgId = "00000000-0000-4000-8000-0000000000c1";

async function api(page: Page, handler: (path: string, method: string, route: Route) => unknown) {
  await page.context().addCookies([{ name: "dw_session", value: "isolated-ui-test", url: "http://127.0.0.1:3107" }]);
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace("/api/", "");
    const method = route.request().method();
    let data = handler(path, method, route);
    if (data === undefined) {
      if (path === "admin/operations/session") data = { user_id: admin, enabled: true, groups: ["owner"], permissions: ["*"] };
      else if (path === "auth/profile") data = { id: admin, name: "QA Admin", email: "qa@example.test", role: "admin" };
      else if (path === "admin/dashboard") data = { stats: {} };
      else data = [];
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data, meta: { page: 1, limit: 25, totalPages: 1, total: 1, unread: 0 } }) });
  });
}

test("an order is booked with Steadfast and then tracked live", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  let shipment: Record<string, unknown> | null = null;
  const booked: string[] = [];
  const order = {
    id: orderId, user_id: admin, status: "confirmed", payment_status: "pending", payment_method: "cod",
    subtotal: 800, shipping_cost: 80, tax: 0, total: 880, original_subtotal: 800, combo_discount: 0, coupon_discount: 0, discount_total: 0,
    created_at: new Date().toISOString(),
    shipping_address: { firstName: "Rahima", lastName: "Akter", phone: "01712345678", address: "House 12", city: "Dhaka", manual_order: { source: "phone", area: "inside", advance: 300 } },
    order_items: [{ id: "i1", product_id: "p1", product_name: "Claw Clip", price: 400, quantity: 2 }],
  };
  await api(page, (path, method) => {
    if (path === "admin/steadfast") return { connected: true, balance: 1500, webhook: true };
    if (path === "admin/steadfast/orders/" + orderId && method === "POST") {
      booked.push(path);
      shipment = { id: "s1", order_id: orderId, version: 2, courier: "Steadfast", tracking_number: "SFR123", tracking_url: "https://steadfast.com.bd/t/SFR123", status: "dispatched", expected_delivery: null, actual_cost: null, reason: "", attempts: 0 };
      return { shipment, courier_status: "in_review", label: "Booked, waiting for pickup" };
    }
    if (path === `admin/steadfast/orders/${orderId}/track`) return { shipment, courier_status: "pending", label: "With the courier", checked_at: new Date().toISOString() };
    if (path === "admin/orders/" + orderId) return { ...order, status: shipment ? "shipped" : "confirmed" };
    if (path === "admin/operations/order/" + orderId)
      return {
        review: { order_id: orderId, status: "confirmed", version: 1, contact_attempts: 0, reason: "" },
        shipment, notes: [], activity: [], assignees: [], settings: {}, permissions: ["*"],
      };
    return undefined;
  });
  await page.goto("/admin/orders/" + orderId);
  // Collects the total less the ৳300 advance.
  await expect(page.getByText("The rider collects")).toContainText("৳580");
  await page.getByRole("button", { name: "Send to Steadfast" }).click();
  await expect(page.getByText("With the courier")).toBeVisible();
  await expect(page.getByText("SFR123").first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Track/ })).toHaveAttribute("href", "https://steadfast.com.bd/t/SFR123");
  await expect(page.getByRole("button", { name: "Send to Steadfast" })).toHaveCount(0);
  expect(booked).toHaveLength(1);
});

test("opening a contact message marks it read", async ({ page }) => {
  const reads: string[] = [];
  await api(page, (path, method) => {
    if (path === `admin/contact-messages/${msgId}/read` && method === "PATCH") {
      reads.push(path);
      return { id: msgId, is_read: true };
    }
    if (path === "admin/contact-messages")
      return [{ id: msgId, first_name: "Nusrat", last_name: "Jahan", email: "nusrat@example.test", subject: "Wholesale price for 50 clips?", message: "Hi, what is the price for 50 claw clips?", is_read: false, created_at: new Date().toISOString() }];
    return undefined;
  });
  await page.goto("/admin/contact-messages");
  await expect(page.getByText("1 unread")).toBeVisible();
  await page.getByRole("row", { name: /Wholesale price for 50 clips/ }).click();
  await expect(page.getByText("Hi, what is the price for 50 claw clips?").last()).toBeVisible();
  await expect(page.getByText("0 unread")).toBeVisible();
  await expect(page.getByRole("link", { name: "Reply by email" })).toHaveAttribute("href", /^mailto:nusrat@example\.test\?subject=Re%3A/);
  expect(reads).toHaveLength(1);
});
