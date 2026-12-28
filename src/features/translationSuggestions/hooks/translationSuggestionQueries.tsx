import { QueryClient, QueryKey, useQuery, useQueryClient, UseQueryOptions } from "@tanstack/react-query";

import {
  PaginatedTranslationSuggestionList,
  TranslationSuggestionAccept,
  TranslationSuggestionCreateWritable,
} from "@/client";
import { useAppMutation } from "@/hooks/useAppMutation";
import { translationSuggestionKeys, gameKeys, queueCountKeys } from "@/lib/queryKeys";

import {
  getTranslationSuggestions,
  createTranslationSuggestion,
  withdrawTranslationSuggestion,
  acceptTranslationSuggestion,
  rejectTranslationSuggestion,
  TranslationSuggestionListQuery,
  TranslationSuggestionWithdrawPath,
  TranslationSuggestionModerationPath,
  TranslationSuggestionRejectBody,
} from "../api/translationSuggestion";

/** Awaited by the review mutations, so they stay pending until the refreshed list is loaded. */
const refreshAfterReview = (queryClient: QueryClient, ...otherKeys: QueryKey[]) =>
  Promise.all(
    [translationSuggestionKeys.all, queueCountKeys.all, ...otherKeys].map(queryKey =>
      queryClient.invalidateQueries({ queryKey }),
    ),
  );

export const useGetTranslationSuggestions = (
  query?: TranslationSuggestionListQuery,
  options?: Pick<UseQueryOptions<PaginatedTranslationSuggestionList>, "enabled" | "placeholderData" | "staleTime">,
) => {
  return useQuery({
    queryKey: translationSuggestionKeys.list(query),
    queryFn: () => getTranslationSuggestions(query),
    ...options,
  });
};

export const useCreateTranslationSuggestion = () => {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (body: TranslationSuggestionCreateWritable) => createTranslationSuggestion(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: translationSuggestionKeys.all });
    },
  });
};

export const useWithdrawTranslationSuggestion = () => {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (path: TranslationSuggestionWithdrawPath) => withdrawTranslationSuggestion(path),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: translationSuggestionKeys.all });
    },
  });
};

export const useAcceptTranslationSuggestion = () => {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (variables: TranslationSuggestionModerationPath & TranslationSuggestionAccept & { gameId: number }) =>
      acceptTranslationSuggestion({ id: variables.id }, { proposed_value: variables.proposed_value }),
    onSuccess: (_data, variables) => refreshAfterReview(queryClient, gameKeys.detail(variables.gameId)),
  });
};

export const useRejectTranslationSuggestion = () => {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (variables: TranslationSuggestionModerationPath & TranslationSuggestionRejectBody) =>
      rejectTranslationSuggestion({ id: variables.id }, { rejection_reason: variables.rejection_reason }),
    onSuccess: () => refreshAfterReview(queryClient),
  });
};
