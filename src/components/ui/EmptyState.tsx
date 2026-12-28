"use client";

import { buttonClasses } from "./Button";
import { Drawing, type DrawingName } from "./Drawing";
import Link from "next/link";

interface EmptyStateProps {
  drawing?: DrawingName;
  /** The whole page is this message, so its title is the page heading. */
  page?: boolean;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  /** Renders a button with this click handler when provided (takes precedence over actionHref) */
  onAction?: () => void;
  /** Secondary action shown below the primary CTA */
  secondaryLabel?: string;
  secondaryHref?: string;
}

export function EmptyState({ drawing = "clip", page, title, description, actionLabel, actionHref, onAction, secondaryLabel, secondaryHref }: EmptyStateProps) {
  const later = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;
  const Title = page ? "h1" : "h2";
  return (
    <div className="flex flex-col items-center justify-center px-4 py-14 text-center sm:py-20">
      <div className="pop"><Drawing name={drawing} /></div>
      <Title className="enter mt-6 text-2xl font-semibold text-fg sm:text-3xl" style={later(90)}>{title}</Title>
      <p className="enter mt-2 max-w-sm text-[15px] leading-relaxed text-muted" style={later(150)}>{description}</p>
      {actionLabel && (onAction || actionHref) && (
        <div className="enter mt-7" style={later(210)}>
          {onAction ? (
            <button type="button" className={buttonClasses({ className: "sheen" })} onClick={onAction}>{actionLabel}</button>
          ) : (
            <Link href={actionHref!} className={buttonClasses({ className: "sheen" })}>{actionLabel}</Link>
          )}
        </div>
      )}
      {secondaryLabel && secondaryHref && (
        <Link href={secondaryHref} className="enter link-draw mt-4 pb-0.5 text-sm font-semibold text-link" style={later(270)}>{secondaryLabel}</Link>
      )}
    </div>
  );
}
