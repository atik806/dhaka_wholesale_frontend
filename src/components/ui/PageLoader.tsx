"use client";

import { usePathname } from "next/navigation";
import { memo, useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/src/lib/motion";

/**
 * Thin progress line. It starts on the click, not on arrival, so a slow
 * connection still answers at once, and it finishes when the new page is in.
 */
export const PageLoader = memo(function PageLoader() {
  const pathname = usePathname();
  const barRef = useRef<HTMLDivElement>(null);
  const running = useRef<Animation | null>(null);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a");
      if (!link || link.target === "_blank" || link.hasAttribute("download") || link.origin !== location.origin || link.pathname === location.pathname) return;
      const bar = barRef.current;
      if (!bar?.animate || prefersReducedMotion()) return;
      running.current?.cancel();
      running.current = bar.animate(
        [
          { transform: "scaleX(0)", opacity: 1 },
          { transform: "scaleX(.6)", opacity: 1, offset: 0.12 },
          { transform: "scaleX(.94)", opacity: 1 },
        ],
        { duration: 9000, easing: "ease-out", fill: "forwards" },
      );
    };
    // Capture runs before next/link calls preventDefault.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    const animation = running.current;
    const bar = barRef.current;
    if (!animation || !bar) return;
    running.current = null;
    const from = getComputedStyle(bar).transform;
    animation.cancel();
    bar.animate(
      [
        { transform: from, opacity: 1 },
        { transform: "scaleX(1)", opacity: 1, offset: 0.6 },
        { transform: "scaleX(1)", opacity: 0 },
      ],
      { duration: 420, easing: "ease-out" },
    );
  }, [pathname]);

  return <div ref={barRef} aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-[3px] origin-left bg-accent opacity-0" />;
});
