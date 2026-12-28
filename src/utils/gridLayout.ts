import type React from "react";

/** Height of a poster card relative to its width (264x374 IGDB cover). */
export const CARD_HEIGHT_TO_WIDTH_RATIO = 374 / 264;

/** Style for the box around a results grid or table. The minimum keeps loading and empty states from collapsing it. */
export const GRID_BOX_STYLE: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  minHeight: 320,
};

interface CardRowHeightParams {
  /** Inner width of the grid, in px. */
  gridWidth: number;
  columnCount: number;
  /** Space between columns, in px. The same space is kept between rows. */
  columnGap: number;
}

/**
 * Height of one grid row of poster cards: the real card height plus one gap, so the space
 * between rows matches the space between columns. Returns 0 while the width is unknown.
 */
export function computeCardRowHeight({ gridWidth, columnCount, columnGap }: CardRowHeightParams): number {
  if (gridWidth <= 0 || columnCount <= 0) {
    return 0;
  }
  const cardWidth = (gridWidth - (columnCount - 1) * columnGap) / columnCount;
  if (cardWidth <= 0) {
    return 0;
  }
  return cardWidth * CARD_HEIGHT_TO_WIDTH_RATIO + columnGap;
}
