import { cn } from "@/src/lib/utils";

export type DrawingName = "clip" | "bag" | "heart" | "search" | "tea";

const line = { fill: "none", stroke: "var(--fg)", strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** One half of a hair claw clip; the other half is its mirror image. */
function Jaw() {
  return (
    <>
      <path d="M92 28L102 12" {...line} strokeWidth="9" />
      <path d="M78 34C52 36 38 56 39 88" {...line} strokeWidth="10" />
      <path d="M57 45L67 54M47 59L59 65M41 74L54 77M40 88L53 89" {...line} strokeWidth="6" />
      <circle cx="61" cy="39.5" r="3" fill="var(--accent)" />
      <circle cx="47" cy="52" r="3" fill="var(--accent)" />
      <circle cx="40" cy="70" r="3" fill="var(--accent)" />
    </>
  );
}

const drawings: Record<DrawingName, React.ReactNode> = {
  clip: (
    <>
      <g className="jaw"><Jaw /></g>
      <g transform="matrix(-1 0 0 1 160 0)"><g className="jaw"><Jaw /></g></g>
      <circle cx="80" cy="33" r="8" fill="var(--accent)" />
    </>
  ),
  bag: (
    <g className="bob">
      <path d="M58 46V36a22 22 0 0 1 44 0v10" {...line} strokeWidth="6" />
      <path d="M42 44h76l7 52a8 8 0 0 1-8 9H43a8 8 0 0 1-8-9Z" fill="var(--accent)" />
      <path d="M58 46v9a22 22 0 0 0 44 0v-9" {...line} stroke="var(--accent-fg)" strokeWidth="6" />
    </g>
  ),
  heart: (
    <g className="heart-idle">
      <path d="M80 102C44 78 32 62 32 45a23 23 0 0 1 48-9 23 23 0 0 1 48 9c0 17-12 33-48 57Z" fill="var(--accent)" />
      <path pathLength={1} className="draw" d="M48 46a11 11 0 0 1 11-12" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
    </g>
  ),
  tea: (
    <>
      {[62, 80, 98].map((x, i) => (
        <path key={x} className="steam" style={{ "--d": `${i * 650}ms` } as React.CSSProperties} d={`M${x} 42c-7-8 7-13 0-22s4-10 1-15`} {...line} stroke="var(--accent)" strokeWidth="4.5" />
      ))}
      <path d="M114 62h9a14 14 0 0 1 0 28h-13" {...line} strokeWidth="6" />
      <path d="M44 54h72l-7 42a10 10 0 0 1-10 8H61a10 10 0 0 1-10-8Z" fill="var(--accent)" />
      <path d="M44 54h72" {...line} strokeWidth="7" />
      <path d="M36 110h88" {...line} strokeWidth="6" />
    </>
  ),
  search: (
    <>
      <path d="M36 36h34M36 52h22M36 68h30M36 84h20" {...line} stroke="var(--line-strong)" strokeWidth="7" />
      <g className="search-idle">
        <circle cx="86" cy="54" r="25" fill="var(--accent-soft)" stroke="var(--fg)" strokeWidth="8" />
        <path d="M105 73L124 93" {...line} stroke="var(--accent)" strokeWidth="12" />
      </g>
    </>
  ),
};

/** Small moving drawings for pages with nothing to list. */
export function Drawing({ name, className }: { name: DrawingName; className?: string }) {
  return (
    <svg viewBox="0 0 160 120" aria-hidden="true" className={cn("h-32 w-44 overflow-visible", className)}>
      <ellipse cx="80" cy="115" rx="36" ry="4" fill="var(--fg)" opacity="0.1" />
      {drawings[name]}
    </svg>
  );
}
