import * as React from "react";

/** Typing, open menus and dialogs keep their own keys. */
function isBusyTarget(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    target.closest("input, textarea, select, [contenteditable=true], [role=dialog], [role=listbox], [role=menu]") !==
      null
  );
}

const ACTION_KEYS: Record<string, string> = { a: "accept", r: "reject", x: "select" };

/**
 * Keyboard work through a review queue: J and K move between the rows, A, R and X press the row's own
 * accept, reject and select controls (marked with `data-queue-action`).
 *
 * The active row is kept by position, so once a reviewed row leaves the list the next one is active.
 */
export function useQueueShortcuts(rowCount: number) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [position, setPosition] = React.useState<number | null>(null);
  const activeIndex = position === null || rowCount === 0 ? null : Math.min(position, rowCount - 1);

  React.useEffect(() => {
    const rowAt = (index: number) => containerRef.current?.querySelectorAll<HTMLElement>("[data-queue-row]")[index];

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || isBusyTarget(event.target)) return;
      // An open confirmation belongs to the current row; its buttons handle the keyboard.
      if (document.querySelector("[role=dialog]")) return;
      const key = event.key.toLowerCase();

      if ((key === "j" || key === "k") && rowCount > 0) {
        event.preventDefault();
        const step = key === "j" ? 1 : -1;
        const next = activeIndex === null ? 0 : Math.min(Math.max(activeIndex + step, 0), rowCount - 1);
        setPosition(next);
        const row = rowAt(next);
        row?.focus({ preventScroll: true });
        row?.scrollIntoView({ block: "nearest" });
        return;
      }
      if (key in ACTION_KEYS && activeIndex !== null) {
        const control = rowAt(activeIndex)?.querySelector<HTMLElement>(`[data-queue-action=${ACTION_KEYS[key]}]`);
        if (control) {
          event.preventDefault();
          control.click();
        }
      }
    };

    globalThis.addEventListener("keydown", handleKeyDown);
    return () => globalThis.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, rowCount]);

  return { containerRef, activeIndex, setActiveIndex: setPosition };
}
