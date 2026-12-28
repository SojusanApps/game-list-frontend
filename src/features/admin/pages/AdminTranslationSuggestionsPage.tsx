import { Badge, Group, Select, Stack } from "@mantine/core";
import { keepPreviousData } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { FieldEnum, TranslationSuggestion, TranslationSuggestionStatusEnum } from "@/client";
import { Panel } from "@/components/ui/Panel";
import { CoverThumb } from "@/features/games/components/CoverThumb";
import { useGetGamesDetails } from "@/features/games/hooks/gameQueries";
import IGDBImageSize, { getIGDBImageURL } from "@/features/games/utils/IGDBIntegration";
import { SuggestionRow } from "@/features/translationSuggestions/components/SuggestionRow";
import { useGetTranslationSuggestions } from "@/features/translationSuggestions/hooks/translationSuggestionQueries";
import { buildSuggestionFilters } from "@/features/translationSuggestions/utils/translationSuggestion";
import { useGetUserDetails } from "@/features/users/hooks/userQueries";
import { useUrlState } from "@/hooks/useUrlState";

import { AdminPageLayout } from "../components/AdminPageLayout";
import { GameFilter, UserFilter } from "../components/EntityFilters";
import { QueueList } from "../components/QueueList";
import { QueueToolbar } from "../components/QueueToolbar";
import { useStatusFilter } from "../hooks/useStatusFilter";

interface SuggestionsSearch {
  status?: TranslationSuggestionStatusEnum | "all";
  field?: FieldEnum;
  game?: number;
  user?: number;
  page?: number;
}

function GameSuggestionCard({ suggestion }: Readonly<{ suggestion: TranslationSuggestion }>): React.JSX.Element {
  const { t } = useTranslation("admin");
  const { game } = suggestion;
  const coverUrl = game.cover_image_id
    ? getIGDBImageURL(game.cover_image_id, IGDBImageSize.COVER_SMALL_90_128)
    : undefined;

  return (
    <Panel p={16}>
      <Stack gap={12}>
        <Group gap={12} wrap="nowrap">
          <CoverThumb src={coverUrl} alt="" width={40} height={56} />
          <Group gap={8}>
            <Link
              to="/game/$id/$slug"
              params={{ id: game.id.toString(), slug: game.slug || "" }}
              style={{ fontWeight: 700, color: "var(--color-text-900)" }}
            >
              {game.title}
            </Link>
            <Badge variant="light">{t(`translationSuggestions.fields.${suggestion.field}`)}</Badge>
          </Group>
        </Group>
        <SuggestionRow suggestion={suggestion} />
      </Stack>
    </Panel>
  );
}

export default function AdminTranslationSuggestionsPage(): React.JSX.Element {
  const { t } = useTranslation("admin");
  const { search, update } = useUrlState();
  const { field, game, user, page = 1, ...rest }: SuggestionsSearch = search;
  const { status, statusOptions, onStatusChange } = useStatusFilter(rest.status, { withWithdrawn: true });
  const { data: submitter } = useGetUserDetails(user);
  const { data: filteredGame } = useGetGamesDetails(game);

  const query = useGetTranslationSuggestions(
    buildSuggestionFilters({
      status: status as SuggestionsSearch["status"],
      field,
      game,
      submittedBy: user,
      page,
    }),
    // Other admins review too, so the queue is always checked when it is opened.
    { placeholderData: keepPreviousData, staleTime: 0 },
  );

  const chips = [
    field && {
      key: "field",
      name: t("translationSuggestions.fieldFilterLabel"),
      label: `${t("translationSuggestions.fieldFilterLabel")}: ${t(`translationSuggestions.fields.${field}`)}`,
    },
    game && {
      key: "game",
      name: t("translationSuggestions.gameFilterLabel"),
      label: `${t("translationSuggestions.gameFilterLabel")}: ${filteredGame?.title ?? `#${game}`}`,
    },
    user && {
      key: "user",
      name: t("queue.submittedBy"),
      label: `${t("queue.submittedBy")}: ${submitter?.username ?? `#${user}`}`,
    },
  ].filter(chip => !!chip);

  return (
    <AdminPageLayout title={t("translationSuggestions.title")} subtitle={t("translationSuggestions.subtitle")}>
      <QueueToolbar
        status={status}
        statusOptions={statusOptions}
        onStatusChange={onStatusChange}
        chips={chips}
        onRemoveChip={key => update({ [key]: undefined })}
        onClearFilters={() => update({ field: undefined, game: undefined, user: undefined })}
        filters={
          <>
            <Select
              label={t("translationSuggestions.fieldFilterLabel")}
              placeholder={t("queue.any")}
              value={field ?? null}
              onChange={value => update({ field: value ?? undefined })}
              data={Object.values(FieldEnum).map(value => ({
                value,
                label: t(`translationSuggestions.fields.${value}`),
              }))}
              clearable
              w={{ base: "100%", xs: 220 }}
            />
            <GameFilter
              label={t("translationSuggestions.gameFilterLabel")}
              placeholder={t("queue.findGame")}
              value={game}
              onChange={id => update({ game: id })}
            />
            <UserFilter
              label={t("queue.submittedBy")}
              placeholder={t("queue.findUser")}
              value={user}
              onChange={id => update({ user: id })}
            />
          </>
        }
      />
      <QueueList
        query={query}
        page={page}
        renderItem={suggestion => <GameSuggestionCard suggestion={suggestion} />}
        emptyTitle={
          status === TranslationSuggestionStatusEnum.PENDING && chips.length === 0
            ? t("queue.allDone")
            : t("queue.noMatches")
        }
      />
    </AdminPageLayout>
  );
}
