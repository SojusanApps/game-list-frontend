import { Box, Group, Skeleton, Stack, Tabs, Title } from "@mantine/core";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { GameVideo } from "@/client";
import { PageMeta } from "@/components/ui/PageMeta";
import { PageShell } from "@/components/ui/PageShell";
import { SafeImage } from "@/components/ui/SafeImage";
import { SITE_URL } from "@/config/site";
import { useCurrentUserId } from "@/features/auth";
import { useAuth } from "@/features/auth/context/AuthProvider";
import AddToCollectionModal from "@/features/collections/components/AddToCollectionModal";

import GameDetailsMainTab from "../components/GameDetailsMainTab";
import GameDetailsRelatedTab from "../components/GameDetailsRelatedTab";
import GameDetailsScreenshotsTab from "../components/GameDetailsScreenshotsTab";
import GameDetailsVideosTab from "../components/GameDetailsVideosTab";
import { GameFollowButton } from "../components/GameFollowButton";
import GameInformation from "../components/GameInformation";
import { GameListModal } from "../components/GameListModal";
import { MyGameEntry } from "../components/MyGameEntry";
import ScreenshotModal from "../components/ScreenshotModal";
import VideoModal from "../components/VideoModal";
import { useGetGameReviewsList, useGetGamesDetails } from "../hooks/gameQueries";
import IGDBImageSize, { getIGDBImageURL } from "../utils/IGDBIntegration";
import {
  getDefaultReviewLanguageFilter,
  reviewLanguageQuery,
  type ReviewLanguageFilter as ReviewLanguageFilterValue,
} from "../utils/reviewLanguage";

import styles from "./GameDetailPage.module.css";

const routeApi = getRouteApi("/game/$id/$slug");

function GameDetailSkeleton() {
  return (
    <>
      <div className={styles.side}>
        <Skeleton className={styles.cover} style={{ aspectRatio: "264/374" }} />
        <Skeleton h={140} radius="lg" className={styles.entry} />
        <Skeleton h={320} radius="lg" className={styles.info} />
      </div>
      <div className={styles.main}>
        <Skeleton w="50%" h={44} radius="md" className={styles.header} />
        <Stack gap={16} className={styles.content}>
          <Skeleton h={160} radius="lg" />
          <Skeleton h={120} radius="lg" />
        </Stack>
      </div>
    </>
  );
}

