import { describe, expect, it } from "vitest";

import type { StoreMapping } from "@/client/types.gen";
import { getFallbackPage } from "@/features/admin/hooks/useQueuePage";
import { buildMatchFilters, getVisibleSelection } from "@/features/admin/utils/storeMapping";

describe("buildMatchFilters", () => {
  it("adds nothing when no match is chosen", () => {
    expect(buildMatchFilters()).toEqual({});
  });

  it("leaves items that are not games out of the different titles", () => {
    expect(buildMatchFilters("different")).toEqual({ same_title: false, not_a_game: "false" });
  });
});

describe("getVisibleSelection", () => {
  it("drops mappings that left the list", () => {
    const mappings = [{ id: 1 }, { id: 2 }] as StoreMapping[];
    expect(getVisibleSelection(new Set([2, 7]), mappings)).toEqual([2]);
  });
});

describe("getFallbackPage", () => {
  it("goes to the previous page when the last one disappeared", () => {
    expect(getFallbackPage(8, 8)).toBe(7);
  });

  it("goes to the last known page when more than one disappeared", () => {
    expect(getFallbackPage(8, 3)).toBe(3);
  });

  it("goes to the first page when nothing is known yet", () => {
    expect(getFallbackPage(99)).toBe(1);
  });
});
