import { Group, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { DecisionEnum } from "@/client";
import { Button } from "@/components/ui/Button";
import { ReviewActions } from "@/features/moderation/components/ReviewActions";

import { useBulkReviewStoreMappings } from "../hooks/storeMappingQueries";

import styles from "./BulkReviewBar.module.css";

interface BulkReviewBarProps {
  ids: number[];
  onClear: () => void;
}

/** One decision for all selected store mappings; stays in view while the list scrolls. */
export function BulkReviewBar({ ids, onClear }: Readonly<BulkReviewBarProps>): React.JSX.Element | null {
  const { t } = useTranslation("admin");
  const { mutateAsync: review, isPending, variables } = useBulkReviewStoreMappings();
  if (ids.length === 0) {
    return null;
  }

  const decide = async (decision: DecisionEnum, reason?: string) => {
    const { reviewed, skipped } = await review({ ids, decision, rejection_reason: reason });
    onClear();
    notifications.show({
      title:
        decision === DecisionEnum.ACCEPTED
          ? t("storeMappings.bulkAccepted", { count: reviewed })
          : t("storeMappings.bulkRejected", { count: reviewed }),
      message: skipped > 0 ? t("storeMappings.bulkSkipped", { count: skipped }) : undefined,
      color: skipped > 0 ? "orange" : "green",
    });
  };

  return (
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a toolbar for the selection, not a form fieldset
    <div className={styles.bar} role="group" aria-label={t("storeMappings.bulkLabel")}>
      <Group gap={8}>
        <Text fw={700} fz="sm" aria-live="polite">
          {t("storeMappings.selected", { count: ids.length })}
        </Text>
        <Button variant="ghost" size="sm" onClick={onClear}>
          {t("storeMappings.clearSelection")}
        </Button>
      </Group>
      <ReviewActions
        item="mapping"
        acceptLabel={t("storeMappings.acceptButton")}
        rejectLabel={t("storeMappings.rejectButton")}
        isAccepting={isPending && variables.decision === DecisionEnum.ACCEPTED}
        isRejecting={isPending && variables.decision === DecisionEnum.REJECTED}
        confirmAccept={t("storeMappings.bulkConfirm", { count: ids.length })}
        onAccept={() => decide(DecisionEnum.ACCEPTED)}
        onReject={reason => decide(DecisionEnum.REJECTED, reason)}
      />
    </div>
  );
}
