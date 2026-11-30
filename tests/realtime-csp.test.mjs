import assert from "node:assert/strict";
import { test } from "node:test";
import { loadComponentWithMocks } from "./load-typescript.mjs";

test("CSP permits Supabase HTTPS and realtime WebSocket connections", async () => {
  const { default: config } = await loadComponentWithMocks(
    new URL("../next.config.ts", import.meta.url), {},
    { URL, process: { env: { NODE_ENV: "production", NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co", NEXT_PUBLIC_API_URL: "https://api.example.com/api" } } },
  );
  const headers = await config.headers();
  const csp = headers[0].headers.find((header) => header.key === "Content-Security-Policy").value;
  const connections = csp.match(/connect-src ([^;]+);/)[1].split(/\s+/);
  assert.ok(connections.includes("https://example.supabase.co"));
  assert.ok(connections.includes("wss://example.supabase.co"));
  assert.ok(!csp.includes("'unsafe-eval'"));
});
