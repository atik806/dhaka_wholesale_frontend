"use client";

import { useEffect, useRef, memo } from "react";
import { ArrowUp } from "lucide-react";
import { usePathname } from "next/navigation";
import { cn } from "@/src/lib/utils";

/** Back-to-top button whose ring fills as the page is read. Wide screens only. */
export const ScrollToTop = memo(function ScrollToTop() {
  const ref = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    let frame = 0;
    // Phones never show this button, so they skip the work (md in the classes below).
    const wide = window.matchMedia("(width >= 48rem)");
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      el.style.setProperty("--read", String(max > 0 ? Math.min(1, window.scrollY / max) : 0));
      const show = window.scrollY > 600;
      el.dataset.show = String(show);
      el.tabIndex = show ? 0 : -1;
    };
    const onScroll = () => {
      if (wide.matches) frame ||= requestAnimationFrame(update);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  return (
    <button
      ref={ref}
      type="button"
      data-show="false"
      tabIndex={-1}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Back to top"
      className={cn(
        "group fixed bottom-6 left-6 z-30 hidden h-12 w-12 items-center justify-center rounded-full bg-surface text-fg shadow-lg transition duration-300 ease-soft md:flex",
        "data-[show=false]:pointer-events-none data-[show=false]:invisible data-[show=false]:translate-y-4 data-[show=false]:opacity-0",
      )}
    >
      <svg viewBox="0 0 48 48" aria-hidden="true" className="absolute inset-0 -rotate-90">
        <circle cx="24" cy="24" r="22.5" fill="none" stroke="var(--line)" strokeWidth="2" />
        <circle cx="24" cy="24" r="22.5" fill="none" stroke="var(--accent)" strokeWidth="2.5" pathLength={1} strokeDasharray="1" style={{ strokeDashoffset: "calc(1 - var(--read, 0))" }} />
      </svg>
      <ArrowUp className="h-5 w-5 transition-transform duration-300 ease-soft group-hover:-translate-y-0.5" />
    </button>
  );
});
