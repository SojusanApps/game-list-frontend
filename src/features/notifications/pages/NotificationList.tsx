import { ActionIcon, Badge, Box, Group, Skeleton, Stack, Text, Title, Tooltip } from "@mantine/core";
import { IconCheck, IconTrash } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import dayjs from "dayjs";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { Notification } from "@/client";
import { derivePageCount, LIST_PAGE_SIZE, PaginationControls } from "@/components/ui/PaginatedTable";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { cn } from "@/utils/cn";
import { formatDisplayTime } from "@/utils/dateUtils";

import { FriendRequestActions } from "../components/FriendRequestActions";
import { groupByDay } from "../utils/groupByDay";
import { formatText, getCategoryStyle } from "../utils/notificationBadges";
import { getNotificationLink } from "../utils/notificationLink";

import styles from "./NotificationList.module.css";

interface NotificationListProps {
  notifications: Notification[];
  count: number;
  page: number;
  onPageChange: (page: number) => void;
  isLoading: boolean;
  onMarkAsRead: (id: number) => void;
  onDelete: (id: number) => void;
}

/** The notifications page's list: one item per notification, grouped by day, with the pager below. */
export function NotificationList({
  notifications,
  count,
  page,
  onPageChange,
  isLoading,
  onMarkAsRead,
  onDelete,
}: Readonly<NotificationListProps>): React.JSX.Element {
  const { t, i18n } = useTranslation("notifications");

  if (isLoading) {
    return (
      <Stack gap={8}>
        {["a", "b", "c", "d"].map(key => (
          <Skeleton key={key} h={72} radius="md" />
        ))}
      </Stack>
    );
  }

  if (notifications.length === 0) {
    return (
      <Text ta="center" c="dimmed" py={32}>
        {t("page.noNotifications")}
      </Text>
    );
  }

  const dayLabel = (day: string) => {
    if (dayjs(day).isSame(dayjs(), "day")) {
      return t("page.today");
    }
    if (dayjs(day).isSame(dayjs().subtract(1, "day"), "day")) {
      return t("page.yesterday");
    }
    return dayjs(day).toDate().toLocaleDateString(i18n.language, { day: "numeric", month: "long", year: "numeric" });
  };

  const renderNotification = (notification: Notification) => {
    const { actor, target } = notification;
    const entity = [actor, target].find(candidate => candidate?.type === "user");
    const link = getNotificationLink(notification);
    const gameLink = link.to === "/game/$id/$slug" ? link : null;
    return (
      <Box component="li" key={notification.id} className={cn(styles.item, notification.unread && styles.unread)}>
        <Group wrap="nowrap" align="flex-start" gap={12}>
          <UserAvatar name={entity?.str} src={entity?.gravatar_url} size={40} />
          <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
            <Text fz="sm">
              {entity?.type === "user" ? (
                <Link
                  to="/profile/$id/$slug"
                  params={{ id: String(entity.id), slug: entity.slug || "" }}
                  className={styles.link}
                >
                  {entity.str || t("page.someone")}
                </Link>
              ) : (
                t("page.someone")
              )}{" "}
              {gameLink ? (
                <Link to={gameLink.to} params={gameLink.params} className={styles.link}>
                  {notification.verb}
                </Link>
              ) : (
                notification.verb
              )}
            </Text>
            <Group gap={8}>
              {notification.unread && (
                <Badge size="sm" color="primary">
                  {t("page.badgeNew")}
                </Badge>
              )}
              <Badge
                size="sm"
                style={{ ...getCategoryStyle(notification.category), borderWidth: "1px", borderStyle: "solid" }}
              >
                {formatText(t, notification.category)}
              </Badge>
              <Text component="time" dateTime={notification.timestamp} fz="xs" c="var(--color-text-600)">
                {formatDisplayTime(notification.timestamp)}
              </Text>
            </Group>
            {entity && (
              <FriendRequestActions
                senderId={entity.id}
                unreadNotificationId={notification.unread ? notification.id : undefined}
              />
            )}
          </Stack>
          {notification.unread ? (
            <Tooltip label={t("page.tooltipMarkRead")}>
              <ActionIcon
                variant="subtle"
                color="primary"
                size="lg"
                aria-label={t("page.tooltipMarkRead")}
                onClick={() => onMarkAsRead(notification.id)}
              >
                <IconCheck size={18} />
              </ActionIcon>
            </Tooltip>
          ) : (
            <Tooltip label={t("page.tooltipDelete")}>
              <ActionIcon
                variant="subtle"
                color="error"
                size="lg"
                aria-label={t("page.tooltipDelete")}
                onClick={() => onDelete(notification.id)}
              >
                <IconTrash size={18} />
              </ActionIcon>
            </Tooltip>
          )}
        </Group>
      </Box>
    );
  };

  return (
    <>
      <Stack gap={24}>
        {groupByDay(notifications).map(({ day, items }) => (
          <Box component="section" key={day}>
            <Title order={2} fz="sm" fw={700} c="var(--color-text-600)" mb={8}>
              {dayLabel(day)}
            </Title>
            <Stack gap={8} component="ul" className={styles.list}>
              {items.map(notification => renderNotification(notification))}
            </Stack>
          </Box>
        ))}
      </Stack>
      <PaginationControls
        page={page}
        totalPages={derivePageCount({ count, pageSize: LIST_PAGE_SIZE, page })}
        onPageChange={onPageChange}
      />
    </>
  );
}
