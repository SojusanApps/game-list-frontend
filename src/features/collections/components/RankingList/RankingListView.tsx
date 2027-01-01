import { autoScrollWindowForElements } from "@atlaskit/pragmatic-drag-and-drop-auto-scroll/element";
import { SegmentedControl, Skeleton, Stack, Text, VisuallyHidden } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconDeviceGamepad2 } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { type Collection, type CollectionItem, ModeEnum } from "@/client";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { StickyToolbar } from "@/components/ui/StickyToolbar";
import { VirtualList } from "@/components/ui/VirtualList";
import { GameListModal } from "@/features/games/components/GameListModal";
import { GamePreviewDrawer } from "@/features/games/components/GamePreviewDrawer";
import { TitleSearchInput } from "@/features/games/components/TitleSearchInput";
import { useGamePreview } from "@/features/games/hooks/useGamePreview";
import { useMyGameListEntries } from "@/features/games/hooks/useMyGameListEntries";
import { useTitleParam } from "@/features/games/hooks/useTitleParam";

import { useCollectionItemsInfiniteQuery } from "../../hooks/useCollectionQueries";
import { useMoveRankingItem, useSaveRankingNote } from "../../hooks/useRankingMutations";
import { type RankingViewMode, useRankingViewStore } from "../../store/rankingViewStore";
import { RANKING_ITEM_TYPE, SortableRankingRow } from "./SortableRankingRow";

/** Usual height of a row, including the space around it. */
const ROW_HEIGHT: Record<RankingViewMode, number> = { notes: 128, compact: 74 };
const SKELETON_KEYS = ["a", "b", "c", "d", "e"];

const getItemKey = (item: CollectionItem) => item.id;

/** Closing the note of one row must not close another one opened in the meantime. */
function nextEditingNote(current: number | null, itemId: number, isEditing: boolean): number | null {
  if (isEditing) return itemId;
  return current === itemId ? null : current;
}

interface RankingListViewProps {
  collection: Collection;
  canEdit: boolean;
  onRemove: (itemId: number, gameTitle: string) => void;
  /** The window for adding games shows the `preview` of the address itself while it is open. */
  isPreviewPaused: boolean;
}

/**
 * The games of a ranking with the notes on them. Its order is the whole point, so it has a search but no sorting or
 * filters. Status and score come from the list of whoever is looking, as in normal collections.
 */
