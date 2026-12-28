"use client";

import { useEffect, useState } from "react";
import { cn } from "@/src/lib/utils";

const DIGITS = "0123456789".split("");

/**
 * Text whose digits roll to their new value, for totals and countdowns.
 * Digits are keyed from the right so ৳980 → ৳1,060 rolls instead of remounting.
 */
export function RollingNumber({ value, className }: { value: string; className?: string }) {
  const chars = [...value];
  return (
    <span className={cn("roll", className)}>
      <span className="sr-only">{value}</span>
      {chars.map((char, i) => {
        const key = chars.length - i;
        if (!/\d/.test(char)) return <span key={`c${key}`} aria-hidden="true">{char}</span>;
        return (
          <span key={`d${key}`} className="roll-digit" aria-hidden="true">
            <span style={{ transform: `translateY(-${Number(char) * 10}%)` }}>
              {DIGITS.map((digit) => (
                <span key={digit}>{digit}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** RollingNumber that rolls up from zero when it first appears. */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const [started, setStarted] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setStarted(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return <RollingNumber value={started ? value : value.replace(/\d/g, "0")} className={className} />;
}