export default function GameDetailPage(): React.JSX.Element {
  const { id, slug } = routeApi.useParams();
  const gameId = Number(id);

  const { data: gameDetails, isLoading: isGameDetailsLoading } = useGetGamesDetails(gameId);
  const { t, i18n } = useTranslation("games");
  const [reviewLanguageFilter, setReviewLanguageFilter] = React.useState<ReviewLanguageFilterValue>(() =>
    getDefaultReviewLanguageFilter(i18n.language),
  );
  const { data: gameReviewItems, isLoading: isGameReviewsLoading } = useGetGameReviewsList(
    { game: String(gameId), ...reviewLanguageQuery(reviewLanguageFilter) },
    { enabled: !!gameId },
  );

  const { tab } = routeApi.useSearch();
  const navigate = useNavigate({ from: "/game/$id/$slug" });
  const activeTab = tab ?? "main";
  const [selectedScreenshot, setSelectedScreenshot] = React.useState<string | null>(null);
  const [selectedVideo, setSelectedVideo] = React.useState<GameVideo | null>(null);
  const [isCollectionModalOpen, setIsCollectionModalOpen] = React.useState(false);
  const [isListModalOpen, setIsListModalOpen] = React.useState(false);
  const { isAuthenticated } = useAuth();
  const currentUserId = useCurrentUserId();

  const { data: userReviewData } = useGetGameReviewsList(
    { game: String(gameId), user: String(currentUserId) },
    { enabled: !!gameId && !!currentUserId },
  );
  const userReview = userReviewData?.results?.[0];

  const pageTitle = isGameDetailsLoading ? t("detail.loading") : gameDetails?.title;

  const coverUrl = gameDetails?.cover_image_id
    ? getIGDBImageURL(gameDetails.cover_image_id, IGDBImageSize.COVER_BIG_264_374)
    : undefined;
  const gameJsonLd = gameDetails
    ? {
        "@context": "https://schema.org",
        "@type": "VideoGame",
        name: gameDetails.title,
        url: `${SITE_URL}/game/${gameDetails.id}/${gameDetails.slug ?? ""}`,
        ...(gameDetails.summary && { description: gameDetails.summary }),
        ...(coverUrl && { image: coverUrl }),
        ...(gameDetails.release_date && { datePublished: gameDetails.release_date }),
        ...(gameDetails.genres?.length && { genre: gameDetails.genres.map(genre => genre.name) }),
        ...(gameDetails.platforms?.length && { gamePlatform: gameDetails.platforms.map(platform => platform.name) }),
        ...(gameDetails.developer && { author: { "@type": "Organization", name: gameDetails.developer.name } }),
        ...(gameDetails.publisher && { publisher: { "@type": "Organization", name: gameDetails.publisher.name } }),
      }
    : undefined;

  return (
    <PageShell width="default">
      <div className={styles.layout}>
        <PageMeta title={pageTitle} description={gameDetails?.summary} image={coverUrl} jsonLd={gameJsonLd} />

        {isGameDetailsLoading ? (
          <GameDetailSkeleton />
        ) : (
          <>
            <div className={styles.side}>
              <Box className={styles.cover}>
                <SafeImage
                  style={{ width: "100%", aspectRatio: "264/374", display: "block" }}
                  src={coverUrl}
                  alt={gameDetails?.title}
                />
              </Box>
              <Box className={styles.entry}>
                <MyGameEntry
                  gameId={gameId}
                  gameTitle={gameDetails?.title}
                  userId={currentUserId}
                  onEditDetails={() => setIsListModalOpen(true)}
                  onAddToCollection={() => setIsCollectionModalOpen(true)}
                />
              </Box>
              <Box className={styles.info}>
                <GameInformation gameDetails={gameDetails} />
              </Box>
            </div>

            <div className={styles.main}>
              <div className={styles.header}>
                {/* On phones the full-width cover would push everything else off the first screen. */}
                <Box className={styles.headerCover} aria-hidden>
                  <SafeImage style={{ width: "100%", aspectRatio: "264/374" }} src={coverUrl} alt="" />
                </Box>
                <Group gap={8} align="center" style={{ flex: 1, minWidth: 0 }}>
                  <Title
                    order={1}
                    fz={{ base: 26, md: 36 }}
                    fw={700}
                    c="var(--color-text-900)"
                    style={{ letterSpacing: "-0.025em", overflowWrap: "anywhere" }}
                  >
                    {gameDetails?.title}
                  </Title>
                  <GameFollowButton gameId={gameId} userId={currentUserId} />
                </Group>
              </div>
              <div className={styles.content}>
                <Tabs
                  value={activeTab}
                  onChange={val => {
                    if (val) {
                      void navigate({
                        search: prev => ({ ...prev, tab: val === "main" ? undefined : (val as typeof activeTab) }),
                        replace: true,
                      });
                    }
                  }}
                  keepMounted={false}
                >
                  <Tabs.List>
                    <Tabs.Tab value="main">{t("detail.tabMain")}</Tabs.Tab>
                    <Tabs.Tab value="related">{t("detail.tabRelated")}</Tabs.Tab>
                    <Tabs.Tab value="screenshots">{t("detail.tabScreenshots")}</Tabs.Tab>
                    <Tabs.Tab value="videos">{t("detail.tabVideos")}</Tabs.Tab>
                  </Tabs.List>
                  <Tabs.Panel value="main" pt="md">
                    <GameDetailsMainTab
                      gameDetails={gameDetails}
                      gameReviewItems={gameReviewItems}
                      isGameReviewsLoading={isGameReviewsLoading}
                      isLoggedIn={isAuthenticated}
                      userReview={userReview}
                      reviewLanguageFilter={reviewLanguageFilter}
                      onReviewLanguageFilterChange={setReviewLanguageFilter}
                      gameSlug={slug}
                    />
                  </Tabs.Panel>
                  <Tabs.Panel value="related" pt="md">
                    <GameDetailsRelatedTab gameDetails={gameDetails} />
                  </Tabs.Panel>
                  <Tabs.Panel value="screenshots" pt="md">
                    <GameDetailsScreenshotsTab gameDetails={gameDetails} onScreenshotClick={setSelectedScreenshot} />
                  </Tabs.Panel>
                  <Tabs.Panel value="videos" pt="md">
                    <GameDetailsVideosTab gameDetails={gameDetails} onVideoClick={setSelectedVideo} />
                  </Tabs.Panel>
                </Tabs>
              </div>
            </div>
          </>
        )}

        {selectedVideo && (
          <VideoModal
            videoId={selectedVideo.video_id}
            name={selectedVideo.name}
            gameTitle={gameDetails?.title}
            onClose={() => setSelectedVideo(null)}
          />
        )}

        {selectedScreenshot && gameDetails?.screenshots && (
          <ScreenshotModal
            initialScreenshot={selectedScreenshot}
            screenshots={gameDetails.screenshots}
            gameTitle={gameDetails.title}
            onClose={() => setSelectedScreenshot(null)}
          />
        )}

        {isCollectionModalOpen && !!gameId && (
          <AddToCollectionModal gameId={gameId} onClose={() => setIsCollectionModalOpen(false)} />
        )}

        {!!gameId && (
          <GameListModal
            gameId={gameId}
            gameTitle={gameDetails?.title}
            withGamePageLink={false}
            opened={isListModalOpen}
            onClose={() => setIsListModalOpen(false)}
          />
        )}
      </div>
    </PageShell>
  );
}
