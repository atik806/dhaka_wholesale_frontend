import assert from "node:assert/strict";
import { test } from "node:test";
import { loadComponentWithMocks } from "./load-typescript.mjs";

// A fake clock and document so the poll can be stepped by hand.
async function setup() {
  const timers = [];
  const listeners = new Set();
  const document = {
    hidden: false,
    addEventListener: (_type, fn) => listeners.add(fn),
    removeEventListener: (_type, fn) => listeners.delete(fn),
  };
  const { startVisiblePoll } = await loadComponentWithMocks(
    new URL("../src/lib/visible-poll.ts", import.meta.url),
    {},
    {
      document,
      setInterval: (fn) => timers.push(fn) - 1,
      clearInterval: (id) => { timers[id] = null; },
    },
  );
  const tickTimers = () => timers.forEach((fn) => fn && fn());
  const setHidden = (hidden) => {
    document.hidden = hidden;
    listeners.forEach((fn) => fn());
  };
  return { startVisiblePoll, tickTimers, setHidden, listeners };
}

test("polls while the tab is visible", async () => {
  const { startVisiblePoll, tickTimers } = await setup();
  let calls = 0;
  startVisiblePoll(() => calls++, 30_000);
  tickTimers();
  tickTimers();
  assert.equal(calls, 2);
});

test("skips ticks while hidden and catches up once when shown", async () => {
  const { startVisiblePoll, tickTimers, setHidden } = await setup();
  let calls = 0;
  startVisiblePoll(() => calls++, 30_000);
  setHidden(true);
  tickTimers();
  tickTimers();
  assert.equal(calls, 0);
  setHidden(false);
  assert.equal(calls, 1);
  setHidden(true);
  setHidden(false);
  assert.equal(calls, 1, "no catch-up when nothing was skipped");
});

test("cleanup stops the timer and the visibility listener", async () => {
  const { startVisiblePoll, tickTimers, listeners } = await setup();
  let calls = 0;
  const stop = startVisiblePoll(() => calls++, 30_000);
  stop();
  tickTimers();
  assert.equal(calls, 0);
  assert.equal(listeners.size, 0);
});
