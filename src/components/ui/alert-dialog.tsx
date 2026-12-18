import * as React from "react";
import { cn } from "../../lib/utils";

/**
 * Minimal AlertDialog primitives.
 *
 * This project currently does not include `@radix-ui/react-alert-dialog`,
 * so we provide lightweight replacements to keep the app compiling.
 */

type CommonProps = React.HTMLAttributes<HTMLDivElement> & {
  open?: boolean;
};

export function AlertDialog(props: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}) {
  return <>{props.children}</>;
}

export function AlertDialogTrigger(_props: any) {
  return null;
}

export function AlertDialogPortal(props: any) {
  return <>{props.children}</>;
}

export function AlertDialogClose(_props: any) {
  return null;
}

export function AlertDialogOverlay(_props: any) {
  return null;
}

export function AlertDialogContent({
  className,
  open,
  children,
  ...props
}: CommonProps & { children?: React.ReactNode }) {
  // If `open` isn't provided, default to closed to avoid modal showing on load.
  const shouldShow = open ?? false;
  if (!shouldShow) return null;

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

export function AlertDialogHeader({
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

export function AlertDialogFooter({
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

export function AlertDialogTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return <div className={cn("kv-display text-xl font-bold leading-tight tracking-tight text-ink", className)} {...props} />;
}

export function AlertDialogDescription({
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

export function AlertDialogAction({
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        "inline-flex h-12 items-center justify-center rounded-full bg-brand-600 px-6 text-15 font-semibold text-white transition-colors hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export function AlertDialogCancel({
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        "inline-flex h-12 items-center justify-center rounded-full bg-muted px-6 text-15 font-semibold text-brand-700 transition-colors hover:bg-cloud dark:text-brand-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
