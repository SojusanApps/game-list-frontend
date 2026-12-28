import { z } from "zod";

const stringList = z.array(z.string());

/** URL params of the game filters, for the `validateSearch` of every page whose game list can be filtered. */
export const gameFilterSearchShape = {
  developer: z.string().optional(),
  publisher: z.string().optional(),
  platforms: stringList.optional(),
  genres: stringList.optional(),
  game_engines: stringList.optional(),
  game_modes: stringList.optional(),
  game_status: stringList.optional(),
  game_type: stringList.optional(),
  player_perspectives: stringList.optional(),
  release_date_after: z.string().optional(),
  release_date_before: z.string().optional(),
};

export type GameFilterParams = z.infer<z.ZodObject<typeof gameFilterSearchShape>>;

const GAME_FILTER_KEYS = Object.keys(gameFilterSearchShape) as (keyof GameFilterParams)[];

/** A URL patch that clears every game filter. */
export const NO_GAME_FILTERS: Readonly<Record<string, undefined>> = Object.fromEntries(
  GAME_FILTER_KEYS.map(key => [key, undefined]),
);

/** The game filters among a page's URL params, without the ones that are not set. */
export function pickGameFilters(search: Record<string, unknown>): GameFilterParams {
  return Object.fromEntries(
    GAME_FILTER_KEYS.filter(key => search[key] !== undefined).map(key => [key, search[key]]),
  ) as GameFilterParams;
}
