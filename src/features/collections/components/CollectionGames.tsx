import { ActionIcon, Skeleton, Stack, Text } from "@mantine/core";
import { IconDeviceGamepad2, IconTrash } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { Collection, CollectionItem, GameList, ModeEnum } from "@/client";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { GridList } from "@/components/ui/GridList";
import ItemOverlay from "@/components/ui/ItemOverlay";
import { PaginatedTable } from "@/components/ui/PaginatedTable";
import { Panel } from "@/components/ui/Panel";
import { VirtualGridList } from "@/components/ui/VirtualGridList";
import { useCurrentUserId } from "@/features/auth";
import { ActiveFilterChips } from "@/features/games/components/ActiveFilterChips";
import { CardStatusControl } from "@/features/games/components/CardStatusControl";
import { GameFilterDrawer } from "@/features/games/components/GameFilterDrawer";
import { GameListModal } from "@/features/games/components/GameListModal";
import { GameListNote } from "@/features/games/components/GameListNote";
import { GamePreviewDrawer } from "@/features/games/components/GamePreviewDrawer";
import { GamesToolbar } from "@/features/games/components/GamesToolbar";
import { OwnedBadge } from "@/features/games/components/OwnedBadge";
import { useGamePreview } from "@/features/games/hooks/useGamePreview";
import { useMyGameListEntries } from "@/features/games/hooks/useMyGameListEntries";
import { useTitleParam } from "@/features/games/hooks/useTitleParam";
import { NO_GAME_FILTERS, pickGameFilters } from "@/features/games/utils/gameFilterParams";
import IGDBImageSize, { getIGDBImageURL } from "@/features/games/utils/IGDBIntegration";
import { cleanGameFilters } from "@/features/games/utils/searchFilters";
import { useUrlState } from "@/hooks/useUrlState";
import { useListViewStore } from "@/lib/listViewStore";
import { GRID_BOX_STYLE } from "@/utils/gridLayout";

import { useCollectionItemsInfiniteQuery, useCollectionItemsQuery } from "../hooks/useCollectionQueries";
import {
  COLLECTION_GAMES_COLUMN_ORDERINGS,
  type CollectionGamesOrdering,
  DEFAULT_COLLECTION_GAMES_ORDERING,
  getCollectionGamesOrderings,
  resolveCollectionGamesOrdering,
} from "../utils/collectionGamesOrdering";
import { createCollectionItemColumns } from "./collectionItemColumns";

const COLUMN_COUNT = 7;
const SKELETON_KEYS = Array.from({ length: 14 }, (_, index) => `skeleton-${index}`);
const NO_ITEMS: CollectionItem[] = [];

interface CollectionGameCardProps {
  item: CollectionItem;
  /** The viewer's list entry for this game; null when it is not on their list, undefined while not known. */
  myEntry?: GameList | null;
  showAddedBy: boolean;
  onPreview: (gameId: number) => void;
  onEditEntry: (gameId: number) => void;
  /** Omit when the viewer may not change the collection. */
  onRemove?: (itemId: number, gameTitle: string) => void;
}

function CollectionGameCard({
  item,
  myEntry,
  showAddedBy,
  onPreview,
  onEditEntry,
  onRemove,
}: Readonly<CollectionGameCardProps>): React.JSX.Element {
  const { t } = useTranslation("collections");
  const { game } = item;
  const isOwned = !!myEntry && myEntry.owned_on.length > 0;

  return (
    <ItemOverlay
      name={game.title}
      itemPageUrl={`/game/${game.id}/${game.slug}`}
      onPreview={() => onPreview(game.id)}
      itemCoverUrl={game.cover_image_id ? getIGDBImageURL(game.cover_image_id, IGDBImageSize.COVER_BIG_264_374) : null}
      gameType={game.game_type}
      releaseDate={game.release_date}
      meta={showAddedBy && item.added_by ? `${t("detail.addedByLabel")} ${item.added_by.username}` : undefined}
      rating={myEntry?.score}
      markers={
        myEntry &&
        (isOwned || myEntry.description) && (
          <>
            {isOwned && <OwnedBadge />}
            <GameListNote gameListItem={myEntry} isOwner />
          </>
        )
      }
      actionSlot={
        myEntry !== undefined && (
          <CardStatusControl
            gameId={game.id}
            title={game.title}
            entry={myEntry}
            onEdit={myEntry ? () => onEditEntry(game.id) : undefined}
          />
        )
      }
      revealedActionSlot={
        onRemove && (
          <ActionIcon
            variant="filled"
            color="error"
            size="md"
            radius="xl"
            aria-label={t("detail.table.removeNamed", { title: game.title })}
            onClick={() => onRemove(item.id, game.title)}
            style={{ position: "absolute", bottom: 12, right: 12, boxShadow: "0 4px 6px rgba(0,0,0,0.3)" }}
          >
            <IconTrash size={16} />
          </ActionIcon>
        )
      }
    />
  );
}

