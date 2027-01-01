import { Box, Group, Stack, Text, Title } from "@mantine/core";
import { IconDice5, IconPlayerPlay } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { type GameList, GameListStatusEnum } from "@/client";
import { Button } from "@/components/ui/Button";
import ItemOverlay from "@/components/ui/ItemOverlay";
import { Panel } from "@/components/ui/Panel";
import { SafeImage } from "@/components/ui/SafeImage";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { useGetUserDetails } from "@/features/users/hooks/userQueries";
import { formatDate, timeAgo } from "@/utils/dateUtils";
import { handlePreviewClick } from "@/utils/previewClick";
import { hasScore } from "@/utils/ratingUtils";

import { useGetGameListsList, useGetGamesList, usePartialUpdateGameList } from "../../hooks/gameQueries";
import { useRandomPtpGame } from "../../hooks/useGameListQueries";
import type { OpenGamePreview } from "../../hooks/useGamePreviewDrawer";
import IGDBImageSize, { getIGDBImageURL } from "../../utils/IGDBIntegration";
import { entriesToPreviewGames } from "../../utils/previewGames";
import { CardStatusControl } from "../CardStatusControl";
import { ScoreBadge } from "../ScoreBadge";
import { StatusChip } from "../StatusChip";
import { GameCarousel } from "./GameCarousel";

import styles from "./MemberSections.module.css";

const ACTIVITY_COUNT = 6;

interface SectionProps {
  onPreview: OpenGamePreview;
}

const entryCoverUrl = (entry: GameList) =>
  entry.game_cover_image ? getIGDBImageURL(entry.game_cover_image, IGDBImageSize.COVER_BIG_264_374) : undefined;

function PlayingNow({
  userId,
  slug,
  onPreview,
}: Readonly<SectionProps & { userId: number; slug: string }>): React.JSX.Element | null {
  const { t } = useTranslation("games");
  const { data, isLoading } = useGetGameListsList({
    user: String(userId),
    status: GameListStatusEnum.P,
    ordering: "-last_modified_at",
  });

  if (!isLoading && !data?.results.length) {
    return null;
  }
  return (
    <Box component="section">
      <SectionHeader
        title={t("home.playingNow")}
        viewMoreHref={{
          to: "/game-list/$id/$slug",
          params: { id: String(userId), slug },
          search: { status: GameListStatusEnum.P } as never,
        }}
      />
      <GameCarousel
        items={data?.results}
        isLoading={isLoading}
        getKey={entry => entry.id}
        renderItem={(entry, shown) => (
          <ItemOverlay
            style={{ width: "100%" }}
            name={entry.title}
            itemPageUrl={`/game/${entry.game_id}/${entry.game_slug}`}
            onPreview={() => onPreview(entry.game_id, entriesToPreviewGames(shown))}
            itemCoverUrl={entryCoverUrl(entry)}
            rating={entry.score}
            actionSlot={<CardStatusControl gameId={entry.game_id} title={entry.title} entry={entry} />}
          />
        )}
      />
    </Box>
  );
}

function TrackedReleases({ onPreview }: Readonly<SectionProps>): React.JSX.Element | null {
  const { t } = useTranslation("games");
  // Computed once so the query key stays stable while the page is open.
  const [today] = React.useState(() => formatDate(new Date()) ?? undefined);
  const { data } = useGetGamesList({ tracked: true, release_date_after: today, ordering: "release_date" });

  if (!data?.results.length) {
    return null;
  }
  return (
    <Box component="section">
      <SectionHeader
        title={t("home.trackedSoon")}
        subtitle={t("home.trackedSoonSub")}
        viewMoreHref="/release-calendar"
      />
      <GameCarousel
        items={data.results}
        isLoading={false}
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
            showFullReleaseDate
          />
        )}
      />
    </Box>
  );
}

