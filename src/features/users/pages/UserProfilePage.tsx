import { Box, Grid, Group, Skeleton, Stack, Text, Title } from "@mantine/core";
import { getRouteApi, Link } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { TargetTypeEnum } from "@/client";
import { Button } from "@/components/ui/Button";
import { PageMeta } from "@/components/ui/PageMeta";
import { PageShell } from "@/components/ui/PageShell";
import { Panel } from "@/components/ui/Panel";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { useCurrentUserId } from "@/features/auth";
import { useGamePreviewDrawer } from "@/features/games/hooks/useGamePreviewDrawer";
import { entriesToPreviewGames } from "@/features/games/utils/previewGames";
import { ReportButton } from "@/features/moderation/components/ReportButton";
import { WarnAndRemoveButton } from "@/features/moderation/components/WarnAndRemoveButton";

import { AdminActionsPanel } from "../components/AdminActionsPanel";
import FriendshipButtons from "../components/FriendshipButtons";
import GameListUpdate from "../components/GameListUpdate";
import UserFriendsList from "../components/UserFriendsList";
import UserProfileInformation from "../components/UserProfileInformation";
import UserStatistics from "../components/UserStatistics";
import { useGetUserDetails } from "../hooks/userQueries";

const routeApi = getRouteApi("/profile/$id/$slug");

