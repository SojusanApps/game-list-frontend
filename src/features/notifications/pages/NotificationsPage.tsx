import { Loader, Group, SegmentedControl, Select } from "@mantine/core";
import { IconTrash, IconCheck } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { Notification } from "@/client";
import { Button } from "@/components/ui/Button";
import { PageMeta } from "@/components/ui/PageMeta";
import { PageShell, PageTitle } from "@/components/ui/PageShell";
import { useConfirm } from "@/hooks/useConfirm";
import { useUrlState } from "@/hooks/useUrlState";

import {
  useGetNotifications,
  useMarkNotificationAsRead,
  useMarkAllNotificationsAsRead,
  useDeleteNotification,
  useDeleteAllReadNotifications,
} from "../hooks/notificationQueries";
import { NotificationList } from "./NotificationList";

export default function NotificationsPage(): React.JSX.Element {
  const { t } = useTranslation("notifications");
  const { search, update } = useUrlState();
  const page = typeof search.page === "number" ? search.page : 1;
  const setPage = (next: number) => update({ page: next === 1 ? undefined : next }, { keepPage: true });
  const unreadFilter = search.unread === "unread" || search.unread === "read" ? search.unread : "all";
  const setUnreadFilter = (value: string) => update({ unread: value === "all" ? undefined : value });
  const categoryFilter = typeof search.category === "string" ? search.category : null;
  const setCategoryFilter = (value: string | null) => update({ category: value ?? undefined });
  const levelFilter = typeof search.level === "string" ? search.level : null;
  const setLevelFilter = (value: string | null) => update({ level: value ?? undefined });

  const queryParams: Record<string, boolean | string | undefined | number> = { page };
  if (unreadFilter === "unread") {
    queryParams.unread = true;
  }
  if (unreadFilter === "read") {
    queryParams.unread = false;
  }
  if (categoryFilter) {
    queryParams.category = categoryFilter;
  }
  if (levelFilter) {
    queryParams.level = levelFilter;
  }

  const { confirm, confirmModal } = useConfirm();
  const { data: notificationsData, isLoading, isFetching } = useGetNotifications(queryParams);
  const { mutate: markAsRead } = useMarkNotificationAsRead();
  const { mutate: markAllAsRead } = useMarkAllNotificationsAsRead();
  const { mutate: deleteOne } = useDeleteNotification();
  const { mutate: deleteAllRead } = useDeleteAllReadNotifications();

  const notifications = notificationsData?.results ?? [];

  const handleMarkAsRead = (id: number) => {
    markAsRead({ id });
  };

  const handleMarkAllRead = async () => {
    if (await confirm({ title: t("page.markAllRead"), message: t("page.confirmMarkAll") })) {
      markAllAsRead();
    }
  };

  const handleDeleteOne = async (id: number) => {
    if (await confirm({ title: t("page.tooltipDelete"), message: t("page.confirmDelete"), isDestructive: true })) {
      deleteOne({ id });
    }
  };

  const handleDeleteAllRead = async () => {
    if (await confirm({ title: t("page.deleteAllRead"), message: t("page.confirmDeleteAll"), isDestructive: true })) {
      deleteAllRead();
    }
  };

  const hasUnread = notifications.some((n: Notification) => n.unread);
  const hasRead = notifications.some((n: Notification) => !n.unread);

  return (
    <PageShell width="default">
      {confirmModal}
      <PageMeta title={t("page.title")} noindex />
      <Group justify="space-between" align="center" mb={24} gap={16} wrap="wrap">
        <Group gap={8}>
          <PageTitle>{t("page.title")}</PageTitle>
          {isFetching && <Loader size="sm" />}
        </Group>
        <Group gap="sm">
          {hasUnread && (
            <Button onClick={handleMarkAllRead} size="sm">
              <IconCheck style={{ width: 16, height: 16, marginRight: 4 }} />
              {t("page.markAllRead")}
            </Button>
          )}
          {hasRead && (
            <Button onClick={handleDeleteAllRead} variant="destructive" size="sm">
              <IconTrash style={{ width: 16, height: 16, marginRight: 4 }} />
              {t("page.deleteAllRead")}
            </Button>
          )}
        </Group>
      </Group>

      <Group mb={16} gap={16} align="flex-end">
        <SegmentedControl
          value={unreadFilter}
          onChange={val => {
            setUnreadFilter(val);
          }}
          data={[
            { label: t("page.filterAll"), value: "all" },
            { label: t("page.filterUnread"), value: "unread" },
            { label: t("page.filterRead"), value: "read" },
          ]}
        />
        <Select
          placeholder={t("page.filterCategory")}
          aria-label={t("page.filterCategory")}
          value={categoryFilter}
          onChange={val => {
            setCategoryFilter(val);
          }}
          data={[
            { label: t("page.categorySystem"), value: "system" },
            { label: t("page.categoryFriendship"), value: "friendship" },
            { label: t("page.categoryGameRelease"), value: "game_release" },
            { label: t("page.categoryTranslation"), value: "translation" },
          ]}
          clearable
          style={{ width: 200 }}
        />
        <Select
          placeholder={t("page.filterLevel")}
          aria-label={t("page.filterLevel")}
          value={levelFilter}
          onChange={val => {
            setLevelFilter(val);
          }}
          data={[
            { label: t("page.levelInfo"), value: "info" },
            { label: t("page.levelSuccess"), value: "success" },
            { label: t("page.levelWarning"), value: "warning" },
            { label: t("page.levelError"), value: "error" },
          ]}
          clearable
          style={{ width: 200 }}
        />
        {(unreadFilter !== "all" || categoryFilter !== null || levelFilter !== null) && (
          <Button
            variant="ghost"
            onClick={() => {
              update({ unread: undefined, category: undefined, level: undefined });
            }}
          >
            {t("page.clearFilters")}
          </Button>
        )}
      </Group>

      <NotificationList
        notifications={notifications}
        count={notificationsData?.count ?? 0}
        page={page}
        onPageChange={setPage}
        isLoading={isLoading}
        onMarkAsRead={handleMarkAsRead}
        onDelete={handleDeleteOne}
      />
    </PageShell>
  );
}
