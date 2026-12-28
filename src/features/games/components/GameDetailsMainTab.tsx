import { Box, Group, Skeleton, Spoiler, Stack, Text, Title } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";
import ReactMarkdown from "react-markdown";

import { Game, GameReview as GameReviewType, PaginatedGameReviewList } from "@/client";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { useRequireAuth } from "@/features/auth";
import { TranslationSuggestionModal } from "@/features/translationSuggestions/components/TranslationSuggestionModal";

import GameReview from "../components/GameReview";
import { GameReviewModal } from "../components/GameReviewModal";
import GameStatistics from "../components/GameStatistics";
import RecommendationSummaryBar from "../components/RecommendationSummaryBar";
import ReviewLanguageFilter from "../components/ReviewLanguageFilter";
import { useGetGameReviewsList } from "../hooks/gameQueries";
import type { ReviewLanguageFilter as ReviewLanguageFilterValue } from "../utils/reviewLanguage";

import styles from "./GameDetailsMainTab.module.css";

const REVIEWS_PREVIEW_COUNT = 3;

interface GameDetailsMainTabProps {
  gameDetails?: Game;
  gameReviewItems?: PaginatedGameReviewList;
  isGameReviewsLoading: boolean;
  isLoggedIn: boolean;
  userReview?: GameReviewType;
  reviewLanguageFilter: ReviewLanguageFilterValue;
  onReviewLanguageFilterChange: (value: ReviewLanguageFilterValue) => void;
  gameSlug?: string;
}

export default function GameDetailsMainTab({
  gameDetails,
  gameReviewItems,
  isGameReviewsLoading,
  isLoggedIn,
  userReview,
  reviewLanguageFilter,
  onReviewLanguageFilterChange,
  gameSlug,
}: Readonly<GameDetailsMainTabProps>) {
  const { t } = useTranslation("games");
  const requireAuth = useRequireAuth();
  const [isReviewModalOpen, setIsReviewModalOpen] = React.useState(false);
  const [isSuggestionModalOpen, setIsSuggestionModalOpen] = React.useState(false);

  const otherReviews = React.useMemo(
    () => (gameReviewItems?.results ?? []).filter(r => r.id !== userReview?.id),
    [gameReviewItems?.results, userReview?.id],
  );

  // With nothing in the chosen language, find out whether there is something to offer in the others.
  const isEmptyInLanguage = reviewLanguageFilter !== "all" && gameReviewItems?.count === 0 && !userReview;
  const { data: allReviews } = useGetGameReviewsList(
    { game: String(gameDetails?.id) },
    { enabled: isEmptyInLanguage && !!gameDetails?.id },
  );
  const otherLanguagesCount = isEmptyInLanguage ? (allReviews?.count ?? 0) : 0;

  const slotsForOthers = userReview ? REVIEWS_PREVIEW_COUNT - 1 : REVIEWS_PREVIEW_COUNT;
  const previewReviews = [...(userReview ? [userReview] : []), ...otherReviews.slice(0, slotsForOthers)];
  const hasMore = (gameReviewItems?.count ?? 0) > REVIEWS_PREVIEW_COUNT;

  return (
    <Stack gap={24} className={styles.fadeIn}>
      <Panel component="section">
        <Group justify="space-between" align="center" mb={8}>
          <Title order={2} fz="xl" fw={700} c="var(--color-text-900)">
            {t("mainTab.summary")}
          </Title>
          {isLoggedIn && gameDetails?.id && (
            <Button size="sm" variant="ghost" onClick={() => setIsSuggestionModalOpen(true)}>
              {t("translationSuggestionModal.buttonLabel")}
            </Button>
          )}
        </Group>
        <Box c="var(--color-text-700)">
          <Spoiler maxHeight={160} showLabel={t("mainTab.showMore")} hideLabel={t("mainTab.showLess")}>
            <ReactMarkdown>{gameDetails?.summary || ""}</ReactMarkdown>
          </Spoiler>
        </Box>
      </Panel>

      <Panel component="section">
        <Title order={2} fz="xl" fw={700} c="var(--color-text-900)" mb={16}>
          {t("mainTab.statistics")}
        </Title>
        <GameStatistics gameDetails={gameDetails} />
      </Panel>

      <Panel component="section">
        <Group justify="space-between" align="center" mb={16}>
          <Title order={2} fz="xl" fw={700} c="var(--color-text-900)">
            {t("mainTab.reviews")}
          </Title>
          {gameDetails?.id && userReview && (
            <Button size="sm" onClick={() => requireAuth(() => setIsReviewModalOpen(true), "review")}>
              {t("reviewModal.editTitle")}
            </Button>
          )}
        </Group>
        <Stack gap={16}>
          {gameDetails?.id && !userReview && (
            <Group
              justify="space-between"
              p="md"
              style={{ border: "1px dashed var(--color-background-400)", borderRadius: 12 }}
            >
              <Text fw={600} c="var(--color-text-900)">
                {t("mainTab.reviewCta")}
              </Text>
              <Button size="sm" onClick={() => requireAuth(() => setIsReviewModalOpen(true), "review")}>
                {t("reviewModal.addTitle")}
              </Button>
            </Group>
          )}
          <ReviewLanguageFilter value={reviewLanguageFilter} onChange={onReviewLanguageFilterChange} />
          <RecommendationSummaryBar counts={gameReviewItems?.recommendation_counts} />
          {isGameReviewsLoading && <Skeleton h={96} radius="xl" />}
          {previewReviews.length > 0 ? (
            <>
              {previewReviews.map(gameReview => (
                <GameReview key={gameReview.id} gameReview={gameReview} />
              ))}
              {hasMore && gameDetails?.id && gameSlug && (
                <Group justify="center" mt={8}>
                  <Link
                    to="/game/$id/$slug/reviews"
                    params={{ id: String(gameDetails.id), slug: gameSlug }}
                    search={{ language: reviewLanguageFilter }}
                    style={{
                      color: "var(--color-primary-600)",
                      fontWeight: 600,
                      fontSize: 14,
                      textDecoration: "underline",
                    }}
                  >
                    {t("mainTab.viewMoreReviews")}
                  </Link>
                </Group>
              )}
            </>
          ) : (
            !isGameReviewsLoading && (
              <Group gap={8}>
                <Text c="dimmed">
                  {reviewLanguageFilter === "all" || otherLanguagesCount === 0
                    ? t("review.noReviews")
                    : t(`review.noReviewsIn.${reviewLanguageFilter}`)}
                </Text>
                {reviewLanguageFilter !== "all" && otherLanguagesCount > 0 && (
                  <Button size="sm" variant="light" onClick={() => onReviewLanguageFilterChange("all")}>
                    {t("review.showOtherLanguages", { count: otherLanguagesCount })}
                  </Button>
                )}
              </Group>
            )
          )}
        </Stack>
      </Panel>

      {gameDetails?.id && (
        <GameReviewModal
          gameId={gameDetails.id}
          existingReviewId={userReview?.id}
          existingReviewText={userReview?.review}
          existingRecommendation={userReview?.recommendation}
          existingLanguage={userReview?.language}
          opened={isReviewModalOpen}
          onClose={() => setIsReviewModalOpen(false)}
        />
      )}

      {gameDetails?.id && (
        <TranslationSuggestionModal
          gameId={gameDetails.id}
          currentTitle={gameDetails.title}
          currentSummary={gameDetails.summary ?? ""}
          opened={isSuggestionModalOpen}
          onClose={() => setIsSuggestionModalOpen(false)}
        />
      )}
    </Stack>
  );
}
