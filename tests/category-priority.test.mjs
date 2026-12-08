import test from "node:test";
import assert from "node:assert/strict";
import { loadTypeScriptModule } from "./load-typescript.mjs";

const { isOthersCategory } = await loadTypeScriptModule(new URL("../src/lib/category-priority.ts", import.meta.url));

const cat = (id, slug, parentId = null) => ({ id, slug, parentId, name: slug, image: "", productCount: 0, description: "" });
const all = [
  cat("o", "others"),
  cat("t", "tws", "o"),
  cat("f", "fashion-accessories"),
  cat("h", "hair-claw-clips", "f"),
];

test("the Others department and its children are low priority", () => {
  assert.equal(isOthersCategory(all[0], all), true);
  assert.equal(isOthersCategory(all[1], all), true);
});

test("focus categories are not", () => {
  assert.equal(isOthersCategory(all[2], all), false);
  assert.equal(isOthersCategory(all[3], all), false);
});

const { storeCategories, storeCategoryTree } = await loadTypeScriptModule(new URL("../src/lib/category-priority.ts", import.meta.url));
const stocked = (id, slug, parentId, productCount) => ({ ...cat(id, slug, parentId), productCount });

test("shoppers see stocked categories only, never Others", () => {
  const list = [
    stocked("o", "others", null, 0),
    stocked("t", "tws", "o", 7),
    stocked("f", "fashion-accessories", null, 0),
    stocked("h", "hair-claw-clips", "f", 2),
    stocked("b", "bracelet", "f", 0),
    { ...cat("x", "no-count", "f"), productCount: undefined },
  ];
  assert.deepEqual(storeCategories(list).map((c) => c.slug), ["fashion-accessories", "hair-claw-clips", "no-count"]);
  const tree = [
    { ...list[0], children: [list[1]] },
    { ...list[2], children: [list[3], list[4]] },
    stocked("e", "empty-dept", null, 0),
  ];
  assert.deepEqual(
    storeCategoryTree(tree).map((c) => [c.slug, c.children?.map((k) => k.slug)]),
    [["fashion-accessories", ["hair-claw-clips"]]],
  );
});
