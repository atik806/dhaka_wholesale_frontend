"use client";

import { useSyncExternalStore } from "react";

/** Below Tailwind's md. Phones get the lighter version of a few animations. */
const PHONE = "(width < 48rem)";
let query: MediaQueryList | undefined;
const phone = () => (query ??= window.matchMedia(PHONE));

function subscribe(notify: () => void) {
  phone().addEventListener("change", notify);
  return () => phone().removeEventListener("change", notify);
}

/** False on the server and while hydrating, so never use it to choose what is on the page. */
export function useIsPhone(): boolean {
  return useSyncExternalStore(subscribe, () => phone().matches, () => false);
}