interface CollectionGamesProps {
  collection: Collection;
  canEdit: boolean;
  onRemove: (itemId: number, gameTitle: string) => void;
  /** The window for adding games shows the `preview` of the address itself while it is open. */
  isPreviewPaused: boolean;
}

/**
 * The games of a normal collection, with the same search, sort, filters and preview as other lists of games. Status,
 * score, "owned" and note come from the list of whoever is looking at the collection, not from its owner's.
 */
export function CollectionGames({
  collection,
  canEdit,
  onRemove,
  isPreviewPaused,
}: Readonly<CollectionGamesProps>): React.JSX.Element {
  const { t } = useTranslation("collections");
  const { t: tGames } = useTranslation("games");
  const isSignedIn = !!useCurrentUserId();
  const renderMode = useListViewStore(state => state.mode);
  const { search, update } = useUrlState();
  const { titleInput, setTitleInput, title } = useTitleParam();
  const [areFiltersOpen, setAreFiltersOpen] = React.useState(false);
  const [editingGameId, setEditingGameId] = React.useState<number | null>(null);

  const page = typeof search.page === "number" ? search.page : 1;
  const ordering = resolveCollectionGamesOrdering(search.ordering, isSignedIn);
  const gameFilters = pickGameFilters(search);
  const activeFilterCount = Object.keys(gameFilters).length;
  const isNarrowed = activeFilterCount > 0 || !!title;
  const queryFilters = { ...gameFilters, title, ordering };

  const listQuery = useCollectionItemsInfiniteQuery(collection.id, queryFilters, {
    enabled: renderMode === "infinite",
  });
  const tableQuery = useCollectionItemsQuery(collection.id, page, queryFilters, { enabled: renderMode === "table" });
  const { error, refetch } = renderMode === "table" ? tableQuery : listQuery;
  const resultCount = renderMode === "table" ? tableQuery.data?.count : listQuery.data?.pages[0]?.count;

  const listItems = React.useMemo(
    () => listQuery.data?.pages.flatMap(resultPage => resultPage.results) ?? NO_ITEMS,
    [listQuery.data],
  );
  const items = renderMode === "table" ? (tableQuery.data?.results ?? NO_ITEMS) : listItems;
  const games = React.useMemo(() => items.map(item => item.game), [items]);
  const myEntries = useMyGameListEntries(React.useMemo(() => games.map(game => game.id), [games]));

  const { previewId, openPreview, showOtherPreview, closePreview } = useGamePreview({
    games,
    hasNextPage: renderMode === "infinite" && listQuery.hasNextPage,
    isFetchingNextPage: listQuery.isFetchingNextPage,
    fetchNextPage: listQuery.fetchNextPage,
  });

  const showAddedBy = collection.mode === ModeEnum.C;
  const columns = React.useMemo(
    () =>
      createCollectionItemColumns({
        t,
        tGames,
        canEdit,
        showAddedBy,
        showMyEntry: isSignedIn,
        onPreview: openPreview,
        onEditEntry: setEditingGameId,
        onRemove,
      }),
    [t, tGames, canEdit, showAddedBy, isSignedIn, openPreview, onRemove],
  );

  const orderingLabels: Record<CollectionGamesOrdering, string> = {
    order: t("detail.sort.order"),
    "-created_at": tGames("filter.addedDesc"),
    title: tGames("filter.titleAsc"),
    "-title": tGames("filter.titleDesc"),
    "-my_score": t("detail.sort.myScoreDesc"),
    my_score: t("detail.sort.myScoreAsc"),
    rank_position: tGames("filter.rankPosition"),
    "-rank_position": tGames("filter.rankPositionDesc"),
    "-release_date": t("detail.sort.releaseDateDesc"),
    release_date: t("detail.sort.releaseDateAsc"),
  };
  const setOrdering = (value: string | null) =>
    update({ ordering: value === DEFAULT_COLLECTION_GAMES_ORDERING ? undefined : (value ?? undefined) });

  const clearFilters = () => {
    update({ ...NO_GAME_FILTERS, q: undefined });
    setTitleInput("");
  };

  const renderGames = () => {
    if (error) {
      return <ErrorState onRetry={() => refetch()} />;
    }
    if (renderMode === "table") {
      return (
        <PaginatedTable
          columns={columns}
          data={items.map(item => ({ item, myEntry: myEntries.get(item.game.id) }))}
          count={tableQuery.data?.count ?? 0}
          page={page}
          onPageChange={next => update({ page: next === 1 ? undefined : next }, { keepPage: true })}
          getRowId={row => String(row.item.id)}
          isLoading={tableQuery.isLoading}
          isFetching={tableQuery.isFetching}
          emptyLabel={isNarrowed ? tGames("gameList.noMatch.title") : t("detail.table.empty")}
          sorting={{ value: ordering, onChange: setOrdering, columns: COLLECTION_GAMES_COLUMN_ORDERINGS }}
          onRowClick={row => openPreview(row.item.game.id)}
        />
      );
    }
    if (listQuery.isLoading) {
      return (
        <GridList columnCount={COLUMN_COUNT}>
          {SKELETON_KEYS.map(key => (
            <Skeleton key={key} style={{ aspectRatio: "264/374", width: "100%", borderRadius: "12px" }} />
          ))}
        </GridList>
      );
    }
    if (listItems.length === 0) {
      return isNarrowed ? (
        <Stack align="center" gap={16} py={64}>
          <Text fw={600} fz="lg" c="var(--color-text-900)">
            {tGames("gameList.noMatch.title")}
          </Text>
          <Button variant="light" onClick={clearFilters}>
            {tGames("gameList.noMatch.clear")}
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
      <VirtualGridList
        items={listItems}
        hasNextPage={listQuery.hasNextPage}
        isFetchingNextPage={listQuery.isFetchingNextPage}
        fetchNextPage={listQuery.fetchNextPage}
        columnCount={COLUMN_COUNT}
        renderItem={item => (
          <CollectionGameCard
            key={item.id}
            item={item}
            myEntry={myEntries.get(item.game.id)}
            showAddedBy={showAddedBy}
            onPreview={openPreview}
            onEditEntry={setEditingGameId}
            onRemove={canEdit ? onRemove : undefined}
          />
        )}
      />
    );
  };

  return (
    <Stack gap={20}>
      <GamesToolbar
        title={titleInput}
        onTitleChange={setTitleInput}
        ordering={ordering}
        orderingOptions={getCollectionGamesOrderings(isSignedIn).map(value => ({
          value,
          label: orderingLabels[value],
        }))}
        onOrderingChange={setOrdering}
        activeFilterCount={activeFilterCount}
        onOpenFilters={() => setAreFiltersOpen(true)}
      />

      {isNarrowed && (
        <Stack align="center" gap={12}>
          <ActiveFilterChips
            filters={gameFilters}
            onRemove={key => update({ [key]: undefined })}
            onClearAll={clearFilters}
          />
          {resultCount !== undefined && (
            <Text size="sm" c="dimmed" aria-live="polite">
              {tGames("gameList.resultCount", { count: resultCount })}
            </Text>
          )}
        </Stack>
      )}

      <Panel p={{ base: 12, sm: 24 }} style={GRID_BOX_STYLE}>
        {renderGames()}
      </Panel>

      <GameFilterDrawer
        opened={areFiltersOpen}
        onClose={() => setAreFiltersOpen(false)}
        showOrdering={false}
        datePickerWithinPortal
        initialFilters={gameFilters}
        onSubmitHandlerCallback={data => {
          update({ ...NO_GAME_FILTERS, ...pickGameFilters(cleanGameFilters(data)) });
          setAreFiltersOpen(false);
        }}
      />

      {!isPreviewPaused && (
        <GamePreviewDrawer gameId={previewId} results={games} onShowGame={showOtherPreview} onClose={closePreview} />
      )}

      {editingGameId !== null && <GameListModal gameId={editingGameId} opened onClose={() => setEditingGameId(null)} />}
    </Stack>
  );
}
