"use client";
import Link from "next/link";
import useSWR from "swr";
import { Bell } from "lucide-react";
import {
  opsGet,
  type Notification,
  type PageMeta,
} from "@/src/lib/operations-api";
export function NotificationBell() {
  const { data, error } = useSWR(
    "admin-notification-count",
    () => opsGet<Notification[]>("notifications", { limit: 1 }),
    { refreshInterval: 30000 },
  );
  const unread = (data?.meta as PageMeta | undefined)?.unread ?? 0;
  return (
    <Link
      href="/admin/notifications"
      className="group relative flex h-11 w-11 items-center justify-center rounded-full text-fg transition-colors hover:bg-surface-3"
      aria-label={
        error ? "Notifications unavailable" : `Notifications: ${unread} unread`
      }
    >
      {/* Rings when a new one arrives. */}
      <Bell key={unread} className={unread > 0 ? "ring-bell h-5 w-5" : "h-5 w-5"} />
      {unread > 0 && (
        <span key={`n${unread}`} aria-hidden="true" className="pop tabular absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-accent-fg">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}
