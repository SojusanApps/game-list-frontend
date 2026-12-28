import { useTranslation } from "react-i18next";

import { useGetQueueCounts } from "@/features/moderation/hooks/moderationQueries";

/** The review queues of the admin panel, the most urgent first, with how much waits in each. */
export function useAdminSections() {
  const { t } = useTranslation("admin");
  const { data: counts } = useGetQueueCounts();

  return [
    {
      to: "/admin-panel/reports",
      label: t("actions.reports.label"),
      description: t("actions.reports.description"),
      count: counts?.reports,
    },
    {
      to: "/admin-panel/translation-suggestions",
      label: t("actions.translationSuggestions.label"),
      description: t("actions.translationSuggestions.description"),
      count: counts?.translation_suggestions,
    },
    {
      to: "/admin-panel/store-mappings",
      label: t("actions.storeMappings.label"),
      description: t("actions.storeMappings.description"),
      count: counts?.store_mappings,
    },
  ] as const;
}

/** How many decisions wait for an admin in all review queues together; undefined for everyone else. */
export function usePendingDecisions(): number | undefined {
  const { data: counts } = useGetQueueCounts();
  return counts && counts.reports + counts.translation_suggestions + counts.store_mappings;
}
