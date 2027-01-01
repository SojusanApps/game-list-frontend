import { ActionIcon, Drawer, Group, Skeleton, Spoiler, Stack, Text, UnstyledButton } from "@mantine/core";
import { IconArrowRight, IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import dayjs from "dayjs";
import * as React from "react";
import { useTranslation } from "react-i18next";
import ReactMarkdown from "react-markdown";

import { Game } from "@/client";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { useCurrentUserId } from "@/features/auth";
import { useLoginPromptStore } from "@/features/auth/store/loginPromptStore";
import { formatDisplayDate } from "@/utils/dateUtils";
import { hasScore } from "@/utils/ratingUtils";

import { useGetGameListByFilters, useGetGameReviewsList, useGetGamesDetails } from "../hooks/gameQueries";
import { getGameTypeBadge } from "../utils/gameType";
import type { PreviewGame } from "../utils/previewGames";
import { ExternalLinksSection } from "./ExternalLinksSection";
import { GameFollowButton } from "./GameFollowButton";
import { GamePreviewMedia } from "./GamePreviewMedia";
import { MyStatusButton } from "./MyStatusButton";
import RecommendationSummaryBar from "./RecommendationSummaryBar";
import { ScoreBadge } from "./ScoreBadge";
import ScreenshotModal from "./ScreenshotModal";

import styles from "./GamePreviewDrawer.module.css";

function Fact({ label, children }: Readonly<{ label: string; children?: React.ReactNode }>) {
  if (!children) return null;
  return (
    <div className={styles.fact}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

const joinNames = (items: readonly { name: string }[]) => items.map(item => item.name).join(", ");

interface GamePreviewContentProps {
  game: Game;
  onShowGame: (gameId: number) => void;
  onEnlargeScreenshot: (screenshot: string) => void;
}

function GamePreviewContent({ game, onShowGame, onEnlargeScreenshot }: Readonly<GamePreviewContentProps>) {
  const { t } = useTranslation("games");
  const { data: reviews } = useGetGameReviewsList({ game: String(game.id) });
  const { parent_game: parentGame } = game;

  return (
    <Stack gap={20}>
      <GamePreviewMedia game={game} onEnlargeScreenshot={onEnlargeScreenshot} />

      <Group gap={12}>
        {hasScore(game.average_score) ? (
          <Group gap={8}>
            <ScoreBadge score={game.average_score} size="lg" withLabel />
            <Text fz="sm" c="var(--color-text-600)">
              {t("stats.ratings", { count: game.scores_count })}
            </Text>
          </Group>
        ) : (
          <Text fz="sm" c="var(--color-text-600)">
            {t("stats.notRated")}
          </Text>
        )}
        {game.rank_position > 0 && (
          <Text fz="sm" c="var(--color-text-600)">
            {t("preview.rank", { rank: game.rank_position })}
          </Text>
        )}
        {game.members_count > 0 && (
          <Text fz="sm" c="var(--color-text-600)">
            {t("preview.members", { count: game.members_count })}
          </Text>
        )}
      </Group>

      {game.summary && (
        <Spoiler
          maxHeight={120}
          showLabel={t("mainTab.showMore")}
          hideLabel={t("mainTab.showLess")}
          className={styles.summary}
        >
          <ReactMarkdown>{game.summary}</ReactMarkdown>
        </Spoiler>
      )}

      <dl className={styles.facts}>
        <Fact label={t("info.releaseDate")}>{formatDisplayDate(game.release_date)}</Fact>
        <Fact label={t("info.platforms")}>
          {game.platforms.map(platform => platform.abbreviation || platform.name).join(", ")}
        </Fact>
        <Fact label={t("info.genres")}>{joinNames(game.genres)}</Fact>
        <Fact label={t("info.gameModes")}>{joinNames(game.game_modes)}</Fact>
        <Fact label={t("info.playerPerspectives")}>{joinNames(game.player_perspectives)}</Fact>
        <Fact label={t("info.developer")}>{game.developer?.name}</Fact>
        <Fact label={t("preview.baseGame")}>
          {parentGame && (
            <UnstyledButton className={styles.baseGame} onClick={() => onShowGame(parentGame.id)}>
              {parentGame.title}
            </UnstyledButton>
          )}
        </Fact>
      </dl>

      {!!reviews?.count && (
        <Stack gap={8}>
          <Group justify="space-between">
            <Text fz="sm" fw={600} c="var(--color-text-700)">
              {t("mainTab.reviews")}
            </Text>
            <Link
              to="/game/$id/$slug/reviews"
              params={{ id: String(game.id), slug: game.slug ?? String(game.id) }}
              className={styles.reviewsLink}
            >
              {t("mainTab.viewMoreReviews")}
            </Link>
          </Group>
          <RecommendationSummaryBar counts={reviews.recommendation_counts} />
        </Stack>
      )}

      <ExternalLinksSection externalGames={game.external_games} />
    </Stack>
  );
}

function GamePreviewSkeleton() {
  return (
    <Stack gap={20}>
      <Skeleton style={{ aspectRatio: "16 / 9" }} radius="md" />
      <Skeleton h={63} radius="md" />
      <Skeleton h={32} w="60%" radius="md" />
      <Skeleton h={120} radius="md" />
    </Stack>
  );
}

interface GamePreviewDrawerProps {
  /** The previewed game; the drawer is closed without one. */
  gameId?: number;
  /** The results the user can step through with "previous" and "next". */
  results: readonly PreviewGame[];
  onShowGame: (gameId: number) => void;
  onClose: () => void;
  /** A button for what the surrounding list is used for, e.g. adding games to a collection. */
  renderAction?: (game: PreviewGame) => React.ReactNode;
}

/**
 * A look at a game without leaving the list it was found in: a video and screenshots first, then what helps to decide
 * whether it is worth opening or adding to the list.
 */
export function GamePreviewDrawer({
  gameId,
  results,
  onShowGame,
  onClose,
  renderAction,
}: Readonly<GamePreviewDrawerProps>): React.JSX.Element {
  const { t } = useTranslation("games");
  const userId = useCurrentUserId();
  const isLoginPromptOpen = useLoginPromptStore(state => state.isOpen);
  const [enlargedScreenshot, setEnlargedScreenshot] = React.useState<string | null>(null);

  // Escape should close only the dialog on top: an enlarged screenshot or the sign-in prompt. Every open dialog hears
  // the same key press, so this changes one tick late, when that press has already reached all of them.
  const hasDialogOnTop = isLoginPromptOpen || enlargedScreenshot !== null;
  const [isCovered, setIsCovered] = React.useState(false);
  React.useEffect(() => {
    const timeout = setTimeout(() => setIsCovered(hasDialogOnTop), 0);
    return () => clearTimeout(timeout);
  }, [hasDialogOnTop]);

  // Keeps the last game on screen while the drawer slides out.
  const [shownId, setShownId] = React.useState(gameId);
  if (gameId !== undefined && gameId !== shownId) {
    setShownId(gameId);
  }
  // Going back in the browser can close or change the preview under an enlarged screenshot.
  if (enlargedScreenshot && gameId !== shownId) {
    setEnlargedScreenshot(null);
  }

  const { data: game, isError, isFetching, refetch } = useGetGamesDetails(shownId);
  const { data: entry, isPending: isEntryPending } = useGetGameListByFilters(
    { game: String(shownId), user: String(userId ?? -1) },
    { enabled: !!shownId && !!userId },
  );

  const index = results.findIndex(result => result.id === shownId);
  const listed = results[index];
  const previous = results[index - 1];
  const next = index === -1 ? undefined : results[index + 1];

  // The result from the list already has these, so the header doesn't wait for the details.
  const title = game?.title ?? listed?.title;
  const releaseDate = game?.release_date ?? listed?.release_date;
  const subtitle = [
    releaseDate && dayjs(releaseDate).year(),
    getGameTypeBadge(game?.game_type?.type ?? listed?.game_type),
    game?.developer?.name,
  ]
    .filter(Boolean)
    .join(" · ");
  const isReleased = !!releaseDate && !dayjs(releaseDate).isAfter(dayjs(), "day");

  const renderBody = () => {
    if (game) {
      return <GamePreviewContent game={game} onShowGame={onShowGame} onEnlargeScreenshot={setEnlargedScreenshot} />;
    }
    return isError ? (
      <ErrorState title={t("preview.loadError")} onRetry={() => refetch()} isRetrying={isFetching} />
    ) : (
      <GamePreviewSkeleton />
    );
  };

  return (
    <>
      <Drawer.Root
        opened={gameId !== undefined}
        onClose={onClose}
        position="right"
        size={640}
        // Not on Drawer.Content: its className also lands on the full-screen wrapper around the panel.
        classNames={{ content: styles.content }}
        closeOnEscape={!isCovered}
      >
        <Drawer.Overlay backgroundOpacity={0.5} />
        <Drawer.Content>
          <Drawer.Header className={styles.header}>
            <div className={styles.heading}>
              <Drawer.Title className={styles.title} aria-live="polite">
                {title ?? t("preview.title")}
              </Drawer.Title>
              {subtitle && (
                <Text fz="sm" c="var(--color-text-600)">
                  {subtitle}
                </Text>
              )}
            </div>
            <Group gap={4} wrap="nowrap">
              {index !== -1 && (
                <>
                  <ActionIcon
                    variant="subtle"
                    size="lg"
                    disabled={!previous}
                    onClick={() => previous && onShowGame(previous.id)}
                    aria-label={t("preview.previous")}
                    title={t("preview.previous")}
                  >
                    <IconChevronLeft size={22} />
                  </ActionIcon>
                  <ActionIcon
                    variant="subtle"
                    size="lg"
                    disabled={!next}
                    onClick={() => next && onShowGame(next.id)}
                    aria-label={t("preview.next")}
                    title={t("preview.next")}
                  >
                    <IconChevronRight size={22} />
                  </ActionIcon>
                </>
              )}
              <Drawer.CloseButton size="lg" aria-label={t("preview.close")} />
            </Group>
          </Drawer.Header>

          {/* The key starts every game at the top, with its own first video. */}
          <Drawer.Body key={shownId} className={styles.body}>
            {renderBody()}
          </Drawer.Body>

          {game && (
            <div className={styles.footer}>
              <div className={styles.status}>
                {userId && isEntryPending ? (
                  <Skeleton h={42} radius="md" />
                ) : (
                  <MyStatusButton gameId={game.id} gameTitle={game.title} userId={userId} entry={entry} />
                )}
              </div>
              {renderAction?.({ id: game.id, title: game.title })}
              {!isReleased && <GameFollowButton gameId={game.id} userId={userId} />}
              <Button
                component={Link}
                to={`/game/${game.id}/${game.slug ?? game.id}`}
                variant="outline"
                className={styles.pageLink}
                rightSection={<IconArrowRight size={16} aria-hidden />}
              >
                {t("preview.openPage")}
              </Button>
            </div>
          )}
        </Drawer.Content>
      </Drawer.Root>

      {enlargedScreenshot && game?.screenshots && (
        <ScreenshotModal
          initialScreenshot={enlargedScreenshot}
          screenshots={game.screenshots}
          gameTitle={game.title}
          onClose={() => setEnlargedScreenshot(null)}
        />
      )}
    </>
  );
}
