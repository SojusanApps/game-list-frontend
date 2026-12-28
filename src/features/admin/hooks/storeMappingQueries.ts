import { keepPreviousData, QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";

import type { StoreMappingBulkReview } from "@/client";
import { useAppMutation } from "@/hooks/useAppMutation";
import { queueCountKeys, storeMappingKeys } from "@/lib/queryKeys";

import {
  acceptStoreMapping,
  bulkReviewStoreMappings,
  createStoreMapping,
  getStoreMappings,
  rejectStoreMapping,
  StoreMappingCreateBody,
  StoreMappingListQuery,
  StoreMappingModerationPath,
  StoreMappingRejectBody,
} from "../api/storeMappings";

/** Awaited by the mutations, so they stay pending until the refreshed queue is loaded. */
const refreshQueue = (queryClient: QueryClient) =>
  Promise.all([storeMappingKeys.all, queueCountKeys.all].map(queryKey => queryClient.invalidateQueries({ queryKey })));

export const useGetStoreMappings = (query?: StoreMappingListQuery) => {
  return useQuery({
    queryKey: storeMappingKeys.list(query),
    queryFn: () => getStoreMappings(query),
    placeholderData: keepPreviousData,
    // Other admins review too, so the queue is always checked when it is opened.
    staleTime: 0,
  });
};

export const useCreateStoreMapping = () => {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (body: StoreMappingCreateBody) => createStoreMapping(body),
    onSuccess: () => refreshQueue(queryClient),
  });
};

export const useAcceptStoreMapping = () => {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (path: StoreMappingModerationPath) => acceptStoreMapping(path),
    onSuccess: () => refreshQueue(queryClient),
  });
};

export const useRejectStoreMapping = () => {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (variables: StoreMappingModerationPath & StoreMappingRejectBody) =>
      rejectStoreMapping({ id: variables.id }, { rejection_reason: variables.rejection_reason }),
    onSuccess: () => refreshQueue(queryClient),
  });
};

/** Accepts or rejects several mappings at once. */
export const useBulkReviewStoreMappings = () => {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (body: StoreMappingBulkReview) => bulkReviewStoreMappings(body),
    onSuccess: () => refreshQueue(queryClient),
  });
};
