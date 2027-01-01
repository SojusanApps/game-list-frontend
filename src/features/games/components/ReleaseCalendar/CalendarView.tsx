import {
  Box,
  Group,
  ActionIcon,
  Title,
  SegmentedControl,
  Text,
  Loader,
  Center,
  Stack,
  ScrollArea,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { keepPreviousData } from "@tanstack/react-query";
import * as React from "react";
import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";

import type { ReleaseCalendarGame } from "@/client";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import ItemOverlay from "@/components/ui/ItemOverlay";
import IGDBImageSize, { getIGDBImageURL } from "@/features/games/utils/IGDBIntegration";
import { useUrlState } from "@/hooks/useUrlState";
import { useLanguageStore } from "@/lib/languageStore";
import { cn } from "@/utils/cn";

import { useGetReleaseCalendar } from "../../hooks/gameQueries";
import { useGamePreviewDrawer } from "../../hooks/useGamePreviewDrawer";
import {
  getStartOfMonth,
  getEndOfMonth,
  addDays,
  addMonths,
  formatISODate,
  getCalendarGridDays,
  getWeekGridDays,
} from "../../utils/calendarUtils";
import { AgendaView } from "./AgendaView";
import DayDetailModal from "./DayDetailModal";
import { MoreGamesButton } from "./MoreGamesButton";

import styles from "./CalendarView.module.css";

/**
 * Covers shown per day; the API sends the three most popular games. A month has up to six rows, so one cover a day
 * keeps it from getting several screens tall.
 */
const MAX_VISIBLE = { week: 2, month: 1 } as const;

export default function CalendarView({ onlyMine }: Readonly<{ onlyMine: boolean }>): React.JSX.Element {
  const { t } = useTranslation("games");
  const { language } = useLanguageStore();
  const { search, update } = useUrlState();
  const viewMode: "week" | "month" = search.span === "month" ? "month" : "week";
  const setViewMode = (next: "week" | "month") => update({ span: next === "week" ? undefined : next });
  const dateParam = typeof search.date === "string" ? search.date : undefined;
  const isMobile = useMediaQuery("(max-width: 48em)");
  const [today] = useState(() => new Date());
  const currentDate = useMemo(() => {
    const match = dateParam ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateParam) : null;
    return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : today;
  }, [dateParam, today]);
  // Today is the default, so it stays out of the URL.
  const setCurrentDate = (next: Date) =>
    update({ date: formatISODate(next) === formatISODate(today) ? undefined : formatISODate(next) });

  const [selectedDayObj, setSelectedDayObj] = useState<{ opened: boolean; dateStr: string }>({
    opened: false,
    dateStr: "",
  });

  const { openPreview, previewDrawer } = useGamePreviewDrawer();

  const { startDate, endDate, daysGrid } = useMemo(() => {
    let grid: Date[];
    let start: Date;
    let end: Date;

    if (viewMode === "month") {
      start = getStartOfMonth(currentDate);
      end = getEndOfMonth(currentDate);
      grid = getCalendarGridDays(start.getFullYear(), start.getMonth());
    } else {
      grid = getWeekGridDays(currentDate);
      start = grid[0];
      end = grid.at(-1)!;
    }

    return {
      startDate: formatISODate(start),
      endDate: formatISODate(end),
      daysGrid: grid,
    };
  }, [viewMode, currentDate]);

  const {
    data: items,
    isLoading,
    isError,
    isPlaceholderData,
    refetch,
  } = useGetReleaseCalendar(
    { start_date: startDate, end_date: endDate, tracked: onlyMine || undefined },
    { placeholderData: keepPreviousData },
  );

  // While another week or month loads, the days on screen stay the ones the visible games belong to.
  const requested = useMemo(() => ({ viewMode, currentDate, daysGrid }), [viewMode, currentDate, daysGrid]);
  const [settled, setSettled] = useState(requested);
  if (!isPlaceholderData && settled !== requested) {
    setSettled(requested);
  }
  const shown = isPlaceholderData ? settled : requested;

  const gamesByDate = useMemo(() => {
    const map = new Map<string, ReleaseCalendarGame[]>();

    if (!items || items.length === 0) {
      return map;
    }

    for (const game of items) {
      if (!game.release_date) {
        continue;
      }
      // Expecting release_date to be at least YYYY-MM-DD
      const dStr = game.release_date.split("T")[0];
      if (!map.has(dStr)) {
        map.set(dStr, []);
      }
      map.get(dStr)?.push(game);
    }
    return map;
  }, [items]);

  const seeAll = (dateStr: string) => setSelectedDayObj({ opened: true, dateStr });

  const handlePrev = () => {
    if (viewMode === "month") {
      setCurrentDate(addMonths(currentDate, -1));
    } else {
      setCurrentDate(addDays(currentDate, -7));
    }
  };

  const handleNext = () => {
    if (viewMode === "month") {
      setCurrentDate(addMonths(currentDate, 1));
    } else {
      setCurrentDate(addDays(currentDate, 7));
    }
  };

  const currentMonthName = currentDate.toLocaleString(language, { month: "long" });
  const currentYear = currentDate.getFullYear();

  const getHeaderTitle = () => {
    if (viewMode === "month") {
      return `${currentMonthName} ${currentYear}`;
    }
    const startObj = daysGrid[0];
    const endObj = daysGrid.at(-1);
    if (!startObj || !endObj) {
      return "";
    }
    // formatRange names both years when the week crosses into a new one.
    return new Intl.DateTimeFormat(language, { day: "numeric", month: "short", year: "numeric" }).formatRange(
      startObj,
      endObj,
    );
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <Center py="xl" style={{ minHeight: "400px" }}>
          <Loader size="lg" variant="dots" />
        </Center>
      );
    }
    if (isError) {
      return <ErrorState message={t("calendar.loadError")} onRetry={() => refetch()} />;
    }

    const isWeekView = shown.viewMode === "week";
    const maxVisible = MAX_VISIBLE[shown.viewMode];

    if (isMobile) {
      return (
        <AgendaView
          days={shown.daysGrid}
          gamesByDate={gamesByDate}
          language={language}
          isInPeriod={day => isWeekView || day.getMonth() === shown.currentDate.getMonth()}
          emptyLabel={t(onlyMine ? "calendar.onlyMineEmpty" : "calendar.agendaEmpty")}
          onSeeAll={seeAll}
          onPreview={openPreview}
        />
      );
    }

    const shownGames = shown.daysGrid.flatMap(day => gamesByDate.get(formatISODate(day))?.slice(0, maxVisible) ?? []);

    return (
      <ScrollArea className={styles.calendarGridWrapper} scrollbars="x">
        <Box className={styles.calendarGridInner}>
          <Box className={styles.calendarGridHeader}>
            {[
              t("calendar.weekMon"),
              t("calendar.weekTue"),
              t("calendar.weekWed"),
              t("calendar.weekThu"),
              t("calendar.weekFri"),
              t("calendar.weekSat"),
              t("calendar.weekSun"),
            ].map((day, idx) => (
              <Text
                key={day}
                fw={700}
                ta="center"
                c="dimmed"
                size="sm"
                tt="uppercase"
                className={idx >= 5 ? styles.weekend : undefined}
              >
                {day}
              </Text>
            ))}
          </Box>
          <Box className={styles.calendarGrid} data-view={shown.viewMode}>
            {shown.daysGrid.map(dayObj => {
              const dStr = formatISODate(dayObj);
              const games = gamesByDate.get(dStr) || [];
              const isToday = formatISODate(new Date()) === dStr;
              const isCurrentMonth = dayObj.getMonth() === shown.currentDate.getMonth();

              return (
                <Box
                  key={dStr}
                  className={cn(
                    styles.dayCell,
                    !isCurrentMonth && !isWeekView && styles.dayCellOut,
                    isToday && styles.dayCellToday,
                  )}
                >
                  <Box className={styles.dayHeader}>
                    <Text size="sm" fw={700} className={[0, 6].includes(dayObj.getDay()) ? styles.weekend : undefined}>
                      {dayObj.getDate()}
                    </Text>
                  </Box>
                  <Box className={styles.gameList} mt={8}>
                    {games.slice(0, maxVisible).map(game => (
                      <ItemOverlay
                        key={game.id}
                        itemPageUrl={`/game/${game.id}/${game.slug}`}
                        onPreview={() => openPreview(game.id, shownGames)}
                        itemCoverUrl={
                          game.cover_image_id
                            ? getIGDBImageURL(game.cover_image_id, IGDBImageSize.COVER_BIG_264_374)
                            : undefined
                        }
                        name={game.title}
                        gameType={game.game_type}
                        meta={game.platforms.join(", ")}
                        className={styles.overlayItem}
                      />
                    ))}
                  </Box>
                  <MoreGamesButton day={dayObj} games={games} shown={maxVisible} onClick={() => seeAll(dStr)} />
                </Box>
              );
            })}
          </Box>
        </Box>
      </ScrollArea>
    );
  };

  return (
    <Stack gap={24} className={styles.calendarContainer}>
      <Group justify="space-between" align="center" wrap="wrap" gap={12}>
        <Group gap={8}>
          <ActionIcon
            variant="default"
            size="lg"
            radius="md"
            onClick={handlePrev}
            aria-label={t("calendar.previousPeriod")}
          >
            <IconChevronLeft size={20} />
          </ActionIcon>
          <Title order={2} w={{ base: 180, sm: 240 }} fz={{ base: "md", sm: "lg" }} ta="center" fw={800}>
            {getHeaderTitle()}
          </Title>
          <ActionIcon
            variant="default"
            size="lg"
            radius="md"
            onClick={handleNext}
            aria-label={t("calendar.nextPeriod")}
          >
            <IconChevronRight size={20} />
          </ActionIcon>
          <Button variant="light" size="sm" onClick={() => setCurrentDate(new Date())}>
            {t("calendar.today")}
          </Button>
        </Group>

        <SegmentedControl
          size="md"
          radius="md"
          value={viewMode}
          onChange={val => setViewMode(val)}
          w={{ base: "100%", sm: "auto" }}
          data={[
            { label: t("calendar.month"), value: "month" },
            { label: t("calendar.week"), value: "week" },
          ]}
        />
      </Group>

      {onlyMine && !isMobile && items?.length === 0 && <Text c="dimmed">{t("calendar.onlyMineEmpty")}</Text>}

      <Box className={styles.content} data-stale={isPlaceholderData || undefined} aria-busy={isPlaceholderData}>
        {renderContent()}
      </Box>

      {/* The window with one day has a preview of its own, which steps through the games of that day. */}
      {selectedDayObj.opened ? (
        <DayDetailModal
          opened={selectedDayObj.opened}
          onClose={() => setSelectedDayObj({ ...selectedDayObj, opened: false })}
          dateStr={selectedDayObj.dateStr}
          onlyMine={onlyMine}
        />
      ) : (
        previewDrawer
      )}
    </Stack>
  );
}
