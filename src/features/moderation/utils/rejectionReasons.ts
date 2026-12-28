export type ReviewedItem = "report" | "translation" | "mapping";

/** Keys (in the `moderation` namespace) of the ready-made reasons offered when rejecting each kind of item. */
export const REJECTION_REASONS = {
  report: [
    "review.reasons.report.noViolation",
    "review.reasons.report.unclear",
    "review.reasons.report.alreadyRemoved",
  ],
  translation: [
    "review.reasons.translation.unofficialTitle",
    "review.reasons.translation.machine",
    "review.reasons.translation.mistakes",
    "review.reasons.translation.meaning",
  ],
  mapping: ["review.reasons.mapping.differentGame", "review.reasons.mapping.differentEdition"],
} as const satisfies Record<ReviewedItem, readonly string[]>;
