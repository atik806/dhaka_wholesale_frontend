"use client";

import { useEffect, useRef } from "react";

/**
 * The line along the top that grows while the page is read. The browser moves it
 * by itself (.scroll-progress in globals.css); the listener below is only for
 * browsers that can't tie an animation to scrolling yet.
 */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = ref.current;
    if (!bar || CSS.supports("animation-timeline: scroll()")) return;
    const page = document.documentElement;
    let frame = 0;
    // Measuring the page on every scroll would be slow, so its length is kept.
    let length = 0;
    const draw = () => {
      frame = 0;
      bar.style.transform = `scaleX(${length > 0 ? Math.min(1, window.scrollY / length) : 0})`;
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(draw);
    };
    const size = new ResizeObserver(() => {
      length = page.scrollHeight - window.innerHeight;
      onScroll();
    });
    size.observe(document.body);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return <div ref={ref} aria-hidden="true" className="scroll-progress" />;
}
