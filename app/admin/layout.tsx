"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AdminAccessContext } from "@/src/components/admin/operations/AccessContext";
import { NotificationBell } from "@/src/components/admin/operations/NotificationBell";
import {
  can,
  routePermission,
  landingFor,
  type AccessSession,
} from "@/src/lib/operations-api";
import Link from "next/link";
import { Menu, Store } from "lucide-react";
import { Drawing } from "@/src/components/ui/Drawing";
import { EmptyState } from "@/src/components/ui/EmptyState";
import { AdminSidebar } from "@/src/components/admin/AdminSidebar";

import { API_BASE } from "@/src/lib/constants";
import { refreshSession } from "@/src/lib/auth-api";

/**
 * Cookie-authenticated admin check. The middleware gates the route on cookie
 * presence; this verifies the live session server-side and enforces the admin
 * role before the shell renders (M5 — no unauthenticated shell flash).
 */
type SessionResult = AccessSession | "denied" | "unavailable";
async function checkAdminSession(): Promise<SessionResult> {
  const fetchAccess = () =>
    fetch(`${API_BASE}/admin/operations/session`, {
      credentials: "include",
      headers: { "Content-Type": "application/json" },
    });
  try {
    let res = await fetchAccess();
    if (res.status === 401) {
      const refreshed = await refreshSession();
      if (refreshed !== "ok")
        return refreshed === "expired" ? "denied" : "unavailable";
      res = await fetchAccess();
    }
    if (res.status === 401 || res.status === 403) return "denied";
    if (!res.ok) return "unavailable";
    const json = await res.json().catch(() => null);
    return json?.data?.enabled && Array.isArray(json.data.permissions)
      ? json.data
      : "denied";
  } catch {
    return "unavailable";
  }
}
async function validateAdminSession(): Promise<SessionResult> {
  for (const wait of [0, 1000, 2500]) {
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    const result = await checkAdminSession();
    if (result !== "unavailable") return result;
  }
  return "unavailable";
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [unavailable, setUnavailable] = useState(false);
  const [session, setSession] = useState<AccessSession | null>(null);
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isLoginPage = pathname === "/admin/login";

  useEffect(() => {
    let active = true;
    const validate = async () => {
      if (isLoginPage) {
        if (active) setAuthed(true);
        return;
      }
      const valid = await validateAdminSession();
      if (!active) return;
      if (valid === "unavailable") {
        setUnavailable(true);
        return;
      }
      setUnavailable(false);
      if (valid === "denied") {
        setSession(null);
        setAuthed(false);
        router.replace("/admin/login");
        return;
      }
      setSession(valid);
      setAuthed(true);
    };
    void validate();
    const poll = isLoginPage
      ? undefined
      : setInterval(() => void validate(), 30000);
    window.addEventListener("admin-access-changed", validate);
    return () => {
      active = false;
      if (poll) clearInterval(poll);
      window.removeEventListener("admin-access-changed", validate);
    };
  }, [isLoginPage, router]);

  if (unavailable && !session && !isLoginPage)
    return (
      <main id="main-content" className="flex min-h-dvh items-center justify-center bg-canvas">
        <EmptyState
          page
          title="The server is not responding"
          description="You are still signed in. Check your connection and try again."
          actionLabel="Try again"
          onAction={() => window.location.reload()}
        />
      </main>
    );
  if (authed === null) {
    return (
      <div role="status" className="flex min-h-dvh flex-col items-center justify-center bg-canvas">
        <Drawing name="clip" />
        <p className="mt-5 text-base font-medium text-muted">Opening the shop office</p>
      </div>
    );
  }

  if (!isLoginPage && !authed) return null;

  if (isLoginPage) {
    return <main id="main-content">{children}</main>;
  }

  const required = routePermission(pathname);
  const allowed =
    !!session && (!required || can(session.permissions, required));
  return (
    <AdminAccessContext.Provider value={session}>
      <div className="min-h-dvh bg-canvas">
        <AdminSidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
        <div className="admin-content min-w-0">
          <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-canvas px-3 sm:px-6">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-surface-3 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link href="/" target="_blank" className="group ml-auto flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-fg transition-colors hover:bg-surface-3">
              <Store className="h-[18px] w-[18px]" aria-hidden="true" />
              See the shop
            </Link>
            <NotificationBell />
          </header>
          <main id="main-content" className="mx-auto max-w-[1400px] px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
            {unavailable && (
              <p role="status" className="enter mb-5 rounded-lg bg-accent-soft px-4 py-3 text-sm font-medium text-accent-text">
                The server is not answering right now. You are still signed in; this page will catch up when it is back.
              </p>
            )}
            {allowed ? (
              <div key={pathname} className="enter [animation-duration:.45s]">{children}</div>
            ) : (
              <EmptyState
                page
                title="Your workspace"
                description="This section is not part of your staff account. Here is what you can open."
                actionLabel="Open my workspace"
                actionHref={landingFor(session?.permissions ?? [])}
              />
            )}
          </main>
        </div>
      </div>
    </AdminAccessContext.Provider>
  );
}
