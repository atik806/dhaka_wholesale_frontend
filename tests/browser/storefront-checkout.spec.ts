import { test, expect, type Page } from "@playwright/test";

const id = "00000000-0000-4000-8000-000000000010";
const product = {
  id, slug: "qa-product", name: "QA product", category: "Fashion Accessories", categorySlug: "fashion-accessories",
  price: 100, images: ["/logo.png"], rating: 0, reviewCount: 0, stock: "in-stock", stockQuantity: 10,
  description: "", tags: [], createdAt: "2026-01-01T00:00:00Z",
};

async function setup(page: Page, options: { unavailable?: boolean; quoteFailure?: boolean; orderFailure?: boolean } = {}) {
  const orders: Record<string, unknown>[] = [];
  const quotes: Record<string, unknown>[] = [];
  await page.addInitScript((item) => {
    if (!localStorage.getItem("qa-seeded")) {
      localStorage.setItem("dhaka-wholesale-cart", JSON.stringify({ state: { items: [{ product: item, quantity: 2 }], wishlistIds: [] }, version: 0 }));
      localStorage.setItem("qa-seeded", "true");
    }
  }, product);
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname.replace("/api/", "");
    let data: unknown = [];
    let status = 200;
    if (path === "auth/profile" || path === "auth/refresh") status = 401;
    else if (path === "categories") data = [{ id, name: "Fashion Accessories", slug: "fashion-accessories", parent_id: null }];
    else if (path === "offers") data = { enabled: false, products: [] };
    else if (path === "products") data = [{ ...product, stock_quantity: 10, original_price: null, categories: { name: product.category, slug: product.categorySlug } }];
    else if (path.startsWith("site-settings/")) data = path.endsWith("whatsapp_numbers") ? [] : { enabled: false };
    else if (path === "checkout/guest-quote") {
      const body = route.request().postDataJSON();
      quotes.push(body);
      const shipping = body.delivery_zone === "outside_dhaka" ? 120 : 80;
      data = { subtotal: 200, original_subtotal: 200, shipping_cost: shipping, tax: 0, total: 200 + shipping,
        combo_discount: 0, coupon_discount: 0, discount_total: 0, applied_combos: [], currency: "BDT",
        can_checkout: !options.unavailable, unavailable_items: options.unavailable ? [{ product_id: id, name: product.name, requested: 2, stock_quantity: 0 }] : [] };
      if (options.quoteFailure) status = 503;
    } else if (path === "orders/guest-checkout") {
      orders.push(route.request().postDataJSON());
      status = options.orderFailure ? 503 : 201;
      data = { id: "00000000-0000-4000-8000-000000000020", total: 280 };
    }
    await route.fulfill({ status, contentType: "application/json", body: JSON.stringify(status >= 400 ? { message: "Test service unavailable" } : { success: true, data, meta: { total: 1, page: 1, totalPages: 1, limit: 12 } }) });
  });
  await page.goto("/checkout");
  await expect(page.getByLabel("Your name")).toBeVisible();
  return { orders, quotes };
}

async function address(page: Page) {
  await page.getByLabel("Your name").fill("QA Customer");
  await page.getByLabel("Mobile number").fill("01712345678");
  await page.getByLabel("Full address").fill("House 1, Road 2, Dhaka");
}

test("guest checkout validates courier details and submits server-confirmed totals", async ({ page }) => {
  const { orders } = await setup(page);
  const place = page.getByRole("button", { name: "Place order", exact: true }).filter({ visible: true }).first();
  await expect(place).toBeEnabled();
  await place.click();
  await expect(page.getByLabel("Your name")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("alert").filter({ hasText: "Enter your name" })).toBeVisible();
  expect(orders).toHaveLength(0);
  await address(page);
  await page.getByLabel("Notes for this order").fill("QA delivery note");
  await place.click();
  await expect(page.getByRole("heading", { name: "Thank you — your order is placed" })).toBeVisible();
  expect(orders).toHaveLength(1);
  expect(orders[0]).toMatchObject({ expected_total: 280, payment_method: "cod", delivery_zone: "inside_dhaka", notes: "QA delivery note" });
  expect(orders[0].idempotency_key).toBeTruthy();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("dhaka-wholesale-cart")!).state.items)).toEqual([]);
});

test("changing delivery area refreshes the quote before placing the order", async ({ page }) => {
  const { orders, quotes } = await setup(page);
  await address(page);
  await page.getByRole("button", { name: /Outside Dhaka/ }).click();
  await expect.poll(() => quotes.at(-1)?.delivery_zone).toBe("outside_dhaka");
  const place = page.getByRole("button", { name: "Place order", exact: true }).filter({ visible: true }).first();
  await expect(place).toBeEnabled();
  await place.click();
  await expect(page.getByRole("heading", { name: "Thank you — your order is placed" })).toBeVisible();
  expect(orders[0]).toMatchObject({ expected_total: 320, delivery_zone: "outside_dhaka" });
});

test("a rejected quote blocks ordering instead of trusting local prices", async ({ page }) => {
  const { orders } = await setup(page, { quoteFailure: true });
  await expect(page.getByText("Test service unavailable", { exact: false }).first()).toBeVisible();
  for (const button of await page.getByRole("button", { name: "Place order", exact: true }).all()) await expect(button).toBeDisabled();
  expect(orders).toHaveLength(0);
});

test("failed orders keep the cart and reuse their idempotency key on retry", async ({ page }) => {
  const { orders } = await setup(page, { orderFailure: true });
  await address(page);
  const place = page.getByRole("button", { name: "Place order", exact: true }).filter({ visible: true }).first();
  await expect(place).toBeEnabled();
  await place.click();
  await expect(page.getByText("Test service unavailable", { exact: false }).first()).toBeVisible();
  await expect(place).toBeEnabled();
  await place.click();
  await expect.poll(() => orders.length).toBe(2);
  expect(orders[0].idempotency_key).toEqual(orders[1].idempotency_key);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("dhaka-wholesale-cart")!).state.items.length)).toBe(1);
});

test("mobile checkout fits a 320px viewport and exposes the order action", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await setup(page);
  await expect(page.getByRole("button", { name: "Place order", exact: true }).filter({ visible: true }).first()).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test("the report dialog keeps keyboard focus inside and restores its trigger", async ({ page }) => {
  await setup(page);
  const trigger = page.getByRole("button", { name: "Report a problem with the website", exact: true });
  await trigger.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect.poll(() => dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  await page.getByLabel("Describe the problem").fill("Keyboard test only; do not submit");
  await expect(page.getByLabel("Describe the problem")).toBeFocused();
  const submit = page.getByRole("button", { name: "Send report", exact: true });
  await submit.focus();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "Close", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("the cart drawer keeps focus after its contents change and closes with Escape", async ({ page }) => {
  await setup(page);
  await page.evaluate(() => window.dispatchEvent(new Event("open-cart")));
  const dialog = page.getByRole("dialog", { name: "Shopping cart", exact: true });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Remove QA product from cart", exact: true }).click();
  await expect(dialog.getByText("Your cart is empty", { exact: true })).toBeVisible();
  await dialog.getByRole("link", { name: "Start Shopping", exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "Close cart", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});
