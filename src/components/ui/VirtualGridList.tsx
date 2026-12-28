import { Box, Group, Loader, ScrollArea, Text } from "@mantine/core";
import { useViewportSize } from "@mantine/hooks";
import { IconCircleCheck, IconSearchOff } from "@tabler/icons-react";
import { useVirtualizer, useWindowVirtualizer, type Virtualizer } from "@tanstack/react-virtual";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { EmptyState } from "@/components/ui/EmptyState";
import { useScrollMargin } from "@/hooks/useScrollMargin";
import { computeCardRowHeight } from "@/utils/gridLayout";

/** Height of the last row in a page-long grid, which only holds the loader or the end-of-list note. */
const TRAILING_ROW_HEIGHT = 72;

interface VirtualGridListProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  fetchNextPage?: () => void;
  className?: string;
  style?: React.CSSProperties;
  columnCount?: number;
  /**
   * Expected row height for cards that are not 264/374 posters. Rows start out with it and then take the height of
   * their content. Omit for posters, whose row height is computed from their width.
   */
  rowHeight?: number;
  gap?: number;
}

const BREAKPOINTS = [
  { minWidth: 1408, maxCols8: 8, maxCols7: 7, maxCols5: 5, maxCols4: 4 },
  { minWidth: 1200, maxCols8: 6, maxCols7: 5, maxCols5: 5, maxCols4: 4 },
  { minWidth: 992, maxCols8: 4, maxCols7: 4, maxCols5: 4, maxCols4: 3 },
  { minWidth: 768, maxCols8: 3, maxCols7: 3, maxCols5: 3, maxCols4: 2 },
  { minWidth: 0, maxCols8: 2, maxCols7: 2, maxCols5: 2, maxCols4: 1 },
];

/**
 * How many columns the grid shows: `requested` on wide screens, fewer as the viewport narrows. Exported so a
 * parent can size the grid (e.g. by number of rows) from the same numbers the grid itself uses.
 */
export function resolveColumnCount(viewportWidth: number, requested = 7): number {
  const breakpoint = BREAKPOINTS.find(bp => viewportWidth >= bp.minWidth);
  if (!breakpoint || viewportWidth === 0) return requested;

  switch (requested) {
    case 8: {
      return breakpoint.maxCols8;
    }
    case 7: {
      return breakpoint.maxCols7;
    }
    case 5: {
      return breakpoint.maxCols5;
    }
    case 4: {
      return breakpoint.maxCols4;
    }
    default: {
      return requested;
    }
  }
}

function renderTrailingContent(
  isFetchingNextPage: boolean | undefined,
  hasNextPage: boolean | undefined,
  endOfResultsText: string,
): React.ReactNode {
  if (isFetchingNextPage) {
    return <Loader size="md" />;
  }
  if (!hasNextPage) {
    return (
      <Group gap={8}>
        <IconCircleCheck size={18} style={{ color: "var(--mantine-color-primary-5)" }} />
        <Text size="sm" c="var(--color-text-500)">
          {endOfResultsText}
        </Text>
      </Group>
    );
  }
  return <Box style={{ height: "16px" }} />;
}

/** Column count and row height for the current screen; `gridRef` goes on the element whose width the rows share. */
function useGridMetrics({
  requestedColumns,
  requestedRowHeight,
  gap,
}: {
  requestedColumns?: number;
  requestedRowHeight?: number;
  gap: number;
}) {
  const gridRef = React.useRef<HTMLDivElement>(null);
  const [gridWidth, setGridWidth] = React.useState(0);
  // Measured before paint, so the page already has its full height when the router restores the scroll position.
  React.useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const measure = () => setGridWidth(grid.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    return () => observer.disconnect();
  }, []);

  const { width: viewportWidth } = useViewportSize();
  const columnCount = resolveColumnCount(viewportWidth || globalThis.innerWidth, requestedColumns);
  // px, so the row height can be computed from the same value the CSS grid uses
  const columnGap = gap * 4;

  const getRowHeight = () => {
    if (requestedRowHeight) {
      if (viewportWidth === 0) return requestedRowHeight;

      // Assume max width container of roughly 1280px minus padding
      const containerWidth = Math.min(viewportWidth, 1280) - 32;
      const itemWidth = containerWidth / columnCount;
      const desktopCols = requestedColumns ?? 7;
      // 1248 is a typical 1280 max-width wrapper minus 32px padding
      const expectedDesktopWidth = 1248 / desktopCols;
      // Deduced ratio using rowHeight and expected desktop width
      const ratio = requestedRowHeight / expectedDesktopWidth;
      return itemWidth * ratio;
    }

    // Poster cards: the real card height plus one gap, from the measured grid width.
    // Falls back to a rough height until the grid has been measured.
    return computeCardRowHeight({ gridWidth, columnCount, columnGap }) || 300;
  };

  return { gridRef, columnCount, columnGap, rowHeight: getRowHeight() };
}

