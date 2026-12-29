"use client";

import { motion } from "framer-motion";
import { Grid3X3, Heart, Home, ShoppingBag, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useIsHome } from "@/src/hooks/useIsHome";
import { useIsLoggedIn } from "@/src/store/useAuthStore";
import { useCartHydrated, useCartStore } from "@/src/store/useCartStore";
import { cn } from "@/src/lib/utils";
import { CountBadge, useCartCount } from "./CartNavButton";

/** Phones: the five places shoppers go, within thumb reach. */
export function BottomNav() {
  const pathname = usePathname();
  const isHome = useIsHome();
  const isLoggedIn = useIsLoggedIn();
  const cartCount = useCartCount();
  const hydrated = useCartHydrated();
  const wishCount = useCartStore((s) => s.wishlistIds.length);
  const items = [
    { href: "/", match: "/", icon: Home, label: "Home", count: 0 },
    { href: "/shop", match: "/shop", icon: Grid3X3, label: "Shop", count: 0 },
    { href: "/cart", match: "/cart", icon: ShoppingBag, label: "Cart", count: cartCount },
    { href: "/wishlist", match: "/wishlist", icon: Heart, label: "Wishlist", count: hydrated ? wishCount : 0 },
    { href: isLoggedIn ? "/account" : "/login", match: "/account", icon: User, label: "Account", count: 0 },
  ];

  return (
    <nav aria-label="Mobile navigation" className="vt-bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-brand-fg/10 bg-brand-deep pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="flex h-16">
        {items.map(({ href, match, icon: Icon, label, count }) => {
          const active = match === "/" ? isHome : pathname === match || pathname.startsWith(`${match}/`);
          return (
            <li key={label} className="min-w-0 flex-1">
              <Link
                href={href}
                data-cart-target={label === "Cart" ? "" : undefined}
                aria-current={active ? "page" : undefined}
                aria-label={count ? `${label}, ${count} ${count === 1 ? "item" : "items"}` : undefined}
                className={cn("group relative flex h-full flex-col items-center justify-center gap-0.5 transition-colors", active ? "text-accent" : "text-brand-fg/75")}
              >
                <span className="relative flex h-8 w-14 items-center justify-center transition-transform duration-200 ease-swing group-active:scale-90">
                  {active && <motion.span layoutId="bottom-nav-pill" aria-hidden="true" transition={{ type: "spring", stiffness: 480, damping: 36 }} className="absolute inset-0 rounded-full bg-accent/18" />}
                  <Icon className="relative h-[22px] w-[22px]" strokeWidth={active ? 2.3 : 1.8} aria-hidden="true" />
                  <CountBadge count={count} className="right-1.5 top-[-3px] ring-brand-deep" />
                </span>
                <span className="text-[11px] font-semibold leading-none">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
