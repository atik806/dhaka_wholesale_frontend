"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard, Package, ShoppingCart, Users, Star, Mail, LogOut,
  PanelRightClose, PanelRightOpen, Sun, Moon, X, Bug, Settings, Tag, ShieldCheck, BadgePercent,
  BriefcaseBusiness,
} from "lucide-react";
import { useAdminAccess } from './operations/AccessContext';
import { can, routePermission } from '@/src/lib/operations-api';
import { Truck, ClipboardCheck, Undo2, History, Warehouse, Bell, ChartColumn, KeyRound, ReceiptText } from 'lucide-react';
import { useTheme } from "@/src/providers/ThemeProvider";
import { fetchBadgeCounts } from "@/src/lib/admin-api";
import { startVisiblePoll } from "@/src/lib/visible-poll";
import { API_BASE } from "@/src/lib/constants";
import { SiteLogo } from "@/src/components/brand/SiteLogo";

interface BadgeCounts {
  pendingOrders: number;
  unreadMessages: number;
  pendingBugs: number;
}

const navGroups = [
  {
    title: "Orders",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/order-review", label: "Order Review", icon: ClipboardCheck },
      { href: "/admin/orders", label: "Orders", icon: ShoppingCart, badge: "pendingOrders" as const },
      { href: "/admin/deliveries", label: "Deliveries", icon: Truck },
      { href: "/admin/returns", label: "Returns & Refunds", icon: Undo2 },
      { href: "/admin/receipt", label: "Manual Receipt", icon: ReceiptText },
    ],
  },
  {
    title: "Catalogue",
    items: [
      { href: "/admin/products", label: "Products", icon: Package },
      { href: "/admin/categories", label: "Categories", icon: Tag },
      { href: "/admin/inventory", label: "Inventory", icon: Warehouse },
      { href: "/admin/offers", label: "Offers", icon: BadgePercent },
    ],
  },
  {
    title: "Customers",
    items: [
      { href: "/admin/contact-messages", label: "Messages", icon: Mail, badge: "unreadMessages" as const },
      { href: "/admin/reviews", label: "Reviews", icon: Star },
      { href: "/admin/bug-reports", label: "Bug Reports", icon: Bug, badge: "pendingBugs" as const },
      { href: "/admin/users", label: "Users", icon: Users },
    ],
  },
  {
    title: "Business",
    items: [
      { href: "/admin/reports", label: "Reports", icon: ChartColumn },
      { href: "/admin/activity", label: "Activity", icon: History },
      { href: "/admin/notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    title: "Team and settings",
    items: [
      { href: "/admin/staff", label: "Staff", icon: BriefcaseBusiness },
      { href: "/admin/access", label: "Staff Access", icon: KeyRound },
      { href: "/admin/site-settings", label: "Site Settings", icon: Settings },
      { href: "/admin/security", label: "Security", icon: ShieldCheck },
    ],
  },
];

/** Keeps the current page visible in the menu on short screens. */
const intoView = (el: HTMLElement | null) => el?.scrollIntoView({ block: "nearest" });

const FOLDED_KEY = "dw:admin-menu-folded";

interface AdminSidebarProps {
  open?: boolean;
  onClose?: () => void;
}

export function AdminSidebar({ open = false, onClose }: AdminSidebarProps) {
  const pathname = usePathname();
  const { permissions } = useAdminAccess();
  const visibleGroups = navGroups
    .map((group) => ({ ...group, items: group.items.filter((item) => !routePermission(item.href) || can(permissions, routePermission(item.href))) }))
    .filter((group) => group.items.length > 0);
  const router = useRouter();
  // The admin renders after the session check, so the saved choice can be read right away.
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(FOLDED_KEY) === "1");
  const { theme, toggleTheme } = useTheme();
  const [badges, setBadges] = useState<BadgeCounts>({ pendingOrders: 0, unreadMessages: 0, pendingBugs: 0 });

  useEffect(() => {
    let active = true;
    async function loadBadges() {
      try {
        const counts = await fetchBadgeCounts();
        if (active) setBadges(counts);
      } catch {
        // silently fail
      }
    }
    loadBadges();
    // Badges are a hint, not live data: once a minute, and not while hidden.
    const stopPoll = startVisiblePoll(loadBadges, 60_000);
    return () => { active = false; stopPoll(); };
  }, []);

  useEffect(() => {
    // The page beside the menu reads this to widen (.admin-content in globals.css).
    document.documentElement.dataset.adminMenu = collapsed ? "folded" : "open";
    localStorage.setItem(FOLDED_KEY, collapsed ? "1" : "0");
  }, [collapsed]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = ""; };
    }
  }, [open]);

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
    } catch {
      // Best-effort — the server clears the cookie; client redirect happens regardless.
    }
    router.push("/admin/login");
  };

  const handleNavClick = () => {
    if (onClose) onClose();
  };

  const isActive = (href: string) => href === "/admin" ? pathname === href : pathname.startsWith(href + "/") || pathname === href;

  const totalBadges = badges.pendingOrders + badges.unreadMessages + badges.pendingBugs;

  const Side = collapsed ? PanelRightOpen : PanelRightClose;
  const footButton = "flex h-10 items-center justify-center gap-2.5 rounded-lg text-sm font-medium text-brand-fg/75 transition-colors duration-200 hover:bg-brand-fg/10 hover:text-brand-fg max-lg:h-11";

  return (
    <>
      {onClose && (
        <div
          className={`fixed inset-0 z-40 bg-brand-deep/60 transition-opacity duration-300 lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
          onClick={onClose}
        />
      )}

      <aside aria-label="Admin sidebar" className={`velvet fixed left-0 top-0 z-50 flex h-dvh flex-col text-brand-fg transition-[width,translate] duration-[450ms] ease-soft ${collapsed ? "w-[4.5rem]" : "w-72 max-w-[85vw] lg:w-64"} ${onClose ? (open ? "translate-x-0" : "-translate-x-full lg:translate-x-0") : ""}`}>
        <div className={collapsed ? "flex flex-col items-center gap-2 px-2 pb-2 pt-4" : "flex items-center justify-between gap-2 py-4 pl-4 pr-3"}>
          <Link href="/admin" onClick={handleNavClick} className={`flex min-w-0 items-center rounded-md ${collapsed ? "" : "flex-1 gap-3"}`} title="Dhaka Wholesale Admin">
            <SiteLogo variant="mark" href={null} showWordmark={false} />
            {!collapsed && (
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-[15px] font-bold">Dhaka Wholesale</span>
                <span className="mt-0.5 flex items-center gap-2">
                  <span className="text-[13px] font-medium text-accent">Admin</span>
                  {totalBadges > 0 && (
                    <span aria-label={`${totalBadges} pending items`} className="tabular inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-accent-fg">
                      {totalBadges > 99 ? "99+" : totalBadges}
                    </span>
                  )}
                </span>
              </span>
            )}
          </Link>
          {onClose && open && (
            <button type="button" onClick={onClose} aria-label="Close menu" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition duration-300 ease-soft hover:rotate-90 lg:hidden">
              <X className="h-5 w-5" />
            </button>
          )}
          <button type="button" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed} className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-brand-fg/75 transition-colors hover:bg-brand-fg/10 hover:text-brand-fg lg:flex">
            <Side className="h-[18px] w-[18px]" />
          </button>
        </div>

        <nav aria-label="Admin" className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4 [scrollbar-color:rgb(255_255_255/0.25)_transparent] [scrollbar-width:thin]">
          {visibleGroups.map((group, g) => (
            <div key={group.title} className={collapsed && g > 0 ? "mt-2 border-t border-brand-fg/15 pt-2" : ""}>
              {!collapsed && <p className="px-3 pb-1 pt-4 text-[13px] font-medium text-brand-fg/60">{group.title}</p>}
              {group.items.map(({ href, label, icon: Icon, badge }) => {
                const count = badge ? badges[badge] : 0;
                const active = isActive(href);
                return (
                  <Link key={href} ref={active ? intoView : undefined} href={href} onClick={handleNavClick} aria-current={active ? "page" : undefined} aria-label={collapsed ? label : undefined} title={collapsed ? label : undefined} className={`group relative flex h-9 items-center gap-3 rounded-lg text-sm font-medium transition-colors duration-200 max-lg:h-11 ${collapsed ? "justify-center" : "px-3"} ${active ? "text-accent-fg" : "text-brand-fg/80 hover:bg-brand-fg/10 hover:text-brand-fg"}`}>
                    {active && <motion.span layoutId="admin-nav" aria-hidden="true" transition={{ type: "spring", stiffness: 420, damping: 36 }} className="absolute inset-0 rounded-lg bg-accent" />}
                    <Icon className="relative h-[18px] w-[18px] shrink-0 transition-transform duration-300 ease-swing group-hover:scale-110" aria-hidden="true" />
                    {!collapsed && <span className="relative flex-1 truncate">{label}</span>}
                    {count > 0 && (collapsed ? (
                      <span className={`absolute right-1.5 top-1 h-2 w-2 rounded-full ${active ? "bg-brand-deep" : "bg-accent"}`} />
                    ) : (
                      <span className={`tabular relative flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${active ? "bg-brand-deep text-white" : "bg-accent text-accent-fg"}`}>
                        {count > 99 ? "99+" : count}
                      </span>
                    ))}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className={`grid gap-1 border-t border-brand-fg/15 p-3 ${collapsed ? "" : "grid-cols-2"}`}>
          <button type="button" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} className={footButton}>
            {theme === "dark" ? <Sun className="h-[18px] w-[18px] shrink-0" /> : <Moon className="h-[18px] w-[18px] shrink-0" />}
            {!collapsed && <span>{theme === "dark" ? "Light" : "Dark"}</span>}
          </button>
          <button type="button" onClick={handleLogout} aria-label="Sign out" className={footButton}>
            <LogOut className="h-[18px] w-[18px] shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
