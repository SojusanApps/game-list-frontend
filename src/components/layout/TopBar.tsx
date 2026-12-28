import {
  Box,
  Group,
  Menu,
  Text,
  UnstyledButton,
  Burger,
  ActionIcon,
  Modal,
  Popover,
  Drawer,
  Stack,
  useComputedColorScheme,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
  IconChevronDown,
  IconUserCircle,
  IconSettings,
  IconLogout,
  IconShield,
  IconSearch,
  IconUpload,
  IconAdjustments,
} from "@tabler/icons-react";
import { Link, useRouterState } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { LanguageAndThemeSwitchers } from "@/components/layout/LanguageAndThemeSwitchers";
import AppLogo from "@/components/ui/AppLogo";
import { Button } from "@/components/ui/Button";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { PendingCount } from "@/features/admin/components/PendingCount";
import { usePendingDecisions } from "@/features/admin/hooks/useAdminSections";
import { useAuth, useCurrentUser } from "@/features/auth";
import SearchBar from "@/features/games/components/SearchBar";
import NotificationBell from "@/features/notifications/components/NotificationBell";

import styles from "./TopBar.module.css";

function LoggedInView({ logout }: Readonly<{ logout: () => void }>): React.JSX.Element {
  const { data: currentUser } = useCurrentUser();
  const { t } = useTranslation();

  const pendingDecisions = usePendingDecisions();

  const profileParams: any = { id: currentUser?.id?.toString() || "", slug: currentUser?.slug || "" };

  return (
    <Group gap={16} wrap="nowrap">
      <NotificationBell />
      <Menu shadow="xl" width={240} position="bottom-end" withArrow>
        <Menu.Target>
          {/* On smaller screens the same destinations are in the drawer and the bottom bar. */}
          <UnstyledButton className={styles.userMenuBtn} aria-label={t("nav.userMenu")}>
            <Text component="span" fz="sm" fw={500} c="var(--color-primary-100)" visibleFrom="xl">
              {currentUser?.username}
            </Text>
            <UserAvatar name={currentUser?.username} src={currentUser?.gravatar_url} size={36} />
            <IconChevronDown size={16} style={{ color: "var(--color-primary-300)" }} />
          </UnstyledButton>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item
            component={Link}
            to={"/profile/$id/$slug"}
            params={profileParams}
            leftSection={<IconUserCircle size={16} />}
          >
            {t("nav.profile")}
          </Menu.Item>
          <Menu.Item component={Link} to="/settings" leftSection={<IconSettings size={16} />}>
            {t("nav.accountSettings")}
          </Menu.Item>
          <Menu.Item component={Link} to="/import" leftSection={<IconUpload size={16} />}>
            {t("nav.import")}
          </Menu.Item>
          <Menu.Divider />
          <Box px={12} py={8}>
            <LanguageAndThemeSwitchers layout="stacked" />
          </Box>
          {currentUser?.is_staff && (
            <>
              <Menu.Divider />
              <Menu.Item
                component={Link}
                to="/admin-panel"
                leftSection={<IconShield size={16} />}
                rightSection={<PendingCount count={pendingDecisions} />}
              >
                {t("nav.adminPanel")}
              </Menu.Item>
            </>
          )}
          <Menu.Divider />
          <Menu.Item c="var(--color-danger-text)" onClick={logout} leftSection={<IconLogout size={16} />}>
            {t("nav.logout")}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </Group>
  );
}

function NotLoggedInView(): React.JSX.Element {
  const { t } = useTranslation();
  const { login } = useAuth();
  return (
    <Group gap={12} wrap="nowrap">
      <Popover position="bottom-end" shadow="xl" withArrow width={240} trapFocus>
        <Popover.Target>
          <ActionIcon
            visibleFrom="lg"
            variant="subtle"
            size="lg"
            color="var(--color-primary-100)"
            aria-label={t("nav.preferences")}
          >
            <IconAdjustments size={22} />
          </ActionIcon>
        </Popover.Target>
        <Popover.Dropdown>
          <LanguageAndThemeSwitchers layout="stacked" />
        </Popover.Dropdown>
      </Popover>
      <Button size="sm" onClick={() => login()}>
        {t("nav.login")}
      </Button>
    </Group>
  );
}

