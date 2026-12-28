"use client";

import { useEffect } from "react";
import { ErrorScreen } from "@/src/components/ui/ErrorScreen";

export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error("Page error:", error), [error]);
  return <ErrorScreen onRetry={reset} />;
}
