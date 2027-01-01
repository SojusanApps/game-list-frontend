import { notifications } from "@mantine/notifications";
import * as React from "react";
import { useTranslation } from "react-i18next";

import type { CollectionDetail } from "@/client";

import { useAddCollectionItem } from "./useCollectionQueries";

export type AddGameState = "idle" | "adding" | "added";

/** Adds games to a collection one by one, and tells which ones are already in it. */
export function useAddGamesToCollection({ id: collectionId, items }: Pick<CollectionDetail, "id" | "items">) {
  const { t } = useTranslation("collections");
  const { mutateAsync: addItem } = useAddCollectionItem();
  // Games added here, by ID. Kept after success too, so a card doesn't wait for the collection to load again.
  const [states, setStates] = React.useState<ReadonlyMap<number, AddGameState>>(new Map());
  const existingIds = React.useMemo(() => new Set(items.map(item => item.game.id)), [items]);

  const getState = (gameId: number): AddGameState =>
    existingIds.has(gameId) ? "added" : (states.get(gameId) ?? "idle");

  const addGame = async (game: { id: number; title: string }) => {
    if (getState(game.id) !== "idle") {
      return;
    }
    const setState = (state: AddGameState) => setStates(previous => new Map(previous).set(game.id, state));

    setState("adding");
    try {
      await addItem({ collection: collectionId, game: game.id });
      setState("added");
      notifications.show({
        title: t("addGame.successTitle"),
        message: t("addGame.successMessage", { title: game.title }),
        color: "green",
      });
    } catch (error) {
      setState("idle");
      notifications.show({
        title: t("addGame.errorTitle"),
        message: (error instanceof Error && error.message) || t("addGame.errorMessage"),
        color: "red",
      });
    }
  };

  return { getState, addGame };
}
