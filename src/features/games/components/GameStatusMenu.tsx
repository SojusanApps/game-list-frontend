import { Menu, type MenuProps } from "@mantine/core";
import { IconEdit } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { GameListStatusEnum } from "@/client";

import { useSetGameStatus } from "../hooks/useSetGameStatus";
import { STATUS_CONFIG } from "../utils/statusConfig";
import { StatusIcon } from "../utils/StatusIcon";

const STATUS_VALUES = Object.values(GameListStatusEnum) as GameListStatusEnum[];

interface GameStatusMenuProps {
  gameId: number;
  title?: string;
  /** The signed-in user's entry for this game; omit when the game is not on their list. */
  entry?: { id: number; status_code: string } | null;
  /** Adds an "Edit details" item. */
  onEdit?: () => void;
  position?: MenuProps["position"];
  /** The button that opens the menu. */
  children: React.ReactElement;
}

/** One-click status change (or adding to the list), so the common case doesn't need the full form. */
export function GameStatusMenu({
  gameId,
  title,
  entry,
  onEdit,
  position = "bottom-end",
  children,
}: Readonly<GameStatusMenuProps>): React.JSX.Element {
  const { t } = useTranslation("games");
  const setStatus = useSetGameStatus();

  return (
    <Menu position={position} withinPortal shadow="md" width={220}>
      <Menu.Target>{children}</Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{entry ? t("gameList.quick.changeStatus") : t("detail.setStatus")}</Menu.Label>
        {STATUS_VALUES.map(status => (
          <Menu.Item
            key={status}
            disabled={status === entry?.status_code}
            leftSection={<StatusIcon status={status} size={16} neon />}
            onClick={() => setStatus({ gameId, title, entryId: entry?.id, status })}
          >
            {STATUS_CONFIG[status].label}
          </Menu.Item>
        ))}
        {onEdit && (
          <>
            <Menu.Divider />
            <Menu.Item leftSection={<IconEdit size={16} />} onClick={onEdit}>
              {t("gameList.quick.editDetails")}
            </Menu.Item>
          </>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}
