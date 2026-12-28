import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { loadComponentWithMocks, loadTypeScriptModule } from "./load-typescript.mjs";

const require = createRequire(import.meta.url);
const { unstable_getResponseFromNextConfig } = require("next/experimental/testing/server");
const { default: nextConfig } = await loadTypeScriptModule(new URL("../next.config.ts", import.meta.url));
const { SITE_URL, SITE_NAME, SITE_DESCRIPTION } = await loadComponentWithMocks(
  new URL("../src/lib/constants.ts", import.meta.url), {},
  { process: { env: { NEXT_PUBLIC_API_URL: "https://example.com/api" } } },
);

async function responseFor(url) {
  return unstable_getResponseFromNextConfig({
    url,
    nextConfig,
    headers: { host: new URL(url).host },
  });
}

for (const host of ["cholo-kini-omega.vercel.app", "www.dhakawholesale.com"]) {
  test(`${host} redirects the homepage permanently`, async () => {
    const response = await responseFor(`https://${host}/`);
    assert.equal(response.status, 308);
    assert.equal(response.headers.get("location"), `${SITE_URL}/`);
  });

  test(`${host} preserves nested routes and query parameters`, async () => {
    const response = await responseFor(`https://${host}/product/example?utm_source=google&color=red`);
    assert.equal(response.status, 308);
    const redirected = new URL(response.headers.get("location"));
    assert.equal(redirected.origin, SITE_URL);
    assert.equal(redirected.pathname, "/product/example");
    assert.equal(redirected.searchParams.get("utm_source"), "google");
    assert.equal(redirected.searchParams.get("color"), "red");
  });
}

for (const url of [
  `${SITE_URL}/`,
  "https://dw-git-feature-preview.vercel.app/",
  "http://localhost:3000/",
  "https://cholo-kini-omega-vercel-app.example.com/",
]) {
  test(`${url} is not redirected`, async () => {
    const response = await responseFor(url);
    assert.equal(response.headers.get("location"), null);
  });
}

test("home metadata and structured data identify Dhaka Wholesale on the canonical domain", async () => {
  const { metadata, default: Home } = await loadComponentWithMocks(
    new URL("../app/page.tsx", import.meta.url),
    {
      "react/jsx-runtime": require("react/jsx-runtime"),
      "@/src/components/home/ColourStrand": { ColourStrand: "div" },
      "@/src/components/home/HeroSection": { HeroSection: "div" },
      "@/src/components/home/FeaturedCategories": { FeaturedCategories: "div" },
      "@/src/components/home/TrendingProducts": { TrendingProducts: "div" },
      "@/src/components/home/PromoBanner": { PromoBanner: "div" },
      "@/src/components/home/CustomerReviews": { CustomerReviews: "div" },
      "@/src/components/product/ComboDeals": { ComboDeals: "div" },
      "@/src/lib/server/data": { getHomeData: async () => ({}) },
      "@/src/lib/constants": { SITE_URL, SITE_NAME, SITE_DESCRIPTION },
      "@/src/lib/utils": { safeJsonLd: JSON.stringify },
    },
  );
  assert.equal(metadata.alternates.canonical, `${SITE_URL}/`);
  assert.equal(metadata.openGraph.siteName, SITE_NAME);
  const homepage = await Home();
  const script = homepage.props.children.find((element) => element.type === "script");
  const graph = JSON.parse(script.props.dangerouslySetInnerHTML.__html)["@graph"];
  const website = graph.find((entry) => entry["@type"] === "WebSite");
  const webpage = graph.find((entry) => entry["@type"] === "WebPage");
  assert.equal(website.name, SITE_NAME);
  assert.equal(website.url, `${SITE_URL}/`);
  assert.equal(webpage.isPartOf["@id"], website["@id"]);
});

for (const path of ["about", "contact", "faq", "offers", "privacy-policy", "shipping-returns", "size-guide", "terms"]) {
  test(`/${path} declares its own canonical URL`, async () => {
    const { metadata } = await loadTypeScriptModule(new URL(`../app/${path}/layout.tsx`, import.meta.url));
    assert.equal(new URL(metadata.alternates.canonical, SITE_URL).href, `${SITE_URL}/${path}`);
  });
}
