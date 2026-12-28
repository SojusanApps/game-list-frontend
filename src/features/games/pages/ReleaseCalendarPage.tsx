import { Box, Group, Stack, SegmentedControl, Switch, Tooltip } from "@mantine/core";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { PageMeta } from "@/components/ui/PageMeta";
import { PageShell, PageTitle } from "@/components/ui/PageShell";
import { useAuth } from "@/features/auth";
import { useUrlState } from "@/hooks/useUrlState";

import CalendarView from "../components/ReleaseCalendar/CalendarView";
import ListView from "../components/ReleaseCalendar/ListView";

export default function ReleaseCalendarPage(): React.JSX.Element {
  const { t } = useTranslation("games");
  const { search, update } = useUrlState();
  const viewMode: "calendar" | "list" = search.view === "list" ? "list" : "calendar";
  const { isAuthenticated } = useAuth();
  const onlyMine = isAuthenticated && search.mine === true;
  const setViewMode = (next: string) => update({ view: next === "list" ? "list" : undefined });

  return (
    <>
      <PageMeta title={t("calendar.title")} />
      <PageShell width="wide">
        <Stack gap={24}>
          <Box
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "16px",
            }}
          >
            <PageTitle>{t("calendar.title")}</PageTitle>
            <Group gap={20}>
              {isAuthenticated && (
                <Tooltip label={t("calendar.onlyMineHint")} withArrow refProp="rootRef">
                  <Switch
                    label={t("calendar.onlyMine")}
                    checked={onlyMine}
                    onChange={event => update({ mine: event.currentTarget.checked || undefined })}
                  />
                </Tooltip>
              )}
              <SegmentedControl
                value={viewMode}
                onChange={val => setViewMode(val)}
                data={[
                  { label: t("calendar.calendarTab"), value: "calendar" },
                  { label: t("calendar.listTab"), value: "list" },
                ]}
                w={{ base: "100%", sm: "auto" }}
              />
            </Group>
          </Box>

          {viewMode === "calendar" ? <CalendarView onlyMine={onlyMine} /> : <ListView onlyMine={onlyMine} />}
        </Stack>
      </PageShell>
    </>
  );
}
