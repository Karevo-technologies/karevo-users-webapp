import { createContext, useContext, type PointerEvent as ReactPointerEvent } from "react";

/** Set while a dismissible bottom sheet is showing (./modal): starts dragging it from a pointer-down. */
export const SheetDragContext = createContext<((e: ReactPointerEvent) => void) | null>(null);

/**
 * Props that let an element inside a sheet (a header) drag the sheet down.
 * Empty on larger screens, where the modal is a card.
 */
export function useSheetDragProps(): { onPointerDown?: (e: ReactPointerEvent) => void; "data-sheet-drag"?: true } {
  const start = useContext(SheetDragContext);
  return start ? { onPointerDown: start, "data-sheet-drag": true } : {};
}
