"use client";

import "./globals.css";

// Root error boundary: it replaces the entire app, the root layout included,
// so it must bring its own <html>/<body> and styles. Keep it dependency-free:
// no providers, fonts or theme are mounted at this level.
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <title>Something went wrong</title>
        <main className="flex min-h-dvh flex-col items-center justify-center bg-canvas p-6 text-center text-fg">
          <h1 className="text-4xl font-semibold" style={{ fontFamily: "Georgia, serif" }}>Something went wrong</h1>
          <p className="mt-3 max-w-md text-base text-muted">It is on our side, not yours. Your cart is still saved.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button onClick={() => reset()} className="h-12 rounded-lg bg-accent px-7 text-base font-semibold text-accent-fg transition-colors hover:bg-accent-hover">Try again</button>
            <button onClick={() => (window.location.href = "/")} className="h-12 rounded-lg border border-line-strong bg-surface px-7 text-base font-semibold transition-colors hover:bg-surface-2">Go to the homepage</button>
          </div>
        </main>
      </body>
    </html>
  );
}
