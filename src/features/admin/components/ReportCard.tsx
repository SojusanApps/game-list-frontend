import { Badge, Group, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconAlertTriangle } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { PageEnum, ReportQueueItem, ReportStatusEnum, ReportTargetPage, SourceEnum, TargetTypeEnum } from "@/client";
import { Panel } from "@/components/ui/Panel";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { UserChip } from "@/components/ui/UserChip";
import { ReviewActions } from "@/features/moderation/components/ReviewActions";
import { useAcceptReport, useRejectReport } from "@/features/moderation/hooks/moderationQueries";
import { WARNING_LIMIT } from "@/features/moderation/utils/report";
import { formatDisplayDateTime } from "@/utils/dateUtils";

import { StatusBadge } from "./StatusBadge";

import styles from "./ReportCard.module.css";

const TARGET_ROUTES = {
  [PageEnum.PROFILE]: "/profile/$id/$slug",
  [PageEnum.GAME]: "/game/$id/$slug",
  [PageEnum.GAME_REVIEWS]: "/game/$id/$slug/reviews",
  [PageEnum.GAME_LIST]: "/game-list/$id/$slug",
  [PageEnum.COLLECTION]: "/collection/$id/$slug",
} as const satisfies Record<PageEnum, string>;

/** Opens the page that shows the reported content, in a new tab so the place in the queue is kept. */
function TargetLink({ target }: Readonly<{ target: ReportTargetPage }>): React.JSX.Element {
  const { t } = useTranslation("admin");
  return (
    <Link
      to={TARGET_ROUTES[target.page]}
      params={{ id: String(target.id), slug: target.slug }}
      target="_blank"
      className={styles.contextLink}
    >
      {target.title
        ? t("reports.openTargetNamed", { page: t(`reports.targetPage.${target.page}`), title: target.title })
        : t("reports.openTarget", { page: t(`reports.targetPage.${target.page}`) })}
    </Link>
  );
}

function ReportedContent({ report }: Readonly<{ report: ReportQueueItem }>): React.JSX.Element {
  const { t } = useTranslation("admin");
  if (report.target_type === TargetTypeEnum.AVATAR) {
    // The backend sends no picture once the avatar has been hidden.
    return report.reported_user.gravatar_url ? (
      <UserAvatar name={report.reported_user.username} src={report.reported_user.gravatar_url} size={96} />
    ) : (
      <Text fz="sm" fs="italic" c="var(--color-text-600)">
        {t("reports.avatarHidden")}
      </Text>
    );
  }
  return (
    <Text component="blockquote" m={0} fz="sm" className={styles.content}>
      {report.reported_value || t("reports.noSnapshot")}
    </Text>
  );
}

function ReviewedBy({ report }: Readonly<{ report: ReportQueueItem }>): React.JSX.Element | null {
  const { t } = useTranslation("admin");
  if (!report.reviewed_by) {
    return null;
  }
  return (
    <Stack gap={4}>
      <Group gap={6}>
        <Text fz="xs" c="dimmed">
          {t("reports.reviewedByLabel")}
        </Text>
        <UserChip user={report.reviewed_by} size={18} />
        {report.reviewed_at && (
          <Text fz="xs" c="dimmed">
            {formatDisplayDateTime(report.reviewed_at)}
          </Text>
        )}
      </Group>
      {report.rejection_reason && (
        <Text fz="xs" c="dimmed">
          {t("queue.rejectionReason", { reason: report.rejection_reason })}
        </Text>
      )}
    </Stack>
  );
}

interface ReportCardProps {
  report: ReportQueueItem;
  /** Hidden when the list shows a single status anyway. */
  showStatus: boolean;
}

/** One decision: the reported content, everyone who reported it and why, and the standing of its author. */
export function ReportCard({ report, showStatus }: Readonly<ReportCardProps>): React.JSX.Element {
  const { t } = useTranslation("admin");
  const { t: tModeration } = useTranslation("moderation");
  const { mutateAsync: acceptReport, isPending: isAccepting } = useAcceptReport();
  const { mutateAsync: rejectReport, isPending: isRejecting } = useRejectReport();

  const reports = [report, ...report.related_reports];
  const { username } = report.reported_user;

  const handleAccept = async () => {
    const accepted = await acceptReport(report.id);
    const isNewBan = accepted.reported_user_is_banned && !report.reported_user_is_banned;
    notifications.show({
      title: t("reports.acceptedTitle"),
      message: isNewBan
        ? t("reports.acceptedBanned", { username })
        : t("reports.acceptedWarnings", {
            username,
            count: accepted.reported_user_warning_count,
            max: WARNING_LIMIT,
          }),
      color: isNewBan ? "orange" : "green",
    });
  };

  const handleReject = async (reason: string | undefined) => {
    await rejectReport({ id: report.id, rejection_reason: reason });
    notifications.show({ title: t("reports.rejectedTitle"), message: t("reports.rejectedMessage"), color: "green" });
  };

  return (
    <Panel p={20}>
      <Stack gap={16}>
        <Group justify="space-between" gap={12}>
          <Group gap={8}>
            {showStatus && <StatusBadge status={report.status} />}
            <Badge variant="light">{t(`reports.types.${report.target_type}`)}</Badge>
            {report.source === SourceEnum.ADMIN_DIRECT && (
              <Badge variant="light" color="gray">
                {tModeration(`source.${report.source}`)}
              </Badge>
            )}
          </Group>
          <Group gap={8}>
            <UserChip user={report.reported_user} size={24} />
            {report.reported_user_is_banned ? (
              <Badge color="error">{t("reports.banned")}</Badge>
            ) : (
              <Badge variant="light" color={report.reported_user_warning_count > 0 ? "error" : "gray"}>
                {t("reports.warnings", { count: report.reported_user_warning_count, max: WARNING_LIMIT })}
              </Badge>
            )}
          </Group>
        </Group>

        <Stack gap={8} align="flex-start">
          <ReportedContent report={report} />
          <TargetLink target={report.target_page} />
        </Stack>

        <Stack gap={8}>
          <Text fz="sm" fw={700}>
            {t("reports.reportCount", { count: reports.length })}
          </Text>
          <ul className={styles.reasons}>
            {reports.map(({ id, reason, reported_by, submitted_at }) => (
              <li key={id}>
                <Text fz="sm">{reason}</Text>
                <Group gap={8}>
                  <UserChip user={reported_by} size={18} />
                  <Text fz="xs" c="dimmed">
                    {formatDisplayDateTime(submitted_at)}
                  </Text>
                </Group>
              </li>
            ))}
          </ul>
        </Stack>

        {report.status === ReportStatusEnum.PENDING ? (
          <ReviewActions
            item="report"
            isAccepting={isAccepting}
            isRejecting={isRejecting}
            onAccept={handleAccept}
            onReject={handleReject}
            confirmAccept={
              <Stack gap={8}>
                <span>{t("reports.acceptConfirmText")}</span>
                {report.accepting_bans_user && (
                  <Group gap={8} wrap="nowrap" align="flex-start" c="var(--color-danger-text)" fw={600}>
                    <IconAlertTriangle size={18} style={{ flexShrink: 0 }} aria-hidden />
                    <span>{t("reports.acceptBans", { username, max: WARNING_LIMIT })}</span>
                  </Group>
                )}
              </Stack>
            }
          />
        ) : (
          <ReviewedBy report={report} />
        )}
      </Stack>
    </Panel>
  );
}
