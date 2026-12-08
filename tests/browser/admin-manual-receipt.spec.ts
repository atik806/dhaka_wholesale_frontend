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
  await page.getByLabel("Product 1 colour or size").fill("Gold");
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
