import { SimpleGrid, Stack } from "@mantine/core";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { Game } from "@/client";
import { StatCard } from "@/components/ui/StatCard";
import { formatMeanScore, getRatingColor, getRatingTextColor, hasScore } from "@/utils/ratingUtils";

interface GameStatisticsProps {
  gameDetails?: Game;
}

/** The API sends 0 for a game that nobody has rated (rank) or listed (popularity). */
const formatRank = (rank: number | undefined): string => (rank ? `#${rank}` : "–");

export default function GameStatistics({ gameDetails }: Readonly<GameStatisticsProps>) {
  const { t } = useTranslation("games");
  const averageScore = gameDetails?.average_score;
  return (
    <Stack gap={32}>
      <SimpleGrid cols={{ base: 2, md: 4 }} spacing={{ base: 16, md: 24 }}>
        {/* Coloured like every other score in the app, so 6/10 reads the same in both themes. */}
        <StatCard
          label={t("stats.score")}
          value={hasScore(averageScore) ? formatMeanScore(averageScore) : "–"}
          caption={
            hasScore(averageScore) ? t("stats.ratings", { count: gameDetails?.scores_count ?? 0 }) : t("stats.notRated")
          }
          colors={
            hasScore(averageScore)
              ? {
                  background: getRatingColor(averageScore),
                  text: getRatingTextColor(averageScore),
                  border: getRatingColor(averageScore),
                }
              : undefined
          }
        />
        <StatCard label={t("stats.ranked")} value={formatRank(gameDetails?.rank_position)} />
        <StatCard label={t("stats.popularity")} value={formatRank(gameDetails?.popularity)} />
        <StatCard label={t("stats.members")} value={gameDetails?.members_count || "0"} />
      </SimpleGrid>
    </Stack>
  );
}
