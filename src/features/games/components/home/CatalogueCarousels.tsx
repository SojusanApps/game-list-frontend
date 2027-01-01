import { Box } from "@mantine/core";
import * as React from "react";
import { useTranslation } from "react-i18next";

import type { GameSimpleList } from "@/client";
import ItemOverlay from "@/components/ui/ItemOverlay";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { formatDate } from "@/utils/dateUtils";

import { useGetGamesList, useGetReleaseCalendar } from "../../hooks/gameQueries";
import type { OpenGamePreview } from "../../hooks/useGamePreviewDrawer";
import { useMyGameListEntries } from "../../hooks/useMyGameListEntries";
import IGDBImageSize, { getIGDBImageURL } from "../../utils/IGDBIntegration";
import { CardStatusControl } from "../CardStatusControl";
import { GameCarousel } from "./GameCarousel";

const ONE_DAY_MS = 1000 * 60 * 60 * 24;
const CATALOGUE_QUERY_OPTIONS = { staleTime: ONE_DAY_MS, gcTime: ONE_DAY_MS };

type CarouselGame = Pick<
  GameSimpleList,
  "id" | "slug" | "title" | "cover_image_id" | "game_type" | "release_date" | "average_score"
>;

interface CatalogueSectionProps {
  title: string;
  subtitle: string;
  viewMoreHref: React.ComponentProps<typeof SectionHeader>["viewMoreHref"];
  games: CarouselGame[] | undefined;
  isLoading: boolean;
  onPreview: OpenGamePreview;
}

/** One row of catalogue games. Left out entirely when there is nothing to show. */
function CatalogueSection({
  title,
  subtitle,
  viewMoreHref,
  games,
  isLoading,
  onPreview,
}: Readonly<CatalogueSectionProps>): React.JSX.Element | null {
  const myEntries = useMyGameListEntries(React.useMemo(() => games?.map(game => game.id) ?? [], [games]));

  if (!isLoading && !games?.length) {
    return null;
  }
  return (
    <Box component="section">
      <SectionHeader title={title} subtitle={subtitle} viewMoreHref={viewMoreHref} />
      <GameCarousel
        items={games}
        isLoading={isLoading}
        getKey={game => game.id}
        renderItem={(game, shown) => (
          <ItemOverlay
            style={{ width: "100%" }}
            name={game.title}
            itemPageUrl={`/game/${game.id}/${game.slug}`}
            onPreview={() => onPreview(game.id, shown)}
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
        )}
      />
    </Box>
  );
}

/** The catalogue rows every visitor sees: best rated, most popular, recently added and releasing this week. */
export function CatalogueCarousels({ onPreview }: Readonly<{ onPreview: OpenGamePreview }>): React.JSX.Element {
  const { t } = useTranslation("games");
  // Rolling next 7 days; computed once so the query key stays stable while the page is open.
  const [releaseWindow] = React.useState(() => {
    const today = new Date();
    const end = new Date(today);
    end.setDate(end.getDate() + 7);
    return { start_date: formatDate(today) ?? "", end_date: formatDate(end) ?? "" };
  });
  const highestRated = useGetGamesList({ ordering: "rank_position" }, CATALOGUE_QUERY_OPTIONS);
  const mostPopular = useGetGamesList({ ordering: "popularity" }, CATALOGUE_QUERY_OPTIONS);
  const recentlyAdded = useGetGamesList({ ordering: "-created_at" }, CATALOGUE_QUERY_OPTIONS);
  const upcoming = useGetReleaseCalendar(releaseWindow);

  // Games without a position come after the ranked ones; the API sends 0 for them.
  const ratedGames = React.useMemo(
    () => highestRated.data?.results.filter(game => game.rank_position > 0),
    [highestRated.data],
  );
  const popularGames = React.useMemo(
    () => mostPopular.data?.results.filter(game => game.popularity > 0),
    [mostPopular.data],
  );

  return (
    <>
      <CatalogueSection
        title={t("home.highestRated")}
        subtitle={t("home.highestRatedSub")}
        viewMoreHref={{ to: "/search", search: { ordering: "rank_position", category: "games" } }}
        games={ratedGames}
        isLoading={highestRated.isLoading}
        onPreview={onPreview}
      />
      <CatalogueSection
        title={t("home.mostPopular")}
        subtitle={t("home.mostPopularSub")}
        viewMoreHref={{ to: "/search", search: { ordering: "popularity", category: "games" } }}
        games={popularGames}
        isLoading={mostPopular.isLoading}
        onPreview={onPreview}
      />
      <CatalogueSection
        title={t("home.recentlyAdded")}
        subtitle={t("home.recentlyAddedSub")}
        viewMoreHref={{ to: "/search", search: { ordering: "-created_at", category: "games" } }}
        games={recentlyAdded.data?.results}
        isLoading={recentlyAdded.isLoading}
        onPreview={onPreview}
      />
      <CatalogueSection
        title={t("home.releasingSoon")}
        subtitle={t("home.releasingSoonSub")}
        viewMoreHref="/release-calendar"
        games={upcoming.data}
        isLoading={upcoming.isLoading}
        onPreview={onPreview}
      />
    </>
  );
}
