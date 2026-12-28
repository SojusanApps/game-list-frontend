import { Box, Group, Stack, Text } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { PageMeta } from "@/components/ui/PageMeta";
import { PageShell, PageTitle } from "@/components/ui/PageShell";

import { useAdminSections } from "../hooks/useAdminSections";
import { PendingCount } from "./PendingCount";

import styles from "./AdminPageLayout.module.css";

interface AdminPageLayoutProps {
  title: string;
  subtitle: string;
  /** A button on the right of the title. */
  action?: React.ReactNode;
  children: React.ReactNode;
}

/** The frame shared by all admin pages: the title and the tabs between the review queues. */
export function AdminPageLayout({
  title,
  subtitle,
  action,
  children,
}: Readonly<AdminPageLayoutProps>): React.JSX.Element {
  const { t } = useTranslation("admin");
  const sections = useAdminSections();
  const hasCounts = sections[0].count !== undefined;
  const navRef = React.useRef<HTMLElement>(null);

  // On phones the tabs are wider than the screen; the open one must not stay outside it.
  // Repeated once the counts are loaded, as they make the tabs wider.
  React.useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLElement>("[aria-current=page]");
    if (nav && active) {
      nav.scrollLeft = active.offsetLeft - nav.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
    }
  }, [hasCounts]);

  return (
    <PageShell>
      <PageMeta title={title} noindex />
      <Stack gap={24}>
        <Group justify="space-between" align="flex-end" gap={16}>
          <Stack gap={4}>
            <PageTitle>{title}</PageTitle>
            <Text c="var(--color-text-600)">{subtitle}</Text>
          </Stack>
          {action}
        </Group>
        <Box component="nav" ref={navRef} aria-label={t("queue.sections")} className={styles.nav}>
          <Link
            to="/admin-panel"
            className={styles.link}
            activeProps={{ className: styles.active }}
            activeOptions={{ exact: true }}
          >
            {t("queue.overview")}
          </Link>
          {sections.map(section => (
            <Link
              key={section.to}
              to={section.to}
              className={styles.link}
              activeProps={{ className: styles.active }}
              activeOptions={{ includeSearch: false }}
            >
              {section.label}
              <PendingCount count={section.count} />
            </Link>
          ))}
        </Box>
        {children}
      </Stack>
    </PageShell>
  );
}
