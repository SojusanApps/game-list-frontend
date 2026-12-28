import { Box, Group, SimpleGrid, Stack, Tabs, Text, Textarea } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { diffWords, type Change } from "diff";
import React from "react";
import { useTranslation } from "react-i18next";

import { FieldEnum, TargetTypeEnum, TranslationSuggestion, TranslationSuggestionStatusEnum } from "@/client";
import { Button } from "@/components/ui/Button";
import { UserChip } from "@/components/ui/UserChip";
import { useCurrentUserId, useIsStaff } from "@/features/auth";
import { ReportButton } from "@/features/moderation/components/ReportButton";
import { ReviewActions } from "@/features/moderation/components/ReviewActions";
import { WarnAndRemoveButton } from "@/features/moderation/components/WarnAndRemoveButton";

import {
  useAcceptTranslationSuggestion,
  useRejectTranslationSuggestion,
  useWithdrawTranslationSuggestion,
} from "../hooks/translationSuggestionQueries";
import {
  canModerate,
  canWithdraw,
  chooseSuggestionView,
  PROPOSED_VALUE_MAX_LENGTH,
  validateProposedValue,
} from "../utils/translationSuggestion";

const CODE_BLOCK_STYLE: React.CSSProperties = {
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  fontSize: "13px",
  lineHeight: 1.6,
  whiteSpace: "pre-wrap",
  wordBreak: "break-word",
  background: "var(--color-background-200)",
  border: "1px solid var(--color-background-200)",
  borderRadius: 6,
  padding: "8px 10px",
};

function diffPartStyle(part: Change): React.CSSProperties {
  if (part.added) {
    return { backgroundColor: "var(--color-success-tint-bg)", color: "var(--color-success-tint-text)" };
  }
  if (part.removed) {
    return {
      backgroundColor: "var(--color-error-tint-bg)",
      color: "var(--color-error-tint-text)",
      textDecoration: "line-through",
    };
  }
  return {};
}

/**
 * Diff chunks have no identity of their own; their start offset in the combined diff text is unique
 * (chunks are never empty) and depends only on the content before them.
 */
function keyedDiffParts(current: string, proposed: string): Array<{ part: Change; key: number }> {
  const keyed: Array<{ part: Change; key: number }> = [];
  let offset = 0;
  for (const part of diffWords(current, proposed)) {
    keyed.push({ part, key: offset });
    offset += part.value.length;
  }
  return keyed;
}

function ValueDiff({ current, proposed }: Readonly<{ current: string; proposed: string }>) {
  const parts = React.useMemo(() => keyedDiffParts(current, proposed), [current, proposed]);
  return (
    <Box style={CODE_BLOCK_STYLE}>
      {parts.map(({ part, key }) => (
        <Text key={key} component="span" style={diffPartStyle(part)}>
          {part.value}
        </Text>
      ))}
    </Box>
  );
}

function ValueTabs({ current, proposed }: Readonly<{ current: string; proposed: string }>) {
  const { t } = useTranslation("games");
  const defaultView = React.useMemo(() => chooseSuggestionView(current, proposed), [current, proposed]);
  if (!current.trim()) {
    return (
      <Stack gap={4}>
        <Text fz="xs" c="dimmed">
          {t("translationSuggestionModal.noCurrentValue")}
        </Text>
        <Box style={CODE_BLOCK_STYLE}>{proposed}</Box>
      </Stack>
    );
  }
  return (
    <Tabs defaultValue={defaultView} keepMounted={false}>
      <Tabs.List>
        <Tabs.Tab value="side">{t("translationSuggestionModal.sideBySideTab")}</Tabs.Tab>
        <Tabs.Tab value="diff">{t("translationSuggestionModal.diffTab")}</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="side" pt={8}>
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing={12}>
          <Stack gap={4}>
            <Text fz="xs" fw={700} c="dimmed">
              {t("translationSuggestionModal.currentTab")}
            </Text>
            <Box style={CODE_BLOCK_STYLE}>{current}</Box>
          </Stack>
          <Stack gap={4}>
            <Text fz="xs" fw={700} c="dimmed">
              {t("translationSuggestionModal.proposedTab")}
            </Text>
            <Box style={CODE_BLOCK_STYLE}>{proposed}</Box>
          </Stack>
        </SimpleGrid>
      </Tabs.Panel>
      <Tabs.Panel value="diff" pt={8}>
        <ValueDiff current={current} proposed={proposed} />
      </Tabs.Panel>
    </Tabs>
  );
}

export const STATUS_STYLES: Record<TranslationSuggestionStatusEnum, React.CSSProperties> = {
  [TranslationSuggestionStatusEnum.PENDING]: {
    background: "var(--color-secondary-tint-bg)",
    color: "var(--color-secondary-tint-text)",
    border: "1px solid var(--color-secondary-tint-border)",
  },
  [TranslationSuggestionStatusEnum.ACCEPTED]: {
    background: "var(--color-success-tint-bg)",
    color: "var(--color-success-tint-text)",
    border: "1px solid var(--color-success-tint-border)",
  },
  [TranslationSuggestionStatusEnum.REJECTED]: {
    background: "var(--color-error-tint-bg)",
    color: "var(--color-error-tint-text)",
    border: "1px solid var(--color-error-tint-border)",
  },
  [TranslationSuggestionStatusEnum.WITHDRAWN]: {
    background: "var(--color-background-200)",
    color: "var(--color-text-700)",
    border: "1px solid var(--color-background-300)",
  },
};

interface SuggestionRowProps {
  suggestion: TranslationSuggestion;
}

