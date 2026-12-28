import * as React from "react";
import { useTranslation } from "react-i18next";

import type { ReleaseCalendarGame } from "@/client";
import { Button } from "@/components/ui/Button";
import { formatDisplayDate } from "@/utils/dateUtils";

interface MoreGamesButtonProps {
  day: Date;
  /** The day's games in the calendar response, which holds only the most popular ones. */
  games: ReleaseCalendarGame[];
  /** How many of them the calendar shows. */
  shown: number;
  onClick: () => void;
}

/** "+12 more" under a calendar day; opens the full list of that day. Nothing when every game is already shown. */
export function MoreGamesButton({ day, games, shown, onClick }: Readonly<MoreGamesButtonProps>) {
  const { t } = useTranslation("games");
  // Every game of a day carries the same total.
  const hidden = (games[0]?.day_total ?? 0) - Math.min(games.length, shown);
  if (hidden <= 0) {
    return null;
  }
  return (
    <Button
      variant="light"
      size="sm"
      fullWidth
      style={{ marginTop: "auto", flexShrink: 0, paddingInline: 2 }}
      aria-label={t("calendar.moreGamesOn", { count: hidden, date: formatDisplayDate(day) })}
      onClick={onClick}
    >
      {t("calendar.moreGames", { count: hidden })}
    </Button>
  );
}
