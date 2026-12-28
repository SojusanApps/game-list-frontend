import { keepPreviousData, QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";

import { ReportCreateWritable, ReportDirectModerateWritable, TargetTypeEnum } from "@/client";
import { useIsStaff } from "@/features/auth";
import { useAppMutation } from "@/hooks/useAppMutation";
import {
  collectionKeys,
  gameListKeys,
  gameReviewKeys,
  queueCountKeys,
  reportKeys,
  translationSuggestionKeys,
  userKeys,
} from "@/lib/queryKeys";
import { fireAndForget } from "@/utils/promiseUtils";

import {
  acceptReport,
  createDirectModerateReport,
  createReport,
  getQueueCounts,
  getReportQueue,
  rejectReport,
  ReportQueueQuery,
  ReportRejectBody,
} from "../api/moderation";

export const useCreateReport = () => {
  return useAppMutation({
    mutationFn: (body: ReportCreateWritable) => createReport(body),
  });
};

const AFFECTED_QUERY_KEYS_BY_TARGET_TYPE: Record<TargetTypeEnum, readonly unknown[]> = {
  [TargetTypeEnum.REVIEW]: gameReviewKeys.all,
  [TargetTypeEnum.TRANSLATION_SUGGESTION]: translationSuggestionKeys.all,
  [TargetTypeEnum.GAME_LIST_NOTE]: gameListKeys.all,
  [TargetTypeEnum.COLLECTION]: collectionKeys.all,
  [TargetTypeEnum.COLLECTION_ITEM_NOTE]: collectionKeys.all,
  [TargetTypeEnum.AVATAR]: userKeys.all,
  [TargetTypeEnum.USERNAME]: userKeys.all,
};

/** A decision changes the queue, its count, the content itself and the standing of its author. */
const invalidateAfterDecision = async (queryClient: QueryClient, targetType: TargetTypeEnum) => {
  await Promise.all(
    [reportKeys.all, queueCountKeys.all, userKeys.details(), AFFECTED_QUERY_KEYS_BY_TARGET_TYPE[targetType]].map(
      queryKey => queryClient.invalidateQueries({ queryKey }),
    ),
  );
};

export const useCreateDirectModerateReport = () => {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (body: ReportDirectModerateWritable) => createDirectModerateReport(body),
    onSuccess: (_data, variables) => {
      fireAndForget(invalidateAfterDecision(queryClient, variables.target_type));
    },
  });
};

/** How many items wait in each review queue. Staff only. */
export const useGetQueueCounts = () => {
  const isStaff = useIsStaff();
  return useQuery({
    queryKey: queueCountKeys.all,
    queryFn: getQueueCounts,
    enabled: isStaff,
    staleTime: 60_000,
  });
};

export const useGetReportQueue = (query: ReportQueueQuery) => {
  return useQuery({
    queryKey: reportKeys.list(query),
    queryFn: () => getReportQueue(query),
    placeholderData: keepPreviousData,
    // Other admins review too, so the queue is always checked when it is opened.
    staleTime: 0,
  });
};

/** Resolves once the refreshed queue is loaded, so a decided report cannot be decided again. */
export const useAcceptReport = () => {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (id: number) => acceptReport(id),
    onSuccess: report => invalidateAfterDecision(queryClient, report.target_type),
  });
};

/** Resolves once the refreshed queue is loaded, so a decided report cannot be decided again. */
export const useRejectReport = () => {
  const queryClient = useQueryClient();

  return useAppMutation({
    mutationFn: (variables: { id: number } & ReportRejectBody) =>
      rejectReport(variables.id, { rejection_reason: variables.rejection_reason }),
    onSuccess: report => invalidateAfterDecision(queryClient, report.target_type),
  });
};
