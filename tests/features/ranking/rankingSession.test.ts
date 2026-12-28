import { describe, expect, it } from "vitest";

import type { CollectionItem } from "@/client";
import type { RankingProfile } from "@/features/ranking/types";
import {
  addBonusRound,
  getCurrentDuel,
  getProgress,
  isSessionFinished,
  type RankingSession,
  recordChoice,
  restoreSession,
  skipDuel,
  startSession,
} from "@/features/ranking/utils/rankingSession";
import { sortByCollectionOrder } from "@/features/ranking/utils/rankingSort";

function makeItems(count: number): CollectionItem[] {
  return Array.from(
    { length: count },
    (_, index) => ({ id: index + 1, game: { id: index + 101, title: `Game ${index + 1}` } }) as CollectionItem,
  );
}

function toProfile(session: RankingSession): RankingProfile {
  return { ...session, collectionId: 1, createdAt: "", updatedAt: "" };
}

function play(session: RankingSession, duels: number): RankingSession {
  let current = session;
  for (let i = 0; i < duels; i++) current = recordChoice(current, "A");
  return current;
}

describe("rankingSession", () => {
  it("plays every planned round and then finishes", () => {
    const session = startSession(makeItems(12));
    expect(getProgress(session)).toMatchObject({ currentRound: 1, totalRounds: 4, duelsLeft: 24, roundCompletion: 0 });

    const almostDone = play(session, 23);
    expect(isSessionFinished(almostDone)).toBe(false);
    expect(getProgress(almostDone).duelsLeft).toBe(1);

    const done = play(almostDone, 1);
    expect(isSessionFinished(done)).toBe(true);
    expect(getProgress(done)).toMatchObject({ duelsCompleted: 24, duelsLeft: 0, roundCompletion: 1 });
  });

  it("counts wins, losses and ties for the right games", () => {
    const session = startSession(makeItems(2));
    const [a, b] = recordChoice(session, "B").items;
    expect([a.wins, a.losses, b.wins, b.losses]).toEqual([0, 1, 1, 0]);
    expect(b.rating).toBeGreaterThan(a.rating);

    const [tiedA, tiedB] = recordChoice(session, "tie").items;
    expect([tiedA.draws, tiedA.losses, tiedB.draws, tiedB.losses]).toEqual([1, 0, 1, 0]);
  });

  it("skips a duel without a result", () => {
    const session = skipDuel(startSession(makeItems(4)));
    expect(getProgress(session)).toMatchObject({ duelsCompleted: 0, duelsLeft: 3 });
  });

  it("adds a bonus round on top of the planned ones", () => {
    const done = play(startSession(makeItems(4)), 4);
    const bonus = addBonusRound(done);
    expect(getProgress(bonus)).toMatchObject({ currentRound: 3, totalRounds: 3, plannedRounds: 2, duelsLeft: 2 });
  });

  it("resumes at the same duel", () => {
    const items = makeItems(12);
    const session = play(startSession(items), 9);
    expect(restoreSession(toProfile(session), items)).toEqual(session);
  });

  it("restores the planned rounds of a session that was cut short", () => {
    const items = makeItems(12);
    const cutShort = { ...play(startSession(items), 12), totalRounds: 3 };
    const restored = restoreSession(toProfile(cutShort), items);
    expect(getProgress(restored)).toMatchObject({ totalRounds: 4, duelsLeft: 12 });
  });

  it("drops the duels of a game that left the collection", () => {
    const items = makeItems(6);
    const session = startSession(items);
    const removedId = session.roundPairings[0][0];
    const restored = restoreSession(
      toProfile(session),
      items.filter(item => item.id !== removedId),
    );
    expect(restored.roundPairings.flat()).not.toContain(removedId);
    expect(getCurrentDuel(restored)).not.toBeNull();
  });
});

describe("sortByCollectionOrder", () => {
  it("sorts by the numeric order, with missing values last", () => {
    const orders = ["10.5", null, "9", "3.125"];
    const items = makeItems(4).map((item, index) => Object.assign(item, { order: orders[index] }));
    expect(sortByCollectionOrder(items).map(item => item.id)).toEqual([4, 3, 1, 2]);
  });
});
