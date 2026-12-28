import { describe, expect, it } from "vitest";

import { getDefaultSort, toOrderingParam } from "@/features/games/utils/gameOrdering";

describe("getDefaultSort", () => {
  it("is relevance for a title search and the ranking otherwise", () => {
    expect(getDefaultSort(true)).toBe("relevance");
    expect(getDefaultSort(false)).toBe("rank_position");
  });
});

describe("toOrderingParam", () => {
  it("leaves the default order out of the address", () => {
    expect(toOrderingParam("relevance", true)).toBeUndefined();
    expect(toOrderingParam("rank_position", false)).toBeUndefined();
  });

  it("keeps the ranking when it replaces relevance", () => {
    expect(toOrderingParam("rank_position", true)).toBe("rank_position");
  });

  it("passes any other known order through and drops unknown ones", () => {
    expect(toOrderingParam("-popularity", false)).toBe("-popularity");
    expect(toOrderingParam("relevance", false)).toBeUndefined();
    expect(toOrderingParam("bogus", false)).toBeUndefined();
    expect(toOrderingParam(null, false)).toBeUndefined();
  });
});
