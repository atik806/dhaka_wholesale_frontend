import assert from "node:assert/strict";
import { test } from "node:test";
import { loadComponentWithMocks } from "./load-typescript.mjs";

const isHome = async (pathname) => {
  const { useIsHome: check } = await loadComponentWithMocks(new URL("../src/hooks/useIsHome.ts", import.meta.url), {
    "next/navigation": { usePathname: () => pathname },
  });
  return check();
};

test("the homepage is recognised under both of its server paths", async () => {
  assert.equal(await isHome("/"), true);
  assert.equal(await isHome("/index"), true);
  assert.equal(await isHome("/shop"), false);
});
