/*
 * The one modal surface behind Dialog, AlertDialog and the More drawer.
 *
 * Radix Dialog does the hard parts: focus moves in and is trapped, Escape and
 * a tap outside close it, the page behind can't scroll, screen readers get a
 * labelled dialog, and focus goes back to where it was. Motion springs it in.
 *
 * Phones get a bottom sheet: drag the handle or the header down (or flick it)
 * to close, as on iOS, and the backdrop fades as it goes. Larger screens get a
 * centred card. Both have a close button, unless the caller must keep it open.
 */
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { animate, AnimatePresence, m, useDragControls, useMotionValue, useTransform, type PanInfo } from "motion/react";
import { createContext, useContext, useRef, type ComponentProps, type HTMLAttributes, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn } from "../../lib/utils";
import { spring, useIsSmallScreen } from "../../lib/animation";
import { SheetDragContext } from "./sheet-drag";

type ModalState = { open: boolean; onOpenChange: (open: boolean) => void };
const ModalContext = createContext<ModalState | null>(null);

export function ModalRoot({
  open,
  onOpenChange,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children?: ReactNode;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <ModalContext.Provider value={{ open, onOpenChange }}>{children}</ModalContext.Provider>
    </DialogPrimitive.Root>
  );
}

/** Drag the sheet down this far, or flick it faster than CLOSE_SPEED, to close it. */
const CLOSE_DISTANCE = 110;
const CLOSE_SPEED = 550;

export type ModalPanelProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart" | "onAnimationEnd" | "onAnimationIteration"
> & {
  role?: "dialog" | "alertdialog";
  /** False keeps it open until the caller closes it: no close button, drag, Escape or outside tap. */
  dismissible?: boolean;
  /** Defaults to `dismissible`. */
  showClose?: boolean;
  /** "always": a bottom sheet on every screen size (the More drawer). */
  sheet?: "auto" | "always";
  /** Accessible name, for panels without a visible DialogTitle. */
  label?: string;
};

export function ModalPanel({
  children,
  className,
  role = "dialog",
  dismissible = true,
  showClose = dismissible,
  sheet = "auto",
  label,
  ...rest
}: ModalPanelProps) {
  const state = useContext(ModalContext);
  const small = useIsSmallScreen();
  const asSheet = sheet === "always" || small;
  const canDrag = asSheet && dismissible;
  const open = state?.open ?? false;
  const panelRef = useRef<HTMLDivElement>(null);

  const drag = useDragControls();
  // How far the sheet is pulled down; fades the backdrop as it goes.
  const pull = useMotionValue(0);
  const backdrop = useTransform(pull, [0, 420], [1, 0.35]);

  function startDrag(e: ReactPointerEvent) {
    // Leave buttons, links and fields alone; a header's text and blank space drag.
    const target = e.target as HTMLElement;
    if (!target.closest("[data-sheet-handle]") && target.closest("button, a, input, textarea, select, [role=button]")) return;
    drag.start(e);
  }

  function onDragEnd(_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) {
    if (info.offset.y > CLOSE_DISTANCE || info.velocity.y > CLOSE_SPEED) state?.onOpenChange(false);
    else animate(pull, 0, spring.snappy);
  }

  const block = (e: Event) => {
    if (!dismissible) e.preventDefault();
  };

  // Focus on open: a [data-autofocus] element (an alert's Cancel) if there is
  // one; on phones the sheet itself, so the keyboard doesn't jump up over it;
  // otherwise Radix's default, the first field or button.
  function onOpenAutoFocus(e: Event) {
    const panel = panelRef.current;
    if (!panel) return;
    const preferred = panel.querySelector<HTMLElement>("[data-autofocus]");
    if (preferred) {
      e.preventDefault();
      preferred.focus({ preventScroll: true });
    } else if (asSheet) {
      e.preventDefault();
      panel.focus({ preventScroll: true });
    }
  }

  return (
    <AnimatePresence onExitComplete={() => pull.set(0)}>
      {open && (
        <DialogPrimitive.Portal forceMount key="modal">
          <DialogPrimitive.Overlay forceMount asChild>
            <m.div
              className="fixed inset-0 z-50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
            >
              <m.div className="absolute inset-0 bg-[#15122b]/45 dark:bg-black/65" style={{ opacity: backdrop }} />
            </m.div>
          </DialogPrimitive.Overlay>
          <div className={cn("pointer-events-none fixed inset-0 z-50 flex justify-center", asSheet ? "items-end" : "items-center p-4")}>
            <DialogPrimitive.Content
              forceMount
              asChild
              role={role}
              onEscapeKeyDown={block}
              onPointerDownOutside={block}
              onInteractOutside={block}
              onOpenAutoFocus={onOpenAutoFocus}
              {...rest}
            >
              <m.div
                ref={panelRef}
                className={cn(
                  "pointer-events-auto relative flex w-full flex-col overflow-hidden bg-card text-left shadow-2xl outline-none",
                  asSheet
                    ? "max-h-[calc(100dvh-0.75rem)] rounded-t-[28px] px-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-8"
                    : "max-h-[calc(100dvh-2rem)] max-w-md rounded-[28px] p-6",
                  className,
                )}
                initial={asSheet ? { y: "100%" } : { opacity: 0, scale: 0.94, y: 14 }}
                animate={asSheet ? { y: 0 } : { opacity: 1, scale: 1, y: 0 }}
                exit={
                  asSheet
                    ? { y: "100%", transition: { type: "spring", visualDuration: 0.3, bounce: 0 } }
                    : { opacity: 0, scale: 0.97, y: 8, transition: { duration: 0.16, ease: "easeIn" } }
                }
                transition={spring.snappy}
                drag={canDrag ? "y" : false}
                dragListener={false}
                dragControls={drag}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0.04, bottom: 0.9 }}
                dragTransition={{ bounceStiffness: 520, bounceDamping: 36 }}
                onDrag={(_, info) => pull.set(Math.max(0, info.offset.y))}
                onDragEnd={onDragEnd}
              >
                {label && <DialogPrimitive.Title className="sr-only">{label}</DialogPrimitive.Title>}
                {canDrag && (
                  <div
                    aria-hidden
                    data-sheet-handle
                    onPointerDown={startDrag}
                    className="absolute inset-x-0 top-0 z-10 flex h-8 cursor-grab touch-none justify-center pt-2.5 active:cursor-grabbing"
                  >
                    <span className="h-1.5 w-10 rounded-full bg-cloud" />
                  </div>
                )}
                <SheetDragContext.Provider value={canDrag ? startDrag : null}>
                  <div className="-mx-1 min-h-0 flex-1 overflow-y-auto overscroll-contain px-1">{children}</div>
                </SheetDragContext.Provider>
                {showClose && (
                  <DialogPrimitive.Close
                    aria-label="Close"
                    className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-muted text-ink-soft transition-[background-color,color,transform] duration-300 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)] hover:bg-cloud hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-90"
                  >
                    <HugeiconsIcon icon={Cancel01Icon} size={17} strokeWidth={2} />
                  </DialogPrimitive.Close>
                )}
              </m.div>
            </DialogPrimitive.Content>
          </div>
        </DialogPrimitive.Portal>
      )}
    </AnimatePresence>
  );
}

/** Closes the modal it's in; for a button inside the content. */
export function ModalClose(props: ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close {...props} />;
}

export function ModalTitle(props: ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title {...props} />;
}

export function ModalDescription(props: ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description {...props} />;
}
