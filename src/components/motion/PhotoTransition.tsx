"use client";

import { useState, ViewTransition, type ReactNode } from "react";
import { useIsPhone } from "@/src/hooks/useIsPhone";

/**
 * A photo that travels to its place on the next page. Not on phones: there the
 * browser stops the whole screen to photograph it before anything can move.
 *
 * React does that for any <ViewTransition> on a new page, even one set to
 * "none", so on a phone it is left out. That is decided once: changing it later,
 * such as when the phone is turned, would mount the photo again.
 */
export function PhotoTransition({ name, children }: { name: string; children: ReactNode }) {
  const isPhone = useIsPhone();
  const [plain] = useState(isPhone);
  if (plain) return children;
  return (
    <ViewTransition name={name} share={isPhone ? "none" : "photo"} default="none">
      {children}
    </ViewTransition>
  );
}
