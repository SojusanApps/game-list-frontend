import { Badge } from "@mantine/core";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { ReportStatusEnum } from "@/client";

// Pending, accepted and rejected are the same values for reports, store mappings and translation suggestions.
const STATUS_COLORS: Record<ReportStatusEnum, string> = {
  [ReportStatusEnum.PENDING]: "secondary",
  [ReportStatusEnum.ACCEPTED]: "success",
  [ReportStatusEnum.REJECTED]: "error",
};

/** The outcome of a reviewed item. */
export function StatusBadge({ status }: Readonly<{ status: ReportStatusEnum }>): React.JSX.Element {
  const { t } = useTranslation("admin");
  return (
    <Badge variant="light" color={STATUS_COLORS[status]}>
      {t(`queue.statuses.${status}`)}
    </Badge>
  );
}
