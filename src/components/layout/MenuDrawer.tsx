"use client";

import { useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, Heart, HelpCircle, LogOut, Phone, Package, Sparkles, TrendingUp, Truck, User, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { SiteLogo } from "@/src/components/brand/SiteLogo";
import Image from "@/src/components/ui/Image";
import { ThemeToggle } from "@/src/components/layout/ThemeToggle";
import { useCategoryTree } from "@/src/hooks/useApi";
import { useDialogFocus } from "@/src/hooks/useDialogFocus";
import { countCategoryProducts, navCategories } from "@/src/lib/category-tree";
import { EASE_SOFT } from "@/src/lib/motion";
import { cn, IMAGE_BLUR_PLACEHOLDER } from "@/src/lib/utils";
import { useAuthStore, useIsLoggedIn } from "@/src/store/useAuthStore";

const SHOP_LINKS = [
  { href: "/shop", label: "All products", icon: Package },
  { href: "/shop?sort=newest", label: "New arrivals", icon: Sparkles },
  { href: "/shop?sort=popular", label: "Best sellers", icon: TrendingUp },
];
const HELP_LINKS = [
  { href: "/shipping-returns", label: "Shipping & returns", icon: Truck },
  { href: "/faq", label: "Questions & answers", icon: HelpCircle },
  { href: "/contact", label: "Contact us", icon: Phone },
];

const row = "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-[15px] font-medium text-fg transition-colors hover:bg-surface-2";

/** The one site menu: categories, help, account and theme, on every screen size. */
export function MenuDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { data: tree = [] } = useCategoryTree();
  const isLoggedIn = useIsLoggedIn();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  useDialogFocus(open, onClose, ref);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[80] bg-brand-deep/60"
          />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            tabIndex={-1}
            initial={{ transform: "translateX(-100%)" }}
            animate={{ transform: "translateX(0%)" }}
            exit={{ transform: "translateX(-100%)", transition: { duration: 0.22, ease: "easeIn" } }}
            transition={{ duration: 0.5, ease: EASE_SOFT }}
            className="fixed inset-y-0 left-0 z-[90] flex w-[min(100vw-3rem,23rem)] flex-col bg-surface shadow-xl"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 bg-brand-deep px-4 py-3">
              <SiteLogo variant="mobile" href={null} />
              <button type="button" onClick={onClose} aria-label="Close menu" className="flex h-11 w-11 items-center justify-center rounded-full text-brand-fg/80 transition duration-300 ease-soft hover:rotate-90 hover:text-brand-fg">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-3 pb-10">
              <ul className="space-y-0.5">
                {navCategories(tree).map((category, i) => {
                  const active = pathname === `/shop/${category.slug}`;
                  const count = countCategoryProducts(category);
                  return (
                    <li key={category.id} className="enter" style={{ "--d": `${90 + i * 45}ms` } as React.CSSProperties}>
                      <Link
                        href={`/shop/${category.slug}`}
                        onClick={onClose}
                        aria-current={active ? "page" : undefined}
                        className={cn("group flex items-center gap-3.5 rounded-xl p-2 transition-colors hover:bg-surface-2", active && "bg-accent-soft hover:bg-accent-soft")}
                      >
                        <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface-2">
                          <Image src={category.image || "/placeholder.svg"} alt="" fill sizes="56px" placeholder="blur" blurDataURL={IMAGE_BLUR_PLACEHOLDER} className="object-cover transition-transform duration-500 ease-soft group-hover:scale-110" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-serif text-base font-semibold leading-tight text-fg">{category.name}</span>
                          <span className="tabular mt-0.5 block text-[13px] text-muted">{count} {count === 1 ? "design" : "designs"}</span>
                        </span>
                        <ChevronRight aria-hidden="true" className="mr-1 h-4 w-4 shrink-0 text-muted transition-transform duration-300 ease-soft group-hover:translate-x-1" />
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <nav aria-label="Shop and help" className="mt-3 border-t border-line pt-3">
                {[...SHOP_LINKS, ...HELP_LINKS].map(({ href, label, icon: Icon }) => (
                  <Link key={href} href={href} onClick={onClose} className={row}>
                    <Icon className="h-5 w-5 shrink-0 text-muted" strokeWidth={1.8} aria-hidden="true" />
                    {label}
                  </Link>
                ))}
              </nav>

              <div className="mt-3 border-t border-line pt-3">
                {isLoggedIn && user && (
                  <p className="truncate px-3 pb-1.5 text-[13px] text-muted">Signed in as <span className="font-semibold text-fg">{user.name || user.email}</span></p>
                )}
                <Link href={isLoggedIn ? "/account" : "/login"} onClick={onClose} className={row}>
                  <User className="h-5 w-5 shrink-0 text-muted" strokeWidth={1.8} aria-hidden="true" />
                  {isLoggedIn ? "Account and orders" : "Sign in or create an account"}
                </Link>
                <Link href="/wishlist" onClick={onClose} className={row}>
                  <Heart className="h-5 w-5 shrink-0 text-muted" strokeWidth={1.8} aria-hidden="true" />
                  Wishlist
                </Link>
                <ThemeToggle withLabel className={cn(row, "[&_svg]:text-muted")} />
                {isLoggedIn && (
                  <button type="button" onClick={() => { logout(); onClose(); router.push("/"); }} className={cn(row, "text-danger")}>
                    <LogOut className="h-5 w-5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                    Sign out
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
