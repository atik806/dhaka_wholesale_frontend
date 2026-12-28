"use client";
import {
  useCallback,
  useId,
  useRef,
  Children,
  isValidElement,
  cloneElement,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { ArrowLeft, Check, Search, X } from "lucide-react";
import useSWR from "swr";
import { buttonClasses } from "@/src/components/ui/Button";
import { Drawing, type DrawingName } from "@/src/components/ui/Drawing";
import { Pagination } from "@/src/components/ui/Pagination";
import { Button } from "@/src/components/ui/Button";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { useDialogFocus } from "@/src/hooks/useDialogFocus";
import { EASE_SOFT } from "@/src/lib/motion";
import { opsGet, type PageMeta } from "@/src/lib/operations-api";
import { cn } from "@/src/lib/utils";
export const inputClass =
  "min-h-11 w-full min-w-0 rounded-md border border-line-strong bg-surface px-3.5 py-2.5 text-sm text-fg outline-none transition-colors placeholder:text-subtle focus:border-accent focus:ring-2 focus:ring-accent/25 disabled:opacity-60 aria-invalid:border-danger aria-invalid:focus:ring-danger/25";
/** A native <dialog> that opens like SidePanel. */
export const sideDialog =
  "fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-xl overflow-hidden bg-surface p-0 text-fg shadow-xl transition-transform duration-500 ease-soft backdrop:bg-brand-deep/60 backdrop:transition-opacity backdrop:duration-300 open:starting:translate-x-full open:starting:backdrop:opacity-0 sm:rounded-l-3xl";
export const buttonClass = buttonClasses({ className: "sheen" });
export const secondaryClass = buttonClasses({ variant: "outline", size: "sm", className: "shrink-0" });
export const labelFor = (value: string) => {
  const words = value.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};
/** "29 Dec, 14:05" in Dhaka time. */
export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" });

/** "29 Dec 2026", for dates without a time. */
export const day = (iso: string) =>
  new Date(iso.length === 10 ? iso + "T00:00:00+06:00" : iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });

export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0 space-y-5 rounded-2xl bg-surface p-4 shadow-[0_0_0_1px_var(--line)] sm:p-6", className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-fg">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Rows inside a panel: hairlines between them, no box around each one. */
export function Rows({ children }: { children: ReactNode }) {
  return <ul className="-mx-4 divide-y divide-line border-y border-line first:-mt-4 first:overflow-hidden first:rounded-t-2xl first:border-t-0 last:-mb-4 last:overflow-hidden last:rounded-b-2xl last:border-b-0 sm:-mx-6 sm:first:-mt-6 sm:last:-mb-6">{children}</ul>;
}
export function Row({ children, index = 0, className }: { children: ReactNode; index?: number; className?: string }) {
  return (
    <li className={cn("enter px-4 py-4 [animation-duration:.45s] sm:px-6", className)} style={{ "--d": `${Math.min(index, 10) * 30}ms` } as React.CSSProperties}>
      {children}
    </li>
  );
}