interface GridRowCardsProps<T> extends Pick<VirtualGridListProps<T>, "items" | "renderItem"> {
  rowIndex: number;
  columnCount: number;
  columnGap: number;
  paddingBlock: number;
}

/**
 * The cards of one row. Memoized, because scrolling re-renders the grid each time a row comes into view, and the
 * rows already on the screen have not changed.
 */
const GridRowCards = React.memo(function GridRowCardsInner<T>({
  items,
  renderItem,
  rowIndex,
  columnCount,
  columnGap,
  paddingBlock,
}: Readonly<GridRowCardsProps<T>>) {
  const firstIndex = rowIndex * columnCount;
  return (
    <Box
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))`,
        gap: `${columnGap}px`,
        paddingBlock: `${paddingBlock}px`,
      }}
    >
      {items.slice(firstIndex, firstIndex + columnCount).map((item, index) => {
        const absoluteIndex = firstIndex + index;
        return <Box key={`v-grid-item-${absoluteIndex}`}>{renderItem(item, absoluteIndex)}</Box>;
      })}
    </Box>
  );
}) as <T>(props: Readonly<GridRowCardsProps<T>>) => React.JSX.Element;

interface GridRowsProps<T> extends VirtualGridListProps<T> {
  gridRef: React.Ref<HTMLDivElement>;
  virtualizer: Virtualizer<any, Element>;
  columnCount: number;
  columnGap: number;
  rowCount: number;
}

/** The rows themselves, shared by the page-long and the fixed-height grid. */
function GridRows<T>({
  items,
  renderItem,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  rowHeight,
  gridRef,
  virtualizer,
  columnCount,
  columnGap,
  rowCount,
}: Readonly<GridRowsProps<T>>): React.JSX.Element {
  const { t } = useTranslation("common");
  const virtualRows = virtualizer.getVirtualItems();
  const { scrollMargin } = virtualizer.options;
  // Only posters have a height that follows from their width; other cards also hold text that wraps.
  const hasMeasuredRows = rowHeight !== undefined;

  React.useEffect(() => {
    if (virtualRows.length === 0 || !hasNextPage || isFetchingNextPage || !fetchNextPage) return;

    const lastVirtualRow = virtualRows.at(-1);
    if (lastVirtualRow && lastVirtualRow.index >= rowCount - 2) {
      fetchNextPage();
    }
  }, [virtualRows, hasNextPage, isFetchingNextPage, fetchNextPage, rowCount]);

  return (
    <>
      <Box
        ref={gridRef}
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          width: "100%",
          position: "relative",
        }}
      >
        {virtualRows.map(virtualRow => {
          const isLoaderRow = virtualRow.index >= Math.ceil(items.length / columnCount);

          return (
            <Box
              key={virtualRow.key}
              ref={hasMeasuredRows ? virtualizer.measureElement : undefined}
              data-index={virtualRow.index}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: hasMeasuredRows ? undefined : `${virtualRow.size}px`,
                transform: `translateY(${virtualRow.start - scrollMargin}px)`,
              }}
            >
              {isLoaderRow ? (
                <Group justify="center" align="center" style={{ height: "100%", paddingBlock: "16px" }}>
                  {renderTrailingContent(isFetchingNextPage, hasNextPage, t("endOfResults"))}
                </Group>
              ) : (
                <GridRowCards
                  items={items}
                  renderItem={renderItem}
                  rowIndex={virtualRow.index}
                  columnCount={columnCount}
                  columnGap={columnGap}
                  paddingBlock={rowHeight ? 8 : columnGap / 2}
                />
              )}
            </Box>
          );
        })}
      </Box>
      {items.length === 0 && !isFetchingNextPage && (
        <EmptyState icon={<IconSearchOff size={40} />} title={t("noResults")} description={t("noResultsDescription")} />
      )}
    </>
  );
}

const countRows = (itemCount: number, columnCount: number) =>
  // One extra row for the loader or the end-of-list note.
  itemCount > 0 ? Math.ceil(itemCount / columnCount) + 1 : 0;

/** Grid as long as its content: the page itself scrolls. */
function PageGrid<T>(props: Readonly<VirtualGridListProps<T>>): React.JSX.Element {
  const { items, className, style, columnCount: requestedColumns, rowHeight: requestedRowHeight, gap = 6 } = props;
  const { gridRef, columnCount, columnGap, rowHeight } = useGridMetrics({ requestedColumns, requestedRowHeight, gap });
  const rowCount = countRows(items.length, columnCount);

  const scrollMargin = useScrollMargin(gridRef);

  // oxlint-disable-next-line react/incompatible-library -- only matters under React Compiler, which this app does not use.
  const virtualizer = useWindowVirtualizer({
    count: rowCount,
    estimateSize: index => (index === rowCount - 1 ? TRAILING_ROW_HEIGHT : rowHeight),
    overscan: 3,
    scrollMargin,
  });

  // Row sizes are cached by the virtualizer, so drop them when the row height changes (resize) or when the
  // last row moves because more items arrived.
  // Rows measured from their content update themselves.
  React.useLayoutEffect(() => {
    if (requestedRowHeight === undefined) virtualizer.measure();
  }, [virtualizer, requestedRowHeight, rowHeight, rowCount]);

  return (
    <Box className={className} style={{ width: "100%", ...style }}>
      <GridRows
        {...props}
        gridRef={gridRef}
        virtualizer={virtualizer as Virtualizer<any, Element>}
        columnCount={columnCount}
        columnGap={columnGap}
        rowCount={rowCount}
      />
    </Box>
  );
}

/** Grid with a height of its own that scrolls inside it, for modals, tabs and tier sections. */
function BoxedGrid<T>({
  viewportRef,
  ...props
}: Readonly<VirtualGridListProps<T> & { viewportRef: React.ForwardedRef<HTMLDivElement> }>): React.JSX.Element {
  const { items, className, style, columnCount: requestedColumns, rowHeight: requestedRowHeight, gap = 6 } = props;
  const internalRef = React.useRef<HTMLDivElement>(null);
  const parentRef = (viewportRef as React.RefObject<HTMLDivElement>) || internalRef;
  const { gridRef, columnCount, columnGap, rowHeight } = useGridMetrics({ requestedColumns, requestedRowHeight, gap });
  const rowCount = countRows(items.length, columnCount);

  // oxlint-disable-next-line react/incompatible-library -- only matters under React Compiler, which this app does not use.
  const virtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => parentRef.current,
    estimateSize: () => rowHeight,
    overscan: 3,
  });

  // Row sizes are cached by the virtualizer, so drop them when the row height changes (resize).
  // Rows measured from their content update themselves.
  React.useEffect(() => {
    if (requestedRowHeight === undefined) virtualizer.measure();
  }, [virtualizer, requestedRowHeight, rowHeight]);

  return (
    <ScrollArea
      viewportRef={parentRef}
      className={className}
      // The padding leaves room for the hover zoom of the cards; the negative margin cancels it out.
      style={{ margin: "-32px -24px", padding: "32px", ...style }}
      viewportProps={{ style: { contain: "strict" } }}
    >
      <GridRows
        {...props}
        gridRef={gridRef}
        virtualizer={virtualizer as Virtualizer<any, Element>}
        columnCount={columnCount}
        columnGap={columnGap}
        rowCount={rowCount}
      />
    </ScrollArea>
  );
}

/**
 * A virtualized grid for long lists: only the rows near the screen are rendered, and the next page is fetched
 * when the end comes near.
 *
 * By default the grid is as long as its content and the page scrolls. Pass `style.height` where the page cannot
 * scroll it, e.g. in a modal or a tier section; the grid then scrolls on its own. `ref` points at that inner
 * scroll container and stays empty otherwise.
 */
export const VirtualGridList = React.forwardRef(function VirtualGridListComponent<T>(
  props: VirtualGridListProps<T>,
  ref: React.ForwardedRef<HTMLDivElement>,
) {
  return props.style?.height === undefined ? <PageGrid {...props} /> : <BoxedGrid {...props} viewportRef={ref} />;
}) as <T>(props: VirtualGridListProps<T> & { ref?: React.ForwardedRef<HTMLDivElement> }) => React.ReactElement;
