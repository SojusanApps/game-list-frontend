import { z } from "zod";

import type { GameSimpleList } from "@/client";

/** What the preview's header shows before the details load. Lists that know only the title leave the rest out. */
export type PreviewGame = Pick<GameSimpleList, "id" | "title"> &
  Partial<Pick<GameSimpleList, "release_date" | "game_type">>;

/** Search param of a page with a game preview, so Back closes the preview and its address can be shared. */
export const gamePreviewSearchShape = {
  preview: z.number().int().positive().optional(),
};

/** For a modal that opens the preview on top of itself: below the preview, above the page with its bars. */
export const MODAL_UNDER_PREVIEW_Z_INDEX = 150;

/** Game list entries (and other rows that keep the game's ID in `game_id`) as games to step through. */
export const entriesToPreviewGames = (entries: readonly { game_id: number; title: string }[]): PreviewGame[] =>
  entries.map(({ game_id, title }) => ({ id: game_id, title }));

/** A game listed twice would trap "next" in a loop, because its place is looked up by ID. */
export const uniquePreviewGames = (games: readonly PreviewGame[]): PreviewGame[] => [
  ...new Map(games.map(game => [game.id, game])).values(),
];
