/** Tracks the Elo rating and match statistics for a single item in a pairwise ranking. */
export interface RankedItem {
  itemId: number;
  gameId: number;
  title: string;
  coverImageId?: string;
  rating: number;
  matchesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
}

/** The user's choice in a single duel. */
export type DuelChoice = "A" | "B" | "tie";

/** Records the result of a single head-to-head comparison. */
export interface DuelResult {
  itemAId: number;
  itemBId: number;
  choice: DuelChoice;
  timestamp: number;
}

/** Persistent ranking data for a single collection (Swiss Tournament format). */
export interface RankingProfile {
  collectionId: number;
  items: RankedItem[];
  duelHistory: DuelResult[];
  /** 1-indexed current round number. */
  currentRound: number;
  /** Total planned rounds (ceil(log₂(n))). May grow if user continues after completion. */
  totalRounds: number;
  /** Ordered [itemIdA, itemIdB] pairs to play in the current round. */
  roundPairings: Array<[number, number]>;
  /** Index into roundPairings of the next duel to present. */
  currentPairIndex: number;
  /** Canonical pair keys ("a-b" with a < b) of all pairs scheduled in any round (for dedup). */
  seenPairs: string[];
  /** Item IDs that received a bye in past rounds (rotated fairly for odd-n collections). */
  byeHistory: number[];
  createdAt: string;
  updatedAt: string;
}

/** Tracks which phase the ranking modal is in. */
export type RankingSessionState = "idle" | "dueling" | "results";

/** Progress information for the ranking session. */
export interface RankingProgress {
  duelsCompleted: number;
  /** Duels still to come in the current round and the rounds after it. */
  duelsLeft: number;
  /** 1-indexed. */
  currentRound: number;
  totalRounds: number;
  /** Rounds without the bonus ones, so a higher currentRound is a bonus round. */
  plannedRounds: number;
  /** Part of the current round that is done (0–1). */
  roundCompletion: number;
}
