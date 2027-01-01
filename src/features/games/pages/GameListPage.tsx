import { Box, Group, Menu, Skeleton, Stack, Text, Title, ActionIcon, Tooltip } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconDice5, IconDots, IconDownload, IconEdit, IconUpload } from "@tabler/icons-react";
import { keepPreviousData } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation, Trans } from "react-i18next";

import { GameList, GameListStatusEnum } from "@/client";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { GridList } from "@/components/ui/GridList";
import ItemOverlay from "@/components/ui/ItemOverlay";
import { PageMeta } from "@/components/ui/PageMeta";
import { PageShell } from "@/components/ui/PageShell";
import { PaginatedTable } from "@/components/ui/PaginatedTable";
import { Panel } from "@/components/ui/Panel";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { VirtualGridList } from "@/components/ui/VirtualGridList";
import { useIsOwner } from "@/features/auth";
import { useGetUserDetails } from "@/features/users/hooks/userQueries";
import { useUrlState } from "@/hooks/useUrlState";
import { useListViewStore } from "@/lib/listViewStore";
import { GRID_BOX_STYLE } from "@/utils/gridLayout";
import { formatMeanScore } from "@/utils/ratingUtils";

import { exportGameList } from "../api/game";
import { ActiveFilterChips, type ActiveFilterKey } from "../components/ActiveFilterChips";
import { GameFilterDrawer } from "../components/GameFilterDrawer";
import { createGameListColumns } from "../components/gameListColumns";
import { GameListModal } from "../components/GameListModal";
import { GameListNote } from "../components/GameListNote";
import { GameListStatusTabs } from "../components/GameListStatusTabs";
import { GamePreviewDrawer } from "../components/GamePreviewDrawer";
import type { ValidationSchema as GameSearchFilterSchema } from "../components/GameSearchFilter";
import { GamesToolbar } from "../components/GamesToolbar";
import { OwnedBadge } from "../components/OwnedBadge";
import { RandomPtpModal } from "../components/RandomPtpModal";
import { useGetGameListsList } from "../hooks/gameQueries";
import { useGameListInfiniteQuery, GameListGameFilters } from "../hooks/useGameListQueries";
import { useGamePreview } from "../hooks/useGamePreview";
import { useTitleParam } from "../hooks/useTitleParam";
import { NO_GAME_FILTERS, pickGameFilters } from "../utils/gameFilterParams";
import {
  buildGameListFilters,
  countActiveGameListFilters,
  DEFAULT_GAME_LIST_ORDERING,
  GAME_LIST_COLUMN_ORDERINGS,
  isGameListOrdering,
} from "../utils/gameListOrdering";
import IGDBImageSize, { getIGDBImageURL } from "../utils/IGDBIntegration";
import { entriesToPreviewGames } from "../utils/previewGames";

interface GameListItemProps {
  gameListItem: GameList;
  isOwner: boolean;
  ownerUsername?: string;
  /** Off when the list is already limited to one status. */
  showStatus: boolean;
  onPreview: (gameId: number) => void;
  onEdit: (gameListItem: GameList) => void;
}

const GameListGridItem = React.memo(
  ({ gameListItem, isOwner, ownerUsername, showStatus, onPreview, onEdit }: GameListItemProps) => {
    const { t } = useTranslation("games");
    const isOwned = gameListItem.owned_on.length > 0;
    return (
      <ItemOverlay
        name={gameListItem.title}
        itemPageUrl={`/game/${gameListItem.game_id}/${gameListItem.game_slug}`}
        onPreview={() => onPreview(gameListItem.game_id)}
        itemCoverUrl={getIGDBImageURL(gameListItem.game_cover_image, IGDBImageSize.COVER_BIG_264_374)}
        status={showStatus ? gameListItem.status_code : undefined}
        rating={gameListItem.score}
        markers={
          (isOwned || gameListItem.description) && (
            <>
              {isOwned && <OwnedBadge />}
              <GameListNote gameListItem={gameListItem} isOwner={isOwner} ownerUsername={ownerUsername} />
            </>
          )
        }
        revealedActionSlot={
          isOwner && (
            <ActionIcon
              variant="filled"
              size="md"
              radius="xl"
              aria-haspopup="dialog"
              aria-label={t("gameList.quick.editDetailsFor", { title: gameListItem.title })}
              title={t("gameList.quick.editDetails")}
              onClick={() => onEdit(gameListItem)}
              style={{ position: "absolute", bottom: 12, right: 12, boxShadow: "0 4px 6px rgba(0,0,0,0.3)" }}
            >
              <IconEdit size={16} />
            </ActionIcon>
          )
        }
      />
    );
  },
);
GameListGridItem.displayName = "GameListGridItem";

