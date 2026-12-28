import { useRankingStore } from "../store/rankingStore";
import type { RankingProfile } from "../types";
import type { RankingSession } from "../utils/rankingSession";

/** Read and write access to the stored pairwise ranking of a collection. */
export function useRankingStorage(collectionId: number) {
  const profile = useRankingStore((state): RankingProfile | null => state.profiles[collectionId] ?? null);
  const storeProfile = useRankingStore(state => state.saveProfile);

  const saveProfile = (session: RankingSession): void => {
    const now = new Date().toISOString();
    storeProfile(collectionId, { ...session, collectionId, createdAt: profile?.createdAt ?? now, updatedAt: now });
  };

  return { profile, saveProfile };
}
