"use client";

import { useSyncExternalStore } from "react";

let down = false;
let lastY = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

/** Reading the position can make the browser measure the page, so not on every frame. */
function onScroll() {
  timer ??= setTimeout(check, 100);
}

function check() {
  timer = undefined;
  const y = Math.max(0, window.scrollY);
  const delta = y - lastY;
  // Small jitters keep the current state; near the top everything is shown.
  const next = y < 80 ? false : delta > 6 ? true : delta < -6 ? false : down;
  if (Math.abs(delta) > 6 || y < 80) lastY = y;
  if (next === down) return;
  down = next;
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  if (listeners.size === 0) {
    lastY = window.scrollY;
    down = false;
    window.addEventListener("scroll", onScroll, { passive: true });
  }
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
    if (listeners.size > 0) return;
    window.removeEventListener("scroll", onScroll);
    clearTimeout(timer);
    timer = undefined;
  };
}

/** True while the shopper is moving down the page. One scroll listener serves every caller. */
export function useScrollingDown(): boolean {
  return useSyncExternalStore(subscribe, () => down, () => false);
}