export function Field({
  label,
  hint,
  error,
  className,
  children,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  const note = error || hint;
  return (
    <div className={cn("block min-w-0 space-y-1.5 text-sm", className)}>
      <label htmlFor={id} className="block text-[13px] font-semibold text-fg">
        {label}
      </label>
      {Children.map(children, (child) =>
        isValidElement(child) &&
        typeof child.type === "string" &&
        ["input", "select", "textarea"].includes(child.type)
          ? cloneElement(child as ReactElement<InputHTMLAttributes<HTMLInputElement>>, { id, "aria-invalid": error ? true : undefined, "aria-describedby": note ? id + "-note" : undefined })
          : child,
      )}
      {note && <p id={id + "-note"} role={error ? "alert" : undefined} className={cn("text-[13px]", error ? "font-medium text-danger" : "text-muted")}>{note}</p>}
    </div>
  );
}

export function ErrorMessage({ message }: { message: string }) {
  return message ? (
    <p role="alert" className="enter rounded-lg bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
      {message}
    </p>
  ) : null;
}

export function PageTitle({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  /** Buttons for the whole page. */
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-3xl font-semibold leading-tight text-fg">{title}</h1>
        {description && <p className="mt-1 max-w-[68ch] text-[15px] text-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2.5">{children}</div>}
    </div>
  );
}

/** One choice out of a few; the marker slides to the one picked. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className={cn("scrollbar-none flex max-w-full gap-1 overflow-x-auto rounded-full bg-surface-3 p-1", className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn("relative h-9 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors duration-300", value === option.value ? "text-picked-fg" : "text-muted hover:text-fg")}
        >
          {value === option.value && <motion.span layoutId={id} aria-hidden="true" transition={{ type: "spring", stiffness: 480, damping: 38 }} className="absolute inset-0 rounded-full bg-picked" />}
          <span className="relative">{option.label}</span>
        </button>
      ))}
    </div>
  );
}

/** Sections of one page; the line slides to the open one. */
export function Tabs<T extends string>({ label, tabs, value, onChange }: { label: string; tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (value: T) => void }) {
  const id = useId();
  return (
    <div role="tablist" aria-label={label} className="scrollbar-none mb-6 flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((tab) => (
        <button key={tab.id} type="button" role="tab" aria-selected={value === tab.id} onClick={() => onChange(tab.id)} className={cn("relative flex h-12 shrink-0 items-center gap-2 px-4 text-[15px] font-semibold transition-colors duration-200", value === tab.id ? "text-fg" : "text-muted hover:text-fg")}>
          {tab.label}
          {tab.count !== undefined && <span className="tabular rounded-full bg-surface-3 px-2 py-0.5 text-xs">{tab.count}</span>}
          {value === tab.id && <motion.span layoutId={id} aria-hidden="true" transition={{ type: "spring", stiffness: 480, damping: 38 }} className="absolute inset-x-2 -bottom-px h-[3px] rounded-t-full bg-accent" />}
        </button>
      ))}
    </div>
  );
}

