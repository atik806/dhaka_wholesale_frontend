"use client";

import { useState, type ReactNode } from "react";
import Image from "@/src/components/ui/Image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/src/components/ui/Button";
import { SiteLogo } from "@/src/components/brand/SiteLogo";
import { Drawing } from "@/src/components/ui/Drawing";
import { useFeaturedProducts } from "@/src/hooks/useApi";
import { SITE_MOTTO, SITE_NAME } from "@/src/lib/constants";
import { EASE_SOFT } from "@/src/lib/motion";

export type AuthView = "email-login" | "email-register";

interface AuthLandingProps {
  mode: "login" | "register";
  /** Optional override for the card heading */
  headline?: string;
  googleLoading?: boolean;
  onGoogle: () => void;
  children: (view: AuthView, setView: (v: AuthView) => void) => ReactNode;
  /** Optional banner (OAuth errors, etc.) shown above the form */
  banner?: ReactNode;
}

export function GoogleIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden>
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

/**
 * Inline link styling shared by every auth screen. Resting colour is `fg` rather
 * than `brand` because the brand navy collapses into the surface in dark mode.
 */
export const authLinkClass =
  "font-semibold text-fg underline underline-offset-4 decoration-line-strong hover:text-accent-hover hover:decoration-accent transition-colors";

/** Small muted print (terms, helper copy) shared by every auth screen. */
export const authFinePrintClass = "text-[12px] leading-relaxed text-muted";

/** Status message shown above or inside an auth form. */
export function AuthBanner({
  tone = "error",
  children,
}: {
  tone?: "error" | "success" | "info";
  children: ReactNode;
}) {
  if (!children) return null;
  const tones = {
    error: "bg-danger-soft text-danger",
    success: "bg-success-soft text-success",
    info: "bg-info-soft text-info",
  } as const;
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`enter rounded-lg px-4 py-3 text-sm font-medium ${tones[tone]}`}
    >
      {children}
    </p>
  );
}

/** Full-width Google OAuth button used on every auth screen. */
export function GoogleButton({
  onClick,
  loading,
  label = "Continue with Google",
}: {
  onClick: () => void;
  loading?: boolean;
  label?: string;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      fullWidth
      onClick={onClick}
      disabled={loading}
    >
      <GoogleIcon className="w-[18px] h-[18px]" />
      {loading ? "Redirecting…" : label}
    </Button>
  );
}

/** Horizontal "or" rule between OAuth and the email form. */
export function AuthDivider({ label = "or" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3" aria-hidden>
      <span className="flex-1 border-t border-line" />
      <span className="text-[13px] text-muted">{label}</span>
      <span className="flex-1 border-t border-line" />
    </div>
  );
}

