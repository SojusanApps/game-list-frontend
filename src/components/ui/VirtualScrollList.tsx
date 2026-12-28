import { useVirtualizer } from "@tanstack/react-virtual";
import * as React from "react";

import { cn } from "@/utils/cn";

interface VirtualScrollListProps<T> {
  items: readonly T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  getItemKey: (item: T) => string;
  /** Expected height of an item, in px. Rendered items are measured, so they may differ in height. */
  itemHeight: number;
  /** Height at which the list starts to scroll, in px. A shorter list takes only the height it needs. */
  maxHeight: number;
  /** Space between items, in px. */
  gap?: number;
  /** Key of the item to keep in view: the list scrolls to it when it changes. */
  activeKey?: string | null;
  className?: string;
  "aria-label"?: string;
}

/**
 * A virtualized list that scrolls in a box of its own; only the items near the visible part are rendered. For a list
 * that the page scrolls use `VirtualList`.
 */
export function VirtualScrollList<T>({
  items,
  renderItem,
  getItemKey,
  itemHeight,
  maxHeight,
  gap = 0,
  activeKey = null,
  className,
  "aria-label": ariaLabel,
}: Readonly<VirtualScrollListProps<T>>): React.JSX.Element {
  const boxRef = React.useRef<HTMLDivElement>(null);

  // oxlint-disable-next-line react/incompatible-library -- only matters under React Compiler, which this app does not use.
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => boxRef.current,
    estimateSize: () => itemHeight,
    getItemKey: index => getItemKey(items[index]!),
    overscan: 5,
    gap,
  });

  const activeIndex = activeKey === null ? -1 : items.findIndex(item => getItemKey(item) === activeKey);
  React.useEffect(() => {
    if (activeIndex >= 0) virtualizer.scrollToIndex(activeIndex, { align: "auto" });
  }, [virtualizer, activeIndex]);

  return (
    <div ref={boxRef} className={cn(className)} style={{ maxHeight, overflowY: "auto" }}>
      <ul
        aria-label={ariaLabel}
        style={{
          position: "relative",
          width: "100%",
          height: virtualizer.getTotalSize(),
          margin: 0,
          padding: 0,
          listStyle: "none",
        }}
      >
        {virtualizer.getVirtualItems().map(virtualItem => (
          <li
            key={virtualItem.key}
            ref={virtualizer.measureElement}
            aria-setsize={items.length}
            aria-posinset={virtualItem.index + 1}
            data-index={virtualItem.index}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              transform: `translateY(${virtualItem.start}px)`,
            }}
          >
            {renderItem(items[virtualItem.index]!, virtualItem.index)}
          </li>
        ))}
      </ul>
    </div>
  );
}
