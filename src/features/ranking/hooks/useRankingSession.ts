import * as React from "react";

import type { CollectionItem } from "@/client";

import type { DuelChoice, RankingSessionState } from "../types";
import {
  addBonusRound,
  getCurrentDuel,
  getProgress,
  hasProgress,
  isSessionFinished,
  type RankingSession,
  recordChoice,
  restoreSession,
  skipDuel,
  startSession,
} from "../utils/rankingSession";
import { sortByRating } from "../utils/rankingSort";
import { useRankingStorage } from "./useRankingStorage";

/** How many duels can be taken back in a row. */
const MAX_UNDO = 50;

/**
 * Runs the Swiss-tournament pairwise ranking of a collection.
 *
 * - totalRounds = ceil(log₂(n)), with floor(n/2) duels in each round
 * - Each round pairs items by their current Elo standing
 * - The results open by themselves after the last round; looking at them earlier does not change the session
 * - A finished session can go on with bonus rounds
 */
export function useRankingSession(collectionId: number, collectionItems: CollectionItem[]) {
  const { profile, saveProfile } = useRankingStorage(collectionId);
  const [state, setState] = React.useState<RankingSessionState>("idle");
  const [session, setSession] = React.useState<RankingSession | null>(null);
  const [undoStack, setUndoStack] = React.useState<RankingSession[]>([]);

  const update = (next: RankingSession) => {
    setSession(next);
    saveProfile(next);
    setState(isSessionFinished(next) ? "results" : "dueling");
  };

  const open = (next: RankingSession) => {
    setUndoStack([]);
    update(next);
  };

  /** Leaves the current duel in a way that can be taken back. */
  const leaveDuel = (next: RankingSession) => {
    if (session) {
      setUndoStack([...undoStack, session].slice(-MAX_UNDO));
      update(next);
    }
  };

  const canResume = profile !== null && hasProgress(profile);

  return {
    state,
    currentDuel: state === "dueling" && session ? getCurrentDuel(session) : null,
    rankedItems: sortByRating(session?.items ?? []),
    progress: session && getProgress(session),
    isFinished: session !== null && isSessionFinished(session),
    canResume,
    /** Duels played in the session that can be resumed. */
    savedDuels: profile?.duelHistory.length ?? 0,
    canUndo: undoStack.length > 0,
    /** Start from scratch, discarding any stored data. */
    startNew: () => open(startSession(collectionItems)),
    resume: () => open(profile ? restoreSession(profile, collectionItems) : startSession(collectionItems)),
    submitChoice: (choice: DuelChoice) => session && leaveDuel(recordChoice(session, choice)),
    skip: () => session && leaveDuel(skipDuel(session)),
    undo: () => {
      const previous = undoStack.at(-1);
      if (previous) {
        setUndoStack(undoStack.slice(0, -1));
        update(previous);
      }
    },
    viewResults: () => setState("results"),
    /** Go back from the results: to the duel that was left, or to a bonus round when all are done. */
    continueDueling: () => {
      if (session) update(isSessionFinished(session) ? addBonusRound(session) : session);
    },
  };
}
