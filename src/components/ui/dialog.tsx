import * as React from "react";
import { cn } from "../../lib/utils";
import { ModalClose, ModalDescription, ModalPanel, ModalRoot, ModalTitle, type ModalPanelProps } from "./modal";
import { useSheetDragProps } from "./sheet-drag";

/**
 * Dialog on the shared modal (./modal): a bottom sheet on phones that drags
 * down to close, a centred card on larger screens, with a close button, Escape
 * and a tap outside to close it.
 */
export function Dialog({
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

export function DialogContent(props: ModalPanelProps) {
  return <ModalPanel {...props} />;
}

export const DialogClose = ModalClose;

export function DialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  // On a phone the header is a drag handle too: pull it down to close the sheet.
  // Right padding keeps a long title clear of the close button.
  const drag = useSheetDragProps();
  return <div className={cn("flex flex-col space-y-2 pr-10 text-left", drag.onPointerDown && "touch-none select-none", className)} {...drag} {...props} />;
}

export function DialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)} {...props} />;
}

export function DialogTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <ModalTitle className={cn("kv-display text-xl font-bold leading-tight tracking-tight text-ink", className)} {...props} />;
}

export function DialogDescription({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <ModalDescription asChild>
      <div className={cn("text-15 leading-relaxed text-ink-soft", className)} {...props} />
    </ModalDescription>
  );
}
