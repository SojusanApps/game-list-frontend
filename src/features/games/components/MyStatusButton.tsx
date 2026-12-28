import { UnstyledButton } from "@mantine/core";
import { IconChevronDown } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { GameListStatusEnum } from "@/client";
import { Button } from "@/components/ui/Button";
import { useRequireAuth } from "@/features/auth";

import { useSetGameStatus } from "../hooks/useSetGameStatus";
import { getStatusConfig } from "../utils/statusConfig";
import { StatusIcon } from "../utils/StatusIcon";
import { GameStatusMenu } from "./GameStatusMenu";

import styles from "./MyStatusButton.module.css";

interface MyStatusButtonProps {
  gameId: number;
  gameTitle?: string;
  userId: number | null;
  /** The signed-in user's entry for this game; omit when the game is not on their list. */
  entry?: { id: number; status_code: string } | null;
}

/**
 * The full-width status control: the user's own status, which opens the status menu, or "Add to Plan to Play" with the
 * other statuses behind the arrow. Guests are asked to sign in.
 */
export function MyStatusButton({ gameId, gameTitle, userId, entry }: Readonly<MyStatusButtonProps>): React.JSX.Element {
  const { t } = useTranslation("games");
  const requireAuth = useRequireAuth();
  const setStatus = useSetGameStatus();

  if (entry) {
    const status = getStatusConfig(entry.status_code);
    return (
      <GameStatusMenu gameId={gameId} title={gameTitle} entry={entry}>
        <UnstyledButton
          type="button"
          className={styles.statusButton}
          style={status?.badgeStyle}
          aria-label={t("detail.changeStatusFor", { title: gameTitle ?? "", status: status?.label ?? "" })}
        >
          <StatusIcon status={entry.status_code} size={18} stroke={2} aria-hidden />
          <span style={{ flex: 1 }}>{status?.label}</span>
          <IconChevronDown size={16} aria-hidden />
        </UnstyledButton>
      </GameStatusMenu>
    );
  }

  const arrowButton = (
    <Button
      aria-label={t("detail.setStatus")}
      size="icon"
      style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }}
      onClick={userId ? undefined : () => requireAuth(() => {}, "addToList")}
    >
      <IconChevronDown size={16} />
    </Button>
  );

  return (
    <div className={styles.split}>
      <Button
        style={{ flex: 1, borderTopRightRadius: 0, borderBottomRightRadius: 0 }}
        onClick={() =>
          requireAuth(() => setStatus({ gameId, title: gameTitle, status: GameListStatusEnum.PTP }), "addToList")
        }
      >
        {t("detail.addToPlanned")}
      </Button>
      {userId ? (
        <GameStatusMenu gameId={gameId} title={gameTitle}>
          {arrowButton}
        </GameStatusMenu>
      ) : (
        arrowButton
      )}
    </div>
  );
}
