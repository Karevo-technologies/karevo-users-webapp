import * as React from "react";
import { cn } from "../../lib/utils";

/**
 * Minimal Dialog primitives.
 *
 * Lightweight replacements for @radix-ui/react-dialog to keep the app
 * compiling without additional dependencies.
 */

export function Dialog(props: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}) {
  const shouldShow = props.open ?? false;
  if (!shouldShow) return null;
  return <>{props.children}</>;
}

export function DialogTrigger(_props: Record<string, unknown>) {
  return null;
}

export function DialogPortal(props: { children?: React.ReactNode }) {
  return <>{props.children}</>;
}

export function DialogOverlay(_props: Record<string, unknown>) {
  return null;
}

export function DialogContent({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { children?: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      {/* Glassmorphism backdrop */}
      <div
        className="absolute inset-0 bg-[#15122b]/40 dark:bg-black/60"
        aria-hidden="true"
      />
      <div
        className={cn(
          "relative max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-t-[28px] bg-card p-6 pb-8 shadow-2xl sm:rounded-[28px] sm:pb-6",
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </div>
  );
}

export function DialogHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-col space-y-2 text-left",
        className,
      )}
      {...props}
    />
  );
}

export function DialogFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    />
  );
}

export function DialogTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <div
      className={cn(
        "kv-display text-xl font-bold leading-tight tracking-tight text-ink",
        className,
      )}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <div
      className={cn("text-15 leading-relaxed text-ink-soft", className)}
      {...props}
    />
  );
}
