import { describe, expect, it } from "vitest";

import { NO_GAME_FILTERS, pickGameFilters } from "@/features/games/utils/gameFilterParams";

describe("gameFilterParams", () => {
  it("picks only the game filters that are set", () => {
    const search = { genres: ["Puzzle"], publisher: undefined, q: "hades", page: 2, preview: 7, ordering: "title" };
    expect(pickGameFilters(search)).toEqual({ genres: ["Puzzle"] });
  });

  it("clears every filter it can pick", () => {
    const search = { genres: ["Puzzle"], release_date_after: "2020-01-01", q: "hades" };
    expect(pickGameFilters({ ...search, ...NO_GAME_FILTERS })).toEqual({});
  });
});
