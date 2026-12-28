import { describe, expect, it } from "vitest";

import { groupByDay } from "@/features/notifications/utils/groupByDay";

// No time zone suffix: these are local times, so the test does not depend on where it runs.
const at = (timestamp: string) => ({ timestamp });

describe("groupByDay", () => {
  it("returns nothing for an empty list", () => {
    expect(groupByDay([])).toEqual([]);
  });

  it("puts items of one local day together and keeps their order", () => {
    const items = [at("2026-12-23T23:59:00"), at("2026-12-23T00:01:00"), at("2026-12-22T23:59:00")];
    expect(groupByDay(items)).toEqual([
      { day: "2026-12-23", items: [items[0], items[1]] },
      { day: "2026-12-22", items: [items[2]] },
    ]);
  });
});
