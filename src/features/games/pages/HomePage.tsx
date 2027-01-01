import { Box, Group, Stack, Text, Title } from "@mantine/core";
import { useNavigate } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/Button";
import { PageMeta } from "@/components/ui/PageMeta";
import { PageShell } from "@/components/ui/PageShell";
import { Panel } from "@/components/ui/Panel";
import { SITE_NAME, SITE_URL } from "@/config/site";
import { useAuth, useCurrentUser } from "@/features/auth";
import { useGetUserDetails } from "@/features/users/hooks/userQueries";

import { CatalogueCarousels } from "../components/home/CatalogueCarousels";
import { MemberSections } from "../components/home/MemberSections";
import { useGamePreviewDrawer } from "../hooks/useGamePreviewDrawer";

export default function HomePage(): React.JSX.Element {
  const { t } = useTranslation("games");
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const { data: currentUser } = useCurrentUser();
  const { data: userDetails } = useGetUserDetails(currentUser?.id);
  const { openPreview, previewDrawer } = useGamePreviewDrawer();
  const hasEmptyList = userDetails?.game_list_statistics.total === 0;

  const renderHeader = () => {
    if (!isAuthenticated) {
      return (
        <Box component="header">
          <Title order={1} mb="xs">
            {t("home.heading")}
          </Title>
          <Text c="dimmed" maw={720}>
            {t("home.intro")}
          </Text>
          <Group mt="lg" gap="md">
            <Button onClick={() => login()}>{t("home.signIn")}</Button>
            <Button onClick={() => navigate({ to: "/search" })} variant="outline">
              {t("home.browse")}
            </Button>
          </Group>
        </Box>
      );
    }
    return (
      <Box component="header">
        <Title order={1}>
          {currentUser ? t("home.greeting", { username: currentUser.username }) : t("home.title")}
        </Title>
        {hasEmptyList && (
          <Panel mt="lg">
            <Title order={2} fz="lg" mb={4}>
              {t("home.emptyTitle")}
            </Title>
            <Text c="dimmed">{t("home.emptyDescription")}</Text>
            <Group mt="md" gap="md">
              <Button onClick={() => navigate({ to: "/search" })}>{t("home.browse")}</Button>
              <Button onClick={() => navigate({ to: "/import" })} variant="outline">
                {t("import.title")}
              </Button>
            </Group>
          </Panel>
        )}
      </Box>
    );
  };

  return (
    <PageShell width="wide">
      <PageMeta
        title={t("home.title")}
        description={t("home.metaDescription")}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: SITE_NAME,
          url: `${SITE_URL}/`,
          potentialAction: {
            "@type": "SearchAction",
            target: `${SITE_URL}/search?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        }}
      />
      <Stack gap={64}>
        {renderHeader()}
        {currentUser && (
          <MemberSections
            userId={currentUser.id}
            slug={currentUser.slug || String(currentUser.id)}
            onPreview={openPreview}
          />
        )}
        <CatalogueCarousels onPreview={openPreview} />
      </Stack>
      {previewDrawer}
    </PageShell>
  );
}