function WhatsNext({ userId, onPreview }: Readonly<SectionProps & { userId: number }>): React.JSX.Element | null {
  const { t } = useTranslation("games");
  const { data: entry, isFetching, isError, refetch } = useRandomPtpGame(userId);
  const { mutate: updateEntry } = usePartialUpdateGameList();

  // The API answers 404 when nothing is planned.
  if (!entry || isError) {
    return null;
  }
  const linkProps = {
    to: "/game/$id/$slug",
    params: { id: String(entry.game_id), slug: entry.game_slug },
    "aria-haspopup": "dialog",
    onClick: (event: React.MouseEvent) => handlePreviewClick(event, () => onPreview(entry.game_id, [])),
  } as const;
  return (
    <Box component="section">
      <SectionHeader title={t("home.whatsNext")} subtitle={t("home.whatsNextSub")} />
      <Panel className={styles.nextGame}>
        <Link {...linkProps} className={styles.nextCover} tabIndex={-1} aria-hidden>
          <SafeImage src={entryCoverUrl(entry)} alt="" style={{ width: "100%", aspectRatio: "264/374" }} />
        </Link>
        <Stack gap={16} style={{ minWidth: 0 }}>
          <Title order={3} fz={20}>
            <Link {...linkProps} className={styles.link}>
              {entry.title}
            </Link>
          </Title>
          <Group gap={8}>
            <Button
              size="sm"
              leftSection={<IconPlayerPlay size={16} />}
              onClick={() =>
                updateEntry({
                  id: entry.id,
                  body: { status: GameListStatusEnum.P, started_at: formatDate(new Date(), "YYYY-MM-DD") },
                  title: entry.title,
                })
              }
            >
              {t("gameList.random.startPlaying")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              leftSection={<IconDice5 size={16} />}
              isLoading={isFetching}
              onClick={() => refetch()}
            >
              {t("gameList.random.reroll")}
            </Button>
          </Group>
        </Stack>
      </Panel>
    </Box>
  );
}

function FriendActivityItem({
  entry,
  onPreview,
}: Readonly<{ entry: GameList; onPreview: (gameId: number) => void }>): React.JSX.Element {
  // Entries carry only the owner's id; the details are cached and shared with their profile page.
  const { data: friend } = useGetUserDetails(entry.user);
  return (
    <li className={styles.activity}>
      <Box className={styles.activityCover}>
        <SafeImage src={entryCoverUrl(entry)} alt="" style={{ width: "100%", aspectRatio: "264/374" }} />
      </Box>
      <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
        <Group gap={6} wrap="nowrap">
          <UserAvatar name={friend?.username} src={friend?.gravatar_url} size={20} />
          {friend && (
            <Link
              to="/profile/$id/$slug"
              params={{ id: String(friend.id), slug: friend.slug || "" }}
              className={styles.link}
            >
              <Text component="span" fz="sm" fw={600}>
                {friend.username}
              </Text>
            </Link>
          )}
          <Text component="span" fz="xs" c="dimmed" ml="auto" style={{ whiteSpace: "nowrap" }}>
            {timeAgo(entry.last_modified_at)}
          </Text>
        </Group>
        <Link
          to="/game/$id/$slug"
          params={{ id: String(entry.game_id), slug: entry.game_slug }}
          className={styles.link}
          aria-haspopup="dialog"
          onClick={event => handlePreviewClick(event, () => onPreview(entry.game_id))}
        >
          <Text component="span" fz="sm" fw={700} lineClamp={1}>
            {entry.title}
          </Text>
        </Link>
        <Group gap={8}>
          <StatusChip status={entry.status_code} />
          {hasScore(entry.score) && <ScoreBadge score={entry.score} size="xs" />}
        </Group>
      </Stack>
    </li>
  );
}

function FriendsActivity({ onPreview }: Readonly<SectionProps>): React.JSX.Element | null {
  const { t } = useTranslation("games");
  const { data } = useGetGameListsList({ friends: true, ordering: "-last_modified_at" });

  if (!data?.results.length) {
    return null;
  }
  const entries = data.results.slice(0, ACTIVITY_COUNT);
  return (
    <Box component="section">
      <SectionHeader title={t("home.friendsActivity")} />
      <ul className={styles.activityList}>
        {entries.map(entry => (
          <FriendActivityItem
            key={entry.id}
            entry={entry}
            onPreview={gameId => onPreview(gameId, entriesToPreviewGames(entries))}
          />
        ))}
      </ul>
    </Box>
  );
}

/** What a signed-in user comes back for: their current games, releases they wait for, a next pick and friends' news. */
export function MemberSections({
  userId,
  slug,
  onPreview,
}: Readonly<SectionProps & { userId: number; slug: string }>): React.JSX.Element {
  return (
    <>
      <PlayingNow userId={userId} slug={slug} onPreview={onPreview} />
      <TrackedReleases onPreview={onPreview} />
      <WhatsNext userId={userId} onPreview={onPreview} />
      <FriendsActivity onPreview={onPreview} />
    </>
  );
}
