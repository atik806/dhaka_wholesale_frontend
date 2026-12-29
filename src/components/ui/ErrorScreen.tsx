"use client";

import { EmptyState } from "./EmptyState";

/** Shown by the route error boundaries. Never shows error details to shoppers. */
export function ErrorScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-canvas">
      <EmptyState page title="Something went wrong" description="This page could not be loaded. Please try again in a moment." actionLabel="Try again" onAction={onRetry} secondaryLabel="Back to the home page" secondaryHref="/" />
    </div>
  );
}
