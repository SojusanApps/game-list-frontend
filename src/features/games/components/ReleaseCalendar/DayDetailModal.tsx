import { Loader, Center, Text, Group, Box } from "@mantine/core";
import { keepPreviousData } from "@tanstack/react-query";
import * as React from "react";
import { useTranslation } from "react-i18next";

import type { GameSimpleList } from "@/client/types.gen";
import { AppModal } from "@/components/ui/AppModal";
import ItemOverlay from "@/components/ui/ItemOverlay";
import { ListViewModeToggle } from "@/components/ui/ListViewModeToggle";
import { PaginatedTable } from "@/components/ui/PaginatedTable";
import { VirtualGridList } from "@/components/ui/VirtualGridList";
import { useResettableState } from "@/hooks/useResettableState";
import { useListViewStore } from "@/lib/listViewStore";
import { formatDisplayDate } from "@/utils/dateUtils";

import { GamePreviewDrawer } from "../../components/GamePreviewDrawer";
import { createGameColumns } from "../../components/gameSearchColumns";
import { useGetGamesInfinite, useGetGamesList } from "../../hooks/gameQueries";
import { useGamePreview } from "../../hooks/useGamePreview";
import IGDBImageSize, { getIGDBImageURL } from "../../utils/IGDBIntegration";
import { MODAL_UNDER_PREVIEW_Z_INDEX } from "../../utils/previewGames";

interface DayDetailModalProps {
  opened: boolean;
  onClose: () => void;
  dateStr: string; // YYYY-MM-DD
  /** Limits the day to games the user follows or plans to play. */
  onlyMine: boolean;
}

const NO_GAMES: GameSimpleList[] = [];

export default function DayDetailModal({
  opened,
  onClose,
  dateStr,
  onlyMine,
}: Readonly<DayDetailModalProps>): React.JSX.Element {
  const { t } = useTranslation("games");
  const renderMode = useListViewStore(state => state.mode);
  const [page, setPage] = useResettableState(1, [dateStr, opened]);

  const { data, isLoading, isError, hasNextPage, isFetchingNextPage, fetchNextPage } = useGetGamesInfinite(
    {
      release_date_after: dateStr,
      release_date_before: dateStr,
      tracked: onlyMine || undefined,
      ordering: "popularity",
    },
    { enabled: opened && renderMode === "infinite" },
  );

  const tableQuery = useGetGamesList(
    {
      release_date_after: dateStr,
      release_date_before: dateStr,
      tracked: onlyMine || undefined,
      ordering: "popularity",
      page,
    },
    { enabled: opened && renderMode === "table", placeholderData: keepPreviousData },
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
        return <Text c="var(--color-danger-text)">{t("calendar.dayFailedToLoad")}</Text>;
      }

      return (
        <Box style={{ maxHeight: "60vh", overflowY: "auto" }}>
          <PaginatedTable
            columns={gameColumns}
            data={tableQuery.data?.results ?? []}
            count={tableQuery.data?.count ?? 0}
            page={page}
            onPageChange={setPage}
            getRowId={row => String(row.id)}
            isLoading={tableQuery.isLoading}
            isFetching={tableQuery.isFetching}
            emptyLabel={t("calendar.dayNoReleases")}
            onRowClick={row => openPreview(row.id)}
          />
        </Box>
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
      return <Text c="var(--color-danger-text)">{t("calendar.dayFailedToLoad")}</Text>;
    }
    if (games.length === 0) {
      return (
        <Text c="dimmed" ta="center" py="xl">
          {t("calendar.dayNoReleases")}
        </Text>
      );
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
        gap={6}
        style={{ height: "60vh", margin: 0, padding: "16px" }}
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
            rating={game.average_score}
          />
        )}
      />
    );
  };

  return (
    <>
      <AppModal
        opened={opened}
        zIndex={MODAL_UNDER_PREVIEW_Z_INDEX}
        closeOnEscape={previewId === undefined}
        onClose={onClose}
        title={
          <>
            {t("calendar.releasesFor")}{" "}
            <Text span inherit c="var(--color-link)">
              {formatDisplayDate(dateStr)}
            </Text>
          </>
        }
        size="1200px"
        centered
        bodyPadding={0}
      >
        <Group justify="flex-end" px={16} pt={16}>
          <ListViewModeToggle />
        </Group>
        {renderContent()}
      </AppModal>
      <GamePreviewDrawer gameId={previewId} results={shownGames} onShowGame={showOtherPreview} onClose={closePreview} />
    </>
  );
}
