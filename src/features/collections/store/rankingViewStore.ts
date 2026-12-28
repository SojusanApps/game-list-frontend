import { create } from "zustand";
import { persist } from "zustand/middleware";

/** How a ranking is shown: `notes` for reading it, `compact` for arranging a long one. */
export type RankingViewMode = "notes" | "compact";

interface RankingViewState {
  mode: RankingViewMode;
  setMode: (mode: RankingViewMode) => void;
}

export const useRankingViewStore = create<RankingViewState>()(
  persist(
    set => ({
      mode: "notes",
      setMode: mode => set({ mode }),
    }),
    { name: "ranking-view-mode" },
  ),
);
