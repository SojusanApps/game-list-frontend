import { useQueries } from "@tanstack/react-query";

import type { GameList } from "@/client";
import { useCurrentUserId } from "@/features/auth";
import { gameListKeys } from "@/lib/queryKeys";

import { getGameListsList } from "../api/game";
import { chunkGameIds } from "../utils/chunkGameIds";

/** The entry per game id; null when the game is known not to be on the list, missing while that is not known yet. */
export type MyEntriesByGameId = ReadonlyMap<number, GameList | null>;

/**
 * The signed-in user's Game List Entries for the given games, keyed by game id. Stays empty for guests, and holds a
 * game only once the answer for it has arrived, so `has(id)` tells "not on the list" from "not known yet".
 */
export function useMyGameListEntries(gameIds: readonly number[]): MyEntriesByGameId {
  const userId = useCurrentUserId();
  const chunks = userId ? chunkGameIds(gameIds) : [];
  const results = useQueries({
    queries: chunks.map(ids => {
      const query = { user: String(userId), games: ids.join(",") };
      return { queryKey: gameListKeys.list(query), queryFn: () => getGameListsList(query) };
    }),
  });

  const entries = new Map<number, GameList | null>();
  for (const [index, { data }] of results.entries()) {
    if (!data) continue;
    for (const id of chunks[index] ?? []) entries.set(id, null);
    for (const entry of data.results) entries.set(entry.game_id, entry);
  }
  return entries;
}
