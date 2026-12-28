import { UnstyledButton } from "@mantine/core";
import { IconChevronDown, IconPlus } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/utils/cn";

import { getStatusConfig } from "../utils/statusConfig";
import { GameStatusMenu } from "./GameStatusMenu";
import { StatusChip } from "./StatusChip";

import styles from "./CardStatusControl.module.css";

interface CardStatusControlProps {
  gameId: number;
  title: string;
  /** The signed-in user's entry for this game; omit when it is not on their list. */
  entry?: { id: number; status_code: string } | null;
  /** Adds "Edit details" to the menu. */
  onEdit?: () => void;
  /**
   * `inline` sits in the text flow, e.g. in a table cell, instead of a card's corner. `mini` is for small cards whose
   * corner is taken by a menu: "+" goes below the menu and the status along the bottom edge.
   */
  variant?: "card" | "inline" | "mini";
}

/**
 * Top-right corner of a game card (`ItemOverlay`'s `actionSlot`): the user's own status, or "+" for a game that is
 * not on their list. Either one opens the status menu.
 */
export function CardStatusControl({
  gameId,
  title,
  entry,
  onEdit,
  variant = "card",
}: Readonly<CardStatusControlProps>): React.JSX.Element {
  const { t } = useTranslation("games");
  const variantClass = variant !== "card" && styles[variant];
  const status = getStatusConfig(entry?.status_code)?.label;
  return (
    <GameStatusMenu gameId={gameId} title={title} entry={entry} onEdit={onEdit}>
      {entry && status ? (
        <UnstyledButton
          type="button"
          className={cn(styles.control, variantClass)}
          aria-label={t("detail.changeStatusFor", { title, status })}
        >
          <StatusChip status={entry.status_code}>
            {variant !== "mini" && <IconChevronDown size={12} aria-hidden className={styles.chevron} />}
          </StatusChip>
        </UnstyledButton>
      ) : (
        <UnstyledButton
          type="button"
          className={cn(styles.control, styles.add, variantClass)}
          aria-label={t("detail.addToListFor", { title })}
        >
          <IconPlus size={18} aria-hidden />
        </UnstyledButton>
      )}
    </GameStatusMenu>
  );
}
