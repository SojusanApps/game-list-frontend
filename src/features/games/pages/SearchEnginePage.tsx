import { Box, SegmentedControl, Select, Skeleton, Stack, Text, Title, TextInput } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconSearch, IconSearchOff, IconFilter } from "@tabler/icons-react";
import { InfiniteData } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";

import {
  GameSimpleList,
  Company,
  User,
  PaginatedCompanyList,
  PaginatedGameSimpleListList,
  PaginatedUserList,
} from "@/client";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { GridList } from "@/components/ui/GridList";
import ItemOverlay from "@/components/ui/ItemOverlay";
import { ListViewModeToggle } from "@/components/ui/ListViewModeToggle";
import { PageMeta } from "@/components/ui/PageMeta";
import { PageShell } from "@/components/ui/PageShell";
import { PaginatedTable } from "@/components/ui/PaginatedTable";
import { Panel } from "@/components/ui/Panel";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { VirtualGridList } from "@/components/ui/VirtualGridList";
import { ActiveFilterChips } from "@/features/games/components/ActiveFilterChips";
import { CardStatusControl } from "@/features/games/components/CardStatusControl";
import { GameFilterDrawer } from "@/features/games/components/GameFilterDrawer";
import { GamePreviewDrawer } from "@/features/games/components/GamePreviewDrawer";
import type { ValidationSchema as GameSearchFilterValidationSchema } from "@/features/games/components/GameSearchFilter";
import { useGamePreview } from "@/features/games/hooks/useGamePreview";
import { useMyGameListEntries } from "@/features/games/hooks/useMyGameListEntries";
import { useSearchInfiniteQuery, useSearchQuery, SearchCategory } from "@/features/games/hooks/useSearchQueries";
import {
  GAME_ORDERING_LABEL_KEYS,
  GAME_ORDERING_VALUES,
  RELEVANCE,
  getDefaultSort,
  toOrderingParam,
} from "@/features/games/utils/gameOrdering";
import IGDBImageSize, { getIGDBImageURL } from "@/features/games/utils/IGDBIntegration";
import { cleanGameFilters } from "@/features/games/utils/searchFilters";
import { useListViewStore } from "@/lib/listViewStore";
import { Route } from "@/routes/search";
import { GRID_BOX_STYLE } from "@/utils/gridLayout";

import { createCompanyColumns, createGameColumns, createUserColumns } from "../components/gameSearchColumns";

import styles from "./SearchEnginePage.module.css";

/** A title search never returns more games than this (`CANDIDATE_POOL_SIZE` in the backend's `games/search.py`). */
const TITLE_SEARCH_LIMIT = 200;

const NO_GAMES: GameSimpleList[] = [];

type searchResultsType = PaginatedCompanyList | PaginatedGameSimpleListList | PaginatedUserList | undefined;

type SearchFilterValidatorsType = GameSearchFilterValidationSchema;

/** Company logos are wide and users are few, so only game covers make use of narrow columns. */
function getColumnCount(category: string | null) {
  return category === "games" ? 7 : 5;
}

function DisplaySearchResults({
  selectedCategory,
  searchResults,
  fetchNextPage,
  hasNextPage,
  isFetchingNextPage,
  onPreview,
}: Readonly<{
  selectedCategory: string | null;
  searchResults: InfiniteData<searchResultsType>;
  fetchNextPage: () => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onPreview: (gameId: number) => void;
}>): React.JSX.Element {
  const allItems = React.useMemo(
    () => searchResults.pages.flatMap<GameSimpleList | Company | User>(page => page?.results ?? []),
    [searchResults],
  );
  const gameIds = React.useMemo(
    () => (selectedCategory === "games" ? allItems.map(item => item.id) : []),
    [allItems, selectedCategory],
  );
  const myEntries = useMyGameListEntries(gameIds);

  const renderItem = (item: unknown) => {
    switch (selectedCategory) {
      case "games": {
        const game = item as GameSimpleList;
        return (
          <ItemOverlay
            key={game.id}
            name={game.title}
            itemPageUrl={`/game/${game.id}/${game.slug}`}
            onPreview={() => onPreview(game.id)}
            itemCoverUrl={
              game.cover_image_id ? getIGDBImageURL(game.cover_image_id, IGDBImageSize.COVER_BIG_264_374) : null
            }
            gameType={game.game_type}
            releaseDate={game.release_date}
            rating={game.average_score}
            actionSlot={
              myEntries.has(game.id) && (
                <CardStatusControl gameId={game.id} title={game.title} entry={myEntries.get(game.id)} />
              )
            }
          />
        );
      }
      case "companies": {
        const company = item as Company;
        return (
          <ItemOverlay
            key={company.id}
            variant="logo"
            name={company.name}
            itemPageUrl={`/company/${company.id}/${company.slug}`}
            itemCoverUrl={
              company.company_logo_id ? getIGDBImageURL(company.company_logo_id, IGDBImageSize.COVER_BIG_264_374) : null
            }
          />
        );
      }
      case "users": {
        const user = item as User;
        return (
          <ItemOverlay
            key={user.id}
            name={user.username}
            itemPageUrl={`/profile/${user.id}/${user.slug}`}
            coverSlot={<UserAvatar name={user.username} src={user.gravatar_url} size="fill" />}
            isInactive={user.is_active === false}
          />
        );
      }
      default: {
        return null;
      }
    }
  };

  // Poster cards size their rows from the measured card; only the 3:2 company logos need a fixed height.
  const rowHeight = selectedCategory === "companies" ? 220 : undefined;

  return (
    <VirtualGridList
      items={allItems}
      renderItem={renderItem}
      hasNextPage={hasNextPage}
      isFetchingNextPage={isFetchingNextPage}
      fetchNextPage={fetchNextPage}
      columnCount={getColumnCount(selectedCategory)}
      rowHeight={rowHeight}
    />
  );
}

