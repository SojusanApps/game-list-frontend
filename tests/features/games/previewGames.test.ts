import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  entriesToPreviewGames,
  gamePreviewSearchShape,
  uniquePreviewGames,
} from "../../../src/features/games/utils/previewGames";
import { lenientSearch } from "../../../src/lib/searchSchema";

describe("uniquePreviewGames", () => {
  it("keeps each game once, in the order of first appearance", () => {
    const games = [
      { id: 1, title: "A" },
      { id: 2, title: "B" },
      { id: 1, title: "A" },
      { id: 3, title: "C" },
    ];

    expect(uniquePreviewGames(games).map(game => game.id)).toEqual([1, 2, 3]);
  });
});

describe("entriesToPreviewGames", () => {
  it("uses the game's ID, not the entry's", () => {
    expect(entriesToPreviewGames([{ id: 99, game_id: 5, title: "A" } as { game_id: number; title: string }])).toEqual([
      { id: 5, title: "A" },
    ]);
  });
});

describe("gamePreviewSearchShape", () => {
  const validate = lenientSearch(z.object(gamePreviewSearchShape));

  it("accepts a game's ID and drops anything else", () => {
    expect(validate({ preview: 5 })).toEqual({ preview: 5 });
    expect(validate({ preview: "x" })).toEqual({});
    expect(validate({ preview: -1 })).toEqual({});
  });
});
