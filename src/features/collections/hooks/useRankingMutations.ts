import { type InfiniteData, useQueryClient } from "@tanstack/react-query";
import * as React from "react";

import type { CollectionItem, PaginatedCollectionItemList } from "@/client";
import { useAppMutation } from "@/hooks/useAppMutation";
import { collectionKeys } from "@/lib/queryKeys";

import { reorderCollectionItem, updateCollectionItem } from "../api/collection";
import { moveToRank, splitLike } from "../utils/rankingOrder";

type ItemPages = InfiniteData<PaginatedCollectionItemList>;

/** Changes the items of a ranking in every loaded list of them, e.g. the whole ranking and a search in it. */
function useCachedItems(collectionId: number) {
  const queryClient = useQueryClient();
  return React.useMemo(() => {
    const queryKey = [...collectionKeys.all, "items", collectionId];
    return {
      cancelFetches: () => queryClient.cancelQueries({ queryKey }),
      change: (changeItems: (items: CollectionItem[]) => CollectionItem[]) =>
        queryClient.setQueriesData<ItemPages>({ queryKey }, data => {
          if (!data || !("pages" in data)) return data;
          const items = splitLike(changeItems(data.pages.flatMap(page => page.results)), data.pages);
          return { ...data, pages: data.pages.map((page, index) => ({ ...page, results: items[index] ?? [] })) };
        }),
      refresh: () =>
        Promise.all([
          queryClient.invalidateQueries({ queryKey }),
          queryClient.invalidateQueries({ queryKey: collectionKeys.detail(collectionId) }),
        ]),
    };
  }, [queryClient, collectionId]);
}

/** Moves an item to another rank. The list changes at once; quick moves in a row are sent one after another. */
export function useMoveRankingItem(collectionId: number) {
  const queryClient = useQueryClient();
  const cachedItems = useCachedItems(collectionId);
  const mutationKey = [...collectionKeys.all, "move", collectionId];
  return useAppMutation({
    mutationKey,
    scope: { id: mutationKey.join("-") },
    mutationFn: ({ itemId, toRank }: { itemId: number; toRank: number }) =>
      reorderCollectionItem(collectionId, itemId, toRank - 1),
    onMutate: async ({ itemId, toRank }) => {
      await cachedItems.cancelFetches();
      cachedItems.change(items => moveToRank(items, itemId, toRank));
    },
    // Also puts everything back after a failed move. Waits for the last move, so the list does not jump in between.
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey }) === 1) void cachedItems.refresh();
    },
  });
}

export function useSaveRankingNote(collectionId: number) {
  const cachedItems = useCachedItems(collectionId);
  return useAppMutation({
    mutationFn: ({ itemId, note }: { itemId: number; note: string }) =>
      updateCollectionItem(itemId, { description: note }),
    onSuccess: (_, { itemId, note }) => {
      cachedItems.change(items =>
        items.map(item => (item.id === itemId ? Object.assign({}, item, { description: note }) : item)),
      );
      void cachedItems.refresh();
    },
  });
}
