import { Popover, Skeleton, Stack, Text, UnstyledButton } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { useRequireAuth } from "@/features/auth";
import { formatDisplayDate } from "@/utils/dateUtils";
import { playtimeMinutesToHours } from "@/utils/playtimeUtils";
import { hasScore } from "@/utils/ratingUtils";

import { useGetGameListByFilters, usePartialUpdateGameList } from "../hooks/gameQueries";
import { MyStatusButton } from "./MyStatusButton";
import { ScoreBadge } from "./ScoreBadge";
import { ScorePicker } from "./ScorePicker";

import styles from "./MyGameEntry.module.css";

interface MyGameEntryProps {
  gameId: number;
  gameTitle?: string;
  userId: number | null;
  onEditDetails: () => void;
  onAddToCollection: () => void;
}

/**
 * The signed-in user's own Game List Entry on the game page: status, score, playtime and dates, each editable in place.
 * Updates are optimistic and show no toast (ADR 0008), so this panel is also the confirmation that a change was saved.
 */
export function MyGameEntry({
  gameId,
  gameTitle,
  userId,
  onEditDetails,
  onAddToCollection,
}: Readonly<MyGameEntryProps>): React.JSX.Element {
  const { t, i18n } = useTranslation("games");
  const requireAuth = useRequireAuth();
  const { mutate: updateEntry } = usePartialUpdateGameList();
  const [scoreOpened, scorePopover] = useDisclosure();
  const { data: entry, isPending } = useGetGameListByFilters(
    { game: String(gameId), user: String(userId ?? -1) },
    { enabled: !!gameId && !!userId },
  );

  const collectionButton = (
    <Button onClick={() => requireAuth(onAddToCollection, "addToCollection")} variant="outline" fullWidth>
      {t("detail.addToCollection")}
    </Button>
  );

  if (isPending && userId) {
    return <Skeleton h={140} radius="lg" />;
  }

  if (!entry) {
    return (
      <Stack gap={8}>
        <MyStatusButton gameId={gameId} gameTitle={gameTitle} userId={userId} />
        {collectionButton}
      </Stack>
    );
  }

  const hours = playtimeMinutesToHours(entry.playtime);
  const facts = [
    hours ? t("detail.playtimeHours", { hours: hours.toLocaleString(i18n.language) }) : null,
    entry.completed_at
      ? t("detail.completedOn", { date: formatDisplayDate(entry.completed_at) })
      : entry.started_at && t("detail.startedOn", { date: formatDisplayDate(entry.started_at) }),
  ].filter(Boolean);

  return (
    <Stack gap={8}>
      <Panel component="section" aria-label={t("detail.myEntry")} className={styles.panel}>
        <Stack gap={8}>
          <MyStatusButton gameId={gameId} gameTitle={gameTitle} userId={userId} entry={entry} />

          <Popover
            opened={scoreOpened}
            onChange={opened => (opened ? scorePopover.open() : scorePopover.close())}
            width={272}
            position="bottom"
            withArrow
            shadow="md"
            trapFocus
          >
            <Popover.Target>
              <UnstyledButton type="button" className={styles.scoreButton} onClick={scorePopover.toggle}>
                <Text component="span" fz="sm" fw={600} c="var(--color-text-700)">
                  {t("detail.myScore")}
                </Text>
                {hasScore(entry.score) ? (
                  <ScoreBadge score={entry.score} withLabel />
                ) : (
                  <Text component="span" fz="sm" fw={700} c="var(--color-link)">
                    {t("detail.rate")}
                  </Text>
                )}
              </UnstyledButton>
            </Popover.Target>
            <Popover.Dropdown>
              <ScorePicker
                label={t("detail.myScore")}
                value={entry.score}
                onChange={score => {
                  updateEntry({ id: entry.id, body: { score }, title: gameTitle });
                  scorePopover.close();
                }}
              />
            </Popover.Dropdown>
          </Popover>

          {facts.length > 0 && (
            <Text fz="sm" c="var(--color-text-600)" px={12}>
              {facts.join(" · ")}
            </Text>
          )}

          <Button variant="light" size="sm" fullWidth onClick={onEditDetails}>
            {t("detail.editDetails")}
          </Button>
        </Stack>
      </Panel>
      {collectionButton}
    </Stack>
  );
}