function getQueryKey(cat: SearchCategory | null) {
  if (cat === "users") return "username";
  if (cat === "companies") return "name";
  return "title";
}

export default function SearchEnginePage(): React.JSX.Element {
  const { t } = useTranslation("games");
  const searchParams = Route.useSearch();
  const navigate = useNavigate({ from: Route.id });

  const selectedCategory = searchParams.category ?? "games";
  const viewMode = useListViewStore(state => state.mode);
  const page = searchParams.page ?? 1;

  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [searchInput, setSearchInput] = React.useState(searchParams.q ?? "");
  const [prevQ, setPrevQ] = React.useState(searchParams.q);

  if (searchParams.q !== prevQ) {
    setPrevQ(searchParams.q);
    setSearchInput(searchParams.q ?? "");
  }

  const { q, page: _page, preview: _preview, ...otherFilters } = searchParams;

  const queryKey = getQueryKey(selectedCategory);

  const filters: Record<string, unknown> = { ...otherFilters };
  delete filters.category; // prevent category from leaking into query object

  if (q?.trim()) {
    filters[queryKey] = q.trim();
  }

  const { category: _category, ordering, ...chipFilters } = otherFilters;
  const activeFilterCount = Object.keys(chipFilters).length;
  const hasActiveGameFilters = activeFilterCount > 0;

  const hasSearched = Boolean(q?.trim()) || Object.keys(otherFilters).length > 0;

  // With nothing searched yet, the Games category shows a browsable grid instead of an empty prompt.
  const isBrowsing = !hasSearched && selectedCategory === "games";
  const queryEnabled = hasSearched || isBrowsing;
  // A title search comes back by relevance; anything else has no natural order, so it follows the ranking.
  const hasRelevance = selectedCategory === "games" && Boolean(q?.trim());
  const queryFilters =
    selectedCategory === "games" && !hasRelevance && !filters.ordering
      ? { ...filters, ordering: "rank_position" }
      : filters;

  const {
    data: searchResults,
    error: errorFetchingData,
    refetch,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useSearchInfiniteQuery(selectedCategory, queryFilters, { enabled: queryEnabled && viewMode === "infinite" });

  const {
    data: pagedData,
    error: pagedError,
    refetch: refetchPaged,
    isLoading: isPagedLoading,
    isFetching: isPagedFetching,
  } = useSearchQuery(selectedCategory, queryFilters, page, { enabled: queryEnabled && viewMode === "table" });

  const previewableGames = React.useMemo(() => {
    if (selectedCategory !== "games") return NO_GAMES;
    return viewMode === "table"
      ? ((pagedData?.results ?? NO_GAMES) as GameSimpleList[])
      : (searchResults?.pages.flatMap(resultsPage => (resultsPage?.results ?? []) as GameSimpleList[]) ?? NO_GAMES);
  }, [selectedCategory, viewMode, pagedData, searchResults]);

  const { previewId, openPreview, showOtherPreview, closePreview } = useGamePreview({
    games: previewableGames,
    hasNextPage: viewMode === "infinite" && hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  });

  const gameColumns = React.useMemo(() => createGameColumns(t, game => openPreview(game.id)), [t, openPreview]);
  const companyColumns = React.useMemo(() => createCompanyColumns(t), [t]);
  const userColumns = React.useMemo(() => createUserColumns(t), [t]);

  // `page` is a table-mode-only concern; drop it from the URL when infinite scroll is active.
  React.useEffect(() => {
    if (viewMode === "infinite" && searchParams.page !== undefined) {
      navigate({ search: prev => ({ ...prev, page: undefined }), replace: true });
    }
  }, [viewMode, searchParams.page, navigate]);

  const setPage = (next: number) => {
    navigate({ search: prev => ({ ...prev, page: next <= 1 ? undefined : next }) });
  };

  const handleHeroSearch = (e?: React.SyntheticEvent) => {
    if (e) e.preventDefault();

    navigate({
      search: prev => ({
        ...prev,
        q: searchInput.trim() || undefined,
        category: selectedCategory,
        page: undefined,
      }),
      replace: true,
    });
  };

  const handleCategoryChange = (catId: SearchCategory) => {
    // Filters only exist for games, so leaving the category drops them; say so instead of doing it silently.
    if (catId !== selectedCategory && hasActiveGameFilters) {
      notifications.show({ message: t("search.filtersCleared") });
    }
    navigate({
      search: prev => ({ q: prev.q, category: catId }),
      replace: true,
    });
  };

  const prepareFiltersForRequest = (data: SearchFilterValidatorsType) => {
    const filterData = cleanGameFilters(data);

    navigate({
      search: prev => ({
        ...filterData,
        q: prev.q,
        category: prev.category,
      }),
      replace: true,
    });
    setDrawerOpen(false);
  };

  const setOrdering = (choice: string | null) => {
    navigate({
      search: prev => ({ ...prev, ordering: toOrderingParam(choice, hasRelevance), page: undefined }),
      replace: true,
    });
  };

  const sortOptions = [
    ...(hasRelevance ? [{ value: RELEVANCE, label: t("filter.relevance") }] : []),
    ...GAME_ORDERING_VALUES.map(value => ({ value, label: t(GAME_ORDERING_LABEL_KEYS[value]) })),
  ];

  const categories = [
    { id: "games", label: t("search.categoryGames") },
    { id: "companies", label: t("search.categoryCompanies") },
    { id: "users", label: t("search.categoryUsers") },
  ] as const;

  const placeholderKeys = {
    games: "search.placeholderGames",
    companies: "search.placeholderCompanies",
    users: "search.placeholderUsers",
  } as const;

  const descKeys = {
    games: "search.readyToExploreDescGames",
    companies: "search.readyToExploreDescCompanies",
    users: "search.readyToExploreDescUsers",
  } as const;

  const resultCount = viewMode === "table" ? pagedData?.count : searchResults?.pages[0]?.count;

  const displayError = viewMode === "table" ? pagedError : errorFetchingData;

  const describeCount = (count: number) =>
    hasRelevance && count >= TITLE_SEARCH_LIMIT
      ? t("search.tooManyResults", { limit: TITLE_SEARCH_LIMIT })
      : t(`search.resultCount.${selectedCategory}`, { count });

  const renderResultsTable = () => {
    const shared = {
      count: pagedData?.count ?? 0,
      page,
      onPageChange: setPage,
      isLoading: isPagedLoading,
      isFetching: isPagedFetching,
      emptyLabel: t("search.noResultsFound"),
    };

    if (selectedCategory === "companies") {
      const rows = (pagedData?.results ?? []) as Company[];
      return (
        <PaginatedTable
          {...shared}
          columns={companyColumns}
          data={rows}
          getRowId={row => String(row.id)}
          onRowClick={row =>
            navigate({ to: "/company/$id/$slug", params: { id: String(row.id), slug: row.slug ?? "" } })
          }
        />
      );
    }

    if (selectedCategory === "users") {
      const rows = (pagedData?.results ?? []) as User[];
      return (
        <PaginatedTable
          {...shared}
          columns={userColumns}
          data={rows}
          getRowId={row => String(row.id)}
          onRowClick={row => navigate({ to: "/profile/$id/$slug", params: { id: String(row.id), slug: row.slug } })}
        />
      );
    }

    const rows = (pagedData?.results ?? []) as GameSimpleList[];
    return (
      <PaginatedTable
        {...shared}
        columns={gameColumns}
        data={rows}
        getRowId={row => String(row.id)}
        onRowClick={row => openPreview(row.id)}
      />
    );
  };

  const renderSearchContent = () => {
    if (displayError) {
      return <ErrorState onRetry={() => (viewMode === "table" ? refetchPaged() : refetch())} />;
    }
    if (!hasSearched && !isBrowsing) {
      return (
        <EmptyState
          icon={<IconSearch size={40} />}
          title={t("search.readyToExplore")}
          description={t(descKeys[selectedCategory])}
        />
      );
    }

    if (viewMode === "table") {
      return renderResultsTable();
    }

    if (isLoading && !isFetchingNextPage) {
      return (
        <GridList columnCount={getColumnCount(selectedCategory)}>
          {Array.from({ length: 21 }).map((_, i) => {
            const skeletonKey = `search-skeleton-${i}`;
            return (
              <Skeleton
                key={skeletonKey}
                style={{
                  width: "100%",
                  borderRadius: "12px",
                  aspectRatio: selectedCategory === "companies" ? "3/2" : "264/374",
                }}
              />
            );
          })}
        </GridList>
      );
    }

    if (searchResults) {
      return (
        <DisplaySearchResults
          selectedCategory={selectedCategory}
          searchResults={searchResults}
          fetchNextPage={fetchNextPage}
          hasNextPage={!!hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
          onPreview={openPreview}
        />
      );
    }

    return <EmptyState icon={<IconSearchOff size={40} />} title={t("search.noResultsFound")} />;
  };

  return (
    <PageShell width="wide">
      <PageMeta title={t("search.title")} />
      <Stack gap={24}>
        <Stack align="center" gap={24}>
          <Title
            order={1}
            fz={{ base: 28, md: 36 }}
            fw={700}
            c="var(--color-text-900)"
            style={{ letterSpacing: "-0.025em" }}
          >
            {t("search.title")}
          </Title>

          <SegmentedControl
            size="md"
            radius="md"
            aria-label={t("search.categoryLabel")}
            className={styles.categoryTabs}
            value={selectedCategory}
            onChange={value => handleCategoryChange(value as SearchCategory)}
            data={categories.map(cat => ({ value: cat.id, label: cat.label }))}
          />

          <Box component="form" onSubmit={handleHeroSearch} className={styles.heroSearchForm}>
            <TextInput
              size="lg"
              placeholder={t(placeholderKeys[selectedCategory])}
              aria-label={t(placeholderKeys[selectedCategory])}
              value={searchInput}
              onChange={e => setSearchInput(e.currentTarget.value)}
              leftSection={<IconSearch size={20} color="var(--color-text-400)" />}
              className={styles.heroSearchInput}
              styles={{
                input: {
                  background: "var(--color-background-100)",
                  border: "1px solid var(--color-background-300)",
                  borderRadius: "12px",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
                },
              }}
            />
            <Button type="submit" size="lg" style={{ borderRadius: "12px", padding: "0 20px" }}>
              {t("search.searchButton")}
            </Button>
          </Box>
        </Stack>

        <GameFilterDrawer
          opened={drawerOpen && selectedCategory === "games"}
          onClose={() => setDrawerOpen(false)}
          showIgdbId
          showOrdering={false}
          datePickerWithinPortal
          initialFilters={otherFilters}
          onSubmitHandlerCallback={prepareFiltersForRequest}
        />

        <GamePreviewDrawer
          gameId={selectedCategory === "games" ? previewId : undefined}
          results={previewableGames}
          onShowGame={showOtherPreview}
          onClose={closePreview}
        />

        <Stack gap={16}>
          <Box className={styles.toolbar}>
            <Text size="sm" c="dimmed" aria-live="polite" className={styles.count}>
              {queryEnabled && resultCount !== undefined && describeCount(resultCount)}
            </Text>
            {selectedCategory === "games" && (
              <>
                <Select
                  size="md"
                  aria-label={t("gameList.sortLabel")}
                  value={ordering || getDefaultSort(hasRelevance)}
                  onChange={setOrdering}
                  data={sortOptions}
                  allowDeselect={false}
                  className={styles.sort}
                  classNames={{ input: styles.sortInput }}
                />
                <Button
                  variant={hasActiveGameFilters ? "light" : "outline"}
                  leftSection={<IconFilter size={18} />}
                  aria-haspopup="dialog"
                  onClick={() => setDrawerOpen(true)}
                  className={styles.filters}
                >
                  {hasActiveGameFilters
                    ? `${t("search.filtersButton")} (${activeFilterCount})`
                    : t("search.filtersButton")}
                </Button>
              </>
            )}
            <Box className={styles.viewMode}>
              <ListViewModeToggle />
            </Box>
          </Box>

          {selectedCategory === "games" && hasActiveGameFilters && (
            <ActiveFilterChips
              justify="flex-start"
              filters={chipFilters}
              onRemove={key =>
                navigate({ search: prev => ({ ...prev, [key]: undefined, page: undefined }), replace: true })
              }
              onClearAll={() =>
                navigate({
                  search: prev => ({ q: prev.q, category: prev.category, ordering: prev.ordering }),
                  replace: true,
                })
              }
            />
          )}

          <Panel p={{ base: 12, sm: 24 }} style={GRID_BOX_STYLE}>
            {renderSearchContent()}
          </Panel>
        </Stack>
      </Stack>
    </PageShell>
  );
}
