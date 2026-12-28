import { Badge } from "@mantine/core";
import * as React from "react";
import { useTranslation } from "react-i18next";

/** How many items of a review queue wait for a decision. Hidden when there are none. */
export function PendingCount({ count }: Readonly<{ count: number | undefined }>): React.JSX.Element | null {
  const { t } = useTranslation("admin");
  if (!count) {
    return null;
  }
  return (
    <Badge
      size="sm"
      variant="filled"
      circle={count < 10}
      style={{ flexShrink: 0 }}
      aria-label={t("queue.pendingCount", { count })}
    >
      {count}
    </Badge>
  );
}
