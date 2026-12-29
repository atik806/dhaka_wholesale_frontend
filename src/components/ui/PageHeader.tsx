import { Words } from "@/src/components/motion/Reveal";
import { Breadcrumbs } from "@/src/components/ui/Breadcrumbs";

/** Title block for information pages. */
export function PageHeader({ title, crumb = title, children }: { title: string; crumb?: string; children?: React.ReactNode }) {
  return (
    <header className="container pt-5 sm:pt-8">
      <Breadcrumbs items={[{ label: crumb }]} />
      <h1 className="max-w-[18ch] text-4xl font-semibold leading-[1.08] text-fg sm:text-6xl"><Words now>{title}</Words></h1>
      {children && <div className="enter mt-4 max-w-[58ch] text-base leading-relaxed text-muted sm:text-lg" style={{ "--d": "200ms" } as React.CSSProperties}>{children}</div>}
    </header>
  );
}

/** Heading on the left, text on the right, a line above. */
export function InfoRow({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-label={title} className="grid scroll-mt-32 gap-x-10 gap-y-3 border-t border-line py-7 sm:py-9 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
      <h2 className="text-xl font-semibold leading-snug text-fg sm:text-2xl">{title}</h2>
      <div className="max-w-[66ch] text-[15px] leading-[1.75] text-muted sm:text-base">{children}</div>
    </section>
  );
}
