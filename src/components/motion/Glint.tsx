import { GLINT_PATH } from "@/src/lib/motion";

/** One twinkling highlight, placed by its parent. */
export function Glint({ className, delay = 0, size = 16 }: { className?: string; delay?: number; size?: number }) {
  return (
    <span aria-hidden="true" className={`pointer-events-none absolute ${className ?? ""}`}>
      <svg viewBox="0 0 24 24" width={size} height={size} className="twinkle" style={{ "--d": `${delay}ms` } as React.CSSProperties}>
        <path d={GLINT_PATH} fill="#fff" />
      </svg>
    </span>
  );
}
