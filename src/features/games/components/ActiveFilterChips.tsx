import { useTranslation } from "react-i18next";

import { FilterChips } from "@/components/ui/FilterChips";

import type { GameListGameFilters } from "../hooks/useGameListQueries";

/** `igdb_id` is only a filter of the game search. */
type ChipFilters = GameListGameFilters & { igdb_id?: string };

export type ActiveFilterKey = keyof ChipFilters;

interface ActiveFilterChipsProps {
  filters: ChipFilters;
  onRemove: (key: ActiveFilterKey) => void;
  onClearAll: () => void;
  justify?: "center" | "flex-start";
}

/** Removable summary of the filters applied from the drawer; ordering is a sort, not a filter. */
export function ActiveFilterChips({ filters, onRemove, onClearAll, justify }: Readonly<ActiveFilterChipsProps>) {
  const { t } = useTranslation("games");

  const labels: Partial<Record<ActiveFilterKey, string>> = {
    developer: t("filter.developer"),
    publisher: t("filter.publisher"),
    platforms: t("filter.platforms"),
    genres: t("filter.genres"),
    game_engines: t("filter.gameEngines"),
    game_modes: t("filter.gameModes"),
    game_status: t("filter.gameStatuses"),
    game_type: t("filter.gameTypes"),
    player_perspectives: t("filter.playerPerspectives"),
    release_date_after: t("filter.releaseAfter"),
    release_date_before: t("filter.releaseBefore"),
    igdb_id: t("filter.igdbId"),
  };

  const chips = (Object.keys(labels) as ActiveFilterKey[])
    .filter(key => {
      const value = filters[key];
      return Array.isArray(value) ? value.length > 0 : Boolean(value);
    })
    .map(key => {
      const value = filters[key];
      const isYear = key === "release_date_after" || key === "release_date_before";
      const text = isYear ? String(value).slice(0, 4) : String(value);
      return {
        key,
        name: labels[key] ?? key,
        label: Array.isArray(value) ? `${labels[key]} (${value.length})` : `${labels[key]}: ${text}`,
      };
    });

  return (
    <FilterChips
      chips={chips}
      onRemove={key => onRemove(key as ActiveFilterKey)}
      onClearAll={onClearAll}
      justify={justify}
    />
  );
}
