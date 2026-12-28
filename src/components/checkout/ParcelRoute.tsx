import { Home, Package, Store, Truck } from "lucide-react";
import { cn } from "@/src/lib/utils";

/**
 * The parcel's way from the shop to the customer's door. At checkout it moves
 * on with every finished field; after ordering, a truck drives the whole way.
 */
export function ParcelRoute({ progress, driving = false, label, className }: { /** 0 to 1 */ progress: number; driving?: boolean; label: string; className?: string }) {
  const Icon = driving ? Truck : Package;
  const done = progress >= 1;
  const end = "relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-500";
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} className={cn("flex items-center", className)}>
      <span className={cn(end, "border-accent bg-accent text-accent-fg")}><Store className="h-[18px] w-[18px]" aria-hidden="true" /></span>
      <span className="relative h-1 flex-1">
        <span className="absolute inset-0 bg-[repeating-linear-gradient(90deg,currentColor_0_6px,transparent_6px_13px)] opacity-30" />
        <span className={cn("absolute inset-0 origin-left bg-accent", driving ? "grow-x [animation-duration:2.4s]" : "transition-transform duration-700 ease-soft")} style={{ transform: `scaleX(${progress})`, "--d": "500ms" } as React.CSSProperties} />
        <span className={cn("absolute top-1/2 z-20 -ml-4 -mt-4 flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-brand-fg shadow-md", driving ? "drive" : "transition-[left] duration-700 ease-soft")} style={{ left: `calc(1.4rem + ${progress} * (100% - 2.8rem))` }}>
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
      </span>
      <span className={cn(end, done ? "border-accent bg-accent text-accent-fg" : "border-current bg-transparent opacity-60", driving && "[transition-delay:2.6s]")}><Home className="h-[18px] w-[18px]" aria-hidden="true" /></span>
    </div>
  );
}