function TopBar(): React.JSX.Element {
  const { isAuthenticated, logout } = useAuth();
  const { data: currentUser } = useCurrentUser();
  const pendingDecisions = usePendingDecisions();
  const currentUserId = currentUser?.id;
  const userSlug = currentUser?.slug || currentUserId?.toString() || "";
  const [opened, { toggle, close }] = useDisclosure();
  const [searchOpened, { open: openSearch, close: closeSearch }] = useDisclosure();
  const pathname = useRouterState({ select: state => state.location.pathname });
  React.useEffect(() => {
    closeSearch();
  }, [pathname, closeSearch]);
  const { t } = useTranslation();
  const colorScheme = useComputedColorScheme("light");

  return (
    <Box
      component="nav"
      pos="sticky"
      style={{
        top: 0,
        zIndex: 50,
        width: "100%",
        borderBottom: "1px solid rgba(255,255,255,0.1)",
        background: colorScheme === "dark" ? "var(--color-background-200)" : "var(--color-primary-950)",
        boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)",
      }}
    >
      <Group justify="space-between" align="center" wrap="nowrap" gap={16} maw={1280} mx="auto" p={12}>
        <Group gap={24} wrap="nowrap">
          <Burger
            opened={opened}
            onClick={toggle}
            hiddenFrom="lg"
            size="sm"
            color="var(--color-primary-100)"
            aria-label={t("nav.openMenu")}
          />
          <Link to="/" className={styles.logoLink} aria-label={t("nav.gameListLogo")}>
            <AppLogo size="md" onDark />
          </Link>

          <Group component="ul" gap={24} wrap="nowrap" visibleFrom="lg">
            <Box component="li" className={styles.navItem}>
              <Link to="/search" className={styles.navLink} activeProps={{ className: styles.navLinkActive }}>
                {t("nav.searchEngine")}
              </Link>
            </Box>
            <Box component="li" className={styles.navItem}>
              <Link to="/release-calendar" className={styles.navLink} activeProps={{ className: styles.navLinkActive }}>
                {t("nav.releaseCalendar")}
              </Link>
            </Box>

            {isAuthenticated && currentUserId && (
              <>
                <Box component="li" className={styles.navItem}>
                  <Link
                    to={"/game-list/$id/$slug"}
                    params={{ id: currentUserId.toString(), slug: userSlug }}
                    className={styles.navLink}
                    activeProps={{ className: styles.navLinkActive }}
                  >
                    {t("nav.gameList")}
                  </Link>
                </Box>
                <Box component="li" className={styles.navItem}>
                  <Link
                    to={"/profile/$id/$slug/collections"}
                    params={{ id: currentUserId.toString(), slug: userSlug }}
                    className={styles.navLink}
                    activeProps={{ className: styles.navLinkActive }}
                  >
                    {t("nav.collections")}
                  </Link>
                </Box>
              </>
            )}
          </Group>
        </Group>

        <Box visibleFrom="md" style={{ flex: 1, minWidth: 0, maxWidth: 640 }}>
          <SearchBar />
        </Box>

        <Group gap={8} wrap="nowrap">
          <ActionIcon
            hiddenFrom="md"
            variant="subtle"
            size="lg"
            color="var(--color-primary-100)"
            aria-label={t("nav.search")}
            onClick={openSearch}
          >
            <IconSearch size={22} />
          </ActionIcon>
          {isAuthenticated ? <LoggedInView logout={logout} /> : <NotLoggedInView />}
        </Group>
      </Group>

      <Modal
        opened={searchOpened}
        onClose={closeSearch}
        fullScreen
        title={t("nav.search")}
        zIndex={1_000_000}
        transitionProps={{ transition: "fade" }}
      >
        <SearchBar variant="light" />
      </Modal>

      <Drawer
        opened={opened}
        onClose={close}
        size="xs"
        padding="md"
        title={
          <Text fw={700} fz="lg" c="var(--color-text-900)">
            {t("nav.menu")}
          </Text>
        }
        hiddenFrom="lg"
        zIndex={1_000_000}
      >
        <Stack gap="sm" component="ul" style={{ listStyle: "none", padding: 0 }}>
          <Box component="li">
            <Link
              to="/search"
              className={styles.mobileNavLink}
              activeProps={{ className: styles.mobileNavLinkActive }}
              onClick={close}
            >
              {t("nav.searchEngine")}
            </Link>
          </Box>
          <Box component="li">
            <Link
              to="/release-calendar"
              className={styles.mobileNavLink}
              activeProps={{ className: styles.mobileNavLinkActive }}
              onClick={close}
            >
              {t("nav.releaseCalendar")}
            </Link>
          </Box>

          <Box component="li">
            <Link
              to="/faq"
              className={styles.mobileNavLink}
              activeProps={{ className: styles.mobileNavLinkActive }}
              onClick={close}
            >
              {t("nav.faq")}
            </Link>
          </Box>

          {isAuthenticated && currentUserId && (
            <>
              <Box component="li">
                <Link
                  to="/notifications"
                  className={styles.mobileNavLink}
                  activeProps={{ className: styles.mobileNavLinkActive }}
                  onClick={close}
                >
                  {t("nav.notifications")}
                </Link>
              </Box>
              <Box component="li">
                <Link
                  to={"/profile/$id/$slug"}
                  params={{ id: currentUserId.toString(), slug: userSlug }}
                  activeOptions={{ exact: true }}
                  className={styles.mobileNavLink}
                  activeProps={{ className: styles.mobileNavLinkActive }}
                  onClick={close}
                >
                  {t("nav.profile")}
                </Link>
              </Box>
              <Box component="li">
                <Link
                  to="/settings"
                  className={styles.mobileNavLink}
                  activeProps={{ className: styles.mobileNavLinkActive }}
                  onClick={close}
                >
                  {t("nav.accountSettings")}
                </Link>
              </Box>
              <Box component="li">
                <Link
                  to={"/game-list/$id/$slug"}
                  params={{ id: currentUserId.toString(), slug: userSlug }}
                  className={styles.mobileNavLink}
                  activeProps={{ className: styles.mobileNavLinkActive }}
                  onClick={close}
                >
                  {t("nav.gameList")}
                </Link>
              </Box>
              <Box component="li">
                <Link
                  to={"/profile/$id/$slug/collections"}
                  params={{ id: currentUserId.toString(), slug: userSlug }}
                  className={styles.mobileNavLink}
                  activeProps={{ className: styles.mobileNavLinkActive }}
                  onClick={close}
                >
                  {t("nav.collections")}
                </Link>
              </Box>
              <Box component="li">
                <Link
                  to="/import"
                  className={styles.mobileNavLink}
                  activeProps={{ className: styles.mobileNavLinkActive }}
                  onClick={close}
                >
                  {t("nav.import")}
                </Link>
              </Box>
              {currentUser?.is_staff && (
                <Box component="li">
                  <Link
                    to="/admin-panel"
                    className={styles.mobileNavLink}
                    activeProps={{ className: styles.mobileNavLinkActive }}
                    onClick={close}
                  >
                    <Group component="span" gap={8}>
                      {t("nav.adminPanel")}
                      <PendingCount count={pendingDecisions} />
                    </Group>
                  </Link>
                </Box>
              )}
            </>
          )}
        </Stack>
        <Box mt="lg">
          <LanguageAndThemeSwitchers layout="stacked" />
        </Box>
        {isAuthenticated && (
          <Button
            style={{ marginTop: 20 }}
            variant="outline"
            fullWidth
            onClick={logout}
            leftSection={<IconLogout size={16} />}
          >
            {t("nav.logout")}
          </Button>
        )}
      </Drawer>
    </Box>
  );
}

export default TopBar;
