import { describe, expect, it } from "vitest";

import { TierEnum } from "@/client";
import { RANKED_TIERS, TIERS, UNASSIGNED_TIER } from "@/features/collections/utils/tiers";

describe("tiers", () => {
  it("cover every tier the API knows, followed by the unassigned games", () => {
    expect(new Set(RANKED_TIERS.map(tier => tier.id))).toEqual(new Set(Object.values(TierEnum)));
    expect(TIERS.at(-1)?.id).toBe(UNASSIGNED_TIER);
    expect(TIERS).toHaveLength(RANKED_TIERS.length + 1);
  });
});
