import { Box, Group, Skeleton, Stack, Text, Title } from "@mantine/core";
import { getRouteApi } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { CompanyGame } from "@/client";
import { CollapsibleSection } from "@/components/ui/CollapsibleSection";
import { ListViewModeToggle } from "@/components/ui/ListViewModeToggle";
import { PageMeta } from "@/components/ui/PageMeta";
import { PageShell } from "@/components/ui/PageShell";
import { SafeImage } from "@/components/ui/SafeImage";
import { TagChip } from "@/components/ui/TagChip";

import { CompanyGamesList } from "../components/CompanyGamesList";
import { useGetCompanyDetail } from "../hooks/gameQueries";
import { useGamePreviewDrawer } from "../hooks/useGamePreviewDrawer";
import IGDBImageSize, { getIGDBImageURL } from "../utils/IGDBIntegration";

const routeApi = getRouteApi("/company/$id/$slug");

export default function CompanyDetailPage(): React.JSX.Element {
  const { t } = useTranslation("games");
  const { id } = routeApi.useParams();
  const companyId = Number(id);
  const { data: companyDetails, isLoading: isCompanyLoading } = useGetCompanyDetail(companyId);
  const { openPreview, previewDrawer } = useGamePreviewDrawer();

  const developedGamesList = companyDetails?.games_developed || [];
  const publishedGamesList = companyDetails?.games_published || [];

  const developedCount = developedGamesList.length;
  const publishedCount = publishedGamesList.length;
  // Open the first section that has games, so the page never lands on a row of collapsed bars.
  const openDeveloped = developedCount > 0;
  const openPublished = developedCount === 0 && publishedCount > 0;

  const pageTitle = isCompanyLoading ? t("company.loading") : companyDetails?.name;

  const renderGamesList = (games: CompanyGame[]) => (
    <CompanyGamesList games={games} gridHeight={600} onPreview={openPreview} />
  );

  return (
    <PageShell width="default">
      <Stack gap={24}>
        <PageMeta title={pageTitle} />

        {isCompanyLoading ? (
          <Stack gap={24}>
            <Group align="flex-start" gap={24} wrap="wrap">
              <Skeleton w={128} h={128} style={{ borderRadius: 12, flexShrink: 0 }} />
              <Stack gap={16} style={{ flex: 1 }}>
                <Skeleton w="50%" h={40} style={{ borderRadius: 8 }} />
                <Skeleton w="100%" h={96} style={{ borderRadius: 12 }} />
              </Stack>
            </Group>
            <Skeleton w="100%" h={64} style={{ borderRadius: 12 }} />
            <Skeleton w="100%" h={64} style={{ borderRadius: 12 }} />
          </Stack>
        ) : (
          <>
            <Box
              style={{
                background: "var(--color-background-100)",
                borderRadius: 16,
                boxShadow: "0 4px 6px -1px rgba(0,0,0,0.07), 0 2px 4px -1px rgba(0,0,0,0.04)",
                border: "1px solid var(--color-background-200)",
                overflow: "hidden",
              }}
            >
              <Box
                style={{
                  height: 128,
                  background:
                    "linear-gradient(to right, var(--mantine-color-primary-7), var(--mantine-color-primary-9))",
                }}
              />
              <Box style={{ padding: "0 32px 32px", marginTop: -64 }}>
                <Group align="flex-end" wrap="wrap" gap={32}>
                  <Box
                    style={{
                      width: 128,
                      height: 128,
                      flexShrink: 0,
                      borderRadius: 16,
                      overflow: "hidden",
                      boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
                      border: "4px solid var(--color-background-100)",
                      background: "white",
                      padding: 16,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <SafeImage
                      style={{ width: "100%", height: "100%" }}
                      objectFit="contain"
                      src={
                        companyDetails?.company_logo_id
                          ? `${getIGDBImageURL(companyDetails.company_logo_id, IGDBImageSize.LOGO_MED_284_160)}`
                          : undefined
                      }
                      alt={companyDetails?.name}
                    />
                  </Box>

                  <Stack gap={12} pb={8} style={{ flex: 1 }}>
                    <Group gap={12}>
                      <TagChip tone="filled">{t("company.badge")}</TagChip>
                    </Group>
                    <Title
                      order={1}
                      fz={{ base: 32, md: 44 }}
                      fw={900}
                      c="var(--color-text-900)"
                      style={{ letterSpacing: "-0.03em", lineHeight: 1 }}
                    >
                      {companyDetails?.name}
                    </Title>
                  </Stack>
                </Group>
              </Box>
            </Box>

            {(developedCount > 0 || publishedCount > 0) && (
              <Group justify="flex-end">
                <ListViewModeToggle />
              </Group>
            )}

            <CollapsibleSection
              // Uncontrolled: remount once the counts are known so the right section opens by default.
              key={`developed-${openDeveloped}`}
              title={t("company.gamesDeveloped")}
              count={developedCount}
              defaultOpen={openDeveloped}
            >
              {developedGamesList.length > 0 ? (
                renderGamesList(developedGamesList)
              ) : (
                <Text fs="italic" c="var(--color-text-500)">
                  {t("company.noGamesDeveloped")}
                </Text>
              )}
            </CollapsibleSection>

            <CollapsibleSection
              key={`published-${openPublished}`}
              title={t("company.gamesPublished")}
              count={publishedCount}
              defaultOpen={openPublished}
            >
              {publishedGamesList.length > 0 ? (
                renderGamesList(publishedGamesList)
              ) : (
                <Text fs="italic" c="var(--color-text-500)">
                  {t("company.noGamesPublished")}
                </Text>
              )}
            </CollapsibleSection>
          </>
        )}
      </Stack>
      {previewDrawer}
    </PageShell>
  );
}