/** A few pieces from the shop, hanging on threads beside the form. */
function HangingPieces() {
  const { data: products = [] } = useFeaturedProducts();
  const pieces = products.filter((product) => product.images?.[0]).slice(0, 3);
  return (
    <ul aria-hidden="true" className="flex items-start justify-center gap-6 xl:gap-9">
      {pieces.map((product, i) => (
        <li key={product.id} className="hang-in w-36 xl:w-44" style={{ "--d": `${i * 130}ms` } as React.CSSProperties}>
          <div className="sway [transform-box:border-box]!" style={{ "--d": `${i * -900}ms` } as React.CSSProperties}>
            <span className="mx-auto block w-px bg-brand-fg/40" style={{ height: [90, 170, 120][i] }} />
            <span className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-surface-2 shadow-xl">
              <Image src={product.images[0]} alt="" fill sizes="176px" className="object-cover" />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Page frame for sign-in screens. These routes render without the site header
 * and footer, so the frame carries the logo and a way back to the shop.
 */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  staff = false,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** Admin sign-in: no shop window beside the form. */
  staff?: boolean;
}) {
  const later = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;
  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-2">
      <aside className="velvet relative hidden flex-col justify-between overflow-hidden text-brand-fg lg:flex" style={{ "--light-x": "50%", "--light-y": "20%" } as React.CSSProperties}>
        {staff ? <span /> : <HangingPieces />}
        <div className="p-10 xl:p-14">
          <p lang="bn" className="enter font-serif text-4xl font-semibold leading-relaxed text-accent xl:text-5xl xl:leading-relaxed">{SITE_MOTTO}</p>
          <p className="enter mt-3 max-w-[40ch] text-lg leading-relaxed text-brand-fg/80" style={later(100)}>
            {staff ? "Orders, stock and the shop window, all in one place." : "Wholesale prices, delivered anywhere in Bangladesh. Check the parcel, then pay in cash."}
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col px-4 py-6 sm:px-10">
        <div className="flex items-center justify-between gap-4">
          <SiteLogo variant="auth" priority className="h-12! w-12! rounded-lg!" />
          <Link href="/" className="link-draw pb-0.5 text-sm font-semibold text-link">Back to the shop</Link>
        </div>
        <div className="mx-auto flex w-full max-w-[25rem] flex-1 flex-col justify-center py-10">
          <h1 className="enter text-4xl font-semibold leading-tight text-fg">{title}</h1>
          {subtitle && <p className="enter mt-2 text-base leading-relaxed text-muted" style={later(60)}>{subtitle}</p>}
          <div className="enter mt-8" style={later(120)}>{children}</div>
          {footer && <div className="mt-8 border-t border-line pt-5 text-[15px] text-muted">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

/** Shown while a sign-in step finishes. */
export function AuthSpinner({ message = "One moment" }: { message?: string }) {
  return (
    <div role="status" className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-4 text-center">
      <Drawing name="clip" />
      <p className="mt-5 text-base font-medium text-muted">{message}</p>
    </div>
  );
}

export function AuthLanding({
  mode,
  headline,
  googleLoading,
  onGoogle,
  children,
  banner,
}: AuthLandingProps) {
  const [view, setView] = useState<AuthView>(
    mode === "register" ? "email-register" : "email-login",
  );
  const isRegister = view === "email-register";

  const title =
    headline ?? (isRegister ? "Create your account" : "Welcome back");
  const subtitle = isRegister
    ? "Track your orders and check out faster with cash on delivery."
    : "Sign in to track your orders and check out faster.";

  const footer = isRegister ? (
    <>
      Already have an account?{" "}
      {mode === "register" ? (
        <button
          type="button"
          onClick={() => setView("email-login")}
          className={authLinkClass}
        >
          Log in
        </button>
      ) : (
        <Link href="/login" className={authLinkClass}>
          Log in
        </Link>
      )}
    </>
  ) : (
    <>
      New to {SITE_NAME}?{" "}
      {mode === "login" ? (
        <Link href="/register" className={authLinkClass}>
          Create an account
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => setView("email-register")}
          className={authLinkClass}
        >
          Create an account
        </button>
      )}
    </>
  );

  return (
    <AuthShell title={title} subtitle={subtitle} footer={footer}>
      <div className="space-y-5">
        <GoogleButton
          onClick={onGoogle}
          loading={googleLoading}
          label={isRegister ? "Sign up with Google" : "Continue with Google"}
        />

        <AuthDivider label="or use email" />

        {banner}

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: EASE_SOFT }}
          >
            {children(view, setView)}
          </motion.div>
        </AnimatePresence>

        <p className={authFinePrintClass}>
          By continuing, you agree to our{" "}
          <Link href="/privacy-policy" className={authLinkClass}>
            Terms
          </Link>
          ,{" "}
          <Link href="/privacy-policy" className={authLinkClass}>
            Privacy Policy
          </Link>{" "}
          and{" "}
          <Link href="/faq" className={authLinkClass}>
            Cookie Use
          </Link>
          .
        </p>
      </div>
    </AuthShell>
  );
}