export default function UserProfilePage(): React.JSX.Element {
  const { id, slug } = routeApi.useParams();
  const validUserId = Number(id);

  const { data: userDetails, isLoading: isUserDetailsLoading } = useGetUserDetails(validUserId);
  const currentUserId = useCurrentUserId();
  const { data: currentUserDetails } = useGetUserDetails(currentUserId ?? undefined);
  const { t } = useTranslation("users");
  const { openPreview, previewDrawer } = useGamePreviewDrawer();

  const pageTitle = isUserDetailsLoading
    ? t("profile.loading")
    : t("profile.pageTitle", { username: userDetails?.username });

  const isOwnProfile = Number(currentUserId) === Number(validUserId);

  // Waits for the viewer's details, because their slug is a part of the address.
  const renderCompareLink = (isMain: boolean) =>
    currentUserDetails && (
      <Link
        to="/game-list/compare/$firstUserId/$firstUserSlug/$secondUserId/$secondUserSlug"
        params={{
          firstUserId: String(currentUserDetails.id),
          firstUserSlug: currentUserDetails.slug || String(currentUserDetails.id),
          secondUserId: id,
          secondUserSlug: slug,
        }}
        style={{ width: "100%", textDecoration: "none" }}
      >
        <Button component="span" fullWidth variant={isMain ? "default" : "outline"}>
          {t("profile.compareButton")}
        </Button>
      </Link>
    );

  return (
    <PageShell width="default">
      <Grid gap={24}>
        <PageMeta title={pageTitle} type="profile" />

        {isUserDetailsLoading ? (
          <>
            <Grid.Col span={{ base: 12, md: 3 }}>
              <Stack gap={16}>
                <Skeleton w="100%" h={192} style={{ borderRadius: 12 }} />
                <Skeleton w="100%" h={40} style={{ borderRadius: 8 }} />
                <Skeleton w="100%" h={40} style={{ borderRadius: 8 }} />
                <Skeleton w="100%" h={128} style={{ borderRadius: 12 }} />
              </Stack>
            </Grid.Col>
            <Grid.Col span={{ base: 12, md: 9 }}>
              <Stack gap={16}>
                <Skeleton w="33%" h={32} style={{ borderRadius: 8 }} />
                <Skeleton w="100%" h={192} style={{ borderRadius: 12 }} />
                <Skeleton w="100%" h={256} style={{ borderRadius: 12 }} />
              </Stack>
            </Grid.Col>
          </>
        ) : (
          <>
            <Grid.Col span={{ base: 12, md: 3 }}>
              <Stack gap={16}>
                <Box
                  style={{
                    position: "relative",
                    borderRadius: 12,
                    overflow: "hidden",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
                    border: "1px solid var(--color-background-200)",
                  }}
                >
                  <Box style={{ aspectRatio: "1/1" }}>
                    <UserAvatar name={userDetails?.username} src={userDetails?.gravatar_url} size="fill" />
                  </Box>
                  <Group gap={4} style={{ position: "absolute", top: 8, right: 8 }}>
                    <ReportButton
                      targetType={TargetTypeEnum.AVATAR}
                      targetId={validUserId}
                      ownerId={validUserId}
                      ownerUsername={userDetails?.username ?? ""}
                    />
                    <WarnAndRemoveButton
                      targetType={TargetTypeEnum.AVATAR}
                      targetId={validUserId}
                      ownerId={validUserId}
                      ownerUsername={userDetails?.username ?? ""}
                    />
                  </Group>
                </Box>

                {!isOwnProfile && (
                  <FriendshipButtons
                    currentUserId={currentUserId}
                    userId={validUserId}
                    username={userDetails?.username}
                    renderCompareLink={renderCompareLink}
                  />
                )}

                <Link
                  to={"/game-list/$id/$slug"}
                  params={{ id, slug }}
                  style={{ width: "100%", textDecoration: "none" }}
                >
                  <Button component="span" fullWidth variant={isOwnProfile ? "default" : "outline"}>
                    {t("profile.gameListButton")}
                  </Button>
                </Link>

                <Link
                  to={"/profile/$id/$slug/collections"}
                  params={{ id, slug }}
                  style={{ width: "100%", textDecoration: "none" }}
                >
                  <Button component="span" fullWidth variant="outline">
                    {t("profile.collectionsButton")}
                  </Button>
                </Link>

                <UserProfileInformation userDetails={userDetails} />
                {userDetails && (
                  <AdminActionsPanel
                    userId={validUserId}
                    isTargetStaff={!!userDetails.is_staff}
                    isBanned={!!userDetails.is_banned}
                    banReason={userDetails.ban_reason}
                  />
                )}
                <UserFriendsList userDetails={userDetails} />
              </Stack>
            </Grid.Col>

            <Grid.Col span={{ base: 12, md: 9 }}>
              <Stack gap={24}>
                <Group gap={8} align="center">
                  <Title order={1} fz={30} fw={700} c="var(--color-text-900)">
                    {userDetails?.username}
                  </Title>
                  <ReportButton
                    targetType={TargetTypeEnum.USERNAME}
                    targetId={validUserId}
                    ownerId={validUserId}
                    ownerUsername={userDetails?.username ?? ""}
                  />
                  <WarnAndRemoveButton
                    targetType={TargetTypeEnum.USERNAME}
                    targetId={validUserId}
                    ownerId={validUserId}
                    ownerUsername={userDetails?.username ?? ""}
                  />
                </Group>

                <Panel component="section">
                  <Title order={2} fz={18} fw={700} c="var(--color-text-900)" mb={16}>
                    {t("profile.statistics")}
                  </Title>
                  <UserStatistics userDetails={userDetails} />
                </Panel>

                <Panel component="section">
                  <Group
                    justify="space-between"
                    align="center"
                    pb={16}
                    mb={16}
                    style={{ borderBottom: "1px solid var(--color-background-200)" }}
                  >
                    <Title order={2} fz={18} fw={700} c="var(--color-text-900)">
                      {t("profile.lastUpdates")}
                    </Title>
                    <Link
                      to={"/game-list/$id/$slug"}
                      params={{ id, slug }}
                      style={{ fontSize: 13, fontWeight: 500, color: "var(--color-link)" }}
                    >
                      {t("profile.viewHistory")}
                    </Link>
                  </Group>

                  <Stack gap={12}>
                    {userDetails?.latest_game_list_updates.length === 0 ? (
                      <Text size="sm" fs="italic" c="var(--color-text-500)">
                        {t("profile.noLastUpdates")}
                      </Text>
                    ) : (
                      userDetails?.latest_game_list_updates.map(latestGameListUpdate => (
                        <GameListUpdate
                          key={latestGameListUpdate.id}
                          latestGameListUpdate={latestGameListUpdate}
                          onPreview={gameId =>
                            openPreview(gameId, entriesToPreviewGames(userDetails.latest_game_list_updates))
                          }
                        />
                      ))
                    )}
                  </Stack>
                </Panel>
              </Stack>
            </Grid.Col>
          </>
        )}
      </Grid>
      {previewDrawer}
    </PageShell>
  );
}