export function RankingListView({
  collection,
  canEdit,
  onRemove,
  isPreviewPaused,
}: Readonly<RankingListViewProps>): React.JSX.Element {
  const { t } = useTranslation("collections");
  const { t: tGames } = useTranslation("games");
  const viewMode = useRankingViewStore(state => state.mode);
  const setViewMode = useRankingViewStore(state => state.setMode);
  const { titleInput, setTitleInput, title } = useTitleParam();
  const [editingNoteId, setEditingNoteId] = React.useState<number | null>(null);
  const [editingGameId, setEditingGameId] = React.useState<number | null>(null);
  const [announcement, setAnnouncement] = React.useState("");

  const { data, isLoading, error, refetch, isFetchingNextPage, hasNextPage, fetchNextPage } =
    useCollectionItemsInfiniteQuery(collection.id, title ? { title, ordering: "order" } : {});
  const { mutate: moveItem } = useMoveRankingItem(collection.id);
  const { mutateAsync: saveNote } = useSaveRankingNote(collection.id);

  const items = React.useMemo(() => data?.pages.flatMap(page => page.results) ?? [], [data]);
  const games = React.useMemo(() => items.map(item => item.game), [items]);
  const myEntries = useMyGameListEntries(React.useMemo(() => games.map(game => game.id), [games]));
  const { previewId, openPreview, showOtherPreview, closePreview } = useGamePreview({
    games,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  });

  React.useEffect(() => {
    if (!canEdit) return;
    return autoScrollWindowForElements({ canScroll: ({ source }) => source.data.type === RANKING_ITEM_TYPE });
  }, [canEdit]);

  const handleMove = React.useCallback(
    (item: CollectionItem, toRank: number) => {
      const message = t("rankingList.moved", { title: item.game.title, rank: toRank });
      moveItem({ itemId: item.id, toRank });
      setAnnouncement(message);
      // After a long move the row is out of sight, so say where it went.
      if (Math.abs(toRank - (item.rank ?? toRank)) > 1) notifications.show({ message, color: "green" });
    },
    [moveItem, t],
  );
  const handleSaveNote = React.useCallback((itemId: number, note: string) => saveNote({ itemId, note }), [saveNote]);

  const renderList = () => {
    if (error) {
      return <ErrorState onRetry={() => refetch()} />;
    }
    if (isLoading) {
      return (
        <Stack gap={12}>
          {SKELETON_KEYS.map(key => (
            <Skeleton key={key} height={ROW_HEIGHT[viewMode] - 12} radius={16} />
          ))}
        </Stack>
      );
    }
    if (items.length === 0) {
      return title ? (
        <Stack align="center" gap={16} py={64}>
          <Text fw={600} fz="lg" c="var(--color-text-900)">
            {t("rankingList.noMatch")}
          </Text>
          <Button variant="light" onClick={() => setTitleInput("")}>
            {t("rankingList.clearSearch")}
          </Button>
        </Stack>
      ) : (
        <EmptyState
          icon={<IconDeviceGamepad2 size={40} />}
          title={t("detail.noGames")}
          description={t("detail.noGamesDesc")}
        />
      );
    }
    return (
      <VirtualList
        // Row heights differ between the views, so the measured ones are of no use after a switch.
        key={viewMode}
        items={items}
        hasNextPage={hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        fetchNextPage={fetchNextPage}
        itemHeight={ROW_HEIGHT[viewMode]}
        getItemKey={getItemKey}
        renderItem={(item, index) => (
          <SortableRankingRow
            item={item}
            rank={item.rank ?? index + 1}
            total={collection.items_count}
            myEntry={myEntries.get(item.game.id)}
            canEdit={canEdit}
            // A search hides the neighbours, so there is no telling between which games a row would land.
            canDrag={canEdit && !title && editingNoteId !== item.id}
            isCompact={viewMode === "compact"}
            showAddedBy={collection.mode === ModeEnum.C}
            isEditingNote={editingNoteId === item.id}
            onEditingNoteChange={isEditing => setEditingNoteId(current => nextEditingNote(current, item.id, isEditing))}
            onSaveNote={handleSaveNote}
            onMove={handleMove}
            onRemove={onRemove}
            onPreview={openPreview}
            onEditEntry={setEditingGameId}
          />
        )}
      />
    );
  };

  return (
    <Stack gap={20}>
      <StickyToolbar>
        <TitleSearchInput value={titleInput} onChange={setTitleInput} />
        <SegmentedControl
          size="md"
          value={viewMode}
          onChange={value => setViewMode(value as RankingViewMode)}
          aria-label={t("rankingList.viewLabel")}
          data={[
            { value: "notes", label: t("rankingList.viewNotes") },
            { value: "compact", label: t("rankingList.viewCompact") },
          ]}
        />
      </StickyToolbar>

      {title && data && (
        <Text size="sm" c="dimmed" ta="center" aria-live="polite">
          {tGames("gameList.resultCount", { count: data.pages[0]?.count ?? 0 })}
        </Text>
      )}

      {renderList()}

      <VisuallyHidden aria-live="polite">{announcement}</VisuallyHidden>
      {!isPreviewPaused && (
        <GamePreviewDrawer gameId={previewId} results={games} onShowGame={showOtherPreview} onClose={closePreview} />
      )}
      {editingGameId !== null && <GameListModal gameId={editingGameId} opened onClose={() => setEditingGameId(null)} />}
    </Stack>
  );
}
