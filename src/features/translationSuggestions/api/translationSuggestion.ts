import {
  GameService,
  GameTranslationSuggestionsListData,
  GameTranslationSuggestionsRejectCreateData,
  GameTranslationSuggestionsWithdrawCreateData,
  TranslationSuggestionAccept,
  TranslationSuggestionCreateWritable,
} from "@/client";
import { handleApiError } from "@/utils/apiUtils";
import StatusCode from "@/utils/StatusCode";

export type TranslationSuggestionListQuery = GameTranslationSuggestionsListData["query"];
export type TranslationSuggestionWithdrawPath = GameTranslationSuggestionsWithdrawCreateData["path"];
export type TranslationSuggestionModerationPath = GameTranslationSuggestionsRejectCreateData["path"];
export interface TranslationSuggestionRejectBody {
  rejection_reason?: string;
}

export const getTranslationSuggestions = async (query?: TranslationSuggestionListQuery) => {
  const { data, error, response } = await GameService.gameTranslationSuggestionsList({ query });
  if (response?.status !== StatusCode.OK || !data) {
    return await handleApiError(error, response);
  }
  return data;
};

export const createTranslationSuggestion = async (body: TranslationSuggestionCreateWritable) => {
  const { data, error, response } = await GameService.gameTranslationSuggestionsCreate({ body });
  if (response?.status !== StatusCode.CREATED) {
    return await handleApiError(error, response);
  }
  return data;
};

export const withdrawTranslationSuggestion = async (path: TranslationSuggestionWithdrawPath) => {
  const { data, error, response } = await GameService.gameTranslationSuggestionsWithdrawCreate({ path });
  if (response?.status !== StatusCode.OK) {
    return await handleApiError(error, response);
  }
  return data;
};

export const acceptTranslationSuggestion = async (
  path: TranslationSuggestionModerationPath,
  body: TranslationSuggestionAccept = {},
) => {
  const { data, error, response } = await GameService.gameTranslationSuggestionsAcceptCreate({ path, body });
  if (response?.status !== StatusCode.OK) {
    return await handleApiError(error, response);
  }
  return data;
};

export const rejectTranslationSuggestion = async (
  path: TranslationSuggestionModerationPath,
  body?: TranslationSuggestionRejectBody,
) => {
  const { data, error, response } = await GameService.gameTranslationSuggestionsRejectCreate({
    path,
    body: body as GameTranslationSuggestionsRejectCreateData["body"],
  });
  if (response?.status !== StatusCode.OK) {
    return await handleApiError(error, response);
  }
  return data;
};
