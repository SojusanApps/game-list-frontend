import { TierEnum } from "@/client";

export const UNASSIGNED_TIER = "UNRANKED";

export type TierId = TierEnum | typeof UNASSIGNED_TIER;

export interface Tier {
  id: TierId;
  label: string;
  color: string;
}

/** The tiers from best to worst. Every colour is light enough for black text. */
export const RANKED_TIERS: Tier[] = [
  { id: TierEnum.S, label: "S", color: "#ef4444" },
  { id: TierEnum.A, label: "A", color: "#f97316" },
  { id: TierEnum.B, label: "B", color: "#eab308" },
  { id: TierEnum.C, label: "C", color: "#22c55e" },
  { id: TierEnum.D, label: "D", color: "#3b82f6" },
  { id: TierEnum.E, label: "E", color: "#a855f7" },
  { id: TierEnum.F, label: "F", color: "#ec4899" },
];

/** Where the games without a tier wait. */
export const UNASSIGNED: Tier = { id: UNASSIGNED_TIER, label: "?", color: "#a3a3a3" };

export const TIERS: Tier[] = [...RANKED_TIERS, UNASSIGNED];
