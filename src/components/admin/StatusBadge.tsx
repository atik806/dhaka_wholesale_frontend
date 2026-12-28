import { cn } from "@/src/lib/utils";

const tones = {
  waiting: "bg-accent-soft text-accent-text",
  moving: "bg-info-soft text-info",
  done: "bg-success-soft text-success",
  bad: "bg-danger-soft text-danger",
  quiet: "bg-surface-3 text-muted",
} as const;

const toneOf: Record<string, keyof typeof tones> = {
  pending: "waiting", awaiting: "waiting", requested: "waiting", preparing: "waiting", on_leave: "waiting", "low-stock": "waiting", high: "waiting", scheduled: "waiting",
  confirmed: "moving", shipped: "moving", dispatched: "moving", in_transit: "moving", in_progress: "moving", under_review: "moving", received: "moving", inspected: "moving", reviewed: "moving", returning: "moving", medium: "moving",
  delivered: "done", paid: "done", approved: "done", resolved: "done", completed: "done", active: "done", live: "done", "in-stock": "done",
  cancelled: "bad", failed: "bad", rejected: "bad", delivery_failed: "bad", critical: "bad", "out-of-stock": "bad",
};

/** Any status the API sends, as words on a tinted pill. */
export function StatusBadge({ status, label, className }: { status: string; label?: string; className?: string }) {
  const text = (label ?? status).replaceAll("_", " ").replaceAll("-", " ");
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold leading-none", tones[toneOf[status] ?? "quiet"], className)}>
      <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
      {text.charAt(0).toUpperCase() + text.slice(1)}
    </span>
  );
}
