import { ActionIcon, Badge, Checkbox, Group, Menu, Text, Tooltip, VisuallyHidden } from "@mantine/core";
import { IconArrowRight, IconDeviceGamepad2, IconDots, IconMusic } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { ReportStatusEnum, StoreMapping } from "@/client";
import { UserChip } from "@/components/ui/UserChip";
import { EnumPlatformLogo } from "@/features/games/components/import/platformDisplay";
import { ReviewActions } from "@/features/moderation/components/ReviewActions";
import { cn } from "@/utils/cn";
import { formatDisplayDate } from "@/utils/dateUtils";

import { useAcceptStoreMapping, useCreateStoreMapping, useRejectStoreMapping } from "../hooks/storeMappingQueries";
import { StatusBadge } from "./StatusBadge";

import styles from "./MappingRow.module.css";

interface MappingRowProps {
  mapping: StoreMapping;
  isSelected: boolean;
  onSelectedChange: (isSelected: boolean) => void;
  /** Opens the search for the right game. */
  onChangeGame: () => void;
  showStatus: boolean;
}

/** One line of the store mapping queue: the item on the store, the game it was matched to and the decision. */
export function MappingRow({
  mapping,
  isSelected,
  onSelectedChange,
  onChangeGame,
  showStatus,
}: Readonly<MappingRowProps>): React.JSX.Element {
  const { t } = useTranslation("admin");
  const { mutateAsync: acceptMapping, isPending: isAccepting } = useAcceptStoreMapping();
  const { mutateAsync: rejectMapping, isPending: isRejecting } = useRejectStoreMapping();
  const { mutate: createMapping, isPending: isMarking } = useCreateStoreMapping();
  const isPending = mapping.status === ReportStatusEnum.PENDING;
  const title = mapping.store_title || mapping.store_id;

  return (
    <div className={cn(styles.row, isSelected && styles.selected)}>
      <div className={styles.select}>
        {isPending && (
          <Checkbox
            checked={isSelected}
            onChange={event => onSelectedChange(event.currentTarget.checked)}
            aria-label={t("storeMappings.select", { title })}
            data-queue-action="select"
          />
        )}
      </div>

      <div className={styles.store}>
        <Group gap={8} wrap="nowrap">
          <Tooltip label={t(`storeMappings.platform.${mapping.platform}`)} withArrow>
            <span style={{ display: "flex" }}>
              <EnumPlatformLogo platform={mapping.platform} />
              <VisuallyHidden>{t(`storeMappings.platform.${mapping.platform}`)}</VisuallyHidden>
            </span>
          </Tooltip>
          <Text fz="sm" fw={600} style={{ overflowWrap: "anywhere" }}>
            {title}
          </Text>
        </Group>
        <Text fz="xs" c="dimmed" style={{ overflowWrap: "anywhere" }}>
          {t("storeMappings.storeIdLabel", { id: mapping.store_id })}
        </Text>
      </div>

      <IconArrowRight size={18} className={styles.arrow} aria-hidden />

      <Group gap={8} className={styles.target}>
        {mapping.game ? (
          <Link
            to="/game/$id/$slug"
            params={{ id: mapping.game.id.toString(), slug: mapping.game.slug || "" }}
            className={styles.game}
          >
            {mapping.game.title}
          </Link>
        ) : (
          <Badge variant="light" color="gray">
            {t("storeMappings.notAGame")}
          </Badge>
        )}
        {mapping.same_title && (
          <Badge variant="light" color="success" size="sm">
            {t("storeMappings.sameTitle")}
          </Badge>
        )}
        {showStatus && <StatusBadge status={mapping.status} />}
        {mapping.rejection_reason && (
          <Text fz="xs" c="dimmed">
            {t("queue.rejectionReason", { reason: mapping.rejection_reason })}
          </Text>
        )}
      </Group>

      <Group gap={8} className={styles.author}>
        <UserChip user={mapping.submitted_by} size={18} />
        <Text fz="xs" c="dimmed">
          {formatDisplayDate(mapping.submitted_at)}
        </Text>
      </Group>

      <Group gap={8} wrap="nowrap" className={styles.actions}>
        {isPending && (
          <ReviewActions
            item="mapping"
            compact
            acceptLabel={t("storeMappings.acceptButton")}
            rejectLabel={t("storeMappings.rejectButton")}
            isAccepting={isAccepting}
            isRejecting={isRejecting}
            onAccept={() => acceptMapping({ id: mapping.id })}
            onReject={reason => rejectMapping({ id: mapping.id, rejection_reason: reason })}
          />
        )}
        {mapping.status !== ReportStatusEnum.REJECTED && (
          <Menu position="bottom-end" withArrow>
            <Menu.Target>
              <ActionIcon
                size="lg"
                variant="subtle"
                color="gray"
                loading={isMarking}
                aria-label={t("storeMappings.moreActions", { title })}
              >
                <IconDots size={18} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item leftSection={<IconDeviceGamepad2 size={16} />} onClick={onChangeGame}>
                {t("storeMappings.changeGame")}
              </Menu.Item>
              {!mapping.not_a_game && (
                <Menu.Item
                  leftSection={<IconMusic size={16} />}
                  onClick={() =>
                    createMapping({
                      platform: mapping.platform,
                      store_id: mapping.store_id,
                      store_title: mapping.store_title,
                      not_a_game: true,
                    })
                  }
                >
                  {t("storeMappings.markNotAGame")}
                </Menu.Item>
              )}
            </Menu.Dropdown>
          </Menu>
        )}
      </Group>
    </div>
  );
}
