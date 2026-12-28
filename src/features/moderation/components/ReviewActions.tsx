import { ActionIcon, Button as MantineButton, Group, Popover, Stack, Text, Textarea, Tooltip } from "@mantine/core";
import { IconCheck, IconX } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/Button";

import { REJECTION_REASONS, type ReviewedItem } from "../utils/rejectionReasons";

const REASON_MAX_LENGTH = 500;

interface ReviewActionsProps {
  /** What is being reviewed; decides which ready-made rejection reasons are offered. */
  item: ReviewedItem;
  /** Both resolve once the list shows the outcome, and reject after a failure was shown to the admin. */
  onAccept: () => Promise<unknown>;
  onReject: (reason: string | undefined) => Promise<unknown>;
  isAccepting: boolean;
  isRejecting: boolean;
  /** Asked before accepting. Without it the item is accepted at once. */
  confirmAccept?: React.ReactNode;
  acceptLabel?: string;
  rejectLabel?: string;
  /** Icons instead of labelled buttons, for dense lists. */
  compact?: boolean;
}

interface TriggerProps {
  kind: "accept" | "reject";
  label: string;
  compact: boolean;
  isLoading: boolean;
  onClick: () => void;
}

/** `data-queue-action` lets the keyboard shortcuts of a review queue press the button. */
const Trigger = React.forwardRef<HTMLButtonElement, TriggerProps>(function Trigger(
  { kind, label, compact, isLoading, onClick, ...props },
  ref,
) {
  const isAccept = kind === "accept";
  if (compact) {
    const Icon = isAccept ? IconCheck : IconX;
    return (
      <Tooltip label={label} withArrow>
        <ActionIcon
          ref={ref}
          size="lg"
          variant="light"
          color={isAccept ? "success" : "error"}
          aria-label={label}
          loading={isLoading}
          onClick={onClick}
          data-queue-action={kind}
          {...props}
        >
          <Icon size={18} />
        </ActionIcon>
      </Tooltip>
    );
  }
  return (
    <Button
      ref={ref}
      size="sm"
      variant={isAccept ? "default" : "outline"}
      color={isAccept ? undefined : "error"}
      isLoading={isLoading}
      onClick={onClick}
      data-queue-action={kind}
      {...props}
    >
      {label}
    </Button>
  );
});

/** Accept and reject buttons of one reviewed item, with a confirmation and an optional rejection reason. */
export function ReviewActions({
  item,
  onAccept,
  onReject,
  isAccepting,
  isRejecting,
  confirmAccept,
  acceptLabel,
  rejectLabel,
  compact = false,
}: Readonly<ReviewActionsProps>): React.JSX.Element {
  const { t } = useTranslation("moderation");
  const [opened, setOpened] = React.useState<"accept" | "reject" | null>(null);
  const [reason, setReason] = React.useState("");
  const accept = acceptLabel ?? t("review.accept");
  const reject = rejectLabel ?? t("review.reject");

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
      setOpened(null);
      setReason("");
    } catch {
      // The mutation hook already showed the error; the popover stays open so the admin can retry.
    }
  };
  const toggle = (kind: "accept" | "reject") => setOpened(current => (current === kind ? null : kind));

  const cancelButton = (
    <Button variant="ghost" size="sm" onClick={() => setOpened(null)}>
      {t("review.cancel")}
    </Button>
  );

  return (
    <Group gap={8} wrap="nowrap" justify="flex-end">
      <Popover
        opened={opened === "reject"}
        onChange={isOpen => setOpened(isOpen ? "reject" : null)}
        withArrow
        trapFocus
        returnFocus
        position="bottom-end"
      >
        <Popover.Target>
          <Trigger
            kind="reject"
            label={reject}
            compact={compact}
            isLoading={isRejecting}
            onClick={() => toggle("reject")}
          />
        </Popover.Target>
        <Popover.Dropdown aria-label={reject}>
          <Stack
            component="form"
            gap={12}
            w={300}
            onSubmit={event => {
              event.preventDefault();
              void run(() => onReject(reason.trim() || undefined));
            }}
          >
            <Textarea
              data-autofocus
              label={t("review.reasonLabel")}
              value={reason}
              maxLength={REASON_MAX_LENGTH}
              onChange={event => setReason(event.currentTarget.value)}
              onKeyDown={event => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              minRows={2}
              autosize
            />
            <Group gap={6}>
              {REJECTION_REASONS[item].map(key => (
                <MantineButton
                  key={key}
                  size="compact-xs"
                  radius="xl"
                  variant="default"
                  aria-pressed={reason === t(key)}
                  onClick={() => setReason(t(key))}
                >
                  {t(key)}
                </MantineButton>
              ))}
            </Group>
            <Group justify="flex-end" gap={8}>
              {cancelButton}
              <Button type="submit" size="sm" variant="destructive" isLoading={isRejecting}>
                {reject}
              </Button>
            </Group>
          </Stack>
        </Popover.Dropdown>
      </Popover>

      {confirmAccept ? (
        <Popover
          opened={opened === "accept"}
          onChange={isOpen => setOpened(isOpen ? "accept" : null)}
          withArrow
          trapFocus
          returnFocus
          position="bottom-end"
        >
          <Popover.Target>
            <Trigger
              kind="accept"
              label={accept}
              compact={compact}
              isLoading={isAccepting}
              onClick={() => toggle("accept")}
            />
          </Popover.Target>
          <Popover.Dropdown aria-label={accept}>
            <Stack gap={12} w={280}>
              <Text component="div" fz="sm">
                {confirmAccept}
              </Text>
              <Group justify="flex-end" gap={8}>
                {cancelButton}
                <Button data-autofocus size="sm" isLoading={isAccepting} onClick={() => void run(onAccept)}>
                  {accept}
                </Button>
              </Group>
            </Stack>
          </Popover.Dropdown>
        </Popover>
      ) : (
        <Trigger
          kind="accept"
          label={accept}
          compact={compact}
          isLoading={isAccepting}
          onClick={() => void run(onAccept)}
        />
      )}
    </Group>
  );
}
