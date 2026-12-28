import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { RankingProfile } from "../types";

interface RankingState {
  profiles: Record<number, RankingProfile>;
  saveProfile: (collectionId: number, profile: RankingProfile) => void;
}

export const useRankingStore = create<RankingState>()(
  persist(
    set => ({
      profiles: {},
      saveProfile: (collectionId, profile) =>
        set(state => ({ profiles: { ...state.profiles, [collectionId]: profile } })),
    }),
    {
      name: "ranking-profiles",
    },
  ),
);
