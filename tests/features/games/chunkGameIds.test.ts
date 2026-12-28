import { describe, expect, it } from "vitest";

import { chunkGameIds } from "@/features/games/utils/chunkGameIds";

describe("chunkGameIds", () => {
  it("returns no groups for no ids", () => {
    expect(chunkGameIds([])).toEqual([]);
  });

  it("splits ids in order", () => {
    expect(chunkGameIds([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });

  it("never asks for more games than the API returns on one page", () => {
    const ids = Array.from({ length: 60 }, (_, index) => index);
    expect(chunkGameIds(ids).map(chunk => chunk.length)).toEqual([25, 25, 10]);
  });

  it("keeps earlier groups unchanged when ids are appended, so they stay cached", () => {
    const ids = Array.from({ length: 50 }, (_, index) => index);
    expect(chunkGameIds([...ids, 50, 51]).slice(0, 2)).toEqual(chunkGameIds(ids));
  });
});
