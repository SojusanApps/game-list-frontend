import { Box, SimpleGrid, Stack, Text } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import type { GameListCompareRow, UserDetail } from "@/client";
import { SafeImage } from "@/components/ui/SafeImage";
import { StatCard } from "@/components/ui/StatCard";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { handlePreviewClick } from "@/utils/previewClick";

import type { OpenGamePreview } from "../hooks/useGamePreviewDrawer";
import { summarizeCompare } from "../utils/gameListCompare";
import IGDBImageSize, { getIGDBImageURL } from "../utils/IGDBIntegration";
import { entriesToPreviewGames } from "../utils/previewGames";
import { ScoreBadge } from "./ScoreBadge";

import styles from "./CompareSummary.module.css";

interface CompareSummaryProps {
  commonRows: GameListCompareRow[];
  firstUserDetails: UserDetail;
  secondUserDetails: UserDetail;
  onPreview: OpenGamePreview;
}

/** The answer to "how similar are we?" above the comparison tables. */
export function CompareSummary({
  commonRows,
  firstUserDetails,
  secondUserDetails,
  onPreview,
}: Readonly<CompareSummaryProps>) {
  const { t } = useTranslation("games");
  const { commonCount, bothScoredCount, agreement, biggestDifferences } = summarizeCompare(commonRows);

  return (
    <SimpleGrid component="section" aria-label={t("compare.summary")} cols={{ base: 1, sm: 2, md: 3 }} spacing={16}>
      <StatCard label={t("compare.commonGames")} value={commonCount} />
      <StatCard
        label={t("compare.agreement")}
        value={agreement === null ? "–" : `${agreement}%`}
        caption={
          agreement === null ? t("compare.noAgreement") : t("compare.agreementBasis", { count: bothScoredCount })
        }
      />
      <Stack gap={12} className={styles.differences}>
        <Box className={styles.difference}>
          <Text fz="xs" fw={700} c="var(--color-text-500)" style={{ flex: 1, letterSpacing: "0.04em" }}>
            {t("compare.biggestDifferences")}
          </Text>
          <UserAvatar name={firstUserDetails.username} src={firstUserDetails.gravatar_url} size={24} />
          <UserAvatar name={secondUserDetails.username} src={secondUserDetails.gravatar_url} size={24} />
        </Box>
        {biggestDifferences.length === 0 && (
          <Text fz="sm" c="var(--color-text-500)">
            {agreement === null ? t("compare.noAgreement") : t("compare.noDifferences")}
          </Text>
        )}
        {biggestDifferences.map(row => (
          <Box key={row.game_id} className={styles.difference}>
            <SafeImage
              src={
                row.game_cover_image
                  ? getIGDBImageURL(row.game_cover_image, IGDBImageSize.COVER_SMALL_90_128)
                  : undefined
              }
              alt=""
              containerStyle={{ width: 28, height: 40, borderRadius: 4, flexShrink: 0 }}
            />
            <Link
              to="/game/$id/$slug"
              params={{ id: String(row.game_id), slug: row.game_slug }}
              className={styles.title}
              aria-haspopup="dialog"
              onClick={event =>
                handlePreviewClick(event, () => onPreview(row.game_id, entriesToPreviewGames(biggestDifferences)))
              }
            >
              {row.title}
            </Link>
            <span className={styles.score}>
              <ScoreBadge score={row.first_user_score} size="xs" />
            </span>
            <span className={styles.score}>
              <ScoreBadge score={row.second_user_score} size="xs" />
            </span>
          </Box>
        ))}
      </Stack>
    </SimpleGrid>
  );
}
