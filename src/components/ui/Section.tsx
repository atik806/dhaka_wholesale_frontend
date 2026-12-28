import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/src/lib/utils";
import { Reveal, Words } from "@/src/components/motion/Reveal";
import type { ReactNode } from "react";

interface SectionHeaderProps {
  title: string;
  description?: ReactNode;
  href?: string;
  linkLabel?: string;
  className?: string;
}

export function SectionHeader({ title, description, href, linkLabel = "View all", className }: SectionHeaderProps) {
  return (
    <div className={cn("mb-7 flex items-end justify-between gap-6 sm:mb-9", className)}>
      <div className="min-w-0">
        <Reveal variant="words">
          <h2 className="text-[1.9rem] font-semibold leading-tight text-fg sm:text-4xl">
            <Words>{title}</Words>
          </h2>
        </Reveal>
        {description && (
          <Reveal delay={140}>
            <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-muted">{description}</p>
          </Reveal>
        )}
      </div>
      {href && (
        <Link href={href} className="group hidden shrink-0 items-center gap-1.5 pb-1 text-sm font-semibold text-link transition-colors hover:text-link-hover sm:inline-flex">
          <span className="link-draw pb-0.5">{linkLabel}</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-soft group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

export function Section({ children, className, muted = false }: { children: ReactNode; className?: string; muted?: boolean }) {
  return (
    <section className={cn("py-12 sm:py-20", muted && "bg-surface-2", className)}>
      <div className="container">{children}</div>
    </section>
  );
}
