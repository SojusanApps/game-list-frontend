import { Box, Group, Loader, Text } from "@mantine/core";
import { IconCircleCheck, IconSearchOff } from "@tabler/icons-react";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { EmptyState } from "@/components/ui/EmptyState";
import { useScrollMargin } from "@/hooks/useScrollMargin";

interface VirtualListProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  fetchNextPage?: () => void;
  className?: string;
  style?: React.CSSProperties;
  /** Expected height of an item, in px. Rendered items are measured, so they may differ in height. */
  itemHeight?: number;
  overscan?: number;
  getItemKey?: (item: T, index: number) => React.Key;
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

/**
 * A virtualized vertical list as long as its content, so the page scrolls it. Only the items near the screen are
 * rendered, and the next page is fetched when the end comes near.
 */
export function VirtualList<T>({
  items,
  renderItem,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  className,
  style,
  itemHeight = 120,
  overscan = 5,
  getItemKey,
}: Readonly<VirtualListProps<T>>): React.JSX.Element {
  const listRef = React.useRef<HTMLDivElement>(null);
  const scrollMargin = useScrollMargin(listRef);
  const { t } = useTranslation("common");

  const itemCount = items.length > 0 ? items.length + 1 : 0;

  // Sizes are remembered by key, so an item that moves to another place keeps its measured height.
  const getRowKey = React.useCallback(
    (index: number): React.Key => {
      const item = items[index];
      if (index >= items.length || item === undefined) return "trailing";
      return getItemKey ? getItemKey(item, index) : index;
    },
    [items, getItemKey],
  );

  // oxlint-disable-next-line react/incompatible-library -- only matters under React Compiler, which this app does not use.
  const virtualizer = useWindowVirtualizer({
    count: itemCount,
    estimateSize: () => itemHeight,
    overscan,
    scrollMargin,
    getItemKey: getRowKey as (index: number) => string | number,
  });

  const virtualItems = virtualizer.getVirtualItems();

  React.useEffect(() => {
    if (virtualItems.length === 0 || !hasNextPage || isFetchingNextPage || !fetchNextPage) {
      return;
    }

    const lastVirtualItem = virtualItems.at(-1);
    if (lastVirtualItem && lastVirtualItem.index >= itemCount - 2) {
      fetchNextPage();
    }
  }, [virtualItems, hasNextPage, isFetchingNextPage, fetchNextPage, itemCount]);

  return (
    <Box className={className} style={style}>
      <Box
        ref={listRef}
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          width: "100%",
          position: "relative",
        }}
      >
        {virtualItems.map(virtualItem => {
          const isLoaderRow = virtualItem.index >= items.length;
          const item = isLoaderRow ? null : items[virtualItem.index];

          return (
            <Box
              key={virtualItem.key as React.Key}
              ref={virtualizer.measureElement}
              data-index={virtualItem.index}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                transform: `translateY(${virtualItem.start - scrollMargin}px)`,
              }}
            >
              {isLoaderRow ? (
                <Group justify="center" align="center" style={{ paddingBlock: "16px" }}>
                  {renderTrailingContent(isFetchingNextPage, hasNextPage, t("endOfResults"))}
                </Group>
              ) : (
                item && renderItem(item, virtualItem.index)
              )}
            </Box>
          );
        })}
      </Box>
      {items.length === 0 && !isFetchingNextPage && (
        <EmptyState icon={<IconSearchOff size={40} />} title={t("noResults")} description={t("noResultsDescription")} />
      )}
    </Box>
  );
}
