"use client";

import { Fragment, useLayoutEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";
import { prefersReducedMotion } from "@/src/lib/motion";

export type RevealVariant = "rise" | "left" | "right" | "drop" | "zoom" | "curtain" | "words" | "motto";

let observer: IntersectionObserver | null = null;

/** One observer for the whole page: each element plays once and is then forgotten. */
function watch(el: Element) {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.reveal = "in";
        observer?.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
  );
  observer.observe(el);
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
    if (!el || prefersReducedMotion() || el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.reveal = "wait";
    watch(el);
    return () => {
      observer?.unobserve(el);
      delete el.dataset.reveal;
    };
  }, []);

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
