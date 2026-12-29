"use client";

import { Pagination } from "@/src/components/ui/Pagination";
import type { DrawingName } from "@/src/components/ui/Drawing";
import { cn } from "@/src/lib/utils";
import { ErrorMessage, LoadingRows, Nothing, NotLoaded, SearchBox } from "./operations/shared";

export interface Column<T> {
  key: string;
  label: string;
  render?: (item: T) => React.ReactNode;
  /** Numbers and buttons sit on the right. */
  end?: boolean;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (item: T) => string;
  onRowClick?: (item: T) => void;
  searchable?: boolean;
  searchValue?: string;
  searchPlaceholder?: string;
  onSearchChange?: (value: string) => void;
  /** Filters beside the search box. */
  tools?: React.ReactNode;
  pagination?: {
    page: number;
    totalPages: number;
    onPageChange: (page: number) => void;
  };
  loading?: boolean;
  error?: string | null;
  onRetry?: () => unknown;
  emptyTitle?: string;
  emptyText?: string;
  drawing?: DrawingName;
  mobileCard: (item: T) => React.ReactNode;
}

export function DataTable<T>({
  columns, data, keyExtractor, onRowClick, searchable, searchValue = "", searchPlaceholder = "Search", onSearchChange, tools,
  pagination, loading, error, onRetry, emptyTitle = "Nothing here yet", emptyText, drawing = "clip", mobileCard,
}: DataTableProps<T>) {
  const delay = (i: number) => ({ "--d": `${Math.min(i, 12) * 28}ms` }) as React.CSSProperties;
  const open = (item: T) =>
    onRowClick && {
      tabIndex: 0,
      onClick: () => onRowClick(item),
      onKeyDown: (event: React.KeyboardEvent) => {
        if (event.key === "Enter" && event.target === event.currentTarget) onRowClick(item);
      },
    };
  const searching = searchValue.trim() !== "";

  return (
    <div className="min-w-0 overflow-hidden rounded-2xl bg-surface shadow-[0_0_0_1px_var(--line)]">
      {(searchable || tools) && (
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-3 sm:p-4">
          {searchable && (
            <SearchBox value={searchValue} onChange={(value) => onSearchChange?.(value)} label={searchPlaceholder} className="flex-1 basis-56 sm:max-w-md" />
          )}
          {tools}
        </div>
      )}

      {error && data.length > 0 && <div className="border-b border-line p-3 sm:p-4"><ErrorMessage message={error} /></div>}
      {loading ? (
        <div className="p-4"><LoadingRows rows={6} className="h-14" /></div>
      ) : data.length === 0 && error ? (
        <NotLoaded message={error} onRetry={onRetry} />
      ) : data.length === 0 ? (
        <Nothing drawing={searching ? "search" : drawing} title={searching ? "No match" : emptyTitle} description={searching ? `Nothing found for “${searchValue.trim()}”.` : emptyText} />
      ) : (
        <>
          <ul className="divide-y divide-line md:hidden">
            {data.map((item, i) => (
              <li key={keyExtractor(item)} {...open(item)} style={delay(i)} className={cn("enter p-4 [animation-duration:.45s]", onRowClick && "cursor-pointer active:bg-surface-2")}>
                {mobileCard(item)}
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line">
                  {columns.map((col) => (
                    <th key={col.key} scope="col" className={cn("whitespace-nowrap px-4 py-3 text-[13px] font-semibold text-muted first:pl-6 last:pr-6", col.end ? "text-right" : "text-left")}>{col.label || <span className="sr-only">Actions</span>}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.map((item, i) => (
                  <tr key={keyExtractor(item)} {...open(item)} style={delay(i)} className={cn("enter transition-colors duration-200 [animation-duration:.45s] hover:bg-surface-2", onRowClick && "cursor-pointer outline-offset-[-2px]")}>
                    {columns.map((col) => (
                      <td key={col.key} className={cn("px-4 py-3.5 first:pl-6 last:pr-6", col.end && "text-right")}>
                        {col.render ? col.render(item) : String((item as Record<string, unknown>)[col.key] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
          <p className="tabular text-sm text-muted max-sm:hidden">Page {pagination.page} of {pagination.totalPages}</p>
          <Pagination page={pagination.page} totalPages={pagination.totalPages} onChange={pagination.onPageChange} className="mt-0! max-sm:w-full" />
        </div>
      )}
    </div>
  );
}

/** Icon-only button for the end of a row. */
export function RowButton({ danger, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { "aria-label": string; danger?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      title={props["aria-label"]}
      onClick={(event) => {
        event.stopPropagation();
        props.onClick?.(event);
      }}
      className={cn("inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted transition-colors duration-200 disabled:opacity-40", danger ? "hover:bg-danger-soft hover:text-danger" : "hover:bg-surface-3 hover:text-fg", className)}
    />
  );
}
