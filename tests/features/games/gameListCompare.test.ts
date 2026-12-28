import { describe, expect, it } from "vitest";

import { GameListCompareRow, GameListCompareResponse } from "@/client";
import { buildCompareSections, summarizeCompare } from "@/features/games/utils/gameListCompare";

const makeRow = (overrides: Partial<GameListCompareRow> = {}): GameListCompareRow => ({
  game_id: 1,
  game_slug: "hades",
  title: "Hades",
  game_cover_image: null,
  first_user_score: null,
  first_user_status: null,
  first_user_status_code: null,
  second_user_score: null,
  second_user_status: null,
  second_user_status_code: null,
  ...overrides,
});

describe("buildCompareSections", () => {
  it("returns the three sections in fixed order: common, firstUserUnique, secondUserUnique", () => {
    const response: GameListCompareResponse = {
      common: [makeRow()],
      first_user_unique: [makeRow()],
      second_user_unique: [makeRow()],
    };

    const sections = buildCompareSections(response);

    expect(sections.map(section => section.key)).toEqual(["common", "firstUserUnique", "secondUserUnique"]);
  });

  it("counts each section's rows independently", () => {
    const response: GameListCompareResponse = {
      common: [makeRow(), makeRow(), makeRow()],
      first_user_unique: [makeRow()],
      second_user_unique: [],
    };

    const sections = buildCompareSections(response);

    expect(sections.map(section => section.count)).toEqual([3, 1, 0]);
  });

  it("still returns all three sections when every group is empty", () => {
    const response: GameListCompareResponse = {
      common: [],
      first_user_unique: [],
      second_user_unique: [],
    };

    const sections = buildCompareSections(response);

    expect(sections).toHaveLength(3);
    expect(sections.every(section => section.count === 0 && section.rows.length === 0)).toBe(true);
  });

  it("passes each group's rows through unmodified and in their original order", () => {
    const first = makeRow({ game_id: 1, title: "Celeste" });
    const second = makeRow({ game_id: 2, title: "Hades" });
    const response: GameListCompareResponse = {
      common: [first, second],
      first_user_unique: [],
      second_user_unique: [],
    };

    const sections = buildCompareSections(response);

    expect(sections[0].rows).toEqual([first, second]);
  });
});

const scored = (gameId: number, first: number | null, second: number | null) =>
  makeRow({ game_id: gameId, first_user_score: first, second_user_score: second });

describe("summarizeCompare", () => {
  it("has no agreement without a game scored by both", () => {
    expect(summarizeCompare([scored(1, 8, null), scored(2, null, null)])).toEqual({
      commonCount: 2,
      bothScoredCount: 0,
      agreement: null,
      biggestDifferences: [],
    });
  });

  it("goes from 100 for identical scores to 0 for opposite ones", () => {
    expect(summarizeCompare([scored(1, 7, 7), scored(2, 3, 3)]).agreement).toBe(100);
    expect(summarizeCompare([scored(1, 1, 10)]).agreement).toBe(0);
  });

  it("averages only over the games scored by both", () => {
    const summary = summarizeCompare([scored(1, 10, 7), scored(2, 5, 5), scored(3, 1, null)]);
    expect(summary.bothScoredCount).toBe(2);
    expect(summary.agreement).toBe(83);
  });

  it("lists at most three differences, largest first, and none for equal scores", () => {
    const rows = [scored(1, 5, 6), scored(2, 5, 5), scored(3, 2, 9), scored(4, 9, 5), scored(5, 8, 6)];
    expect(summarizeCompare(rows).biggestDifferences.map(row => row.game_id)).toEqual([3, 4, 5]);
  });
});
