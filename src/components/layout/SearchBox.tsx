"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "@/src/components/ui/Image";
import { useCategoryTree } from "@/src/hooks/useApi";
import { useDialogFocus } from "@/src/hooks/useDialogFocus";
import { fetchProducts } from "@/src/lib/api";
import { navCategories } from "@/src/lib/category-tree";
import { EASE_SOFT, prefersReducedMotion } from "@/src/lib/motion";
import { cn, formatPrice, safeImage, IMAGE_BLUR_PLACEHOLDER } from "@/src/lib/utils";
import type { Product } from "@/src/types/product";

const LIMIT = 6;

interface SearchState {
  query: string;
  products: Product[];
  total: number;
  failed: boolean;
}

/** Results for a query, fetched shortly after typing pauses. */
function useProductSearch(input: string) {
  const query = input.trim();
  const [state, setState] = useState<SearchState>({ query: "", products: [], total: 0, failed: false });
  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { products, total } = await fetchProducts({ search: query, limit: LIMIT }, controller.signal);
        if (!controller.signal.aborted) setState({ query, products, total, failed: false });
      } catch {
        if (!controller.signal.aborted) setState({ query, products: [], total: 0, failed: true });
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);
  return { ...state, query, loading: query !== "" && state.query !== query };
}

/** "Search for earrings", with the last word rolling through the real categories. */
function SearchHint() {
  const { data: tree = [] } = useCategoryTree();
  const words = navCategories(tree).map((category) => category.name.toLowerCase());
  const [turn, setTurn] = useState(0);
  const count = words.length;
  useEffect(() => {
    if (count < 2 || prefersReducedMotion()) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setTurn((value) => value + 1);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [count]);
  return (
    <span aria-hidden="true" className="pointer-events-none flex min-w-0 items-center gap-1 overflow-hidden whitespace-nowrap text-[15px] text-muted">
      Search
      {count > 0 && (
        <span className="words words-now whitespace-nowrap">
          for{" "}
          <span key={turn}>
            <span>{words[turn % count]}</span>
          </span>
        </span>
      )}
    </span>
  );
}

function SearchResults({ search, onPick }: { search: ReturnType<typeof useProductSearch>; onPick: () => void }) {
  const { data: tree = [] } = useCategoryTree();
  const { query, products, total, loading, failed } = search;

  if (!query) {
    return (
      <div className="p-4">
        <p className="text-[13px] font-semibold text-muted">Browse a category</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {navCategories(tree).map((category, i) => (
            <Link
              key={category.id}
              href={`/shop/${category.slug}`}
              onClick={onPick}
              style={{ "--d": `${i * 45}ms` } as React.CSSProperties}
              className="enter group inline-flex h-11 items-center gap-2.5 rounded-full border border-line-strong pl-1 pr-4 text-sm font-medium text-fg transition-colors hover:border-accent hover:bg-accent-soft"
            >
              <span className="relative h-[34px] w-[34px] overflow-hidden rounded-full bg-surface-2"><Image src={category.image || "/placeholder.svg"} alt="" fill sizes="34px" className="object-cover transition-transform duration-500 ease-soft group-hover:scale-[1.15]" /></span>
              {category.name}
            </Link>
          ))}
        </div>
      </div>
    );
  }
  if (loading && products.length === 0) {
    return (
      <div className="space-y-3 p-3" aria-label="Searching">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="shimmer h-14 w-14 rounded-lg" />
            <div className="flex-1 space-y-2">
              <div className="shimmer h-3.5 w-3/4 rounded" />
              <div className="shimmer h-3.5 w-1/4 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (failed || products.length === 0) {
    return (
      <p className="px-4 py-8 text-center text-sm text-muted">
        {failed ? "Search is not answering right now. Please try again." : <>Nothing matches &ldquo;{query}&rdquo;. Try a shorter word.</>}
      </p>
    );
  }
  return (
    <div className={cn("transition-opacity duration-200", loading && "opacity-50")}>
      <ul className="p-1.5">
        {products.map((product, i) => (
          <li key={product.id} className="enter" style={{ "--d": `${i * 35}ms` } as React.CSSProperties}>
            <Link href={`/product/${product.slug}`} onClick={onPick} className="group flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-surface-2 focus-visible:bg-surface-2">
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface-2">
                <Image src={safeImage(product.images)} alt="" fill sizes="56px" placeholder="blur" blurDataURL={IMAGE_BLUR_PLACEHOLDER} className="object-cover transition-transform duration-500 ease-soft group-hover:scale-110" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm leading-snug text-fg">{product.name}</span>
                <span className="tabular mt-0.5 block text-sm font-bold text-price">{formatPrice(product.price)}</span>
              </span>
              <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 -translate-x-1 text-muted opacity-0 transition duration-300 ease-soft group-hover:translate-x-0 group-hover:opacity-100" />
            </Link>
          </li>
        ))}
      </ul>
      {total > products.length && (
        <Link href={`/search?q=${encodeURIComponent(query)}`} onClick={onPick} className="block border-t border-line px-4 py-3 text-sm font-semibold text-link transition-colors hover:bg-surface-2">
          See all {total} results
        </Link>
      )}
    </div>
  );
}

function SearchForm({ value, onChange, onSubmit, inputRef, inputProps, className }: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
  className?: string;
}) {
  return (
    <form
      role="search"
      className={cn("group/search relative flex h-11 w-full items-center rounded-full bg-surface text-fg", className)}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      {!value && <span className="pointer-events-none absolute inset-y-0 left-5 right-14 flex items-center overflow-hidden"><SearchHint /></span>}
      <input
        ref={inputRef}
        type="search"
        aria-label="Search products"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete="off"
        enterKeyHint="search"
        {...inputProps}
        className="h-full min-w-0 flex-1 rounded-full bg-transparent pl-5 pr-2 text-[15px] outline-none focus-visible:outline-hidden! focus-visible:ring-0! [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button type="button" onClick={() => { onChange(""); inputRef.current?.focus(); }} aria-label="Clear search" className="pop flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:text-fg">
          <X className="h-4 w-4" />
        </button>
      )}
      <button type="submit" aria-label="Search" className="m-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-fg transition duration-200 hover:bg-accent-hover active:scale-90">
        <Search className="h-[18px] w-[18px]" strokeWidth={2.4} />
      </button>
    </form>
  );
}

