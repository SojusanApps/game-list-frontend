import { GameListCompareResponse, GameListCompareRow } from "@/client";

export type CompareSectionKey = "common" | "firstUserUnique" | "secondUserUnique";

export interface CompareSection {
  key: CompareSectionKey;
  headingKey: string;
  count: number;
  rows: GameListCompareRow[];
}

export const buildCompareSections = (response: GameListCompareResponse): CompareSection[] => [
  {
    key: "common",
    headingKey: "compare.bothHave",
    count: response.common.length,
    rows: response.common,
  },
  {
    key: "firstUserUnique",
    headingKey: "compare.onlyFirstUser",
    count: response.first_user_unique.length,
    rows: response.first_user_unique,
  },
  {
    key: "secondUserUnique",
    headingKey: "compare.onlySecondUser",
    count: response.second_user_unique.length,
    rows: response.second_user_unique,
  },
];

const SCORE_RANGE = 9; // scores go from 1 to 10
const MAX_DIFFERENCES = 3;

export interface CompareSummary {
  commonCount: number;
  bothScoredCount: number;
  /** 100 when every shared score is identical, 0 when all are at opposite ends; null with no game scored by both. */
  agreement: number | null;
  /** The games the two users disagree on most, largest difference first. */
  biggestDifferences: GameListCompareRow[];
}

/** Sums up the games both users have on their lists. */
export const summarizeCompare = (commonRows: readonly GameListCompareRow[]): CompareSummary => {
  const scored = commonRows
    .filter(row => row.first_user_score && row.second_user_score)
    .map(row => ({ row, difference: Math.abs((row.first_user_score ?? 0) - (row.second_user_score ?? 0)) }));
  const total = scored.reduce((sum, { difference }) => sum + difference, 0);
  return {
    commonCount: commonRows.length,
    bothScoredCount: scored.length,
    agreement: scored.length === 0 ? null : Math.round(100 * (1 - total / scored.length / SCORE_RANGE)),
    biggestDifferences: scored
      .filter(({ difference }) => difference > 0)
      .toSorted((a, b) => b.difference - a.difference)
      .slice(0, MAX_DIFFERENCES)
      .map(({ row }) => row),
  };
};
