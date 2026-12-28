import type { SyncPlatform } from "../../extension/contract";

/** The minimal game shape the import works with. Satisfied by catalogue search results and by store suggestions. */
export interface ImportedGame {
  id: number;
  title: string;
  cover_image_id?: string | null;
}

/**
 * What the user decided for one store entry on the match step: the game it
 * is, or "not a game" (a soundtrack, for example). An entry without a
 * resolution is skipped from the import.
 */
export type TitleResolution = { kind: "game"; game: ImportedGame } | { kind: "not-a-game" };

/** Resolutions by store entry key (see `entryKey`). */
export type Resolutions = Record<string, TitleResolution>;

/** What the last read of one store ended with. The counts are of what was saved, also when it ended with an error. */
export interface StoreSyncSummary {
  platform: SyncPlatform;
  status: "ok" | "not_logged_in" | "error";
  /** Games added to the list. */
  added: number;
  /** Games that were on the list already. */
  alreadyAdded: number;
  /** Store items left out because they are not games. */
  skipped: number;
  /** Items the store library had. */
  total: number;
  /** Shown with the "error" status. */
  error?: string;
}
