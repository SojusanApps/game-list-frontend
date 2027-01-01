import { Center, Loader, Group, Stack } from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { keepPreviousData } from "@tanstack/react-query";
import * as React from "react";
import { useTranslation } from "react-i18next";

import type { GameSimpleList } from "@/client/types.gen";
import { ErrorState } from "@/components/ui/ErrorState";
import ItemOverlay from "@/components/ui/ItemOverlay";
import { ListViewModeToggle } from "@/components/ui/ListViewModeToggle";
import { PaginatedTable } from "@/components/ui/PaginatedTable";
import { VirtualGridList } from "@/components/ui/VirtualGridList";
import { useResettableState } from "@/hooks/useResettableState";
import { useListViewStore } from "@/lib/listViewStore";

import { GamePreviewDrawer } from "../../components/GamePreviewDrawer";
import { createGameColumns } from "../../components/gameSearchColumns";
import { useGetGamesInfinite, useGetGamesList } from "../../hooks/gameQueries";
import { useGamePreview } from "../../hooks/useGamePreview";
import { formatISODate, getEndOfMonth } from "../../utils/calendarUtils";
import IGDBImageSize, { getIGDBImageURL } from "../../utils/IGDBIntegration";

const NO_GAMES: GameSimpleList[] = [];

export default function ListView({ onlyMine }: Readonly<{ onlyMine: boolean }>): React.JSX.Element {
  const { t } = useTranslation("games");
  const renderMode = useListViewStore(state => state.mode);

  const [dateAfter, setDateAfter] = React.useState<string | null>(() => formatISODate(new Date()));
  const [dateBefore, setDateBefore] = React.useState<string | null>(() => formatISODate(getEndOfMonth(new Date())));
  // Any change to the filters restarts pagination.
  const [page, setPage] = useResettableState(1, [dateAfter, dateBefore, onlyMine]);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError, refetch } = useGetGamesInfinite(
    {
      // @ts-expect-error generated type doesn't support comma-separated sort values, but API requires them
      ordering: ["release_date,popularity"],
      release_date_after: dateAfter ?? undefined,
      release_date_before: dateBefore ?? undefined,
      tracked: onlyMine || undefined,
    },
    { enabled: renderMode === "infinite" },
  );

  const tableQuery = useGetGamesList(
    {
      // @ts-expect-error generated type doesn't support comma-separated sort values, but API requires them
      ordering: ["release_date,popularity"],
      release_date_after: dateAfter ?? undefined,
      release_date_before: dateBefore ?? undefined,
      tracked: onlyMine || undefined,
      page,
    },
    { enabled: renderMode === "table", placeholderData: keepPreviousData },
  );

  const games = React.useMemo(() => data?.pages.flatMap(resultPage => resultPage.results) ?? [], [data]);
  const shownGames = renderMode === "table" ? (tableQuery.data?.results ?? NO_GAMES) : games;
  const { previewId, openPreview, showOtherPreview, closePreview } = useGamePreview({
    games: shownGames,
    hasNextPage: renderMode === "infinite" && hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  });
  const gameColumns = React.useMemo(() => createGameColumns(t, game => openPreview(game.id)), [t, openPreview]);

  const renderContent = () => {
    if (renderMode === "table") {
      if (tableQuery.isError) {
        return <ErrorState message={t("calendar.listLoadError")} onRetry={() => tableQuery.refetch()} />;
      }

      return (
        <PaginatedTable
          columns={gameColumns}
          data={tableQuery.data?.results ?? []}
          count={tableQuery.data?.count ?? 0}
          page={page}
          onPageChange={setPage}
          getRowId={row => String(row.id)}
          isLoading={tableQuery.isLoading}
          isFetching={tableQuery.isFetching}
          onRowClick={row => openPreview(row.id)}
        />
      );
    }

    if (isLoading) {
      return (
        <Center py="xl">
          <Loader />
        </Center>
      );
    }

    if (isError) {
      return <ErrorState message={t("calendar.listLoadError")} onRetry={() => refetch()} />;
    }

    return (
      <VirtualGridList
        items={games}
        hasNextPage={hasNextPage || false}
        isFetchingNextPage={isFetchingNextPage}
        fetchNextPage={() => {
          if (hasNextPage) {
            fetchNextPage();
          }
        }}
        columnCount={5}
        renderItem={(game: GameSimpleList) => (
          <ItemOverlay
            key={game.id}
            itemPageUrl={`/game/${game.id}/${game.slug}`}
            onPreview={() => openPreview(game.id)}
            itemCoverUrl={
              game.cover_image_id ? getIGDBImageURL(game.cover_image_id, IGDBImageSize.COVER_BIG_264_374) : null
            }
            name={game.title}
            variant="cover"
            gameType={game.game_type}
            releaseDate={game.release_date ?? null}
            showFullReleaseDate={true}
            rating={game.average_score}
          />
        )}
      />
    );
  };

  return (
    <Stack gap={24}>
      <Group justify="space-between" align="flex-end">
        <Group>
          <DateInput
            label={t("calendar.fromDate")}
            description={t("calendar.fromDateDesc")}
            placeholder={t("calendar.pickDate")}
            value={dateAfter}
            onChange={setDateAfter}
            clearable
            valueFormat="YYYY-MM-DD"
          />
          <DateInput
            label={t("calendar.toDate")}
            description={t("calendar.toDateDesc")}
            placeholder={t("calendar.pickDate")}
            value={dateBefore}
            onChange={setDateBefore}
            clearable
            valueFormat="YYYY-MM-DD"
          />
        </Group>
        <ListViewModeToggle />
      </Group>
      {renderContent()}
      <GamePreviewDrawer gameId={previewId} results={shownGames} onShowGame={showOtherPreview} onClose={closePreview} />
    </Stack>
  );
}
