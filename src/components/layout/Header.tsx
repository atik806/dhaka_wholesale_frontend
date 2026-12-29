"use client";

import { memo, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, LogOut, Menu, Package, Tag, User } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import useSWR from "swr";
import { SiteLogo } from "@/src/components/brand/SiteLogo";
import { useCategoryTree } from "@/src/hooks/useApi";
import { useIsPhone } from "@/src/hooks/useIsPhone";
import { useScrollingDown } from "@/src/hooks/useScrollingDown";
import { fetchFlashSale } from "@/src/lib/api";
import { navCategories } from "@/src/lib/category-tree";
import { EASE_SOFT } from "@/src/lib/motion";
import { getOfferStatus } from "@/src/lib/offers";
import { cn } from "@/src/lib/utils";
import { useAuthHydrated, useAuthStore, useIsLoggedIn } from "@/src/store/useAuthStore";
import { useCartHydrated, useCartStore } from "@/src/store/useCartStore";
import { BottomNav } from "./BottomNav";
import { CartNavButton, CountBadge } from "./CartNavButton";
import { FloatingCartButton } from "./FloatingCartButton";
import { MenuDrawer } from "./MenuDrawer";
import { MobileSearch, SearchBox } from "./SearchBox";
import { ThemeToggle } from "./ThemeToggle";

const iconButton = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-brand-fg/85 transition duration-200 hover:bg-brand-fg/10 hover:text-brand-fg active:scale-90";

function WishlistLink() {
  const hydrated = useCartHydrated();
  const count = useCartStore((s) => s.wishlistIds.length);
  return (
    <Link href="/wishlist" aria-label={`Wishlist, ${hydrated ? count : 0} saved`} className={cn(iconButton, "relative hidden md:flex")}>
      <Heart className="h-[22px] w-[22px]" strokeWidth={1.8} aria-hidden="true" />
      <CountBadge count={hydrated ? count : 0} className="right-0 top-0.5 ring-brand-deep" />
    </Link>
  );
}