const NO_ENTRIES: GameList[] = [];

const routeApi = getRouteApi("/game-list/$id/$slug");

export default function GameListPage(): React.JSX.Element {
  const { id } = routeApi.useParams();
  const userId = Number(id);
  const isOwner = useIsOwner(userId);

  const { data: userDetails, isLoading: isUserLoading } = useGetUserDetails(userId);
  const { search, update } = useUrlState();
  const selectedGameStatus = (search.status as GameListStatusEnum | undefined) ?? null;
  const setSelectedGameStatus = (status: GameListStatusEnum | null) => update({ status: status ?? undefined });
  const { t } = useTranslation("games");
  const renderMode = useListViewStore(state => state.mode);
  const [filterDrawerOpen, setFilterDrawerOpen] = React.useState(false);
  const searchSnapshot = JSON.stringify(search);
  const gameFilters = React.useMemo<GameListGameFilters>(() => {
    const current = JSON.parse(searchSnapshot) as Record<string, unknown>;
    return {
      ...pickGameFilters(current),
      ordering: isGameListOrdering(current.ordering) ? current.ordering : DEFAULT_GAME_LIST_ORDERING,
    };
  }, [searchSnapshot]);
  // Replaces every filter at once (the drawer applies them together); `undefined` clears a key from the URL.
  const setGameFilters = (next: GameListGameFilters) =>
    update({
      ...NO_GAME_FILTERS,
      ...next,
      ordering: next.ordering === DEFAULT_GAME_LIST_ORDERING ? undefined : next.ordering,
    });
  const setOrdering = (value: string | null) =>
    update({ ordering: isGameListOrdering(value) && value !== DEFAULT_GAME_LIST_ORDERING ? value : undefined });
  const { titleInput, setTitleInput, title } = useTitleParam();
  const queryFilters = React.useMemo(() => ({ ...gameFilters, title }), [gameFilters, title]);
  // Status, filter and title changes drop `page` from the URL, which restarts pagination.
  const page = typeof search.page === "number" ? search.page : 1;
  const setPage = (next: number) => update({ page: next === 1 ? undefined : next }, { keepPage: true });

  const {
    data: gameListResults,
    error: errorFetchingData,
    refetch,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useGameListInfiniteQuery(userId, selectedGameStatus, queryFilters, { enabled: renderMode === "infinite" });

  const tableQuery = useGetGameListsList(
    { user: String(userId), status: selectedGameStatus ?? undefined, ...queryFilters, page },
    { enabled: renderMode === "table" && !!userId, placeholderData: keepPreviousData },
  );

  const activeFilterCount = countActiveGameListFilters(gameFilters);
  const isNarrowed = activeFilterCount > 0 || !!selectedGameStatus || !!queryFilters.title;
  const resultCount = renderMode === "table" ? tableQuery.data?.count : gameListResults?.pages[0]?.count;

  const handleApplyFilters = (data: GameSearchFilterSchema) => {
    setGameFilters(buildGameListFilters(data));
    setFilterDrawerOpen(false);
  };

  const clearFilters = () => {
    update({ ...NO_GAME_FILTERS, status: undefined, q: undefined });
    setTitleInput("");
  };

  const removeFilter = (key: ActiveFilterKey) => {
    update({ [key]: undefined });
  };

  const [isExporting, setIsExporting] = React.useState(false);
  const handleExport = async () => {
    setIsExporting(true);
    try {
      const data = await exportGameList();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "game-list.json";
      link.click();
      URL.revokeObjectURL(url);
      notifications.show({ message: t("export.success"), color: "green" });
    } catch {
      notifications.show({ message: t("export.failed"), color: "red" });
    } finally {
      setIsExporting(false);
    }
  };

  const [randomModalOpen, setRandomModalOpen] = React.useState(false);
  const [editingEntry, setEditingEntry] = React.useState<GameList | null>(null);

  const pageTitle = isUserLoading
    ? t("gameList.loading")
    : t("gameList.pageTitle", { username: userDetails?.username });

  const allItems = React.useMemo(
    () => gameListResults?.pages.flatMap(resultPage => resultPage.results) ?? NO_ENTRIES,
    [gameListResults],
  );
  const shownItems = renderMode === "table" ? (tableQuery.data?.results ?? NO_ENTRIES) : allItems;
  const games = React.useMemo(() => entriesToPreviewGames(shownItems), [shownItems]);
  const { previewId, openPreview, showOtherPreview, closePreview } = useGamePreview({
    games,
    hasNextPage: renderMode === "infinite" && hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  });

  const listColumns = React.useMemo(
    () =>
      createGameListColumns({
        t,
        isOwner,
        ownerUsername: userDetails?.username,
        onPreview: openPreview,
        onEdit: setEditingEntry,
      }),
    [t, isOwner, userDetails?.username, openPreview],
  );

  const displayError = renderMode === "table" ? tableQuery.error : errorFetchingData;

  const orderingOptions = [
    { value: "title", label: t("filter.titleAsc") },
    { value: "-title", label: t("filter.titleDesc") },
    { value: "-score", label: t("filter.scoreDesc") },
    { value: "score", label: t("filter.scoreAsc") },
    { value: "-created_at", label: t("filter.addedDesc") },
    { value: "created_at", label: t("filter.addedAsc") },
    { value: "-last_modified_at", label: t("filter.modifiedDesc") },
    { value: "last_modified_at", label: t("filter.modifiedAsc") },
    { value: "-playtime", label: t("filter.playtimeDesc") },
    { value: "playtime", label: t("filter.playtimeAsc") },
    { value: "-completed_at", label: t("filter.completedDesc") },
    { value: "completed_at", label: t("filter.completedAsc") },
    { value: "-started_at", label: t("filter.startedDesc") },
    { value: "started_at", label: t("filter.startedAsc") },
  ];

  const renderEmptyState = () => {
    if (isNarrowed) {
      return (
        <Stack align="center" gap={16} py={64}>
          <Text fw={600} fz="lg" c="var(--color-text-900)">
            {t("gameList.noMatch.title")}
          </Text>
          <Button variant="light" onClick={clearFilters}>
            {t("gameList.noMatch.clear")}
          </Button>
        </Stack>
      );
    }
    if (!isOwner) {
      return (
        <Text ta="center" c="dimmed" py={64}>
          {t("gameList.empty.otherUser")}
        </Text>
      );
    }
    return (
      <Stack align="center" gap={16} py={64}>
        <Text fw={700} fz="xl" c="var(--color-text-900)">
          {t("gameList.empty.title")}
        </Text>
        <Text c="dimmed" ta="center" maw={420}>
          {t("gameList.empty.description")}
        </Text>
        <Group>
          <Button component={Link} to="/search">
            {t("gameList.empty.browse")}
          </Button>
          <Button component={Link} to="/import" variant="light">
            {t("gameList.empty.import")}
          </Button>
        </Group>
      </Stack>
    );
  };

  const renderContent = () => {
    if (renderMode === "table") {
      return (
        <PaginatedTable
          columns={listColumns}
          data={tableQuery.data?.results ?? []}
          count={tableQuery.data?.count ?? 0}
          page={page}
          onPageChange={setPage}
          getRowId={row => String(row.id)}
          isLoading={tableQuery.isLoading}
          isFetching={tableQuery.isFetching}
          emptyLabel={t("gameList.table.empty")}
          sorting={{ value: gameFilters.ordering, onChange: setOrdering, columns: GAME_LIST_COLUMN_ORDERINGS }}
          onRowClick={row => openPreview(row.game_id)}
        />
      );
    }

    if (isLoading && !isFetchingNextPage) {
      return (
        <GridList>
          {Array.from({ length: 21 }).map((_, i) => {
            const skeletonKey = `game-skeleton-${i}`;
            return (
              <Skeleton key={skeletonKey} style={{ aspectRatio: "264/374", width: "100%", borderRadius: "12px" }} />
            );
          })}
        </GridList>
      );
    }

    if (allItems.length === 0 && !displayError) {
      return renderEmptyState();
    }

    return (
      <VirtualGridList
        items={allItems}
        hasNextPage={!!hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        fetchNextPage={fetchNextPage}
        renderItem={(gameListItem: GameList) => (
          <GameListGridItem
            key={gameListItem.id}
            gameListItem={gameListItem}
            isOwner={isOwner}
            ownerUsername={userDetails?.username}
            showStatus={!selectedGameStatus}
            onPreview={openPreview}
            onEdit={setEditingEntry}
          />
        )}
      />
    );
  };

  return (
    <PageShell width="wide">
      <PageMeta title={pageTitle} />
      <Stack gap={20}>
        <Stack align="center" gap={20}>
          <Title
            order={1}
            fz={{ base: 30, md: 36 }}
            fw={700}
            c="var(--color-text-900)"
            ta="center"
            style={{ letterSpacing: "-0.025em" }}
          >
            <Trans
              i18nKey="gameList.title"
              ns="games"
              values={{ username: userDetails?.username }}
              components={[<span style={{ color: "var(--color-link)" }} key="username" />]}
            />
          </Title>

          {userDetails && (
            <Group gap={12} justify="center">
              <UserAvatar name={userDetails.username} src={userDetails.gravatar_url} size={40} />
              <Text size="sm" c="dimmed">
                {t("gameList.resultCount", { count: userDetails.game_list_statistics.total })}
                {userDetails.game_list_statistics.mean_score > 0 &&
                  ` · ${t("gameList.stats.mean", { score: formatMeanScore(userDetails.game_list_statistics.mean_score) })}`}
              </Text>
            </Group>
          )}

          <GameListStatusTabs
            value={selectedGameStatus}
            onChange={setSelectedGameStatus}
            statistics={userDetails?.game_list_statistics}
          />
        </Stack>

        <GamesToolbar
          title={titleInput}
          onTitleChange={setTitleInput}
          ordering={gameFilters.ordering ?? DEFAULT_GAME_LIST_ORDERING}
          orderingOptions={orderingOptions}
          onOrderingChange={setOrdering}
          activeFilterCount={activeFilterCount}
          onOpenFilters={() => setFilterDrawerOpen(true)}
        >
          {isOwner && (
            <>
              <Button
                variant="light"
                size="sm"
                leftSection={<IconDice5 size={18} />}
                onClick={() => setRandomModalOpen(true)}
              >
                {t("gameList.pickRandom")}
              </Button>
              <Menu position="bottom-end" shadow="md">
                <Menu.Target>
                  <Tooltip label={t("gameList.moreActions")} withArrow>
                    <ActionIcon
                      variant="light"
                      color="gray"
                      size="lg"
                      radius="md"
                      loading={isExporting}
                      aria-label={t("gameList.moreActions")}
                    >
                      <IconDots size={20} />
                    </ActionIcon>
                  </Tooltip>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Item component={Link} to="/import" leftSection={<IconUpload size={16} />}>
                    {t("import.title")}
                  </Menu.Item>
                  <Menu.Item leftSection={<IconDownload size={16} />} onClick={handleExport}>
                    {t("export.title")}
                  </Menu.Item>
                </Menu.Dropdown>
              </Menu>
            </>
          )}
        </GamesToolbar>

        {isNarrowed && (
          <Stack align="center" gap={12}>
            <ActiveFilterChips filters={gameFilters} onRemove={removeFilter} onClearAll={clearFilters} />
            {resultCount !== undefined && (
              <Text size="sm" c="dimmed" aria-live="polite">
                {t("gameList.resultCount", { count: resultCount })}
              </Text>
            )}
          </Stack>
        )}

        <Panel p={{ base: 12, sm: 24 }} style={GRID_BOX_STYLE}>
          {displayError ? (
            <ErrorState onRetry={() => (renderMode === "table" ? tableQuery.refetch() : refetch())} />
          ) : (
            renderContent()
          )}
        </Panel>
      </Stack>

      <GameFilterDrawer
        opened={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        orderingOptions={orderingOptions}
        orderingClearable={false}
        datePickerWithinPortal
        initialFilters={gameFilters as Record<string, unknown>}
        onSubmitHandlerCallback={handleApplyFilters}
      />

      {isOwner && (
        <RandomPtpModal
          userId={userId}
          opened={randomModalOpen}
          onClose={() => setRandomModalOpen(false)}
          onPreview={openPreview}
          isPreviewOpen={previewId !== undefined}
        />
      )}

      <GamePreviewDrawer gameId={previewId} results={games} onShowGame={showOtherPreview} onClose={closePreview} />

      {editingEntry && (
        <GameListModal
          gameId={editingEntry.game_id}
          entry={editingEntry}
          opened
          onClose={() => setEditingEntry(null)}
        />
      )}
    </PageShell>
  );
}
