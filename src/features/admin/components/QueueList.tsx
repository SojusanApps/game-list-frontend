import { Group, Kbd, Skeleton, Stack, Text } from "@mantine/core";
import { IconChecks } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { PaginationControls } from "@/components/ui/PaginatedTable";
import { cn } from "@/utils/cn";

import { useQueuePage } from "../hooks/useQueuePage";
import { useQueueShortcuts } from "../hooks/useQueueShortcuts";

import styles from "./QueueList.module.css";

const SKELETON_KEYS = ["first", "second", "third"];

interface QueueListProps<T extends { id: number }> {
  query: {
    data?: { count: number; results: T[] };
    error: unknown;
    isLoading: boolean;
    isFetching: boolean;
    isPlaceholderData: boolean;
    refetch: () => Promise<unknown>;
  };
  page: number;
  renderItem: (item: T) => React.ReactNode;
  emptyTitle: string;
  emptyDescription?: string;
  /** Rows of one table instead of separate cards. */
  dense?: boolean;
  /** Whether the rows can be selected, for the shortcut hint. */
  selectable?: boolean;
  /** Above the rows, on the same line as the number of results. */
  header?: React.ReactNode;
}

/** The items of a review queue: loading, empty and error states, keyboard shortcuts and pages. */
export function QueueList<T extends { id: number }>({
  query,
  page,
  renderItem,
  emptyTitle,
  emptyDescription,
  dense = false,
  selectable = false,
  header,
}: Readonly<QueueListProps<T>>): React.JSX.Element {
  const { t } = useTranslation("admin");
  const items = query.data?.results ?? [];
  const { totalPages, setPage, isMissingPage } = useQueuePage(page, query);
  const { containerRef, activeIndex, setActiveIndex } = useQueueShortcuts(items.length);

  if (query.isLoading || isMissingPage) {
    return (
      <Stack gap={12} aria-busy>
        {SKELETON_KEYS.map(key => (
          <Skeleton key={key} h={dense ? 56 : 180} radius="lg" />
        ))}
      </Stack>
    );
  }
  if (query.error && !query.data) {
    return <ErrorState onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;
  }
  if (items.length === 0) {
    return <EmptyState icon={<IconChecks size={40} />} title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <Stack gap={12} style={{ scrollMarginTop: 160 }}>
      <Group justify="space-between" gap={12} mih={32}>
        <Group gap={16}>
          {header}
          <Text fz="sm" c="var(--color-text-600)">
            {t("queue.results", { count: query.data?.count ?? 0 })}
          </Text>
        </Group>
        <Group gap={12} visibleFrom="md" fz="xs" c="var(--color-text-600)">
          <span>
            <Kbd size="xs">J</Kbd> <Kbd size="xs">K</Kbd> {t("queue.shortcuts.move")}
          </span>
          <span>
            <Kbd size="xs">A</Kbd> {t("queue.shortcuts.accept")}
          </span>
          <span>
            <Kbd size="xs">R</Kbd> {t("queue.shortcuts.reject")}
          </span>
          {selectable && (
            <span>
              <Kbd size="xs">X</Kbd> {t("queue.shortcuts.select")}
            </span>
          )}
        </Group>
      </Group>
      <div
        ref={containerRef}
        className={cn(styles.list, dense && styles.dense, query.isPlaceholderData && styles.stale)}
      >
        {items.map((item, index) => (
          <div
            key={item.id}
            className={styles.row}
            data-queue-row
            data-active={index === activeIndex || undefined}
            tabIndex={-1}
            onFocus={() => setActiveIndex(index)}
          >
            {renderItem(item)}
          </div>
        ))}
      </div>
      <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
    </Stack>
  );
}