function AccountMenu() {
  const router = useRouter();
  const hydrated = useAuthHydrated();
  const isLoggedIn = useIsLoggedIn();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const face = "hidden h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-brand-fg transition-colors hover:bg-brand-fg/10 md:flex";
  // Keeps its width while the session loads, so the row does not jump.
  if (!hydrated) return <span aria-hidden="true" className="hidden h-11 w-24 md:block" />;
  if (!isLoggedIn) {
    return (
      <Link href="/login" className={face}>
        <User className="h-[22px] w-[22px]" strokeWidth={1.8} aria-hidden="true" />
        Sign in
      </Link>
    );
  }
  const items = [
    { href: "/account", icon: Package, label: "Account and orders" },
    { href: "/wishlist", icon: Heart, label: "Wishlist" },
  ];
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={face}>
        <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-[13px] font-bold uppercase text-accent-fg">{(user?.name || user?.email || "?").charAt(0)}</span>
        <span className="max-w-28 truncate">{user?.name?.split(" ")[0] || "Account"}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, transform: "translateY(-8px) scale(0.96)" }}
            animate={{ opacity: 1, transform: "translateY(0px) scale(1)" }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ duration: 0.3, ease: EASE_SOFT }}
            className="absolute right-0 top-full z-50 mt-2 w-64 origin-top-right overflow-hidden rounded-xl border border-line bg-surface p-1.5 text-fg shadow-xl"
          >
            <div className="px-3 py-2.5">
              <p className="truncate text-sm font-semibold">{user?.name}</p>
              <p className="truncate text-[13px] text-muted">{user?.email}</p>
            </div>
            {items.map(({ href, icon: Icon, label }) => (
              <Link key={href} href={href} onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors hover:bg-surface-2">
                <Icon className="h-[18px] w-[18px] text-muted" aria-hidden="true" />
                {label}
              </Link>
            ))}
            <button type="button" onClick={() => { setOpen(false); logout(); router.push("/"); }} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm text-danger transition-colors hover:bg-danger-soft">
              <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
              Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CategoryBar({ onMenu }: { onMenu: () => void }) {
  const isPhone = useIsPhone();
  const pathname = usePathname();
  const { data: tree = [] } = useCategoryTree();
  // Same key as OfferPriceSync, which polls it, so this adds no request.
  const { data: sale } = useSWR("/offers", () => fetchFlashSale());
  const links = [
    { href: "/shop", label: "All products" },
    ...navCategories(tree).map((category) => ({ href: `/shop/${category.slug}`, label: category.name })),
  ];
  return (
    <div className="border-t border-brand-fg/10">
      <div className="container flex items-center gap-1">
        <button type="button" onClick={onMenu} className="group mr-2 hidden h-11 shrink-0 items-center gap-2 pr-2 text-sm font-semibold text-brand-fg transition-colors hover:text-accent lg:flex">
          <Menu className="h-[18px] w-[18px] transition-transform duration-300 ease-soft group-hover:scale-x-75" aria-hidden="true" />
          Menu
        </button>
        <nav aria-label="Categories" className="scrollbar-none -mx-4 flex min-w-0 flex-1 overflow-x-auto px-2 sm:mx-0 sm:px-0">
          {links.map(({ href, label }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn("group relative flex h-11 shrink-0 items-center whitespace-nowrap px-3 text-sm transition-colors", active ? "font-semibold text-accent" : "text-brand-fg/80 hover:text-brand-fg")}
              >
                {label}
                {active ? (
                  <motion.span layoutId={isPhone ? undefined : "category-underline"} aria-hidden="true" transition={{ type: "spring", stiffness: 460, damping: 38 }} className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-accent max-md:animate-[grow-in_0.35s_var(--ease-soft)]" />
                ) : (
                  <span aria-hidden="true" className="absolute inset-x-3 bottom-0 h-[3px] origin-left scale-x-0 rounded-t-full bg-brand-fg/30 transition-transform duration-300 ease-soft group-hover:scale-x-100" />
                )}
              </Link>
            );
          })}
          {sale && getOfferStatus(sale) === "live" && (
            <Link href="/offers" className="flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap px-3 text-sm font-semibold text-accent">
              <Tag className="sway h-4 w-4" aria-hidden="true" />
              Sale
            </Link>
          )}
        </nav>
        <p className="tabular ml-4 hidden shrink-0 text-[13px] text-brand-fg/75 xl:block">Cash on delivery nationwide · ৳80 Dhaka, ৳120 outside</p>
      </div>
    </div>
  );
}

export const Header = memo(function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const scrollingDown = useScrollingDown();
  const hidden = scrollingDown && !menuOpen && !searching;

  return (
    <>
      <header className={cn("vt-header sticky top-0 z-50 bg-brand-deep text-brand-fg shadow-lg shadow-black/10 transition-transform duration-500 ease-soft focus-within:translate-y-0", hidden && "-translate-y-full")}>
        <div className="container flex min-h-[60px] items-center gap-1.5 py-2 md:gap-3 lg:min-h-[68px]">
          <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open menu" className={cn(iconButton, "-ml-2.5 lg:hidden")}>
            <Menu className="h-6 w-6" />
          </button>
          <SiteLogo variant="header" priority />
          <MobileSearch className="ml-1.5 flex-1 md:hidden" />
          <SearchBox className="mx-2 hidden min-w-0 max-w-2xl flex-1 md:block lg:mx-8" onOpenChange={setSearching} />
          <div className="flex shrink-0 items-center md:ml-auto md:gap-1">
            <ThemeToggle className={cn(iconButton, "-mr-2 max-[359px]:hidden md:mr-0")} />
            <WishlistLink />
            <AccountMenu />
            <CartNavButton className="group hidden h-11 items-center gap-1 rounded-full pl-1 pr-3 text-sm font-semibold transition-colors hover:bg-brand-fg/10 md:flex">
              Cart
            </CartNavButton>
          </div>
        </div>
        <CategoryBar onMenu={() => setMenuOpen(true)} />
      </header>
      <FloatingCartButton visible={hidden} />
      <MenuDrawer open={menuOpen} onClose={() => setMenuOpen(false)} />
      <BottomNav />
    </>
  );
});
