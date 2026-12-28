import { useTranslation } from "react-i18next";

import { ReportStatusEnum, TranslationSuggestionStatusEnum } from "@/client";
import { useUrlState } from "@/hooks/useUrlState";

const REVIEW_STATUSES = [ReportStatusEnum.PENDING, ReportStatusEnum.ACCEPTED, ReportStatusEnum.REJECTED] as const;

interface StatusFilterOptions {
  /** Translation suggestions can also be withdrawn by their author. */
  withWithdrawn?: boolean;
}

/** The status switch of a review queue, kept in the URL. Pending items are the default and leave no trace there. */
export function useStatusFilter(
  status: string = ReportStatusEnum.PENDING,
  { withWithdrawn = false }: StatusFilterOptions = {},
) {
  const { t } = useTranslation("admin");
  const { update } = useUrlState();
  const values = [
    ...REVIEW_STATUSES,
    ...(withWithdrawn ? ([TranslationSuggestionStatusEnum.WITHDRAWN] as const) : []),
    "all" as const,
  ];
  return {
    status,
    statusOptions: values.map(value => ({ value, label: t(`queue.statuses.${value}`) })),
    onStatusChange: (value: string) => update({ status: value === ReportStatusEnum.PENDING ? undefined : value }),
  };
}
