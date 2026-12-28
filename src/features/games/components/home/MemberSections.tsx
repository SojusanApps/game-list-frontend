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
import { hasScore } from "@/utils/ratingUtils";

import { useGetGameListsList, useGetGamesList, usePartialUpdateGameList } from "../../hooks/gameQueries";
import { useRandomPtpGame } from "../../hooks/useGameListQueries";
import IGDBImageSize, { getIGDBImageURL } from "../../utils/IGDBIntegration";
import { CardStatusControl } from "../CardStatusControl";
import { ScoreBadge } from "../ScoreBadge";
import { StatusChip } from "../StatusChip";
import { GameCarousel } from "./GameCarousel";

import styles from "./MemberSections.module.css";

const ACTIVITY_COUNT = 6;

const entryCoverUrl = (entry: GameList) =>
  entry.game_cover_image ? getIGDBImageURL(entry.game_cover_image, IGDBImageSize.COVER_BIG_264_374) : undefined;

function PlayingNow({ userId, slug }: Readonly<{ userId: number; slug: string }>): React.JSX.Element | null {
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
        renderItem={entry => (
          <ItemOverlay
            style={{ width: "100%" }}
            name={entry.title}
            itemPageUrl={`/game/${entry.game_id}/${entry.game_slug}`}
            itemCoverUrl={entryCoverUrl(entry)}
            rating={entry.score}
            actionSlot={<CardStatusControl gameId={entry.game_id} title={entry.title} entry={entry} />}
          />
        )}
      />
    </Box>
  );
}

function TrackedReleases(): React.JSX.Element | null {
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
        renderItem={game => (
          <ItemOverlay
            style={{ width: "100%" }}
            name={game.title}
            itemPageUrl={`/game/${game.id}/${game.slug}`}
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

function WhatsNext({ userId }: Readonly<{ userId: number }>): React.JSX.Element | null {
  const { t } = useTranslation("games");
  const { data: entry, isFetching, isError, refetch } = useRandomPtpGame(userId);
  const { mutate: updateEntry } = usePartialUpdateGameList();

  // The API answers 404 when nothing is planned.
  if (!entry || isError) {
    return null;
  }
  const page = { to: "/game/$id/$slug", params: { id: String(entry.game_id), slug: entry.game_slug } } as const;
  return (
    <Box component="section">
      <SectionHeader title={t("home.whatsNext")} subtitle={t("home.whatsNextSub")} />
      <Panel className={styles.nextGame}>
        <Link {...page} className={styles.nextCover} tabIndex={-1} aria-hidden>
          <SafeImage src={entryCoverUrl(entry)} alt="" style={{ width: "100%", aspectRatio: "264/374" }} />
        </Link>
        <Stack gap={16} style={{ minWidth: 0 }}>
          <Title order={3} fz={20}>
            <Link {...page} className={styles.link}>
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

function FriendActivityItem({ entry }: Readonly<{ entry: GameList }>): React.JSX.Element {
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

function FriendsActivity(): React.JSX.Element | null {
  const { t } = useTranslation("games");
  const { data } = useGetGameListsList({ friends: true, ordering: "-last_modified_at" });

  if (!data?.results.length) {
    return null;
  }
  return (
    <Box component="section">
      <SectionHeader title={t("home.friendsActivity")} />
      <ul className={styles.activityList}>
        {data.results.slice(0, ACTIVITY_COUNT).map(entry => (
          <FriendActivityItem key={entry.id} entry={entry} />
        ))}
      </ul>
    </Box>
  );
}

/** What a signed-in user comes back for: their current games, releases they wait for, a next pick and friends' news. */
export function MemberSections({ userId, slug }: Readonly<{ userId: number; slug: string }>): React.JSX.Element {
  return (
    <>
      <PlayingNow userId={userId} slug={slug} />
      <TrackedReleases />
      <WhatsNext userId={userId} />
      <FriendsActivity />
    </>
  );
}
