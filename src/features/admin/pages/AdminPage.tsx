import { SimpleGrid, Skeleton, Stack, Text } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/utils/cn";

import { version as uiVersion } from "../../../../package.json";
import { AdminPageLayout } from "../components/AdminPageLayout";
import { useGetApiVersion } from "../hooks/adminQueries";
import { useAdminSections } from "../hooks/useAdminSections";

import styles from "../components/SectionCard.module.css";

export default function AdminPage(): React.JSX.Element {
  const { t } = useTranslation("admin");
  const { data: apiVersionData } = useGetApiVersion();
  const sections = useAdminSections();

  return (
    <AdminPageLayout title={t("page.title")} subtitle={t("page.subtitle")}>
      <Stack gap={32}>
        <SimpleGrid cols={{ base: 1, sm: 3 }}>
          {sections.map(({ to, label, description, count }) => (
            <Link key={to} to={to} className={styles.card}>
              <Text fz="lg" fw={700}>
                {label}
              </Text>
              <Skeleton visible={count === undefined} width="auto">
                <span className={cn(styles.count, count === 0 && styles.done)}>{count ?? 0}</span>{" "}
                <Text span fz="sm" c="var(--color-text-600)">
                  {t("page.pending", { count: count ?? 0 })}
                </Text>
              </Skeleton>
              <Text fz="sm" c="var(--color-text-600)" mt={8}>
                {description}
              </Text>
            </Link>
          ))}
        </SimpleGrid>
        <Text fz="xs" c="dimmed">
          {t("page.versions", { api: apiVersionData?.version ?? "—", ui: uiVersion })}
        </Text>
      </Stack>
    </AdminPageLayout>
  );
}