export function SuggestionRow({ suggestion }: Readonly<SuggestionRowProps>) {
  const { t } = useTranslation("games");
  const currentUserId = useCurrentUserId();
  const isStaff = useIsStaff();

  /** The text as corrected by an admin; null while the suggestion is not being corrected. */
  const [correction, setCorrection] = React.useState<string | null>(null);
  const isCorrecting = correction !== null;
  const correctionRef = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    if (isCorrecting) correctionRef.current?.focus();
  }, [isCorrecting]);

  const { mutateAsync: withdrawSuggestion, isPending: isWithdrawing } = useWithdrawTranslationSuggestion();
  const { mutateAsync: acceptSuggestion, isPending: isAccepting } = useAcceptTranslationSuggestion();
  const { mutateAsync: rejectSuggestion, isPending: isRejecting } = useRejectTranslationSuggestion();

  const showWithdraw = canWithdraw(suggestion, currentUserId);
  const showModerate = canModerate(suggestion, isStaff);

  const correctionError = correction === null ? null : validateProposedValue(suggestion.field, correction);

  const showSuccess = (message: string) =>
    notifications.show({ title: t("translationSuggestionModal.successTitle"), message, color: "green" });

  const handleWithdraw = async () => {
    try {
      await withdrawSuggestion({ id: suggestion.id });
      showSuccess(t("translationSuggestionModal.withdrawSuccess"));
    } catch {
      // toast shown by useAppMutation
    }
  };

  const handleAccept = async () => {
    const corrected = correction?.trim();
    await acceptSuggestion({
      id: suggestion.id,
      gameId: suggestion.game.id,
      proposed_value: corrected === suggestion.proposed_value ? undefined : corrected,
    });
    showSuccess(t("translationSuggestionModal.acceptSuccess"));
  };

  const handleReject = async (reason: string | undefined) => {
    await rejectSuggestion({ id: suggestion.id, rejection_reason: reason });
    showSuccess(t("translationSuggestionModal.rejectSuccess"));
  };

  return (
    <Stack gap={4} p={12} style={{ border: "1px solid var(--color-background-200)", borderRadius: 8 }}>
      <Group justify="space-between" align="center">
        <Box
          style={{
            padding: "4px 12px",
            borderRadius: "12px",
            fontSize: "12px",
            fontWeight: 700,
            ...STATUS_STYLES[suggestion.status],
          }}
        >
          {t(`translationSuggestionModal.status.${suggestion.status}`)}
        </Box>
        <Group gap={4} align="center">
          <Text fz="xs" c="dimmed">
            {t("translationSuggestionModal.submittedByLabel")}
          </Text>
          <UserChip user={suggestion.submitted_by} />
          <ReportButton
            targetType={TargetTypeEnum.TRANSLATION_SUGGESTION}
            targetId={suggestion.id}
            ownerId={suggestion.submitted_by.id}
            ownerUsername={suggestion.submitted_by.username}
          />
          <WarnAndRemoveButton
            targetType={TargetTypeEnum.TRANSLATION_SUGGESTION}
            targetId={suggestion.id}
            ownerId={suggestion.submitted_by.id}
            ownerUsername={suggestion.submitted_by.username}
          />
        </Group>
      </Group>
      <ValueTabs current={suggestion.current_value} proposed={suggestion.proposed_value} />
      {correction !== null && (
        <Textarea
          ref={correctionRef}
          label={t("translationSuggestionModal.correctionLabel")}
          description={t("translationSuggestionModal.correctionHint")}
          value={correction}
          onChange={event => setCorrection(event.currentTarget.value)}
          error={
            correctionError &&
            (correctionError === "required"
              ? t("translationSuggestionModal.validationRequired")
              : t("translationSuggestionModal.validationTooLong", { max: PROPOSED_VALUE_MAX_LENGTH[suggestion.field] }))
          }
          autosize
          minRows={suggestion.field === FieldEnum.SUMMARY ? 4 : 1}
        />
      )}
      {suggestion.status === TranslationSuggestionStatusEnum.REJECTED && suggestion.rejection_reason && (
        <Text fz="xs" c="dimmed">
          {t("translationSuggestionModal.rejectionReason", { reason: suggestion.rejection_reason })}
        </Text>
      )}
      {suggestion.status !== TranslationSuggestionStatusEnum.PENDING &&
        suggestion.status !== TranslationSuggestionStatusEnum.WITHDRAWN &&
        suggestion.reviewed_by && (
          <Group gap={4} align="center">
            <Text fz="xs" c="dimmed">
              {t("translationSuggestionModal.reviewedByLabel")}
            </Text>
            <UserChip user={suggestion.reviewed_by} size={18} />
          </Group>
        )}

      {(showWithdraw || showModerate) && (
        <Group justify="flex-end" gap={8} mt={4}>
          {showWithdraw && (
            <Button variant="outline" color="error" size="sm" onClick={handleWithdraw} isLoading={isWithdrawing}>
              {t("translationSuggestionModal.withdrawButton")}
            </Button>
          )}
          {showModerate && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCorrection(correction === null ? suggestion.proposed_value : null)}
              >
                {correction === null
                  ? t("translationSuggestionModal.correctButton")
                  : t("translationSuggestionModal.discardCorrectionButton")}
              </Button>
              {correctionError === null && (
                <ReviewActions
                  item="translation"
                  acceptLabel={
                    correction === null
                      ? t("translationSuggestionModal.acceptButton")
                      : t("translationSuggestionModal.acceptCorrectedButton")
                  }
                  isAccepting={isAccepting}
                  isRejecting={isRejecting}
                  confirmAccept={t("translationSuggestionModal.acceptConfirmText")}
                  onAccept={handleAccept}
                  onReject={handleReject}
                />
              )}
            </>
          )}
        </Group>
      )}
    </Stack>
  );
}
