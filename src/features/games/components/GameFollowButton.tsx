import { ActionIcon, Tooltip } from "@mantine/core";
import { IconBell, IconBellFilled } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { useRequireAuth } from "@/features/auth";

import { useCreateGameFollow, useDeleteGameFollow, useGetGameFollowsList } from "../hooks/gameQueries";

/** Bell that turns release notifications for a game on and off. */
export function GameFollowButton({ gameId, userId }: Readonly<{ gameId: number; userId: number | null }>) {
  const { t } = useTranslation("games");
  const requireAuth = useRequireAuth();
  const { data: userGameFollows, isPending: isGameFollowsPending } = useGetGameFollowsList(
    { game: String(gameId), user: String(userId ?? -1) },
    { enabled: !!userId },
  );

  const isFollowing = userGameFollows?.count !== undefined && userGameFollows.count > 0;
  const gameFollowId = userGameFollows?.results?.[0]?.id;

  const { mutate: createGameFollow, isPending: isCreatingGameFollow } = useCreateGameFollow();
  const { mutate: deleteGameFollow, isPending: isDeletingGameFollow } = useDeleteGameFollow();

  const handleToggleFollow = () => {
    if (isFollowing && gameFollowId) {
      deleteGameFollow(gameFollowId);
    } else {
      createGameFollow({ game: gameId });
    }
  };

  return (
    <Tooltip label={isFollowing ? t("detail.unfollowGame") : t("detail.followGame")}>
      <ActionIcon
        size="xl"
        variant="subtle"
        color={isFollowing ? "primary" : "gray"}
        onClick={() => requireAuth(handleToggleFollow, "follow")}
        loading={!!userId && (isGameFollowsPending || isCreatingGameFollow || isDeletingGameFollow)}
        radius="xl"
        aria-label={isFollowing ? t("detail.unfollowGame") : t("detail.followGame")}
      >
        {isFollowing ? <IconBellFilled size={24} /> : <IconBell size={24} />}
      </ActionIcon>
    </Tooltip>
  );
}
