import { Select } from "@mantine/core";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { ReportStatusEnum, SourceEnum, TargetTypeEnum } from "@/client";
import { useGetReportQueue } from "@/features/moderation/hooks/moderationQueries";
import { buildReportFilters } from "@/features/moderation/utils/report";
import { useGetUserDetails } from "@/features/users/hooks/userQueries";
import { useUrlState } from "@/hooks/useUrlState";

import { AdminPageLayout } from "../components/AdminPageLayout";
import { UserFilter } from "../components/EntityFilters";
import { QueueList } from "../components/QueueList";
import { QueueToolbar } from "../components/QueueToolbar";
import { ReportCard } from "../components/ReportCard";
import { useStatusFilter } from "../hooks/useStatusFilter";

interface ReportsSearch {
  status?: ReportStatusEnum | "all";
  type?: TargetTypeEnum;
  source?: SourceEnum;
  user?: number;
  page?: number;
}

export default function AdminReportsPage(): React.JSX.Element {
  const { t } = useTranslation("admin");
  const { t: tModeration } = useTranslation("moderation");
  const { search, update } = useUrlState();
  const { type, source, user, page = 1, ...rest }: ReportsSearch = search;
  const { status, statusOptions, onStatusChange } = useStatusFilter(rest.status);
  const { data: reportedUser } = useGetUserDetails(user);

  const query = useGetReportQueue(
    buildReportFilters({
      status: status as ReportsSearch["status"],
      targetType: type,
      source,
      reportedUser: user,
      page,
    }),
  );

  const chips = [
    type && { key: "type", name: t("reports.targetTypeFilterLabel"), label: t(`reports.types.${type}`) },
    source && { key: "source", name: t("reports.sourceFilterLabel"), label: tModeration(`source.${source}`) },
    user && {
      key: "user",
      name: t("reports.reportedUserFilterLabel"),
      label: `${t("reports.reportedUserFilterLabel")}: ${reportedUser?.username ?? `#${user}`}`,
    },
  ].filter(chip => !!chip);

  return (
    <AdminPageLayout title={t("reports.title")} subtitle={t("reports.subtitle")}>
      <QueueToolbar
        status={status}
        statusOptions={statusOptions}
        onStatusChange={onStatusChange}
        chips={chips}
        onRemoveChip={key => update({ [key]: undefined })}
        onClearFilters={() => update({ type: undefined, source: undefined, user: undefined })}
        filters={
          <>
            <Select
              label={t("reports.targetTypeFilterLabel")}
              placeholder={t("queue.any")}
              value={type ?? null}
              onChange={value => update({ type: value ?? undefined })}
              data={Object.values(TargetTypeEnum).map(value => ({ value, label: t(`reports.types.${value}`) }))}
              clearable
              w={{ base: "100%", xs: 220 }}
            />
            <Select
              label={t("reports.sourceFilterLabel")}
              placeholder={t("queue.any")}
              value={source ?? null}
              onChange={value => update({ source: value ?? undefined })}
              data={Object.values(SourceEnum).map(value => ({ value, label: tModeration(`source.${value}`) }))}
              clearable
              w={{ base: "100%", xs: 220 }}
            />
            <UserFilter
              label={t("reports.reportedUserFilterLabel")}
              placeholder={t("queue.findUser")}
              value={user}
              onChange={id => update({ user: id })}
            />
          </>
        }
      />
      <QueueList
        query={query}
        page={page}
        renderItem={report => <ReportCard report={report} showStatus={status === "all"} />}
        emptyTitle={
          status === ReportStatusEnum.PENDING && chips.length === 0 ? t("queue.allDone") : t("queue.noMatches")
        }
      />
    </AdminPageLayout>
  );
}
