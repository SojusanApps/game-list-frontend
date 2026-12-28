import { describe, expect, it } from "vitest";

import {
  COLLECTION_GAMES_COLUMN_ORDERINGS,
  getCollectionGamesOrderings,
  resolveCollectionGamesOrdering,
} from "@/features/collections/utils/collectionGamesOrdering";

describe("collectionGamesOrdering", () => {
  it("offers sorting by the viewer's score only to signed-in users", () => {
    expect(getCollectionGamesOrderings(true)).toEqual(expect.arrayContaining(["my_score", "-my_score"]));
    expect(getCollectionGamesOrderings(false)).not.toEqual(expect.arrayContaining(["my_score"]));
    expect(getCollectionGamesOrderings(false)).not.toEqual(expect.arrayContaining(["-my_score"]));
  });

  it("keeps a sort order from the URL", () => {
    expect(resolveCollectionGamesOrdering("-title", false)).toBe("-title");
    expect(resolveCollectionGamesOrdering("-my_score", true)).toBe("-my_score");
  });

  it.each([undefined, "", "playtime"])("falls back to the collection's order for %s", value => {
    expect(resolveCollectionGamesOrdering(value, true)).toBe("order");
  });

  it("falls back to the collection's order when a guest opens a link sorted by score", () => {
    expect(resolveCollectionGamesOrdering("-my_score", false)).toBe("order");
  });

  it("sorts table columns only by orders on offer", () => {
    const offered = getCollectionGamesOrderings(true);
    for (const value of Object.values(COLLECTION_GAMES_COLUMN_ORDERINGS).flat()) {
      expect(offered).toContain(value);
    }
  });
});
