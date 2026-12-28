import {
  ModerationReportsQueueListData,
  ModerationReportsRejectCreateData,
  ModerationService,
  ReportCreateWritable,
  ReportDirectModerateWritable,
} from "@/client";
import { handleApiError } from "@/utils/apiUtils";
import StatusCode from "@/utils/StatusCode";

export type ReportQueueQuery = ModerationReportsQueueListData["query"];
export interface ReportRejectBody {
  rejection_reason?: string;
}

export const getQueueCounts = async () => {
  const { data, error, response } = await ModerationService.moderationQueueCountsRetrieve();
  if (response?.status !== StatusCode.OK || !data) {
    return await handleApiError(error, response);
  }
  return data;
};

export const getReportQueue = async (query?: ReportQueueQuery) => {
  const { data, error, response } = await ModerationService.moderationReportsQueueList({ query });
  if (response?.status !== StatusCode.OK || !data) {
    return await handleApiError(error, response);
  }
  return data;
};

export const createReport = async (body: ReportCreateWritable) => {
  const { data, error, response } = await ModerationService.moderationReportsCreate({ body });
  if (response?.status !== StatusCode.CREATED || !data) {
    return await handleApiError(error, response);
  }
  return data;
};

export const createDirectModerateReport = async (body: ReportDirectModerateWritable) => {
  const { data, error, response } = await ModerationService.moderationReportsDirectModerateCreate({ body });
  if (response?.status !== StatusCode.CREATED || !data) {
    return await handleApiError(error, response);
  }
  return data;
};

export const acceptReport = async (id: number) => {
  const { data, error, response } = await ModerationService.moderationReportsAcceptCreate({ path: { id } });
  if (response?.status !== StatusCode.OK || !data) {
    return await handleApiError(error, response);
  }
  return data;
};

export const rejectReport = async (id: number, body?: ReportRejectBody) => {
  const { data, error, response } = await ModerationService.moderationReportsRejectCreate({
    path: { id },
    body: body as ModerationReportsRejectCreateData["body"],
  });
  if (response?.status !== StatusCode.OK || !data) {
    return await handleApiError(error, response);
  }
  return data;
};
