import type { GameListGameFilters } from "../hooks/useGameListQueries";
import { formatISODate } from "./calendarUtils";

export const GAME_LIST_ORDERING_VALUES = [
  "title",
  "-title",
  "-score",
  "score",
  "-created_at",
  "created_at",
  "-last_modified_at",
  "last_modified_at",
  "-playtime",
  "playtime",
  "-completed_at",
  "completed_at",
  "-started_at",
  "started_at",
] as const;

export type GameListOrdering = (typeof GAME_LIST_ORDERING_VALUES)[number];

export const DEFAULT_GAME_LIST_ORDERING: GameListOrdering = "title";

export function isGameListOrdering(value: unknown): value is GameListOrdering {
  return (GAME_LIST_ORDERING_VALUES as readonly unknown[]).includes(value);
}

/** Sorting from the table's headers, by column id; the first click applies the first value. */
export const GAME_LIST_COLUMN_ORDERINGS: Readonly<Record<string, readonly [GameListOrdering, GameListOrdering]>> = {
  title: ["title", "-title"],
  score: ["-score", "score"],
  playtime: ["-playtime", "playtime"],
  started: ["-started_at", "started_at"],
  completed: ["-completed_at", "completed_at"],
};

function isEmptyFilterValue(value: unknown): boolean {
  return value === "" || value === undefined || value === null || (Array.isArray(value) && value.length === 0);
}

/** Ordering sorts the list rather than narrowing it, so it never counts as an active filter. */
export function countActiveGameListFilters(filters: GameListGameFilters): number {
  return Object.entries(filters).filter(([key, value]) => key !== "ordering" && !isEmptyFilterValue(value)).length;
}

/** Turns the filter drawer's form data into query filters; an unset ordering falls back to the default. */
export function buildGameListFilters(data: Record<string, unknown>): GameListGameFilters {
  const filters: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (key === "ordering" || isEmptyFilterValue(value)) {
      continue;
    }
    filters[key] = value instanceof Date ? formatISODate(value) : value;
  }
  filters.ordering = isGameListOrdering(data.ordering) ? data.ordering : DEFAULT_GAME_LIST_ORDERING;
  return filters as GameListGameFilters;
}
