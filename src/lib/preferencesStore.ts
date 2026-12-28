import { create } from "zustand";
import { persist } from "zustand/middleware";

import { VisibilityEnum } from "@/client";

interface PreferencesState {
  /** Visibility a new collection starts with. Private matches the API's own default, so nothing is shared by accident. */
  collectionVisibility: VisibilityEnum;
  setCollectionVisibility: (visibility: VisibilityEnum) => void;
}

/** Choices from the settings page that only affect this browser. */
export const usePreferencesStore = create<PreferencesState>()(
  persist(
    set => ({
      collectionVisibility: VisibilityEnum.PRI,
      setCollectionVisibility: collectionVisibility => set({ collectionVisibility }),
    }),
    { name: "preferences" },
  ),
);
