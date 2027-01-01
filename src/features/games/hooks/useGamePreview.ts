import { useNavigate, useRouter, useSearch } from "@tanstack/react-router";
import * as React from "react";

import { fireAndForget } from "@/utils/promiseUtils";

import { gamePreviewSearchShape } from "../utils/previewGames";

/** Stepping through previews loads more results once this few are left. */
const PREVIEW_LOAD_AHEAD = 3;

type LooseNavigate = (options: {
  replace?: boolean;
  resetScroll: boolean;
  search: (previous: Record<string, unknown>) => Record<string, unknown>;
}) => Promise<void>;

interface UseGamePreviewArgs {
  /** The games the user can step through, in the order they are shown. */
  games: readonly { id: number }[];
  /** For a list that loads as it scrolls: fetches more when the preview gets close to its end. */
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  fetchNextPage?: () => unknown;
}

/** State of a page's `GamePreviewDrawer`, kept in the `preview` URL param so Back closes it and it can be shared. */
export function useGamePreview({ games, hasNextPage, isFetchingNextPage, fetchNextPage }: UseGamePreviewArgs) {
  const { preview: previewParam } = useSearch({ strict: false }) as { preview?: unknown };
  // The router keeps the raw value of a param that the route's schema dropped, so a broken address is checked here.
  const preview = gamePreviewSearchShape.preview.safeParse(previewParam).data;
  const navigate = useNavigate() as unknown as LooseNavigate;
  const router = useRouter();
  // Whether the entry before this one in the history is the same page without the preview.
  const [isOpenedHere, setIsOpenedHere] = React.useState(false);

  const setPreview = React.useCallback(
    (gameId: number | undefined, replace: boolean) =>
      fireAndForget(navigate({ search: prev => ({ ...prev, preview: gameId }), replace, resetScroll: false })),
    [navigate],
  );

  const openPreview = React.useCallback(
    (gameId: number) => {
      setIsOpenedHere(true);
      setPreview(gameId, false);
    },
    [setPreview],
  );

  // Replaces the entry, so Back closes the preview however many games were looked at.
  const showOtherPreview = (gameId: number) => setPreview(gameId, true);

  const closePreview = () => {
    if (isOpenedHere) {
      // The same as the Back button, so closing a preview leaves nothing behind in the history.
      router.history.back();
      return;
    }
    setPreview(undefined, true);
  };

  const index = games.findIndex(game => game.id === preview);
  const needsMore = index !== -1 && index >= games.length - PREVIEW_LOAD_AHEAD;
  React.useEffect(() => {
    if (needsMore && hasNextPage && !isFetchingNextPage) {
      fetchNextPage?.();
    }
  }, [needsMore, hasNextPage, isFetchingNextPage, fetchNextPage]);

  return { previewId: preview, openPreview, showOtherPreview, closePreview };
}
