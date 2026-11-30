import { test, expect, type Page } from "@playwright/test";

const id = "00000000-0000-4000-8000-000000000030";
const message = '"QA Clip" was removed from the catalog. Order and stock history are preserved.';

async function setup(page: Page, fail = false) {
  await page.context().addCookies([{ name: "dw_session", value: "isolated-ui-test", url: "http://127.0.0.1:3107" }]);
  let removed = false;
  const deletes: string[] = [];
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname.replace("/api/", "");
    let data: unknown = [];
    if (route.request().method() === "DELETE") {
      deletes.push(path);
      if (fail) return route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ message: "Removal failed; please retry" }) });
      removed = true;
      data = { message, archived: true };
    } else if (path === "admin/operations/session") data = { user_id: id, enabled: true, groups: ["owner"], permissions: ["*"] };
    else if (path === "auth/profile") data = { id, name: "QA Admin", email: "qa@example.test", role: "admin" };
    else if (path === "admin/dashboard") data = { stats: {} };
    else if (path === "products/stats") data = { total: removed ? 0 : 1, lowStock: 0, outOfStock: 0 };
    else if (path === "products") data = removed ? [] : [{ id, name: "QA Clip", slug: "qa-clip", price: 100, stock: "in-stock", stock_quantity: 10, images: ["/logo.png"], sizes: [], colors: [], tags: [], categories: { name: "Accessories", slug: "accessories" } }];
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data, meta: { page: 1, limit: 12, totalPages: removed ? 0 : 1, total: removed ? 0 : 1 } }) });
  });
  await page.goto("/admin/products");
  await expect(page.getByRole("button", { name: "Delete QA Clip", exact: true })).toBeVisible();
  return deletes;
}

test("deleting removes the row and displays the server's history-preserving result", async ({ page }) => {
  const deletes = await setup(page);
  await page.getByRole("button", { name: "Delete QA Clip", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Order and stock history are preserved");
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText(message, { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete QA Clip", exact: true })).toHaveCount(0);
  expect(deletes).toEqual([`products/${id}`]);
});

test("cancel leaves the product untouched and sends no deletion request", async ({ page }) => {
  const deletes = await setup(page);
  await page.getByRole("button", { name: "Delete QA Clip", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByRole("button", { name: "Delete QA Clip", exact: true })).toBeVisible();
  expect(deletes).toHaveLength(0);
});

test("a failed deletion shows the error and keeps the product", async ({ page }) => {
  await setup(page, true);
  await page.getByRole("button", { name: "Delete QA Clip", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("Removal failed; please retry", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete QA Clip", exact: true })).toBeVisible();
});
