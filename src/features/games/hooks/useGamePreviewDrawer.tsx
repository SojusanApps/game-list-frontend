import * as React from "react";

import { GamePreviewDrawer } from "../components/GamePreviewDrawer";
import { type PreviewGame, uniquePreviewGames } from "../utils/previewGames";
import { useGamePreview } from "./useGamePreview";

/** Opens the preview of a game; "previous" and "next" step through `games`, the group it was clicked in. */
export type OpenGamePreview = (gameId: number, games: readonly PreviewGame[]) => void;

/**
 * The game preview for a page with several separate groups of games. Render `previewDrawer` once on the page. A page
 * with a single list uses `useGamePreview` instead, which also loads more of the list while stepping through it.
 */
export function useGamePreviewDrawer({
  renderAction,
}: Pick<React.ComponentProps<typeof GamePreviewDrawer>, "renderAction"> = {}): {
  previewId: number | undefined;
  openPreview: OpenGamePreview;
  previewDrawer: React.JSX.Element;
} {
  const [games, setGames] = React.useState<PreviewGame[]>([]);
  const { previewId, openPreview: open, showOtherPreview, closePreview } = useGamePreview({ games });

  const openPreview = React.useCallback<OpenGamePreview>(
    (gameId, siblings) => {
      setGames(uniquePreviewGames(siblings));
      open(gameId);
    },
    [open],
  );

  return {
    previewId,
    openPreview,
    previewDrawer: (
      <GamePreviewDrawer
        gameId={previewId}
        results={games}
        onShowGame={showOtherPreview}
        onClose={closePreview}
        renderAction={renderAction}
      />
    ),
  };
}
