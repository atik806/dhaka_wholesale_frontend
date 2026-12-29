"use client";

import { useEffect, ViewTransition } from "react";
import { usePathname } from "next/navigation";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { CartDrawer } from "./CartDrawer";
import { ChatButtons } from "./ChatButtons";
import { OfferPriceSync } from "./OfferPriceSync";
import { Toaster } from "../ui/Toaster";
import { ScrollToTop } from "../ui/ScrollToTop";
import { PageLoader } from "../ui/PageLoader";
import { ReportButton } from "../report/ReportButton";
import { loadServerCartAndWishlist } from "@/src/lib/cart-sync";
import { useAuthStore } from "@/src/store/useAuthStore";
import { useCartHydrated } from "@/src/store/useCartStore";

const AUTH_PAGES = ["/login", "/register", "/forgot-password", "/reset-password"];

export function RootClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const isAuthPage = AUTH_PAGES.includes(pathname) || pathname.startsWith("/auth/");
  const initAuth = useAuthStore((s) => s.initAuth);
  const hydrated = useAuthStore((s) => s._hydrated);
  const cartHydrated = useCartHydrated();
  const isLoggedIn = useAuthStore((s) => !!s.user);

  useEffect(() => {
    if (hydrated) void initAuth();
  }, [hydrated, initAuth]);

  useEffect(() => {
    // Authenticated session restore / return visits: load server cart + wishlist.
    // Skip auth pages (login/register/callback own merge-then-load) and the
    // admin, which has no cart to show.
    if (!hydrated || !cartHydrated || !isLoggedIn) return;
    if (isAuthPage || isAdmin) return;
    void loadServerCartAndWishlist();
  }, [hydrated, cartHydrated, isLoggedIn, isAuthPage, isAdmin, pathname]);

  // The admin animates page changes inside its own layout, so its sidebar and
  // session stay mounted. That layout also marks its own main content.
  if (isAdmin) {
    return (
      <>
        <PageLoader />
        <div className="flex-1">{children}</div>
        <Toaster />
      </>
    );
  }

  // The new page mounts at once and the browser animates between snapshots, so
  // navigation never waits for an exit animation.
  const page = (
    <ViewTransition key={pathname} default="none" enter="page" exit="page">
      <div>{children}</div>
    </ViewTransition>
  );

  if (isAuthPage) {
    return (
      <>
        <PageLoader />
        <main id="main-content" className="flex-1">{page}</main>
        <Toaster />
      </>
    );
  }

  return (
    <>
      <PageLoader />
      <OfferPriceSync />
      <Header />
      <main id="main-content" className="min-w-0 flex-1">{page}</main>
      {/* Phones: leave room for the bottom navigation bar. */}
      <div className="bg-brand-deep pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        <Footer />
      </div>
      <CartDrawer />
      <Toaster />
      <ScrollToTop />
      <ChatButtons />
      <ReportButton />
    </>
  );
}
