import type { CollectionItem } from "@/client";

import type { DuelChoice, RankedItem, RankingProfile, RankingProgress } from "../types";
import { DEFAULT_RATING, updateEloRatings } from "./eloRating";
import { buildRoundPairings, getByeItemId, getTotalRounds, pairKey } from "./swissTournament";

/** The part of a stored profile that changes from duel to duel. */
export type RankingSession = Omit<RankingProfile, "collectionId" | "createdAt" | "updatedAt">;

function toRankedItem({ id, game }: CollectionItem, stored?: RankedItem): RankedItem {
  return {
    itemId: id,
    gameId: game.id,
    title: game.title,
    coverImageId: game.cover_image_id ?? undefined,
    rating: stored?.rating ?? DEFAULT_RATING,
    matchesPlayed: stored?.matchesPlayed ?? 0,
    wins: stored?.wins ?? 0,
    losses: stored?.losses ?? 0,
    draws: stored?.draws ?? 0,
  };
}

/** Pairs the items for the round after the current one. */
function buildNextRound(session: RankingSession): RankingSession {
  const roundPairings = buildRoundPairings(session.items, new Set(session.seenPairs), session.byeHistory);
  const byeId = getByeItemId(session.items, roundPairings);
  return {
    ...session,
    currentRound: session.currentRound + 1,
    roundPairings,
    currentPairIndex: 0,
    seenPairs: [...session.seenPairs, ...roundPairings.map(([a, b]) => pairKey(a, b))],
    byeHistory: byeId === null ? session.byeHistory : [...session.byeHistory, byeId],
  };
}

/** Moves on to the next planned round once the current one has no duels left. */
function startNextRoundIfDone(session: RankingSession): RankingSession {
  const isRoundDone = session.currentPairIndex >= session.roundPairings.length;
  return isRoundDone && session.currentRound < session.totalRounds ? buildNextRound(session) : session;
}

/** Whether every duel of the planned rounds has been played or skipped. */
export function isSessionFinished(session: RankingSession): boolean {
  return session.currentPairIndex >= session.roundPairings.length && session.currentRound >= session.totalRounds;
}

/** Whether a stored profile holds anything worth resuming. */
export function hasProgress(profile: RankingProfile): boolean {
  return profile.duelHistory.length > 0 || profile.currentPairIndex > 0 || profile.currentRound > 1;
}

export function startSession(collectionItems: CollectionItem[]): RankingSession {
  return buildNextRound({
    items: collectionItems.map(item => toRankedItem(item)),
    duelHistory: [],
    currentRound: 0,
    totalRounds: getTotalRounds(collectionItems.length),
    roundPairings: [],
    currentPairIndex: 0,
    seenPairs: [],
    byeHistory: [],
  });
}

/** Continues a stored session with the games that are in the collection now. */
export function restoreSession(profile: RankingProfile, collectionItems: CollectionItem[]): RankingSession {
  const storedItems = new Map(profile.items.map(item => [item.itemId, item]));
  const items = collectionItems.map(item => toRankedItem(item, storedItems.get(item.id)));
  const itemIds = new Set(items.map(item => item.itemId));
  const currentPairIndex = profile.currentPairIndex ?? 0;
  const pairings = profile.roundPairings ?? [];
  // A game removed from the collection takes its remaining duels with it.
  const upcoming = pairings.slice(currentPairIndex).filter(pair => pair.every(id => itemIds.has(id)));

  return startNextRoundIfDone({
    items,
    duelHistory: profile.duelHistory,
    currentRound: profile.currentRound ?? 1,
    // Never fewer than planned: earlier versions could cut the rounds short.
    totalRounds: Math.max(profile.totalRounds ?? 0, getTotalRounds(items.length)),
    roundPairings: [...pairings.slice(0, currentPairIndex), ...upcoming],
    currentPairIndex,
    seenPairs: profile.seenPairs ?? [],
    byeHistory: profile.byeHistory ?? [],
  });
}

/** The two games of the current duel, or null when there is none left. */
export function getCurrentDuel(session: RankingSession): { itemA: RankedItem; itemB: RankedItem } | null {
  const pairing = session.roundPairings[session.currentPairIndex];
  if (!pairing) {
    return null;
  }
  const itemA = session.items.find(item => item.itemId === pairing[0]);
  const itemB = session.items.find(item => item.itemId === pairing[1]);
  return itemA && itemB ? { itemA, itemB } : null;
}

/** Leaves the current duel without a result. */
export function skipDuel(session: RankingSession): RankingSession {
  return startNextRoundIfDone({ ...session, currentPairIndex: session.currentPairIndex + 1 });
}

/** Records the result of the current duel and moves on. */
export function recordChoice(session: RankingSession, choice: DuelChoice): RankingSession {
  const duel = getCurrentDuel(session);
  if (!duel) {
    return session;
  }
  const { itemA, itemB } = duel;
  const { newRatingA, newRatingB } = updateEloRatings(itemA.rating, itemB.rating, choice);

  const withResult = (item: RankedItem, rating: number, winningChoice: DuelChoice): RankedItem => ({
    ...item,
    rating,
    matchesPlayed: item.matchesPlayed + 1,
    wins: item.wins + (choice === winningChoice ? 1 : 0),
    losses: item.losses + (choice !== winningChoice && choice !== "tie" ? 1 : 0),
    draws: item.draws + (choice === "tie" ? 1 : 0),
  });

  return skipDuel({
    ...session,
    items: session.items.map(item => {
      if (item.itemId === itemA.itemId) return withResult(item, newRatingA, "A");
      if (item.itemId === itemB.itemId) return withResult(item, newRatingB, "B");
      return item;
    }),
    duelHistory: [
      ...session.duelHistory,
      { itemAId: itemA.itemId, itemBId: itemB.itemId, choice, timestamp: Date.now() },
    ],
  });
}

/** Adds one more round to a finished session. */
export function addBonusRound(session: RankingSession): RankingSession {
  return buildNextRound({ ...session, totalRounds: session.currentRound + 1 });
}

export function getProgress(session: RankingSession): RankingProgress {
  const duelsPerRound = Math.floor(session.items.length / 2);
  const duelsLeftInRound = Math.max(0, session.roundPairings.length - session.currentPairIndex);
  return {
    duelsCompleted: session.duelHistory.length,
    duelsLeft: duelsLeftInRound + Math.max(0, session.totalRounds - session.currentRound) * duelsPerRound,
    currentRound: session.currentRound,
    totalRounds: session.totalRounds,
    plannedRounds: getTotalRounds(session.items.length),
    roundCompletion:
      session.roundPairings.length > 0 ? Math.min(1, session.currentPairIndex / session.roundPairings.length) : 1,
  };
}
