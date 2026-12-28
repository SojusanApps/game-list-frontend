import type { StoreEntry, StoreLinkItem, StoreMappingRef, StoreSuggestedGame, StoreUnmatchedEntry } from "@/client";

/**
 * Store entries sent per store-import request. The backend takes up to 5000, but smaller requests let the page show
 * how far the import is.
 */
export const STORE_IMPORT_CHUNK_SIZE = 1000;

/** The part of a store entry that identifies it: a store and the store's own id of the game. */
export type StoreRef = Pick<StoreEntry, "platform" | "store_id">;

/** Key of a store entry. Titles cannot be keys: two stores may sell different games under one title. */
export const entryKey = (entry: StoreRef) => `${entry.platform}:${entry.store_id}`;

const titleKey = (title: string) => title.trim().toLowerCase();

/** The game the user picked for one store entry. */
export interface EntryPick<TGame extends { id: number }> {
  entry: StoreEntry;
  game: TGame;
}

export interface DuplicateGroup<TGame extends { id: number }> {
  game: TGame;
  entries: StoreEntry[];
}

/**
 * Games picked for more than one title, with the entries they were picked for. The same title in several stores is
 * just a game owned twice, so it is not reported.
 */
export function findDuplicateGroups<TGame extends { id: number }>(
  picks: Array<EntryPick<TGame>>,
): Array<DuplicateGroup<TGame>> {
  const byGameId = new Map<number, DuplicateGroup<TGame>>();
  for (const { entry, game } of picks) {
    const group = byGameId.get(game.id);
    if (group) {
      group.entries.push(entry);
    } else {
      byGameId.set(game.id, { game, entries: [entry] });
    }
  }
  return [...byGameId.values()].filter(group => new Set(group.entries.map(entry => titleKey(entry.title))).size > 1);
}

/** How many different games were picked. */
export function countPickedGames(picks: ReadonlyArray<{ game: { id: number } }>): number {
  return new Set(picks.map(pick => pick.game.id)).size;
}

/**
 * The game an entry almost certainly is: the only one in the catalogue with this title. `null` when there is none, or
 * when several games share the title and the user has to choose.
 */
export function certainSuggestion(entry: Pick<StoreUnmatchedEntry, "suggestions">): StoreSuggestedGame | null {
  return entry.suggestions.length === 1 ? entry.suggestions[0]! : null;
}

/** The picks as store link requests. */
export function storeLinksForPicks(picks: ReadonlyArray<EntryPick<{ id: number }>>): StoreLinkItem[] {
  return picks.map(({ entry: { platform, store_id, title, wishlisted }, game }) => ({
    platform,
    store_id,
    title,
    wishlisted,
    game: game.id,
  }));
}

/** An entry as a reference for the not-a-game request. */
export const toMappingRef = ({ platform, store_id, title }: StoreEntry): StoreMappingRef => ({
  platform,
  store_id,
  store_title: title,
});

/** Splits store entries into request-sized chunks. */
export function chunkStoreEntries<T>(entries: readonly T[]): T[][] {
  const chunks: T[][] = [];
  for (let start = 0; start < entries.length; start += STORE_IMPORT_CHUNK_SIZE) {
    chunks.push(entries.slice(start, start + STORE_IMPORT_CHUNK_SIZE));
  }
  return chunks;
}

/** Add `incoming` store entries to the pending list, skipping ones whose platform and store id are already there. */
export function mergeStoreEntries<T extends StoreRef>(current: readonly T[], incoming: readonly T[]): T[] {
  const byKey = new Map(current.map(entry => [entryKey(entry), entry]));
  for (const entry of incoming) {
    const key = entryKey(entry);
    if (!byKey.has(key)) {
      byKey.set(key, entry);
    }
  }
  return [...byKey.values()];
}
