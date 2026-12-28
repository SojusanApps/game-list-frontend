import type { GameListStatusEnum } from "@/client";

import { useCreateGameList, usePartialUpdateGameList } from "./gameQueries";

interface SetGameStatusArgs {
  gameId: number;
  title?: string;
  /** Id of the signed-in user's Game List Entry for this game; omit to add the game to the list. */
  entryId?: number;
  status: GameListStatusEnum;
}

/** Sets the status of a game on the signed-in user's list, adding the game when it is not there yet. */
export function useSetGameStatus() {
  const { mutate: createEntry } = useCreateGameList();
  const { mutate: updateEntry } = usePartialUpdateGameList();

  return ({ gameId, title, entryId, status }: SetGameStatusArgs) => {
    if (entryId) {
      updateEntry({ id: entryId, body: { status }, title });
    } else {
      createEntry({ body: { game: gameId, status, owned_on: [] }, title });
    }
  };
}
