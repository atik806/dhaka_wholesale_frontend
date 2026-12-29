import { cn } from "@/src/lib/utils";

/** A tick that draws itself when it appears. */
export function DrawnCheck({ className, strokeWidth = 3 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("h-4 w-4 shrink-0", className)}>
      <path pathLength={1} className="draw" d="M4.5 12.5l5 5L19.5 7" />
    </svg>
  );
}
