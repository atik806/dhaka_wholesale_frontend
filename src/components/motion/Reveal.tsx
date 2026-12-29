"use client";

import { Fragment, useLayoutEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";
import { prefersReducedMotion } from "@/src/lib/motion";

export type RevealVariant = "rise" | "left" | "right" | "drop" | "zoom" | "curtain" | "words" | "motto" | "deal";

/** The deal is worth watching, so it waits until this much of it is on screen. */
const DEAL_SEEN = 0.4;

let observer: IntersectionObserver | null = null;

/** One observer for the whole page: each element plays once and is then forgotten. */
function watch(el: Element) {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (!entry.isIntersecting || entry.intersectionRatio < (el.dataset.variant === "deal" ? DEAL_SEEN : 0)) continue;
        el.dataset.reveal = "in";
        observer?.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: [0.05, DEAL_SEEN] },
  );
  observer.observe(el);
}

/** Elements mounted together are measured together: measuring between changes would lay out the page again for each one. */
const mounted = new Map<HTMLElement, RevealVariant>();

function hideBelowFold() {
  const below = [...mounted].filter(([el, variant]) => {
    const box = el.getBoundingClientRect();
    return box.top + (variant === "deal" ? box.height * DEAL_SEEN : 0) >= window.innerHeight;
  });
  mounted.clear();
  for (const [el] of below) {
    el.dataset.reveal = "wait";
    watch(el);
  }
}

interface RevealProps {
  children: ReactNode;
  variant?: RevealVariant;
  /** Milliseconds; use it to stagger siblings. */
  delay?: number;
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
}

/**
 * Plays an entrance when the element is scrolled into view. The markup is
 * visible as sent by the server; only elements that start below the fold are
 * hidden, and only once this script runs.
 */
export function Reveal({ children, variant = "rise", delay = 0, as: Tag = "div", className, style }: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    // A microtask still runs before the browser paints.
    if (mounted.size === 0) queueMicrotask(hideBelowFold);
    mounted.set(el, variant);
    return () => {
      mounted.delete(el);
      observer?.unobserve(el);
      delete el.dataset.reveal;
    };
  }, [variant]);

  return (
    <Tag ref={ref} data-variant={variant} className={className} style={{ ...style, "--d": `${delay}ms` } as CSSProperties}>
      {children}
    </Tag>
  );
}

/** Splits text so each word can rise out of its own line. Screen readers get plain words. */
export function Words({ children, now = false }: { children: string; /** Play at load instead of on scroll. */ now?: boolean }) {
  return (
    <span className={now ? "words words-now" : "words"}>
      {children.split(" ").map((word, i) => (
        <Fragment key={i}>
          <span style={{ "--i": i } as CSSProperties}>
            <span>{word}</span>
          </span>{" "}
        </Fragment>
      ))}
    </span>
  );
}