function useSearchNavigation(close: () => void) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const submit = () => {
    const query = value.trim();
    close();
    router.push(query ? `/search?q=${encodeURIComponent(query)}` : "/shop");
  };
  const pick = () => {
    close();
    setValue("");
  };
  return { value, setValue, submit, pick };
}

/** Header search with results as you type. Arrow keys walk through the list. */
export function SearchBox({ className, onOpenChange }: { className?: string; onOpenChange?: (open: boolean) => void }) {
  const [open, setOpenState] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelId = useId();
  const setOpen = (next: boolean) => {
    setOpenState(next);
    onOpenChange?.(next);
  };
  const { value, setValue, submit, pick } = useSearchNavigation(() => {
    setOpen(false);
    inputRef.current?.blur();
  });
  const search = useProductSearch(value);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const stops = Array.from(rootRef.current?.querySelectorAll<HTMLElement>("input, [data-results] a") ?? []);
    const at = stops.indexOf(document.activeElement as HTMLElement);
    const next = stops[at + (event.key === "ArrowDown" ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    next.focus();
  };

  return (
    <div
      ref={rootRef}
      className={cn("relative", className)}
      onKeyDown={onKeyDown}
      onFocus={() => setOpen(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <SearchForm
        value={value}
        onChange={setValue}
        onSubmit={submit}
        inputRef={inputRef}
        inputProps={{ "aria-expanded": open, "aria-controls": panelId, role: "combobox", "aria-autocomplete": "list" }}
        className="shadow-[0_0_0_0_var(--accent)] transition-shadow duration-300 ease-soft focus-within:shadow-[0_0_0_3px_var(--accent)]"
      />
      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            data-results
            // Keeps focus in the field, so a click here is not taken for leaving the search.
            onMouseDown={(event) => event.preventDefault()}
            initial={{ opacity: 0, transform: "translateY(-10px) scaleY(0.96)" }}
            animate={{ opacity: 1, transform: "translateY(0px) scaleY(1)" }}
            exit={{ opacity: 0, transform: "translateY(-6px) scaleY(1)", transition: { duration: 0.12 } }}
            transition={{ duration: 0.35, ease: EASE_SOFT }}
            className="absolute inset-x-0 top-full z-50 mt-2.5 max-h-[70vh] origin-top overflow-y-auto rounded-2xl border border-line bg-surface shadow-xl"
          >
            <SearchResults search={search} onPick={pick} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Phones: a pill in the header that opens a full-screen search. */
export function MobileSearch({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { value, setValue, submit, pick } = useSearchNavigation(() => setOpen(false));
  const search = useProductSearch(value);
  useDialogFocus(open, () => setOpen(false), dialogRef);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Search products" className={cn("flex h-11 min-w-0 items-center justify-between gap-2 overflow-hidden rounded-full bg-surface pl-4 pr-3.5 text-fg", className)}>
        <SearchHint />
        <Search className="h-[18px] w-[18px] shrink-0 text-accent-text" strokeWidth={2.4} aria-hidden="true" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Search"
            tabIndex={-1}
            initial={{ opacity: 0, transform: "translateY(-16px)" }}
            animate={{ opacity: 1, transform: "translateY(0px)" }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.3, ease: EASE_SOFT }}
            className="fixed inset-0 z-[70] flex h-dvh flex-col bg-surface md:hidden"
          >
            <div className="flex shrink-0 items-center gap-1 bg-brand-deep py-2.5 pl-3 pr-1">
              <SearchForm value={value} onChange={setValue} onSubmit={submit} inputRef={inputRef} />
              <button type="button" onClick={() => setOpen(false)} className="h-11 shrink-0 px-3 text-sm font-semibold text-accent">Cancel</button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain">
              <SearchResults search={search} onPick={pick} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