/** Work on one record without losing the list: slides in from the right. */
export function SidePanel({ open, title, description, onClose, children }: { open: boolean; title?: ReactNode; description?: ReactNode; onClose: () => void; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDialogFocus(open, onClose, ref);
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex justify-end">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-brand-deep/60" />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%", transition: { duration: 0.22, ease: "easeIn" } }}
            transition={{ duration: 0.5, ease: EASE_SOFT }}
            className="relative flex h-full w-full max-w-xl flex-col bg-surface shadow-xl outline-none sm:rounded-l-3xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-5 py-5 sm:px-7">
              <div className="min-w-0">
                <h2 id={titleId} className="text-2xl font-semibold leading-tight text-fg">{title}</h2>
                {description && <div className="mt-1 text-sm text-muted">{description}</div>}
              </div>
              <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition duration-300 ease-soft hover:rotate-90 hover:text-fg">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-6 sm:px-7">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/** First letters on a coloured round, for people without a photo. */
export function Avatar({ name, src, muted, className }: { name: string; src?: string | null; muted?: boolean; className?: string }) {
  const letters = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "?";
  return (
    <span aria-hidden="true" className={cn("relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-bold", muted ? "bg-surface-3 text-muted" : "bg-brand text-brand-fg", className)}>
      {letters}
      {/* eslint-disable-next-line @next/next/no-img-element -- photo links from any host */}
      {src && <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" onError={(e) => { e.currentTarget.hidden = true; }} />}
    </span>
  );
}

/** Rounded search field with a clear button. */
export function SearchBox({ value, onChange, label, className }: { value: string; onChange: (value: string) => void; label: string; className?: string }) {
  return (
    <div className={cn("relative min-w-0", className)}>
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        aria-label={label}
        className="h-11 w-full rounded-full border border-line-strong bg-surface pl-11 pr-11 text-sm text-fg outline-none transition-colors placeholder:text-subtle focus:border-accent focus:ring-2 focus:ring-accent/25"
      />
      {value.trim() !== "" && (
        <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="pop absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-full text-muted hover:text-fg">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

/** Rounded drop-down that sits beside a search box. */
export const pillSelect =
  "h-11 min-w-0 max-w-full rounded-full border border-line-strong bg-surface px-4 text-sm font-medium text-fg outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/25";

/** Back link above a page title. */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="group mb-4 inline-flex items-center gap-2 text-sm font-semibold text-link">
      <ArrowLeft className="h-4 w-4 transition-transform duration-300 ease-soft group-hover:-translate-x-1" />
      {children}
    </Link>
  );
}

/** A checkbox as a whole tappable tile; the tick pops in. */
export function CheckTile({ label, description, className, ...input }: { label: string; description?: string } & Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return (
    <label className={cn("group relative flex cursor-pointer items-center gap-3 rounded-xl bg-surface-2 px-4 py-3 text-sm font-semibold text-fg transition-colors duration-300 has-checked:bg-success-soft has-focus-visible:outline-2 has-focus-visible:outline-accent", className)}>
      <input type="checkbox" {...input} className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-pointer opacity-0" />
      <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-line-strong bg-surface text-white transition-colors duration-300 peer-checked:border-success peer-checked:bg-success dark:text-brand-deep">
        <Check strokeWidth={3.5} className="h-3.5 w-3.5 scale-0 transition-transform duration-300 ease-swing group-has-checked:scale-100" />
      </span>
      <span className="min-w-0">
        {label}
        {description && <span className="block text-[13px] font-normal text-muted">{description}</span>}
      </span>
    </label>
  );
}

export function Pager({
  meta,
  onPage,
}: {
  meta: PageMeta;
  onPage: (page: number) => void;
}) {
  if (!meta.total) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <span className="tabular text-muted">
        {meta.total} {meta.total === 1 ? "record" : "records"}
        {meta.totalPages > 1 && `, page ${meta.page} of ${meta.totalPages}`}
      </span>
      <Pagination page={meta.page} totalPages={meta.totalPages} onChange={onPage} className="mt-0!" />
    </div>
  );
}
export function useOpsList<T>(
  resource: string,
  query: Record<string, string | number | undefined> = {},
) {
  const key = JSON.stringify(query);
  const { data, error, isLoading, mutate } = useSWR(
    resource === "movements" && !query.product_id
      ? null
      : ["ops-list:" + resource, key],
    () => opsGet<T[]>(resource, JSON.parse(key)),
    { revalidateOnFocus: true },
  );
  const refresh = useCallback(() => mutate(), [mutate]);
  return {
    data: data?.data ?? [],
    meta: (data?.meta ?? {
      total: 0,
      page: Number(query.page ?? 1),
      limit: 25,
      totalPages: 0,
    }) as PageMeta,
    loading: isLoading,
    error: (error as Error)?.message ?? "",
    refresh,
  };
}
export function Nothing({ title, description, drawing = "clip", children }: { title: string; description?: string; drawing?: DrawingName; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <div className="pop"><Drawing name={drawing} className="h-24 w-32" /></div>
      <p className="enter mt-4 font-serif text-xl font-semibold text-fg">{title}</p>
      {description && <p className="enter mt-1 max-w-sm text-[15px] text-muted">{description}</p>}
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}
/** A list that failed to load, so it never passes for an empty one. */
export function NotLoaded({ message, onRetry }: { message: string; onRetry?: () => unknown }) {
  const [busy, setBusy] = useState(false);
  const retry = async () => {
    setBusy(true);
    await onRetry?.();
    setBusy(false);
  };
  return (
    <div role="alert">
      <Nothing title="This could not be loaded" description={message}>
        {onRetry && <Button variant="outline" onClick={() => void retry()} loading={busy}>Try again</Button>}
      </Nothing>
    </div>
  );
}
export function LoadingRows({ rows = 4, className = "h-16" }: { rows?: number; className?: string }) {
  return (
    <div role="status" aria-label="Loading" className="space-y-3">
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className={cn("w-full rounded-xl", className)} />)}
    </div>
  );
}
export function ListState({
  loading,
  error,
  empty,
  emptyTitle = "Nothing here",
  emptyText,
  drawing,
  onRetry,
}: {
  loading: boolean;
  error: string;
  empty: boolean;
  emptyTitle?: string;
  emptyText?: string;
  drawing?: DrawingName;
  onRetry?: () => unknown;
}) {
  if (loading) return <LoadingRows />;
  if (!empty) return <ErrorMessage message={error} />;
  return error ? <NotLoaded message={error} onRetry={onRetry} /> : <Nothing title={emptyTitle} description={emptyText} drawing={drawing} />;
}
