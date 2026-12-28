import { Drawer, Text } from "@mantine/core";
import * as React from "react";
import { useTranslation } from "react-i18next";

import GameSearchFilter, { type GameSearchFilterProps } from "./GameSearchFilter";

import styles from "./GameFilterDrawer.module.css";

interface GameFilterDrawerProps extends GameSearchFilterProps {
  opened: boolean;
  onClose: () => void;
}

/** The game filters, shown on demand. The form starts from `initialFilters` each time the drawer opens. */
export function GameFilterDrawer({
  opened,
  onClose,
  ...filterProps
}: Readonly<GameFilterDrawerProps>): React.JSX.Element {
  const { t } = useTranslation("games");

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="right"
      size="md"
      title={
        <Text fw={700} fz="xl" c="var(--color-text-900)">
          {t("search.filtersButton")}
        </Text>
      }
      padding="xl"
      classNames={{ content: styles.content, body: styles.body }}
    >
      <GameSearchFilter {...filterProps} />
    </Drawer>
  );
}
