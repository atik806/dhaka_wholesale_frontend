import assert from "node:assert/strict";
import { test } from "node:test";
import { loadTypeScriptModule } from "./load-typescript.mjs";

const { categoryPeeks, categoryPhotos } = await loadTypeScriptModule(new URL("../src/lib/category-peek.ts", import.meta.url));

const categories = [
  { id: "dept", slug: "accessories", parentId: null },
  { id: "clips", slug: "clips", parentId: "dept" },
  { id: "pins", slug: "pins", parentId: "dept" },
];

function product(categorySlug, basePrice, images, extra = {}) {
  return { categorySlug, basePrice, price: basePrice, images, stock: "in-stock", ...extra };
}

test("the from price is the lowest normal price, even while a sale is running", () => {
  const peeks = categoryPeeks([product("clips", 220, ["a"]), product("clips", 180, ["b"], { price: 90 })], categories);
  assert.equal(peeks.clips.from, 180);
});

test("a department covers its categories, and an empty category has no peek", () => {
  const peeks = categoryPeeks([product("clips", 180, ["a"])], categories);
  assert.equal(peeks.accessories.from, 180);
  assert.equal(peeks.pins, undefined);
});

test("products that are out of stock do not set the price", () => {
  const peeks = categoryPeeks([product("clips", 50, ["a"], { stock: "out-of-stock" }), product("clips", 180, ["b"])], categories);
  assert.equal(peeks.clips.from, 180);
  assert.deepEqual(peeks.clips.photos, ["b"]);
});

test("photos take turns between products and leave the covers for last", () => {
  const peeks = categoryPeeks([product("clips", 180, ["a0", "a1", "a2"]), product("clips", 220, ["b0", "b1"])], categories);
  assert.deepEqual(peeks.clips.photos, ["a1", "b1", "a2", "a0"]);
});

test("a colour shared by two products is listed once", () => {
  const colors = (...names) => ({ variants: { colors: names.map((name) => ({ name, hex: "#000000" })) } });
  const peeks = categoryPeeks([product("clips", 180, ["a"], colors("Black", "Brown")), product("clips", 220, ["b"], colors("black ", "Pink"))], categories);
  assert.deepEqual(peeks.clips.colors.map((c) => c.name), ["Black", "Brown", "Pink"]);
});

test("the category's own photo comes first and is never repeated", () => {
  const peek = { from: 1, photos: ["own", "a", "b", "c", "d"], colors: [] };
  assert.deepEqual(categoryPhotos({ image: "own" }, peek), ["own", "a", "b", "c"]);
  assert.deepEqual(categoryPhotos({ image: "" }), []);
});

test("a category loop in the data does not hang the page", () => {
  const loop = [{ id: "a", slug: "a", parentId: "b" }, { id: "b", slug: "b", parentId: "a" }];
  assert.equal(categoryPeeks([product("a", 10, ["x"])], loop).b.from, 10);
});
