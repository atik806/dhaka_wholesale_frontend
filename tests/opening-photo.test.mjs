import assert from "node:assert/strict";
import { test } from "node:test";
import { loadTypeScriptModule } from "./load-typescript.mjs";

const { withOpeningPhoto } = await loadTypeScriptModule(new URL("../src/lib/opening-photo.ts", import.meta.url));

const box = "https://x.supabase.co/images/1792771279358-b36d7e2a-be83-4184-9eaf-62d8aa0e51bc.webp";
const bands = { slug: "ribbed-hair-bands-assorted-color-box", images: ["cream", box, "mint"] };

test("the hair band page opens on the box while the card keeps its cover", () => {
  assert.deepEqual(withOpeningPhoto(bands).images, [box, "cream", "mint"]);
  assert.equal(bands.images[0], "cream");
});

test("other products, and a box photo that was removed, keep their order", () => {
  const other = { slug: "scrunchie", images: ["a", box] };
  const removed = { ...bands, images: ["cream", "mint"] };
  assert.equal(withOpeningPhoto(other), other);
  assert.equal(withOpeningPhoto(removed), removed);
  assert.equal(withOpeningPhoto(null), null);
});
