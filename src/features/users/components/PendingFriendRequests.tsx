import { Group, Stack, Text, Title } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import type { FriendshipRequest } from "@/client";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { UserAvatar } from "@/components/ui/UserAvatar";

import { useAcceptFriendRequest, useGetFriendshipRequests, useRejectFriendRequest } from "../hooks/friendshipQueries";

function PendingRequest({ request }: Readonly<{ request: FriendshipRequest }>) {
  const { t } = useTranslation("users");
  const { mutate: accept, isPending: isAccepting } = useAcceptFriendRequest();
  const { mutate: reject, isPending: isRejecting } = useRejectFriendRequest();
  const { sender } = request;

  return (
    <Group justify="space-between" gap={12}>
      <Group gap={12} wrap="nowrap" style={{ minWidth: 0 }}>
        <UserAvatar name={sender.username} src={sender.gravatar_url} size={40} />
        <Link
          to="/profile/$id/$slug"
          params={{ id: String(sender.id), slug: sender.slug }}
          style={{ color: "var(--color-link)" }}
        >
          <Text component="span" fw={600} truncate>
            {sender.username}
          </Text>
        </Link>
      </Group>
      <Group gap={8}>
        <Button size="sm" isLoading={isAccepting} disabled={isRejecting} onClick={() => accept({ id: request.id })}>
          {t("friendship.accept")}
        </Button>
        <Button
          size="sm"
          variant="outline"
          isLoading={isRejecting}
          disabled={isAccepting}
          onClick={() => reject({ id: request.id })}
        >
          {t("friendship.reject")}
        </Button>
      </Group>
    </Group>
  );
}

/** Friend requests the signed-in user has not answered yet; nothing when there are none. */
export function PendingFriendRequests({ userId }: Readonly<{ userId: number }>) {
  const { t } = useTranslation("users");
  const { data } = useGetFriendshipRequests({ receiver: String(userId) });
  const pending = data?.results.filter(request => !request.rejected_at) ?? [];

  if (pending.length === 0) {
    return null;
  }
  return (
    <Panel component="section">
      <Title order={2} fz="lg" mb={16}>
        {t("friends.pendingTitle")}
      </Title>
      <Stack gap={16}>
        {pending.map(request => (
          <PendingRequest key={request.id} request={request} />
        ))}
      </Stack>
    </Panel>
  );
}
