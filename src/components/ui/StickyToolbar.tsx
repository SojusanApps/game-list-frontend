import { Group } from "@mantine/core";
import * as React from "react";

import styles from "./StickyToolbar.module.css";

/** A row of controls above a list, which stays in reach while the list scrolls (on wide screens). */
export function StickyToolbar({ children }: Readonly<{ children: React.ReactNode }>): React.JSX.Element {
  return (
    <Group className={styles.toolbar} gap={12} align="center" wrap="wrap">
      {children}
    </Group>
  );
}
