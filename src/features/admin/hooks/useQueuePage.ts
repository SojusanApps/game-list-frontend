import * as React from "react";

import { derivePageCount, LIST_PAGE_SIZE } from "@/components/ui/PaginatedTable";
import { useUrlState } from "@/hooks/useUrlState";
import { ApiError } from "@/utils/apiUtils";
import StatusCode from "@/utils/StatusCode";

/** The page to show instead of one that no longer exists: the last one known, or the one before. */
export function getFallbackPage(page: number, lastKnownPages?: number): number {
  return Math.max(1, Math.min(page - 1, lastKnownPages ?? 1));
}

interface QueueQuery {
  data?: { count: number };
  error: unknown;
}

/**
 * The page of a review queue, kept in the URL. Reviewing the last items of the last page makes that page
 * disappear (the API answers 404), so the queue then moves to the last page that still exists.
 */
export function useQueuePage(page: number, { data, error }: QueueQuery) {
  const { update } = useUrlState();
  const totalPages = derivePageCount({ count: data?.count, pageSize: LIST_PAGE_SIZE, page });
  const [knownPages, setKnownPages] = React.useState<number>();
  if (data && knownPages !== totalPages) {
    setKnownPages(totalPages);
  }
  const isMissingPage = page > 1 && error instanceof ApiError && error.status === StatusCode.NOT_FOUND;

  const setPage = React.useCallback(
    (next: number) => update({ page: next === 1 ? undefined : next }, { keepPage: true }),
    [update],
  );

  React.useEffect(() => {
    if (isMissingPage) {
      setPage(getFallbackPage(page, knownPages));
    }
  }, [isMissingPage, knownPages, page, setPage]);

  return { totalPages, setPage, isMissingPage };
}
