import { describe, expect, it } from "vitest";

import { moveToRank, splitLike } from "@/features/collections/utils/rankingOrder";

const ranking = (...ids: number[]) => ids.map((id, index) => ({ id, rank: index + 1 }));

describe("moveToRank", () => {
  it.each([
    ["down", 1, 3, [2, 3, 1, 4, 5]],
    ["up", 4, 2, [1, 4, 2, 3, 5]],
    ["to the top", 5, 1, [5, 1, 2, 3, 4]],
    ["to the bottom", 1, 5, [2, 3, 4, 5, 1]],
    ["nowhere", 3, 3, [1, 2, 3, 4, 5]],
  ])("moves an item %s", (_, itemId, toRank, expected) => {
    expect(moveToRank(ranking(1, 2, 3, 4, 5), itemId, toRank)).toEqual(ranking(...expected));
  });

  it("keeps the ranks right when only some of the items are loaded", () => {
    const found = [
      { id: 10, rank: 2 },
      { id: 11, rank: 7 },
      { id: 12, rank: 9 },
    ];
    expect(moveToRank(found, 12, 1)).toEqual([
      { id: 12, rank: 1 },
      { id: 10, rank: 3 },
      { id: 11, rank: 8 },
    ]);
    expect(moveToRank(found, 10, 40)).toEqual([
      { id: 11, rank: 6 },
      { id: 12, rank: 8 },
      { id: 10, rank: 40 },
    ]);
  });

  it("changes nothing for an item that is not loaded", () => {
    expect(moveToRank(ranking(1, 2), 99, 1)).toEqual(ranking(1, 2));
  });
});

describe("splitLike", () => {
  it("fills pages of the same length", () => {
    expect(splitLike([5, 4, 3, 2, 1], [{ results: [1, 2] }, { results: [3, 4] }, { results: [5] }])).toEqual([
      [5, 4],
      [3, 2],
      [1],
    ]);
  });
});
