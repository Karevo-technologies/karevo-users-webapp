import * as React from "react";
import { cn } from "../../lib/utils";
import { ModalClose, ModalDescription, ModalPanel, ModalRoot, ModalTitle, type ModalPanelProps } from "./modal";
import { useSheetDragProps } from "./sheet-drag";

/*
 * Confirmations, on the shared modal (./modal). The action button closes the
 * dialog after its onClick, unless that handler calls e.preventDefault() to
 * keep it open while a request runs (Deactivate does). Cancel just closes.
 */

export function AlertDialog({
  open = false,
  onOpenChange,
  children,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}) {
  return (
    <ModalRoot open={open} onOpenChange={(o) => onOpenChange?.(o)}>
      {children}
    </ModalRoot>
  );
}

export function AlertDialogContent(props: ModalPanelProps) {
  return <ModalPanel role="alertdialog" {...props} />;
}

export function AlertDialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  // On a phone the header is a drag handle too: pull it down to close the sheet.
  // Right padding keeps a long title clear of the close button.
  const drag = useSheetDragProps();
  return <div className={cn("flex flex-col space-y-2 pr-10 text-left", drag.onPointerDown && "touch-none select-none", className)} {...drag} {...props} />;
}

export function AlertDialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)} {...props} />;
}

export function AlertDialogTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <ModalTitle className={cn("kv-display text-xl font-bold leading-tight tracking-tight text-ink", className)} {...props} />;
}

export function AlertDialogDescription({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <ModalDescription asChild>
      <div className={cn("text-15 leading-relaxed text-ink-soft", className)} {...props} />
    </ModalDescription>
  );
}

const press =
  "transition-[background-color,transform] duration-300 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] active:scale-[0.96]";

const actionTone = {
  brand: "bg-brand-600 text-white hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400",
  // Signing out, removing, revoking: the soft red pill used across the app.
  danger: "bg-danger-soft text-danger hover:bg-danger/15 dark:hover:bg-danger/20",
} as const;

/** `tone` sets the colours (cn doesn't merge classes, so don't pass colour classes). */
export function AlertDialogAction({
  className,
  tone = "brand",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: keyof typeof actionTone }) {
  return (
    <ModalClose asChild>
      <button
        type="button"
        className={cn(
          "inline-flex h-12 items-center justify-center rounded-full px-6 text-15 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
          actionTone[tone],
          press,
          className,
        )}
        {...props}
      />
    </ModalClose>
  );
}

export function AlertDialogCancel({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <ModalClose asChild>
      <button
        type="button"
        data-autofocus
        className={cn(
          "inline-flex h-12 items-center justify-center rounded-full bg-muted px-6 text-15 font-semibold text-brand-700 hover:bg-cloud focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 dark:text-brand-300",
          press,
          className,
        )}
        {...props}
      />
    </ModalClose>
  );
}
