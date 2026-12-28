import { GravatarQuickEditorCore } from "@gravatar-com/quick-editor";
import { Anchor, Box, Group, Select, Stack, Text, Title } from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { VisibilityEnum } from "@/client";
import { LanguageAndThemeSwitchers } from "@/components/layout/LanguageAndThemeSwitchers";
import { Button } from "@/components/ui/Button";
import { PageMeta } from "@/components/ui/PageMeta";
import { PageShell, PageTitle } from "@/components/ui/PageShell";
import { Panel } from "@/components/ui/Panel";
import { PanelHeader } from "@/components/ui/PanelHeader";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { env } from "@/config/env";
import { useCurrentUserId } from "@/features/auth";
import { usePreferencesStore } from "@/lib/preferencesStore";
import { userKeys } from "@/lib/queryKeys";

import { useGetUserDetails } from "../hooks/userQueries";

const KEYCLOAK_ACCOUNT_CONSOLE_URL = `${env.VITE_KEYCLOAK_URL}/realms/${env.VITE_KEYCLOAK_REALM}/account`;

export default function UserSettingsPage(): React.JSX.Element {
  const { t, i18n } = useTranslation("users");
  const { t: tCollections } = useTranslation("collections");
  const { collectionVisibility, setCollectionVisibility } = usePreferencesStore();
  const visibilityOptions = [
    { value: VisibilityEnum.PRI, label: tCollections("visibility.private") },
    { value: VisibilityEnum.FRI, label: tCollections("visibility.friendsOnly") },
    { value: VisibilityEnum.PUB, label: tCollections("visibility.public") },
  ];
  const currentUserId = useCurrentUserId();
  const { data: userDetails } = useGetUserDetails(currentUserId || undefined);
  const queryClient = useQueryClient();
  const editorRef = React.useRef<GravatarQuickEditorCore | null>(null);

  React.useEffect(() => {
    if (!userDetails?.email) {
      return;
    }

    editorRef.current = new GravatarQuickEditorCore({
      email: userDetails.email,
      scope: ["avatars"],
      locale: i18n.language,
      onProfileUpdated: () => {
        queryClient.invalidateQueries({ queryKey: userKeys.detail(currentUserId as number) });
      },
    });

    return () => {
      editorRef.current?.close();
    };
  }, [userDetails?.email, i18n.language, currentUserId, queryClient]);

  const handleOpenEditor = () => {
    editorRef.current?.open();
  };

  return (
    <PageShell width="narrow">
      <Box>
        <PageMeta title={t("settings.title")} noindex />
        <PageTitle mb={32}>{t("settings.title")}</PageTitle>

        <Panel
          p={0}
          style={{
            overflow: "hidden",
          }}
        >
          <PanelHeader title={t("settings.avatar.sectionTitle")} />

          <Stack align="center" gap={16} p={24}>
            <Box
              style={{
                width: 160,
                height: 160,
                borderRadius: 12,
                overflow: "hidden",
                border: "1px solid var(--color-background-200)",
                boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
                flexShrink: 0,
              }}
            >
              <UserAvatar name={userDetails?.username} src={userDetails?.gravatar_url} size="fill" />
            </Box>

            <Text fz="sm" c="var(--color-text-500)" ta="center" maw={400}>
              {t("settings.avatar.description")}
            </Text>

            <Button variant="default" onClick={handleOpenEditor} disabled={!userDetails?.email}>
              {t("settings.avatar.changeButton")}
            </Button>
          </Stack>
        </Panel>

        <Panel p={0} mt={24} style={{ overflow: "hidden" }}>
          <PanelHeader title={t("settings.preferences.sectionTitle")} />
          <Stack gap={20} p={24}>
            <Text fz="sm" c="var(--color-text-500)">
              {t("settings.preferences.description")}
            </Text>
            <LanguageAndThemeSwitchers layout="stacked" />
            <Select
              label={t("settings.preferences.collectionVisibility")}
              description={t("settings.preferences.collectionVisibilityHint")}
              data={visibilityOptions}
              value={collectionVisibility}
              onChange={value => value && setCollectionVisibility(value as VisibilityEnum)}
              allowDeselect={false}
            />
          </Stack>
        </Panel>

        {userDetails && currentUserId && (
          <Panel
            p={0}
            style={{
              overflow: "hidden",
            }}
            mt={24}
          >
            <PanelHeader title={t("settings.credentials.sectionTitle")} />

            <Stack gap={16} p={24}>
              <Text fz="sm" c="var(--color-text-500)">
                {t("settings.credentials.description")}
              </Text>
              <a
                href={KEYCLOAK_ACCOUNT_CONSOLE_URL}
                target="_blank"
                rel="noopener noreferrer"
                style={{ textDecoration: "none" }}
              >
                <Button component="span" variant="default" fullWidth>
                  {t("settings.credentials.manageAccountButton")}
                </Button>
              </a>
            </Stack>
          </Panel>
        )}

        <Group component="section" align="flex-start" gap={12} wrap="nowrap" mt={40} px={24}>
          <IconTrash size={20} color="var(--color-danger-text)" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden />
          <Stack gap={4}>
            <Title order={2} fz="md">
              {t("settings.credentials.deleteAccount.title")}
            </Title>
            <Text fz="sm" c="var(--color-text-600)">
              {t("settings.credentials.deleteAccount.description")}
            </Text>
            <Anchor
              href={KEYCLOAK_ACCOUNT_CONSOLE_URL}
              target="_blank"
              rel="noopener noreferrer"
              fz="sm"
              c="var(--color-danger-text)"
              underline="always"
            >
              {t("settings.credentials.deleteAccount.button")}
            </Anchor>
          </Stack>
        </Group>
      </Box>
    </PageShell>
  );
}
